# NFT Minting Backend

A production-ready Node.js/Express backend service for minting NFTs on the BlockDAG blockchain. Features include IPFS integration, API key management, dashboard interface, and comprehensive error handling.

## Table of Contents

- [Features](#features)
- [Quick Start](#quick-start)
- [Architecture](#architecture)
- [API Documentation](#api-documentation)
- [Configuration](#configuration)
- [Deployment](#deployment)
- [Testing](#testing)
- [Documentation](#documentation)

## Features

### Core Functionality
- ✅ **NFT Minting**: Automated NFT creation on BlockDAG blockchain
- ✅ **Image Bank**: Manage NFT images with type categorization (common, rare, soulbound)
- ✅ **IPFS Integration**: Decentralized storage for images and metadata
- ✅ **Smart Contract**: ERC721-compatible NFT contract with ERC721Enumerable
- ✅ **Dashboard**: Web interface for management and monitoring
- ✅ **API Key System**: Secure API access for external applications

### Production Features
- ✅ **Structured Logging**: JSON/text logging with multiple levels
- ✅ **Error Handling**: Comprehensive error middleware and recovery
- ✅ **Security**: JWT authentication, API keys, rate limiting, CORS
- ✅ **Database Pooling**: Optimized PostgreSQL connection management
- ✅ **Retry Logic**: Exponential backoff for IPFS and blockchain operations
- ✅ **Health Checks**: Service monitoring and status endpoints
- ✅ **Graceful Shutdown**: Clean resource cleanup on termination
- ✅ **Input Validation**: Joi-based request validation
- ✅ **WebSocket**: Real-time mint status updates

### Storage Architecture
- **PostgreSQL**: Relational data (winners, API keys, users)
- **IPFS**: Decentralized storage (images, metadata, JSON data)
- **Filesystem**: Local image storage and metadata backup

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Database

```bash
# Create PostgreSQL database
createdb nft_minting_db

# Run migrations
npm run migrate
```

### 3. Configure Environment

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

See [Configuration](#configuration) section for all environment variables.

### 4. Deploy Smart Contract

```bash
# Deploy to BlockDAG Awakening Testnet
npm run deploy:awakening

# Verify contract
npm run verify
```

### 5. Start Server

```bash
# Development
npm run dev

# Production
npm start
```

### 6. Access Dashboard

Navigate to `http://localhost:3000/dashboard`

Default credentials:
- Username: `admin`
- Password: `admin123` (change in production!)

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed system architecture and component descriptions.

### Key Components

- **Server Layer**: Express application with middleware stack
- **Controllers**: Request handlers for all endpoints
- **Services**: IPFS, Blockchain, Metadata services
- **Models**: Database models (ApiKey, Winner, ImageBank, User)
- **Middleware**: Authentication, validation, error handling, rate limiting

### Data Flow

See [WORKFLOW.md](./WORKFLOW.md) for detailed request flows and data pipelines.

## API Documentation

### Public Endpoints

#### Health Check
```
GET /health
```
Returns service status, database connection, and uptime.

#### NFT Query
```
GET /api/nfts/:address
```
Get all NFTs owned by a wallet address.

#### Auto-Import NFTs
```
GET /auto-import-nfts
```
Web page for importing NFTs into MetaMask.

### Dashboard Endpoints

**Authentication**: JWT token in `X-Auth-Token` header

#### Login
```
POST /api/dashboard/login
Body: { "username": "admin", "password": "admin123" }
Response: { "token": "jwt-token", "expiresIn": "24h" }
```

#### Statistics
```
GET /api/dashboard/stats
```
Returns image counts, winner statistics, and status breakdowns.

#### Image Bank
```
GET /api/dashboard/images?type=rare
POST /api/dashboard/images (multipart/form-data)
```
Manage NFT images in the image bank.

#### Manual Mint
```
POST /api/dashboard/mint
Body: {
  "wallet_address": "0x...",
  "nft_type": "common",
  "image_id": "uuid"
}
```

#### API Key Management
```
GET /api/dashboard/api-keys
POST /api/dashboard/api-keys
PUT /api/dashboard/api-keys/:id
DELETE /api/dashboard/api-keys/:id
```

### External API (API Key Required)

#### Order NFT
```
POST /api/order
Headers:
  X-API-Key: bdag_xxxxx...
  X-API-Secret: xxxxx...
Body: {
  "user_email": "user@example.com",
  "wallet_address": "0x...",
  "nft_type": "rare",
  "image_id": "optional-uuid"
}
```

### Minting Endpoints

#### Webhook
```
POST /api/mint/webhook
Body: {
  "user_email": "user@example.com",
  "wallet_address": "0x...",
  "nft_type": "soulbound"
}
```

#### Status Check
```
GET /api/mint/status/:winner_id
```
Returns minting status and NFT details.

## Configuration

See `.env.example` for all available environment variables.

### Required Variables

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/nft_minting_db

# Blockchain
PRIVATE_KEY=your_private_key
SMART_CONTRACT_ADDRESS=0xYourContractAddress
BLOCKDAG_AWAKENING_RPC_URL=https://rpc.awakening.bdagscan.com

# Security
JWT_SECRET=your_jwt_secret_min_32_chars
ADMIN_USERNAME=admin
ADMIN_PASSWORD=secure_password
```

### Optional Variables

```env
# IPFS (uses public gateway if not set)
IPFS_PROJECT_ID=your_infura_project_id
IPFS_SECRET=your_infura_secret
IPFS_GATEWAY_URL=https://ipfs.io/ipfs/

# Server
PORT=3000
NODE_ENV=production
CORS_ORIGIN=https://yourdomain.com

# Logging
LOG_LEVEL=info
LOG_FORMAT=json
LOG_REQUESTS=true
```

## Deployment

See [PRODUCTION_DEPLOYMENT.md](./PRODUCTION_DEPLOYMENT.md) for detailed deployment instructions.

### Quick Deployment

```bash
# Using PM2
npm install -g pm2
pm2 start src/server.js --name nft-minting

# Using Docker
docker-compose up -d
```

## Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test suite
npm test -- models
```

See test files in `test/` directory.

## Documentation

- **[ARCHITECTURE.md](./ARCHITECTURE.md)**: System architecture and components
- **[WORKFLOW.md](./WORKFLOW.md)**: Request flows and data pipelines
- **[IPFS_INTEGRATION.md](./IPFS_INTEGRATION.md)**: IPFS usage and hybrid storage
- **[API_KEY_SYSTEM_EXPLAINED.md](./API_KEY_SYSTEM_EXPLAINED.md)**: API key system details
- **[PRODUCTION_DEPLOYMENT.md](./PRODUCTION_DEPLOYMENT.md)**: Deployment guide
- **[PRODUCTION_READY_SUMMARY.md](./PRODUCTION_READY_SUMMARY.md)**: Production features summary

## Smart Contract

### Deployment

```bash
# Deploy to BlockDAG Awakening Testnet
npm run deploy:awakening

# Verify on block explorer
npm run verify
```

### Contract Features

- **ERC721**: Standard NFT interface
- **ERC721Enumerable**: Auto-detection in wallets
- **ERC721URIStorage**: Token URI management
- **Ownable**: Access control
- **ReentrancyGuard**: Security protection

### NFT Types

- **Soulbound (0)**: Non-transferable NFTs
- **Rare (1)**: Limited supply
- **Common (2)**: High supply

## IPFS Integration

See [IPFS_INTEGRATION.md](./IPFS_INTEGRATION.md) for detailed IPFS usage.

The service uses a hybrid storage approach:
- **IPFS**: Images and metadata (decentralized)
- **PostgreSQL**: Relational data (winners, API keys)
- **Filesystem**: Local image storage (backup)

## Security

- JWT authentication for dashboard
- API key authentication for external apps
- Rate limiting on all endpoints
- IP address restrictions
- Input validation and sanitization
- SQL injection prevention
- CORS configuration
- Security headers (Helmet)
- Error message sanitization

## Error Handling

All errors follow a consistent format:

```json
{
  "error": "Error Type",
  "message": "Human-readable error message"
}
```

Error types:
- `Validation Error` (400)
- `Unauthorized` (401)
- `Forbidden` (403)
- `Not Found` (404)
- `Internal server error` (500)

## Logging

Structured logging with multiple levels:
- `error`: Errors requiring attention
- `warn`: Warnings and potential issues
- `info`: General information
- `debug`: Detailed debugging (development only)

Format: JSON (production) or text (development)

## Health Monitoring

```
GET /health
```

Returns:
- Service status
- Database connection status
- Blockchain connection status
- Uptime
- Environment information

## License

MIT
