# Request Workflows

This document describes the detailed request flows and data pipelines for the NFT Minting Backend.

## Table of Contents

1. [NFT Ordering Flow (API Key)](#nft-ordering-flow-api-key)
2. [Dashboard Minting Flow](#dashboard-minting-flow)
3. [Webhook Minting Flow](#webhook-minting-flow)
4. [API Key Management Flow](#api-key-management-flow)
5. [Image Bank Management Flow](#image-bank-management-flow)
6. [NFT Query Flow](#nft-query-flow)

---

## NFT Ordering Flow (API Key)

### Endpoint: `POST /api/order`

**Authentication**: API Key + Secret (Headers: `X-API-Key`, `X-API-Secret`)

### Step-by-Step Flow

1. **Request Received**
   ```
   POST /api/order
   Headers:
     X-API-Key: bdag_xxxxx...
     X-API-Secret: xxxxx...
     Content-Type: application/json
   Body:
     {
       "user_email": "user@example.com",
       "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
       "nft_type": "rare",
       "image_id": "optional-uuid"
     }
   ```

2. **Middleware Processing**
   - `express.json()` - Parse request body
   - `authenticateApiKey` - Verify API key/secret, check IP restrictions
   - `mintRateLimiter` - Check rate limits
   - `asyncHandler` - Wrap for error handling

3. **Validation**
   - Required fields: `user_email`, `wallet_address`, `nft_type`
   - Wallet address format validation (Ethereum address)
   - NFT type validation (`common`, `rare`, `soulbound`)

4. **Image Selection**
   - If `image_id` provided: Fetch specific image from ImageBank
   - If not: Randomly select image of specified type from ImageBank
   - Error if no images available for type

5. **Winner Record Creation**
   ```sql
   INSERT INTO winners (
     id, user_email, user_name, wallet_address,
     image_bank_id, nft_type, status
   ) VALUES (...)
   ```
   - Status: `pending`
   - Returns winner record with UUID

6. **Async Mint Processing** (Non-blocking)
   - Process runs in background
   - Immediate response returned (202 Accepted)

7. **Response**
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

### Async Mint Processing

1. **Update Status**
   ```sql
   UPDATE winners SET status = 'minting' WHERE id = $1
   ```

2. **IPFS Image Upload**
   - Read image file from filesystem
   - Upload to IPFS via IPFS service
   - Get IPFS hash and URL
   - Retry on failure (exponential backoff)

3. **Metadata Creation**
   ```json
   {
     "name": "NFT Name",
     "description": "A rare NFT",
     "image": "ipfs://Qm...",
     "attributes": [
       { "trait_type": "Type", "value": "rare" },
       { "trait_type": "Image Name", "value": "..." }
     ]
   }
   ```

4. **IPFS Metadata Upload**
   - Upload metadata JSON to IPFS
   - Get IPFS hash and URL
   - Retry on failure

5. **Blockchain Minting**
   - Connect to BlockDAG via ethers.js
   - Call `mintNFT(recipient, metadataURI, nftType)`
   - Wait for transaction confirmation
   - Extract NFT ID from transaction receipt
   - Retry on failure

6. **Database Update**
   ```sql
   UPDATE winners SET
     status = 'completed',
     nft_id = $1,
     transaction_hash = $2,
     ipfs_hash = $3,
     ipfs_metadata_url = $4,
     blockdag_explorer_url = $5
   WHERE id = $6
   ```

7. **WebSocket Notification**
   ```javascript
   io.emit('mint_completed', {
     winner_id: winner.id,
     nft_id: mintResult.nftId,
     transaction_hash: mintResult.transactionId
   });
   ```

8. **Error Handling**
   - If any step fails:
     ```sql
     UPDATE winners SET
       status = 'failed',
       error_message = $1
     WHERE id = $2
     ```
   - Emit WebSocket error event
   - Log error with context

---

## Dashboard Minting Flow

### Endpoint: `POST /api/dashboard/mint`

**Authentication**: JWT Token (Header: `X-Auth-Token`)

### Step-by-Step Flow

1. **Request Received**
   ```
   POST /api/dashboard/mint
   Headers:
     X-Auth-Token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
     Content-Type: application/json
   Body:
     {
       "wallet_address": "0x...",
       "nft_type": "common",
       "image_id": "uuid"
     }
   ```

2. **Authentication**
   - JWT token validation
   - User context attached to request

3. **Validation**
   - Required fields: `wallet_address`, `nft_type`, `image_id`
   - Wallet address format validation
   - Image existence check

4. **Manual Mint Processing**
   - Similar to async processing but without database tracking
   - Creates temporary winner object
   - Processes minting immediately
   - Returns success/failure status

5. **Response**
   ```json
   {
     "status": "minting_started",
     "message": "Minting process started. This may take a few moments.",
     "wallet_address": "0x...",
     "nft_type": "common"
   }
   ```

---

## Webhook Minting Flow

### Endpoint: `POST /api/mint/webhook`

**Authentication**: None (or HMAC signature if configured)

### Step-by-Step Flow

1. **Request Received**
   ```
   POST /api/mint/webhook
   Body:
     {
       "user_email": "user@example.com",
       "user_name": "John Doe",
       "wallet_address": "0x...",
       "nft_type": "soulbound",
       "image_id": "optional"
     }
   ```

2. **Validation**
   - Required fields check
   - Wallet address validation
   - NFT type validation

3. **Image Selection**
   - Same as API key flow

4. **Winner Record Creation**
   - Same as API key flow

5. **Async Processing**
   - Same as API key flow

6. **Response**
   ```json
   {
     "status": "minting_started",
     "winner_id": "uuid",
     "nft_type": "soulbound"
   }
   ```

---

## API Key Management Flow

### Create API Key

**Endpoint**: `POST /api/dashboard/api-keys`

1. **Request**
   ```
   POST /api/dashboard/api-keys
   Headers:
     X-Auth-Token: jwt-token
   Body:
     {
       "keyName": "Production App",
       "rateLimitPerMinute": 60,
       "allowedIps": ["192.168.1.1"]
     }
   ```

2. **Key Generation**
   - Generate random API key: `bdag_` + 64 hex characters
   - Generate random secret: 128 hex characters
   - Hash secret with SHA-256

3. **Database Storage**
   ```sql
   INSERT INTO api_keys (
     key_name, api_key, api_secret, rate_limit_per_minute,
     allowed_ips, created_by
   ) VALUES (...)
   ```

4. **Response**
   ```json
   {
     "message": "API key created successfully",
     "apiKey": {
       "id": "uuid",
       "keyName": "Production App",
       "apiKey": "bdag_xxxxx...",
       "apiSecret": "xxxxx...",  // Only shown once!
       "rateLimitPerMinute": 60,
       "allowedIps": ["192.168.1.1"],
       "createdAt": "2025-11-16T..."
     },
     "warning": "Save the API secret now - it will not be shown again!"
   }
   ```

### Update API Key

**Endpoint**: `PUT /api/dashboard/api-keys/:id`

- Update key name, active status, rate limit, IP restrictions
- Secret cannot be updated (must create new key)

### Delete API Key

**Endpoint**: `DELETE /api/dashboard/api-keys/:id`

- Soft delete or hard delete from database
- Immediate revocation of access

---

## Image Bank Management Flow

### Add Image

**Endpoint**: `POST /api/dashboard/images`

1. **Request**
   ```
   POST /api/dashboard/images
   Headers:
     X-Auth-Token: jwt-token
     Content-Type: multipart/form-data
   Body:
     image: <file>
     image_name: "My NFT"
     image_type: "rare"
     description: "A rare NFT"
   ```

2. **File Upload**
   - Multer middleware handles file upload
   - File saved to `storage/images/{type}/{filename}`
   - Filename sanitized

3. **Metadata Creation**
   - Create image metadata object
   - Optionally upload to IPFS (if enabled)
   - Save to filesystem metadata.json

4. **Response**
   ```json
   {
     "id": "uuid",
     "image_name": "My NFT",
     "image_type": "rare",
     "image_url": "/images/rare/filename.png",
     "ipfs_hash": "Qm...",  // If IPFS enabled
     "ipfs_url": "https://ipfs.io/ipfs/Qm...",
     "created_at": "2025-11-16T..."
   }
   ```

### Get Images

**Endpoint**: `GET /api/dashboard/images?type=rare`

- Query images from filesystem metadata
- Filter by type if provided
- Return sorted list

---

## NFT Query Flow

### Endpoint: `GET /api/nfts/:address`

1. **Request**
   ```
   GET /api/nfts/0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb
   ```

2. **Validation**
   - Validate Ethereum address format
   - Check contract address configured

3. **Blockchain Query**
   - Connect to BlockDAG RPC
   - Get total supply from contract
   - Iterate through token IDs
   - Check ownership for each token
   - Fetch token URI and type

4. **Response**
   ```json
   {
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
       },
       ...
     ]
   }
   ```

---

## Error Flows

### Validation Error
```json
{
  "error": "Validation Error",
  "message": "Missing required fields: user_email, wallet_address, nft_type"
}
```
Status: 400

### Authentication Error
```json
{
  "error": "Unauthorized",
  "message": "Invalid API key or secret"
}
```
Status: 401

### Not Found Error
```json
{
  "error": "Not Found",
  "message": "Image not found in image bank"
}
```
Status: 404

### Internal Server Error
```json
{
  "error": "Internal server error",
  "message": "Error message"  // Only in development
}
```
Status: 500

---

## Status Checking

### Endpoint: `GET /api/mint/status/:winner_id`

1. **Query Database**
   ```sql
   SELECT * FROM winners WHERE id = $1
   ```

2. **Response**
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

Status values:
- `pending` - Order received, not yet processed
- `minting` - Currently being minted
- `completed` - Successfully minted
- `failed` - Minting failed (check error_message)

---

## WebSocket Events

### Client Connection
```javascript
socket.on('connect', () => {
  // Client connected
});
```

### Subscribe to Mint
```javascript
socket.emit('subscribe', winnerId);
socket.join(`mint:${winnerId}`);
```

### Mint Completed Event
```javascript
socket.on('mint_completed', (data) => {
  // {
  //   winner_id: "uuid",
  //   nft_id: "123",
  //   transaction_hash: "0x..."
  // }
});
```

### Mint Failed Event
```javascript
socket.on('mint_failed', (data) => {
  // {
  //   winner_id: "uuid",
  //   error: "Error message"
  // }
});
```

---

## Data Pipeline Summary

```
External App / Dashboard
    ↓
API Endpoint
    ↓
Validation & Authentication
    ↓
Database (Winner Record Created)
    ↓
Async Processing Queue
    ↓
IPFS Upload (Image)
    ↓
IPFS Upload (Metadata)
    ↓
Blockchain Minting
    ↓
Database Update (Status, NFT ID, TX Hash)
    ↓
WebSocket Notification
    ↓
Client Notified
```

---

## Retry Logic

### IPFS Uploads
- Max attempts: 3
- Initial delay: 1 second
- Backoff multiplier: 2
- Retries on: network errors, timeouts, rate limits

### Blockchain Transactions
- Max attempts: 3
- Initial delay: 2 seconds
- Backoff multiplier: 2
- Retries on: network errors, gas estimation failures

### Non-retryable Errors
- Validation errors
- Authentication failures
- Invalid arguments
- Insufficient funds (user action required)

---

## Performance Considerations

- **Async Processing**: All minting is non-blocking
- **Connection Pooling**: Database connections reused
- **Rate Limiting**: Prevents abuse
- **Caching**: Image metadata cached in memory
- **Batch Operations**: Multiple NFTs can be processed concurrently

---

## Monitoring

- Request logging for all endpoints
- Error logging with context
- Performance metrics
- Database query logging
- IPFS upload tracking
- Blockchain transaction monitoring

