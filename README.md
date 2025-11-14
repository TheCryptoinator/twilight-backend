# NFT Minting Backend - Simplified

Backend service for minting NFTs on BlockDAG Awakening Testnet. This service manages an image bank, processes NFT orders via webhooks, and provides a dashboard for manual minting and winner management.

## Core Features

- ✅ **Image Bank**: Database storage for NFT images (repeatable, can mint same image multiple times)
- ✅ **Winners Database**: Stores winner information from external app orders
- ✅ **REST API/Webhook**: Receives NFT orders from external app
- ✅ **Smart Contract Integration**: Mints NFTs on BlockDAG (common, rare, soulbound)
- ✅ **IPFS Integration**: Automatically uploads images and metadata to IPFS
- ✅ **Dashboard**: Manual minting and winner management with images and explorer links
- ✅ **BlockDAG Awakening Testnet**: Configured for BlockDAG's testnet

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

Create `.env` file:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=nft_minting_db
DB_USER=postgres
DB_PASSWORD=your_password

# Dashboard Auth
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
JWT_SECRET=your_jwt_secret_key

# BlockDAG Awakening Testnet
BLOCKDAG_AWAKENING_RPC_URL=https://rpc.awakening.bdagscan.com
BLOCKDAG_AWAKENING_CHAIN_ID=1043
PRIVATE_KEY=your_private_key_here
SMART_CONTRACT_ADDRESS=0xYourContractAddress
BLOCKDAG_EXPLORER_URL=https://awakening.bdagscan.com

# IPFS (optional - uses public gateway if not set)
IPFS_PROJECT_ID=your_ipfs_project_id
IPFS_SECRET=your_ipfs_secret
IPFS_GATEWAY_URL=https://ipfs.io/ipfs/
```

### 4. Start Server

```bash
npm run dev
```

## API Endpoints

### Webhook (External App Integration)

**POST** `/api/mint/webhook`

Receive NFT order from external app:

```json
{
  "user_email": "user@example.com",
  "user_name": "John Doe",
  "wallet_address": "0xABC123...",
  "nft_type": "rare",
  "image_id": "optional-image-id"
}
```

If `image_id` is not provided, a random image of the specified type will be selected from the image bank.

### Manual Mint (Dashboard)

**POST** `/api/dashboard/mint`

Manually mint an NFT from dashboard:

```json
{
  "wallet_address": "0xABC123...",
  "nft_type": "common",
  "image_id": "image-uuid"
}
```

### Get Status

**GET** `/api/mint/status/:winner_id`

Get minting status for a winner.

### Dashboard API

All dashboard endpoints require authentication token in header: `X-Auth-Token: <token>`

- `GET /api/dashboard/stats` - Dashboard statistics
- `GET /api/dashboard/winners` - List winners with images
- `GET /api/dashboard/images` - Get images from image bank
- `POST /api/dashboard/images` - Add image to image bank

## Database Schema

### Image Bank
Stores images that can be minted as NFTs (repeatable).

### Winners
Stores winner information from external app orders. Includes:
- User information (email, name, wallet)
- NFT details (type, ID, transaction hash)
- IPFS information (hash, metadata URL)
- BlockDAG explorer link
- Status (pending, minting, completed, failed)

## Workflow

1. **External App** sends webhook with user data and NFT type
2. **Backend** creates winner record and selects image from image bank
3. **IPFS** uploads image and creates metadata
4. **Smart Contract** mints NFT on BlockDAG
5. **Backend** updates winner record with NFT ID, transaction hash, and explorer link
6. **Dashboard** displays winners with images and explorer links

## Dashboard

Access at: `http://localhost:3000/dashboard`

Features:
- View all winners with NFT images
- Filter by status and NFT type
- Manual NFT minting
- View BlockDAG explorer links
- View IPFS metadata links

## Smart Contract

Deploy to BlockDAG Awakening Testnet:

```bash
npm run deploy:awakening
```

The contract supports three NFT types:
- **Soulbound (0)**: Non-transferable
- **Rare (1)**: Limited supply
- **Common (2)**: High supply

## IPFS

The service automatically:
1. Uploads images to IPFS
2. Creates NFT metadata JSON
3. Uploads metadata to IPFS
4. Uses IPFS URL in smart contract minting

## License

MIT
