# System Architecture

## Overview

The NFT Minting Backend is a Node.js/Express application that provides a complete solution for minting NFTs on the BlockDAG blockchain. It integrates with IPFS for decentralized storage, PostgreSQL for relational data, and provides both a dashboard interface and API for external applications.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Client Applications                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Dashboard  │  │ External App │  │   WebSocket │      │
│  │   (Browser)  │  │  (API Key)   │  │   Clients   │      │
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

## Core Components

### 1. Server Layer (`src/server.js`)

The main Express application that:
- Initializes middleware (security, CORS, logging)
- Sets up routes
- Configures WebSocket server
- Handles graceful shutdown
- Manages health checks

**Key Features:**
- Trust proxy configuration for accurate IP addresses
- Environment validation on startup
- Structured logging
- Error handling middleware

### 2. Middleware Layer

#### Authentication (`src/middleware/auth.js`)
- JWT-based dashboard authentication
- Token validation
- User context attachment

#### API Key Authentication (`src/middleware/apiKeyAuth.js`)
- API key/secret verification
- IP address restriction checking
- Usage tracking

#### Error Handling (`src/middleware/errorHandler.js`)
- Centralized error processing
- Production-safe error messages
- Async error wrapper (`asyncHandler`)

#### Rate Limiting (`src/middleware/rateLimiter.js`)
- Request rate limiting
- IP-based throttling
- Configurable windows

#### Security (`src/middleware/security.js`)
- Wallet address validation
- HMAC signature verification
- Input sanitization

### 3. Controllers

#### Mint Controller (`src/controllers/mintController.js`)
- Webhook endpoint for external apps
- Manual minting from dashboard
- Mint status checking
- Async mint processing

#### Order Controller (`src/controllers/orderController.js`)
- API key-protected ordering endpoint
- Order validation
- Async mint triggering

#### API Key Controller (`src/controllers/apiKeyController.js`)
- CRUD operations for API keys
- Key generation and management
- Usage tracking

#### Dashboard Controller (`src/controllers/dashboardController.js`)
- Dashboard statistics
- Image bank management
- Manual minting interface

### 4. Services

#### IPFS Service (`src/services/ipfs.js`)
- Image upload to IPFS
- Metadata upload
- JSON data storage
- Gateway URL generation
- Retry logic with exponential backoff

**Features:**
- Supports multiple IPFS providers (Infura, Pinata)
- Automatic pinning
- CID version 1 support
- Error recovery

#### Blockchain Service (`src/services/blockchain.js`)
- NFT minting on BlockDAG
- Transaction management
- NFT type mapping
- Transaction status checking
- Retry logic for failed transactions

**Features:**
- Ethers.js integration
- Gas limit configuration
- Event parsing
- Error handling

#### Metadata Service (`src/services/metadata.js`)
- NFT metadata generation
- Metadata URL creation
- Attribute management

### 5. Models

#### ApiKey Model (`src/models/ApiKey.js`)
- Key pair generation
- Secret hashing (SHA-256)
- IP restriction management
- Usage tracking

#### Winner Model (`src/models/Winner.js`)
- Winner record creation
- Status tracking (pending, minting, completed, failed)
- NFT information storage
- Transaction hash storage

#### ImageBank Model (`src/models/ImageBank.js`)
- Image metadata management
- Filesystem storage
- IPFS integration (optional)
- Type-based filtering

#### User Model (`src/models/User.js`)
- User information storage
- Email-based lookup
- Wallet address association

### 6. Database Schema

PostgreSQL tables:
- `winners` - NFT minting records
- `api_keys` - API key management
- `image_bank` - Image metadata (filesystem-based)
- `users` - User information
- `mint_requests` - Minting request tracking

### 7. WebSocket (`src/websocket/socketHandler.js`)

Real-time updates for:
- Mint completion events
- Mint failure notifications
- Status updates
- Room-based subscriptions

## Data Flow

### NFT Minting Flow

1. **Order Received** (API or Dashboard)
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

### API Key Authentication Flow

1. Client sends request with `X-API-Key` and `X-API-Secret` headers
2. Middleware extracts credentials
3. Database lookup for API key
4. Secret hash verification
5. IP address check (if restricted)
6. Usage statistics updated
7. Request proceeds if authenticated

## Security Features

- JWT authentication for dashboard
- API key authentication for external apps
- Rate limiting on all endpoints
- IP address restrictions
- Input validation
- SQL injection prevention (parameterized queries)
- CORS configuration
- Security headers (Helmet)
- Error message sanitization

## Storage Strategy

### Hybrid Approach

1. **PostgreSQL**: Relational data requiring queries
   - Winners, API keys, Users
   - Transaction tracking
   - Status management

2. **IPFS**: Decentralized storage
   - NFT images
   - NFT metadata
   - JSON configuration data

3. **Filesystem**: Local image storage
   - Image files
   - Metadata JSON (backup)
   - Fast local access

## Error Handling

- Centralized error middleware
- Consistent error response format
- Production-safe error messages
- Detailed logging
- Retry logic for external services

## Logging

- Structured logging (JSON/text)
- Log levels (error, warn, info, debug)
- Request logging
- Error context tracking
- Performance metrics

## Deployment

- Environment-based configuration
- Graceful shutdown
- Health check endpoints
- Database connection pooling
- Process management (PM2)
- Docker support

## Scalability Considerations

- Connection pooling
- Async processing
- Rate limiting
- Caching strategies
- Load balancing ready
- Stateless design

