import express from 'express';
import { JsonRpcProvider, Wallet, FallbackProvider, TransactionRequest } from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3001;

// Multi-RPC Setup for high availability
const rpcUrls = [
    process.env.RPC_URL_1 || 'https://polygon-mumbai.g.alchemy.com/v2/demo',
    process.env.RPC_URL_2 || 'https://polygon-mumbai.infura.io/v3/demo'
];

const providers = rpcUrls.map(url => new JsonRpcProvider(url));
const fallbackProvider = new FallbackProvider(
    providers.map((provider, index) => ({
        provider,
        priority: index + 1,
        stallTimeout: 1000,
        weight: 1
    }))
);

const privateKey = process.env.PRIVATE_KEY || '0x0123456789012345678901234567890123456789012345678901234567890123';
const wallet = new Wallet(privateKey, fallbackProvider);

// Nonce management
let currentNonce: number | null = null;

async function getNextNonce() {
    if (currentNonce === null) {
        currentNonce = await wallet.getNonce();
    } else {
        currentNonce++;
    }
    return currentNonce;
}

app.post('/relay', async (req, res) => {
    try {
        const { to, data, value } = req.body;

        const nonce = await getNextNonce();
        
        // Gas estimation
        const feeData = await fallbackProvider.getFeeData();
        
        const tx: TransactionRequest = {
            to,
            data,
            value: value || 0n,
            nonce,
            maxFeePerGas: feeData.maxFeePerGas ? (feeData.maxFeePerGas * 12n) / 10n : undefined, // 20% bump
            maxPriorityFeePerGas: feeData.maxPriorityFeePerGas ? (feeData.maxPriorityFeePerGas * 12n) / 10n : undefined,
        };

        const estimatedGas = await fallbackProvider.estimateGas({
            from: wallet.address,
            ...tx
        });
        tx.gasLimit = (estimatedGas * 12n) / 10n; // 20% buffer

        // Send transaction
        const response = await wallet.sendTransaction(tx);
        
        res.json({
            success: true,
            txHash: response.hash,
            nonce,
            gasLimit: tx.gasLimit.toString()
        });

    } catch (error) {
        console.error('Relay error:', error);
        res.status(500).json({ success: false, error: (error as Error).message });
    }
});

app.listen(PORT, () => {
    console.log(`Relayer service running on port ${PORT}`);
});
