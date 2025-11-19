# Complete System Documentation

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Code Structure](#code-structure)
4. [How to Link to Your App](#how-to-link-to-your-app)
5. [API Reference](#api-reference)
6. [Smart Contract](#smart-contract)
7. [Database Schema](#database-schema)
8. [Configuration](#configuration)
9. [Deployment](#deployment)
10. [Integration Examples](#integration-examples)

---

## System Overview

### What is This System?

This is a **production-ready NFT Minting Backend** built for the BlockDAG blockchain. It provides a complete solution for:

- **Automated NFT Minting**: Mint NFTs on BlockDAG blockchain with IPFS storage
- **Image Bank Management**: Organize and manage NFT images by type (common, rare, soulbound)
- **API Integration**: Secure API key system for external applications
- **Dashboard Interface**: Web-based admin panel for management
- **Real-time Updates**: WebSocket support for live minting status
- **Blockchain Integration**: Direct interaction with BlockDAG smart contracts

### Key Features

- ✅ **ERC721-Compatible NFTs** with ERC721Enumerable support
- ✅ **IPFS Integration** for decentralized image and metadata storage
- ✅ **PostgreSQL Database** for relational data management
- ✅ **API Key Authentication** for secure external access
- ✅ **JWT Dashboard Authentication** for admin access
- ✅ **Rate Limiting** and security middleware
- ✅ **WebSocket Real-time Updates** for minting status
- ✅ **Retry Logic** with exponential backoff for external services
- ✅ **Comprehensive Error Handling** and logging
- ✅ **Health Check Endpoints** for monitoring

### Technology Stack

- **Backend**: Node.js with Express.js
- **Blockchain**: BlockDAG (Ethereum-compatible)
- **Smart Contracts**: Solidity (OpenZeppelin)
- **Database**: PostgreSQL
- **Storage**: IPFS (Infura/Pinata) + Filesystem
- **Real-time**: Socket.io (WebSocket)
- **Authentication**: JWT + API Keys
- **Deployment**: Docker, PM2, or direct Node.js

---

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Client Applications                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Dashboard  │  │ External App │  │   WebSocket │      │
│  │   (Browser)   │  │  (API Key)   │  │   Clients   │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
└─────────┼──────────────────┼──────────────────┼────────────┘
          │                  │                  │
          │ HTTP/HTTPS       │ HTTP/HTTPS       │ WebSocket
          │                  │                  │
┌─────────▼──────────────────▼──────────────────▼────────────┐
│                    Express Server                            │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Middleware Layer                         │  │
│  │  • Authentication (JWT, API Keys)                    │  │
│  │  • Rate Limiting                                     │  │
│  │  • Request Logging                                   │  │
│  │  • Error Handling                                   │  │
│  │  • CORS, Security Headers                           │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Route Handlers                          │  │
│  │  • /api/dashboard/*  (Dashboard API)               │  │
│  │  • /api/order        (External API)                │  │
│  │  • /api/mint/*       (Minting Endpoints)            │  │
│  │  • /api/nfts/*       (NFT Query)                    │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────┬──────────────────┬──────────────────┬────────────┘
          │                  │                  │
          │                  │                  │
┌─────────▼──────────┐  ┌────▼─────┐  ┌───────▼──────────┐
│   Controllers      │  │ Services │  │     Models        │
│  • mintController  │  │ • IPFS   │  │ • ApiKey          │
│  • orderController │  │ • Blockchain│ • Winner          │
│  • apiKeyController│  │ • Metadata│  │ • ImageBank      │
│  • dashboardController│          │  │ • User            │
└─────────┬──────────┘  └────┬─────┘  └───────┬──────────┘
          │                  │                  │
          │                  │                  │
┌─────────▼──────────────────▼──────────────────▼────────────┐
│                    Data Layer                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  PostgreSQL  │  │     IPFS     │  │  Filesystem  │      │
│  │  (Relational)│  │ (Decentralized│  │  (Images)    │      │
│  │              │  │   Storage)   │  │              │      │
│  │ • Winners    │  │ • Images     │  │ • Image files│      │
│  │ • API Keys   │  │ • Metadata   │  │ • Metadata   │      │
│  │ • Users      │  │ • JSON Data  │  │   (JSON)     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
          │
          │
┌─────────▼───────────────────────────────────────────────────┐
│              BlockDAG Blockchain                            │
│  • Smart Contract (NFTBank.sol)                           │
│  • NFT Minting                                             │
│  • Token Ownership                                         │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

#### NFT Minting Flow

1. **Request Received** (API or Dashboard)
   - Request validated
   - Image selected from bank
   - Winner record created

2. **Async Processing**
   - Image uploaded to IPFS
   - Metadata created and uploaded to IPFS
   - NFT minted on blockchain
   - Database updated with results

3. **Notification**
   - WebSocket event emitted
   - Status endpoint updated
   - Client notified

---

## Code Structure

### Directory Layout

```
nft-minting-backend/
├── src/
│   ├── server.js                 # Main Express server
│   ├── config/
│   │   └── database.js          # PostgreSQL connection pool
│   ├── controllers/
│   │   ├── mintController.js     # Minting logic
│   │   ├── orderController.js    # External API orders
│   │   ├── apiKeyController.js   # API key management
│   │   └── dashboardController.js # Dashboard endpoints
│   ├── models/
│   │   ├── Winner.js             # Winner/NFT records
│   │   ├── ApiKey.js             # API key model
│   │   ├── ImageBank.js          # Image bank model
│   │   └── User.js               # User model
│   ├── services/
│   │   ├── blockchain.js         # BlockDAG interaction
│   │   ├── ipfs.js               # IPFS upload service
│   │   └── metadata.js           # Metadata generation
│   ├── routes/
│   │   ├── mintRoutes.js         # Minting routes
│   │   ├── orderRoutes.js        # Order routes
│   │   ├── nftRoutes.js          # NFT query routes
│   │   ├── apiKeyRoutes.js       # API key routes
│   │   └── dashboardRoutes.js    # Dashboard routes
│   ├── middleware/
│   │   ├── auth.js               # JWT authentication
│   │   ├── apiKeyAuth.js         # API key authentication
│   │   ├── rateLimiter.js        # Rate limiting
│   │   ├── errorHandler.js       # Error handling
│   │   ├── security.js           # Security utilities
│   │   └── validation.js         # Input validation
│   ├── utils/
│   │   ├── logger.js             # Structured logging
│   │   ├── retry.js              # Retry logic
│   │   └── envValidator.js      # Environment validation
│   ├── websocket/
│   │   └── socketHandler.js      # WebSocket server
│   └── database/
│       ├── schema.sql            # Database schema
│       └── migrate.js             # Migration script
├── contracts/
│   └── NFTBank.sol               # Smart contract
├── scripts/
│   ├── deploy.js                 # Contract deployment
│   └── interact.js               # Contract interaction
├── public/
│   ├── index.html                # Landing page
│   ├── auto-import-nfts.html     # NFT import page
│   └── dashboard/
│       └── index.html            # Dashboard UI
├── storage/
│   └── images/                  # Local image storage
│       ├── common/
│       ├── rare/
│       └── soulbound/
├── test/                         # Test files
├── package.json
└── README.md
```

### Key Files Explained

#### `src/server.js`
Main Express application entry point. Sets up:
- Middleware (CORS, security, logging)
- Routes
- WebSocket server
- Error handling
- Graceful shutdown

#### `src/controllers/mintController.js`
Handles NFT minting requests:
- `mintWebhook()`: Webhook endpoint for external apps
- `manualMint()`: Manual minting from dashboard
- `getMintStatus()`: Check minting status
- `processMintAsync()`: Async minting processing

#### `src/controllers/orderController.js`
Handles API key-protected orders:
- `orderNFT()`: Create NFT order with API key authentication
- Validates request and triggers async minting

#### `src/services/blockchain.js`
BlockDAG blockchain interaction:
- `mintNFT()`: Mint NFT on blockchain
- `getTransactionStatus()`: Check transaction status
- Uses ethers.js for contract interaction

#### `src/services/ipfs.js`
IPFS storage service:
- `uploadImage()`: Upload image to IPFS
- `uploadMetadata()`: Upload metadata JSON to IPFS
- Supports Infura and Pinata providers

#### `src/models/Winner.js`
Database model for NFT minting records:
- `create()`: Create new winner record
- `findById()`: Get winner by ID
- `update()`: Update minting status

#### `src/models/ApiKey.js`
API key management:
- `create()`: Generate new API key pair
- `verify()`: Verify API key and secret
- `isIpAllowed()`: Check IP restrictions

#### `src/models/ImageBank.js`
Image bank management (filesystem-based):
- `create()`: Add image to bank
- `findByType()`: Get images by type
- Stores images in `storage/images/{type}/`

---

## How to Link to Your App

### Method 1: API Key Integration (Recommended)

This is the recommended method for external applications. It provides secure authentication and usage tracking.

#### Step 1: Create API Key

1. Access the dashboard: `http://localhost:3000/dashboard`
2. Login with admin credentials
3. Navigate to "API Keys" section
4. Click "Create New API Key"
5. Configure:
   - **Key Name**: Descriptive name (e.g., "My App Production")
   - **Rate Limit**: Requests per minute (default: 60)
   - **Allowed IPs**: Optional IP whitelist
6. **Save the API Key and Secret** - the secret is only shown once!

#### Step 2: Make API Calls

**Endpoint**: `POST /api/order`

**Headers**:
```
X-API-Key: bdag_xxxxx...
X-API-Secret: xxxxx...
Content-Type: application/json
```

**Request Body**:
```json
{
  "user_email": "user@example.com",
  "user_name": "John Doe",
  "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "nft_type": "rare",
  "image_id": "optional-uuid"
}
```

**Response** (202 Accepted):
```json
{
  "success": true,
  "message": "NFT order received and processing",
  "order": {
    "order_id": "uuid",
    "winner_id": "uuid",
    "user_email": "user@example.com",
    "wallet_address": "0x...",
    "nft_type": "rare",
    "image_id": "uuid",
    "image_name": "NFT Name",
    "status": "pending",
    "estimated_time": "30-60 seconds"
  },
  "status_endpoint": "/api/mint/status/{winner_id}"
}
```

#### Step 3: Check Status

**Endpoint**: `GET /api/mint/status/{winner_id}`

**Response**:
```json
{
  "status": "completed",
  "winner_id": "uuid",
  "nft_id": "123",
  "transaction_hash": "0x...",
  "ipfs_metadata_url": "ipfs://Qm...",
  "blockdag_explorer_url": "https://awakening.bdagscan.com/token/...",
  "error_message": null
}
```

**Status Values**:
- `pending`: Order received, not yet processed
- `minting`: Currently being minted
- `completed`: Successfully minted
- `failed`: Minting failed (check `error_message`)

### Method 2: Webhook Integration

For simpler integrations without API keys (less secure, use with caution).

**Endpoint**: `POST /api/mint/webhook`

**Request Body**:
```json
{
  "user_email": "user@example.com",
  "user_name": "John Doe",
  "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "nft_type": "soulbound",
  "image_id": "optional-uuid"
}
```

**Response** (202 Accepted):
```json
{
  "status": "minting_started",
  "winner_id": "uuid",
  "nft_type": "soulbound"
}
```

### Method 3: WebSocket Real-time Updates

Connect to WebSocket for real-time minting status updates.

**Connection**:
```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000');

socket.on('connect', () => {
  console.log('Connected to WebSocket');
  
  // Subscribe to specific mint
  socket.emit('subscribe', winnerId);
});

socket.on('mint_completed', (data) => {
  console.log('Mint completed:', data);
  // {
  //   winner_id: "uuid",
  //   nft_id: "123",
  //   transaction_hash: "0x..."
  // }
});

socket.on('mint_failed', (data) => {
  console.error('Mint failed:', data);
  // {
  //   winner_id: "uuid",
  //   error: "Error message"
  // }
});
```

### Integration Examples

See `examples/client-example.js` for complete integration examples in Node.js.

---

## API Reference

### Public Endpoints

#### Health Check
```
GET /health
```
Returns service status, database connection, and uptime.

**Response**:
```json
{
  "status": "ok",
  "timestamp": "2025-01-16T10:00:00.000Z",
  "service": "NFT Minting Backend",
  "version": "1.0.0",
  "uptime": 3600,
  "environment": "production",
  "database": "connected",
  "blockchain": "connected"
}
```

#### Get NFTs by Address
```
GET /api/nfts/:address
```
Get all NFTs owned by a wallet address.

**Response**:
```json
{
  "success": true,
  "address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "contract": "0x...",
  "count": 7,
  "nfts": [
    {
      "tokenId": "1",
      "owner": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
      "tokenURI": "ipfs://Qm...",
      "type": "Rare",
      "typeId": "1"
    }
  ]
}
```

### Dashboard Endpoints

**Authentication**: JWT token in `X-Auth-Token` header

#### Login
```
POST /api/dashboard/login
Body: { "username": "admin", "password": "admin123" }
Response: { "token": "jwt-token", "expiresIn": "24h" }
```

#### Get Statistics
```
GET /api/dashboard/stats
```
Returns image counts, winner statistics, and status breakdowns.

#### Image Bank Management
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

---

## Smart Contract

### Contract: NFTBank.sol

**Location**: `contracts/NFTBank.sol`

**Features**:
- ERC721 standard NFT implementation
- ERC721Enumerable for wallet auto-detection
- ERC721URIStorage for token URI management
- Three NFT types: Soulbound (0), Rare (1), Common (2)
- Supply limits per type
- Soulbound NFTs are non-transferable

### NFT Types

- **Soulbound (0)**: Non-transferable NFTs, one per address
- **Rare (1)**: Limited supply (1000 max), tradable
- **Common (2)**: High supply (100,000 max), tradable

### Contract Functions

#### `mintNFT(address to, string memory tokenURI, uint256 nftType)`
Mint NFT to recipient address.

**Parameters**:
- `to`: Recipient wallet address
- `tokenURI`: IPFS metadata URL
- `nftType`: 0 (Soulbound), 1 (Rare), 2 (Common)

**Returns**: Token ID

#### `getNFTType(uint256 tokenId)`
Get NFT type for a token.

**Returns**: 0, 1, or 2

#### `hasSoulbound(address account)`
Check if address has a soulbound NFT.

**Returns**: Boolean

### Deployment

```bash
# Deploy to BlockDAG Awakening Testnet
npm run deploy:awakening

# Verify contract
npm run verify
```

**Deployment Script**: `scripts/deploy.js`

---

## Database Schema

### Tables

#### `winners`
Stores NFT minting records.

```sql
CREATE TABLE winners (
    id UUID PRIMARY KEY,
    user_email VARCHAR(255) NOT NULL,
    user_name VARCHAR(255),
    wallet_address VARCHAR(255) NOT NULL,
    image_bank_id UUID REFERENCES image_bank(id),
    nft_type VARCHAR(50) NOT NULL CHECK (nft_type IN ('common', 'rare', 'soulbound')),
    nft_id VARCHAR(255),
    transaction_hash VARCHAR(255),
    ipfs_hash VARCHAR(255),
    ipfs_metadata_url TEXT,
    blockdag_explorer_url TEXT,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'minting', 'completed', 'failed')),
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### `api_keys`
Stores API key credentials.

```sql
CREATE TABLE api_keys (
    id UUID PRIMARY KEY,
    key_name VARCHAR(255) NOT NULL,
    api_key VARCHAR(255) UNIQUE NOT NULL,
    api_secret VARCHAR(255) NOT NULL,  -- Hashed with SHA-256
    is_active BOOLEAN DEFAULT TRUE,
    last_used_at TIMESTAMP,
    usage_count INTEGER DEFAULT 0,
    rate_limit_per_minute INTEGER DEFAULT 60,
    allowed_ips TEXT[],  -- IP whitelist (NULL = all)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(255)
);
```

#### `image_bank`
Stores image metadata (filesystem-based, metadata in JSON file).

**Note**: Image bank uses filesystem storage with metadata in `storage/images/metadata.json`. Images are stored in `storage/images/{type}/`.

### Migration

Run database migration:

```bash
npm run migrate
```

This executes `src/database/migrate.js` which runs `src/database/schema.sql`.

---

## Configuration

### Environment Variables

Create a `.env` file in the project root:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/nft_minting_db
# OR individual settings:
DB_HOST=localhost
DB_PORT=5432
DB_NAME=nft_minting_db
DB_USER=postgres
DB_PASSWORD=your_password

# Blockchain
PRIVATE_KEY=your_private_key_without_0x_prefix
SMART_CONTRACT_ADDRESS=0xYourContractAddress
BLOCKDAG_AWAKENING_RPC_URL=https://rpc.awakening.bdagscan.com
BLOCKDAG_EXPLORER_URL=https://awakening.bdagscan.com

# Security
JWT_SECRET=your_jwt_secret_min_32_chars
ADMIN_USERNAME=admin
ADMIN_PASSWORD=secure_password

# IPFS (optional - uses public gateway if not set)
IPFS_PROJECT_ID=your_infura_project_id
IPFS_SECRET=your_infura_secret
IPFS_GATEWAY_URL=https://ipfs.io/ipfs/

# Server
PORT=3000
NODE_ENV=production
CORS_ORIGIN=https://yourdomain.com,https://app.yourdomain.com

# Logging
LOG_LEVEL=info
LOG_FORMAT=json
LOG_REQUESTS=true
```

### Required Variables

- `DATABASE_URL` or database connection settings
- `PRIVATE_KEY`: Wallet private key for minting
- `SMART_CONTRACT_ADDRESS`: Deployed contract address
- `JWT_SECRET`: Secret for JWT tokens (min 32 characters)
- `ADMIN_USERNAME` and `ADMIN_PASSWORD`: Dashboard credentials

### Optional Variables

- IPFS credentials (uses public gateway if not set)
- `CORS_ORIGIN`: Comma-separated list of allowed origins
- Logging configuration

---

## Deployment

### Prerequisites

- Node.js 18+ 
- PostgreSQL 12+
- BlockDAG wallet with funds for gas
- IPFS provider (optional - Infura/Pinata)

### Local Development

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Set Up Database**
   ```bash
   createdb nft_minting_db
   npm run migrate
   ```

3. **Configure Environment**
   ```bash
   cp .env.example .env
   # Edit .env with your settings
   ```

4. **Deploy Smart Contract**
   ```bash
   npm run deploy:awakening
   # Update .env with contract address
   ```

5. **Start Server**
   ```bash
   npm run dev  # Development with nodemon
   # OR
   npm start    # Production
   ```

### Production Deployment

#### Using PM2

```bash
npm install -g pm2
pm2 start src/server.js --name nft-minting
pm2 save
pm2 startup
```

#### Using Docker

```bash
docker-compose up -d
```

#### Environment Setup

1. Set `NODE_ENV=production`
2. Use strong `JWT_SECRET` (32+ characters)
3. Set secure `ADMIN_PASSWORD`
4. Configure `CORS_ORIGIN` for your domain
5. Use production database (not localhost)
6. Set up IPFS credentials (Infura/Pinata)

### Health Monitoring

**Health Check Endpoint**: `GET /health`

Monitor:
- Service status
- Database connection
- Blockchain connection
- Uptime

---

## Integration Examples

### Node.js/Express Client

```javascript
const axios = require('axios');

class NFTMintingClient {
  constructor(apiKey, apiSecret, baseUrl = 'http://localhost:3000') {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.baseUrl = baseUrl;
  }

  async orderNFT(userEmail, walletAddress, nftType, options = {}) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/api/order`,
        {
          user_email: userEmail,
          user_name: options.userName,
          wallet_address: walletAddress,
          nft_type: nftType,
          image_id: options.imageId
        },
        {
          headers: {
            'X-API-Key': this.apiKey,
            'X-API-Secret': this.apiSecret,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      if (error.response) {
        throw new Error(error.response.data.message || 'Order failed');
      }
      throw error;
    }
  }

  async checkStatus(winnerId) {
    const response = await axios.get(
      `${this.baseUrl}/api/mint/status/${winnerId}`
    );
    return response.data;
  }

  async pollUntilComplete(winnerId, maxAttempts = 20, interval = 3000) {
    for (let i = 0; i < maxAttempts; i++) {
      const status = await this.checkStatus(winnerId);
      
      if (status.status === 'completed') {
        return status;
      }
      
      if (status.status === 'failed') {
        throw new Error(status.error_message || 'Minting failed');
      }
      
      await new Promise(resolve => setTimeout(resolve, interval));
    }
    
    throw new Error('Minting timeout');
  }
}

// Usage
const client = new NFTMintingClient(
  process.env.API_KEY,
  process.env.API_SECRET
);

// Order NFT
const order = await client.orderNFT(
  'user@example.com',
  '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
  'rare'
);

// Poll for completion
const result = await client.pollUntilComplete(order.order.winner_id);
console.log('NFT minted:', result.nft_id);
```

### Python Client

```python
import requests
import time

class NFTMintingClient:
    def __init__(self, api_key, api_secret, base_url='http://localhost:3000'):
        self.api_key = api_key
        self.api_secret = api_secret
        self.base_url = base_url
    
    def order_nft(self, user_email, wallet_address, nft_type, **kwargs):
        headers = {
            'X-API-Key': self.api_key,
            'X-API-Secret': self.api_secret,
            'Content-Type': 'application/json'
        }
        
        data = {
            'user_email': user_email,
            'wallet_address': wallet_address,
            'nft_type': nft_type
        }
        
        if 'user_name' in kwargs:
            data['user_name'] = kwargs['user_name']
        if 'image_id' in kwargs:
            data['image_id'] = kwargs['image_id']
        
        response = requests.post(
            f'{self.base_url}/api/order',
            json=data,
            headers=headers
        )
        
        if response.status_code == 202:
            return response.json()
        else:
            raise Exception(response.json().get('message', 'Order failed'))
    
    def check_status(self, winner_id):
        response = requests.get(
            f'{self.base_url}/api/mint/status/{winner_id}'
        )
        return response.json()
    
    def poll_until_complete(self, winner_id, max_attempts=20, interval=3):
        for _ in range(max_attempts):
            status = self.check_status(winner_id)
            
            if status['status'] == 'completed':
                return status
            if status['status'] == 'failed':
                raise Exception(status.get('error_message', 'Minting failed'))
            
            time.sleep(interval)
        
        raise Exception('Minting timeout')

# Usage
client = NFTMintingClient(
    os.getenv('API_KEY'),
    os.getenv('API_SECRET')
)

order = client.order_nft(
    'user@example.com',
    '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
    'rare'
)

result = client.poll_until_complete(order['order']['winner_id'])
print(f"NFT minted: {result['nft_id']}")
```

### cURL Example

```bash
#!/bin/bash

API_KEY="bdag_abc123..."
API_SECRET="def456..."
BASE_URL="http://localhost:3000"

# Order NFT
RESPONSE=$(curl -s -X POST "$BASE_URL/api/order" \
  -H "X-API-Key: $API_KEY" \
  -H "X-API-Secret: $API_SECRET" \
  -H "Content-Type: application/json" \
  -d '{
    "user_email": "user@example.com",
    "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "nft_type": "rare"
  }')

echo "Order response: $RESPONSE"

# Extract winner_id
WINNER_ID=$(echo $RESPONSE | jq -r '.order.winner_id')

# Check status
sleep 30
STATUS=$(curl -s "$BASE_URL/api/mint/status/$WINNER_ID")
echo "Status: $STATUS"
```

### WebSocket Integration

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000');

socket.on('connect', () => {
  console.log('Connected to WebSocket');
  
  // Subscribe to mint updates
  socket.emit('subscribe', winnerId);
});

socket.on('mint_completed', (data) => {
  console.log('Mint completed:', data);
  // {
  //   winner_id: "uuid",
  //   nft_id: "123",
  //   transaction_hash: "0x..."
  // }
  socket.disconnect();
});

socket.on('mint_failed', (data) => {
  console.error('Mint failed:', data);
  // {
  //   winner_id: "uuid",
  //   error: "Error message"
  // }
  socket.disconnect();
});
```

---

## Summary

This system provides a complete NFT minting solution with:

✅ **Secure API Integration** - API key authentication for external apps
✅ **Dashboard Management** - Web-based admin interface
✅ **Blockchain Integration** - Direct BlockDAG smart contract interaction
✅ **IPFS Storage** - Decentralized image and metadata storage
✅ **Real-time Updates** - WebSocket support for live status
✅ **Production Ready** - Error handling, logging, monitoring
✅ **Scalable Architecture** - Async processing, connection pooling

### Quick Start Checklist

1. ✅ Install dependencies: `npm install`
2. ✅ Set up database: `npm run migrate`
3. ✅ Configure `.env` file
4. ✅ Deploy smart contract: `npm run deploy:awakening`
5. ✅ Start server: `npm start`
6. ✅ Access dashboard: `http://localhost:3000/dashboard`
7. ✅ Create API key in dashboard
8. ✅ Integrate with your app using API key

### Support

For detailed documentation on specific topics:
- **Architecture**: See `ARCHITECTURE.md`
- **Workflows**: See `WORKFLOW.md`
- **API Keys**: See `API_KEY_SYSTEM_EXPLAINED.md`
- **IPFS**: See `IPFS_INTEGRATION.md`
- **Deployment**: See `PRODUCTION_DEPLOYMENT.md`

---

**Version**: 1.0.0  
**Last Updated**: 2025-01-16  
**License**: MIT

