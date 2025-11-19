# API Endpoints Reference

Complete list of all available endpoints in the NFT Minting Backend.

## Public Endpoints (No Authentication)

### Health Check
```
GET /health
```
Returns service health status, database connection, and uptime.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-01-16T10:00:00.000Z",
  "service": "NFT Minting Backend",
  "version": "1.0.0",
  "uptime": 3600,
  "environment": "development",
  "database": "connected",
  "blockchain": "connected"
}
```

### Root Page
```
GET /
```
Serves the landing page (`public/index.html`).

### Dashboard Login Page
```
GET /dashboard
```
Serves the dashboard HTML page.

### Auto-Import NFTs Page
```
GET /auto-import-nfts
```
Serves the auto-import NFTs page for MetaMask integration.

### NFT Query
```
GET /api/nfts/:address
```
Get all NFTs owned by a wallet address.

**Parameters:**
- `address` (path): Ethereum wallet address

**Response:**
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

### Mint Status Check
```
GET /api/mint/status/:winner_id
```
Get minting status for a specific winner/order.

**Parameters:**
- `winner_id` (path): UUID of the winner record

**Response:**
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

**Status Values:**
- `pending`: Order received, not yet processed
- `minting`: Currently being minted
- `completed`: Successfully minted
- `failed`: Minting failed (check `error_message`)

### Webhook Mint (No Auth)
```
POST /api/mint/webhook
```
Webhook endpoint for external apps to trigger NFT minting (no authentication required).

**Request Body:**
```json
{
  "user_email": "user@example.com",
  "user_name": "John Doe",
  "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "nft_type": "soulbound",
  "image_id": "optional-uuid"
}
```

**Response (202 Accepted):**
```json
{
  "status": "minting_started",
  "winner_id": "uuid",
  "nft_type": "soulbound"
}
```

---

## Dashboard Authentication

### Login
```
POST /api/dashboard/login
```
Generate JWT token for dashboard access.

**Request Body:**
```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": "24h"
}
```

**Note:** Use the returned token in `X-Auth-Token` header for all dashboard endpoints.

---

## Dashboard Endpoints (JWT Required)

All dashboard endpoints require `X-Auth-Token` header with JWT token.

### Statistics
```
GET /api/dashboard/stats
```
Get dashboard statistics (image counts, winner stats, etc.).

**Headers:**
```
X-Auth-Token: jwt-token-here
```

**Response:**
```json
{
  "totalImages": 25,
  "typeStats": {
    "common": 15,
    "rare": 7,
    "soulbound": 3
  },
  "totalWinners": 0,
  "statusStats": {
    "pending": 0,
    "minting": 0,
    "completed": 0,
    "failed": 0
  }
}
```

### Get Images from Bank
```
GET /api/dashboard/images?type=rare
```
Get images from the image bank.

**Query Parameters:**
- `type` (optional): Filter by type (`common`, `rare`, `soulbound`)

**Headers:**
```
X-Auth-Token: jwt-token-here
```

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "image_name": "NFT Name",
      "image_type": "rare",
      "image_url": "/images/rare/filename.png",
      "description": "Description",
      "created_at": "2025-01-16T10:00:00.000Z"
    }
  ]
}
```

### Add Image to Bank
```
POST /api/dashboard/images
```
Upload and add an image to the image bank.

**Headers:**
```
X-Auth-Token: jwt-token-here
Content-Type: multipart/form-data
```

**Form Data:**
- `image`: Image file (PNG, JPG, etc.)
- `image_name`: Name of the image
- `image_type`: Type (`common`, `rare`, `soulbound`)
- `description`: Optional description

**Response (201 Created):**
```json
{
  "id": "uuid",
  "image_name": "NFT Name",
  "image_type": "rare",
  "image_url": "/images/rare/filename.png",
  "description": "Description",
  "filename": "filename.png",
  "created_at": "2025-01-16T10:00:00.000Z"
}
```

### Manual Mint
```
POST /api/dashboard/mint
```
Manually mint an NFT from the dashboard.

**Headers:**
```
X-Auth-Token: jwt-token-here
Content-Type: application/json
```

**Request Body:**
```json
{
  "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "nft_type": "common",
  "image_id": "uuid"
}
```

**Response (202 Accepted):**
```json
{
  "status": "minting_started",
  "message": "Minting process started. This may take a few moments.",
  "wallet_address": "0x...",
  "nft_type": "common"
}
```

---

## API Key Management (JWT Required)

All API key management endpoints require `X-Auth-Token` header.

### Get All API Keys
```
GET /api/dashboard/api-keys
```
Get all API keys (secrets are never returned).

**Headers:**
```
X-Auth-Token: jwt-token-here
```

**Response:**
```json
{
  "apiKeys": [
    {
      "id": "uuid",
      "key_name": "Production App",
      "api_key": "bdag_abc123...def4",
      "api_secret": null,
      "is_active": true,
      "last_used_at": "2025-01-16T10:00:00.000Z",
      "usage_count": 150,
      "rate_limit_per_minute": 60,
      "allowed_ips": ["192.168.1.1"],
      "created_at": "2025-01-15T10:00:00.000Z",
      "created_by": "admin"
    }
  ]
}
```

### Create API Key
```
POST /api/dashboard/api-keys
```
Create a new API key pair.

**Headers:**
```
X-Auth-Token: jwt-token-here
Content-Type: application/json
```

