import express from 'express';
import { JsonRpcProvider, Contract, Interface } from 'ethers';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;

// Database Connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/chainflow',
});

// Setup DB schema
async function setupDb() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS events (
            id SERIAL PRIMARY KEY,
            contract_address VARCHAR(42) NOT NULL,
            event_name VARCHAR(100) NOT NULL,
            block_number BIGINT NOT NULL,
            transaction_hash VARCHAR(66) NOT NULL,
            event_data JSONB NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);
}

// RPC Connection
const provider = new JsonRpcProvider(process.env.RPC_URL || 'https://polygon-mumbai.g.alchemy.com/v2/demo');

// Listen to events
async function startListening() {
    // Example: listen to any transfer event on standard ERC20
    const filter = {
        topics: [
            '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef' // Transfer(address,address,uint256)
        ]
    };

    provider.on(filter, async (log) => {
        try {
            // Very naive decoding for demonstration
            // Real implementation would use full contract ABIs
            const data = {
                topic0: log.topics[0],
                topic1: log.topics[1],
                topic2: log.topics[2],
                data: log.data
            };

            await pool.query(
                'INSERT INTO events (contract_address, event_name, block_number, transaction_hash, event_data) VALUES ($1, $2, $3, $4, $5)',
                [log.address, 'Transfer', log.blockNumber, log.transactionHash, data]
            );
            console.log(`Indexed Transfer event at block ${log.blockNumber}`);
        } catch (error) {
            console.error('Error indexing event:', error);
        }
    });
}

// REST APIs
app.get('/api/events', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM events ORDER BY block_number DESC LIMIT 100');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Database error' });
    }
});

app.get('/api/events/:contractAddress', async (req, res) => {
    try {
        const { rows } = await pool.query(
            'SELECT * FROM events WHERE contract_address = $1 ORDER BY block_number DESC',
            [req.params.contractAddress]
        );
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Database error' });
    }
});

setupDb().then(() => {
    startListening();
    app.listen(PORT, () => {
        console.log(`Indexer service running on port ${PORT}`);
    });
}).catch(console.error);
