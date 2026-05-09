# ChainFlow

ChainFlow is a production-grade blockchain infrastructure platform designed for Web3 environments. It provides a robust, scalable backend for interacting with smart contracts, monitoring nodes, tracking on-chain events, and relaying reliable transactions with built-in multi-RPC failover.

## System Architecture

The platform utilizes a microservices architecture to enforce a clean separation of concerns:

- **Smart Contracts (`/contracts`)**: Hardhat workspace featuring production-ready, upgradable Solidity contracts including an ERC-20 token, Staking mechanics, multi-step Escrow payments, and a Multisig Wallet.
- **Relayer Service (`/relayer`)**: A dedicated Node.js transaction signing engine. Handles dynamic gas estimation, nonce sequencing, and multi-RPC load balancing to ensure highly reliable transaction propagation.
- **Event Indexer (`/indexer`)**: Actively subscribes to blockchain events (e.g., Transfers, Stakes) using Ethers.js and structurally archives them into a PostgreSQL database for off-chain querying.
- **API Gateway (`/api-gateway`)**: The unified proxy layer exposing REST endpoints for dApps and frontends to interface with the relayer, indexer, and monitoring dashboards.
- **Infrastructure (`/docker`)**: Orchestrates PostgreSQL, Prometheus, and Grafana for complete node latency and system health monitoring.

## Prerequisites

- [Docker & Docker Compose](https://www.docker.com/) (Required for running the infrastructure)
- [Node.js](https://nodejs.org/) (v18+ recommended for local development)
- [Hardhat](https://hardhat.org/)

## Getting Started

### 1. Spin up the Backend Infrastructure
The fastest way to launch the entire ecosystem is via Docker Compose:

```bash
docker-compose up -d --build
```

This spins up the API Gateway, Relayer, Indexer, PostgreSQL database, Prometheus, and Grafana.

### 2. Microservice Endpoints
Once the containers are running, interact with your gateway at `http://localhost:3000`:

* **Check Monitoring Status**: `GET /api/monitoring/status`
* **Fetch Indexed Events**: `GET /api/history/events`
* **Send a Transaction**: `POST /api/transactions/send`

*Note: PostgreSQL is mapped to port `5434` locally, and Grafana is exposed on `3003` (credentials: `admin` / `admin`).*

### 3. Compile Smart Contracts
If you wish to manage the Solidity layer manually:

```bash
cd contracts
npm install
npx hardhat compile
```

## Features List
- **Intelligent RPC Failover**: Never drop a transaction due to a lagging RPC node.
- **Gas Bumping Engine**: Automated max priority fee calculations to guarantee blocks.
- **Event-Driven Database Engine**: Real-time Postgres caching of heavily accessed on-chain data.
- **High-Availability Monitoring**: Deep insights natively hooked into Grafana and Prometheus.
- **CI/CD Pipeline**: GitHub Actions workflows pre-configured for automated tests and contract compilations.

## License
MIT License