**Request Body:**
```json
{
  "keyName": "Production App",
  "rateLimitPerMinute": 60,
  "allowedIps": ["192.168.1.1"]
}
```

**Response (201 Created):**
```json
{
  "message": "API key created successfully",
  "apiKey": {
    "id": "uuid",
    "keyName": "Production App",
    "apiKey": "bdag_abc123...",
    "apiSecret": "def456...",
    "rateLimitPerMinute": 60,
    "allowedIps": ["192.168.1.1"],
    "createdAt": "2025-01-16T10:00:00.000Z"
  },
  "warning": "Save the API secret now - it will not be shown again!"
}
```

### Update API Key
```
PUT /api/dashboard/api-keys/:id
```
Update an API key (name, active status, rate limit, IP restrictions).

**Headers:**
```
X-Auth-Token: jwt-token-here
Content-Type: application/json
```

**Parameters:**
- `id` (path): API key UUID

**Request Body:**
```json
{
  "key_name": "Updated Name",
  "is_active": true,
  "rate_limit_per_minute": 120,
  "allowed_ips": ["192.168.1.1", "10.0.0.1"]
}
```

**Response:**
```json
{
  "message": "API key updated successfully",
  "apiKey": {
    "id": "uuid",
    "key_name": "Updated Name",
    "api_key": "bdag_abc123...def4",
    "api_secret": null,
    "is_active": true,
    "rate_limit_per_minute": 120,
    "allowed_ips": ["192.168.1.1", "10.0.0.1"]
  }
}
```

### Delete API Key
```
DELETE /api/dashboard/api-keys/:id
```
Delete an API key.

**Headers:**
```
X-Auth-Token: jwt-token-here
```

**Parameters:**
- `id` (path): API key UUID

**Response:**
```json
{
  "message": "API key deleted successfully"
}
```

---

## External API (API Key Required)

### Order NFT
```
POST /api/order
```
Order an NFT using API key authentication (for external applications).

**Headers:**
```
X-API-Key: bdag_xxxxx...
X-API-Secret: xxxxx...
Content-Type: application/json
```

**Request Body:**
```json
{
  "user_email": "user@example.com",
  "user_name": "John Doe",
  "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "nft_type": "rare",
  "image_id": "optional-uuid",
  "order_id": "optional-external-order-id",
  "metadata": {}
}
```

**Response (202 Accepted):**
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

---

## Static File Endpoints

### Dashboard Static Files
```
GET /dashboard/*
```
Serves static files for the dashboard (CSS, JS, images).

### Images
```
GET /images/:type/:filename
```
Serves uploaded NFT images from the image bank.

**Example:**
```
GET /images/rare/nft-image.png
```

---

## WebSocket Events

### Connection
```
WebSocket: ws://localhost:3000
```

### Subscribe to Mint Updates
```javascript
socket.emit('subscribe', winnerId);
```

### Events Received

#### Mint Completed
```javascript
socket.on('mint_completed', (data) => {
  // {
  //   winner_id: "uuid",
  //   nft_id: "123",
  //   transaction_hash: "0x..."
  // }
});
```

#### Mint Failed
```javascript
socket.on('mint_failed', (data) => {
  // {
  //   winner_id: "uuid",
  //   error: "Error message"
  // }
});
```

---

## Error Responses

All endpoints return consistent error formats:

### 400 Bad Request
```json
{
  "error": "Validation Error",
  "message": "Missing required fields: user_email, wallet_address, nft_type"
}
```

### 401 Unauthorized
```json
{
  "error": "Unauthorized",
  "message": "Invalid API key or secret"
}
```

### 403 Forbidden
```json
{
  "error": "Forbidden",
  "message": "IP address not allowed for this API key"
}
```

### 404 Not Found
```json
{
  "error": "Not Found",
  "message": "Image not found in image bank"
}
```

### 429 Too Many Requests
```json
{
  "error": "Too many mint requests from this IP, please try again later."
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal server error",
  "message": "Error message"  // Only in development
}
```

---

## Rate Limiting

- **Minting endpoints**: 100 requests per 15 minutes per IP
- **API key routes**: 100 requests per 15 minutes per IP
- **Other endpoints**: No rate limiting (except general server limits)

---

## Summary Table

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/health` | None | Health check |
| GET | `/` | None | Landing page |
| GET | `/dashboard` | None | Dashboard page |
| GET | `/auto-import-nfts` | None | Auto-import page |
| GET | `/api/nfts/:address` | None | Get NFTs by address |
| GET | `/api/mint/status/:winner_id` | None | Check mint status |
| POST | `/api/mint/webhook` | None | Webhook mint |
| POST | `/api/dashboard/login` | None | Dashboard login |
| GET | `/api/dashboard/stats` | JWT | Dashboard statistics |
| GET | `/api/dashboard/images` | JWT | Get images |
| POST | `/api/dashboard/images` | JWT | Upload image |
| POST | `/api/dashboard/mint` | JWT | Manual mint |
| GET | `/api/dashboard/api-keys` | JWT | List API keys |
| POST | `/api/dashboard/api-keys` | JWT | Create API key |
| PUT | `/api/dashboard/api-keys/:id` | JWT | Update API key |
| DELETE | `/api/dashboard/api-keys/:id` | JWT | Delete API key |
| POST | `/api/order` | API Key | Order NFT |
| GET | `/images/:type/:filename` | None | Serve images |
| WebSocket | `/` | None | Real-time updates |

---

**Last Updated**: 2025-01-16

