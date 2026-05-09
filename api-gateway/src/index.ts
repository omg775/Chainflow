import express from 'express';
import cors from 'cors';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const RELAYER_URL = process.env.RELAYER_URL || 'http://localhost:3001';
const INDEXER_URL = process.env.INDEXER_URL || 'http://localhost:3002';
const PROM_URL = process.env.PROM_URL || 'http://localhost:9090';

// Wallet Transactions & Contract Interactions
app.post('/api/transactions/send', async (req, res) => {
    try {
        const response = await axios.post(`${RELAYER_URL}/relay`, req.body);
        res.json(response.data);
    } catch (error: any) {
        res.status(500).json({ error: error.response?.data || error.message });
    }
});

// Staking Operations (routed via relayer if write, otherwise read from node)
app.post('/api/staking/stake', async (req, res) => {
    try {
        const response = await axios.post(`${RELAYER_URL}/relay`, req.body);
        res.json(response.data);
    } catch (error: any) {
        res.status(500).json({ error: error.response?.data || error.message });
    }
});

// Transaction History (from Indexer)
app.get('/api/history/events', async (req, res) => {
    try {
        const response = await axios.get(`${INDEXER_URL}/api/events`);
        res.json(response.data);
    } catch (error: any) {
        res.status(500).json({ error: error.response?.data || error.message });
    }
});

app.get('/api/history/events/:contractAddress', async (req, res) => {
    try {
        const response = await axios.get(`${INDEXER_URL}/api/events/${req.params.contractAddress}`);
        res.json(response.data);
    } catch (error: any) {
        res.status(500).json({ error: error.response?.data || error.message });
    }
});

// Node Monitoring API (from Prometheus)
app.get('/api/monitoring/status', async (req, res) => {
    try {
        // Querying a simple metric like up
        const response = await axios.get(`${PROM_URL}/api/v1/query?query=up`);
        res.json({
            status: "success",
            data: response.data.data.result
        });
    } catch (error: any) {
        res.status(500).json({ error: 'Monitoring service unavailable' });
    }
});

app.listen(PORT, () => {
    console.log(`API Gateway running on port ${PORT}`);
});
