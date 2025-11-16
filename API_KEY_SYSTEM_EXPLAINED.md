# 🔑 API Key System - How It Works

## 📖 Overview

The API key system allows external applications to securely order NFTs from your minting service. Each external app gets a unique API key and secret that authenticates their requests.

## 🏗️ Architecture

### Components

```
┌─────────────────┐
│  External App   │
│  (Your Client)  │
└────────┬────────┘
         │
         │ POST /api/order
         │ Headers: X-API-Key, X-API-Secret
         │ Body: { user_email, wallet_address, nft_type }
         ▼
┌─────────────────────────────────┐
│   API Key Authentication        │
│   (apiKeyAuth middleware)       │
│   - Validates key + secret      │
│   - Checks IP restrictions       │
│   - Updates usage stats         │
└────────┬────────────────────────┘
         │
         │ If valid
         ▼
┌─────────────────────────────────┐
│   Order Controller              │
│   - Validates request data      │
│   - Creates winner record       │
│   - Triggers minting process    │
└────────┬────────────────────────┘
         │
         │ Async processing
         ▼
┌─────────────────────────────────┐
│   Minting Process               │
│   - Upload image to IPFS       │
│   - Create metadata             │
│   - Mint NFT on blockchain      │
│   - Update database             │
└─────────────────────────────────┘
```

## 🔐 Authentication Flow

### Step 1: Generate API Key (Dashboard Admin)

1. **Admin logs into dashboard** → http://localhost:3000/dashboard
2. **Clicks "API Keys"** button
3. **Creates new API key**:
   - System generates:
     - `api_key`: `bdag_` + 64 random hex characters
     - `api_secret`: 128 random hex characters
   - Secret is hashed (SHA-256) before storing in database
   - Plain secret is shown **once** to admin
4. **Admin saves credentials** securely

### Step 2: External App Makes Request

```http
POST /api/order HTTP/1.1
Host: localhost:3000
X-API-Key: bdag_abc123...
X-API-Secret: def456...
Content-Type: application/json

{
  "user_email": "user@example.com",
  "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "nft_type": "rare"
}
```

### Step 3: Authentication Process

1. **Extract credentials** from headers:
   ```javascript
   const apiKey = req.headers['x-api-key'];
   const apiSecret = req.headers['x-api-secret'];
   ```

2. **Lookup API key** in database:
   ```sql
   SELECT * FROM api_keys 
   WHERE api_key = $1 AND is_active = true
   ```

3. **Verify secret**:
   - Hash the provided secret: `SHA256(apiSecret)`
   - Compare with stored hash in database
   - If match → authentication successful

4. **Check IP restrictions** (if configured):
   - If `allowed_ips` is set, verify client IP is in list
   - If not set → allow all IPs

5. **Update usage stats**:
   ```sql
   UPDATE api_keys 
   SET last_used_at = NOW(), 
       usage_count = usage_count + 1 
   WHERE id = $1
   ```

6. **Attach key info to request**:
   ```javascript
   req.apiKey = keyRecord; // Available in controller
   ```

### Step 4: Process Order

If authentication succeeds:

1. **Validate request data**:
   - Required: `user_email`, `wallet_address`, `nft_type`
   - Validate wallet address format (0x + 40 hex chars)
   - Validate NFT type (common, rare, soulbound)

2. **Select image**:
   - If `image_id` provided → use that image
   - If not → randomly select from images of that type

3. **Create winner record** in database:
   ```sql
   INSERT INTO winners (user_email, wallet_address, nft_type, image_bank_id, status)
   VALUES ($1, $2, $3, $4, 'pending')
   ```

4. **Return immediate response** (202 Accepted):
   ```json
   {
     "success": true,
     "message": "NFT order received and processing",
     "order": {
       "order_id": "...",
       "winner_id": "...",
       "status": "pending",
       "estimated_time": "30-60 seconds"
     }
   }
   ```

5. **Process minting asynchronously**:
   - Upload image to IPFS
   - Create metadata JSON
   - Upload metadata to IPFS
   - Mint NFT on blockchain
   - Update winner record with NFT ID, transaction hash, etc.

## 🔒 Security Features

### 1. Key Pair System
- **API Key**: Public identifier (can be exposed)
- **API Secret**: Private credential (must be kept secret)
- Secret is hashed before storage (SHA-256)
- Plain secret only shown once on creation

### 2. IP Restrictions
- Optional IP whitelist per API key
- Format: Array of IP addresses
- Example: `["192.168.1.100", "10.0.0.50"]`
- If not set → allows all IPs
- Checks client IP from `req.ip` or `X-Forwarded-For` header

### 3. Rate Limiting
- Configurable per API key (default: 60 requests/minute)
- Prevents abuse and DoS attacks
- Uses existing rate limiter middleware

### 4. Active/Inactive Status
- Keys can be disabled without deletion
- Disabled keys immediately stop working
- Useful for temporary suspension or rotation

### 5. Usage Tracking
- Tracks: `usage_count`, `last_used_at`
- Helps monitor API usage
- Useful for billing or analytics

## 📊 Database Schema

```sql
CREATE TABLE api_keys (
    id UUID PRIMARY KEY,
    key_name VARCHAR(255) NOT NULL,           -- Human-readable name
    api_key VARCHAR(255) UNIQUE NOT NULL,     -- Public key (bdag_...)
    api_secret VARCHAR(255) NOT NULL,         -- Hashed secret (SHA-256)
    is_active BOOLEAN DEFAULT TRUE,           -- Enable/disable
    last_used_at TIMESTAMP,                   -- Last usage timestamp
    usage_count INTEGER DEFAULT 0,            -- Total requests
    rate_limit_per_minute INTEGER DEFAULT 60, -- Rate limit
    allowed_ips TEXT[],                       -- IP whitelist (NULL = all)
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(255)                   -- Admin who created it
);
```

## 🔄 Request/Response Flow

### Successful Request

```
External App                    Server
    │                              │
    │── POST /api/order ──────────>│
    │   Headers: X-API-Key,        │
    │            X-API-Secret      │
    │   Body: order data           │
    │                              │
    │                              │── Validate API key
    │                              │── Verify secret hash
    │                              │── Check IP restrictions
    │                              │── Update usage stats
    │                              │
    │                              │── Validate request data
    │                              │── Create winner record
    │                              │── Start async minting
    │                              │
    │<── 202 Accepted ─────────────│
    │   { success: true,           │
    │     order: {...} }           │
    │                              │
    │                              │── Upload to IPFS
    │                              │── Mint on blockchain
    │                              │── Update database
    │                              │
    │── GET /api/mint/status ──────>│
    │   /{winner_id}               │
    │                              │
    │<── 200 OK ───────────────────│
    │   { status: "completed",     │
    │     nft_id: "123",           │
    │     transaction_hash: "..." }│
```

### Failed Authentication

```
External App                    Server
    │                              │
    │── POST /api/order ──────────>│
    │   Headers: X-API-Key,        │
    │            X-API-Secret      │
    │                              │
    │                              │── Validate API key
    │                              │── Verify secret hash
    │                              │── ❌ Secret mismatch
    │                              │
    │<── 401 Unauthorized ─────────│
    │   { error: "Unauthorized",   │
    │     message: "Invalid API    │
    │              key or secret" }│
```

## 💻 Integration Examples

### Node.js/Express

```javascript
const axios = require('axios');

class NFTOrderClient {
  constructor(apiKey, apiSecret, baseUrl) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.baseUrl = baseUrl || 'http://localhost:3000';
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
          image_id: options.imageId,
          order_id: options.orderId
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
        throw new Error(error.response.data.error || 'Order failed');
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
}

// Usage
const client = new NFTOrderClient(
  process.env.API_KEY,
  process.env.API_SECRET
);

const order = await client.orderNFT(
  'user@example.com',
  '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
  'rare'
);

// Poll for status
const status = await client.checkStatus(order.order.winner_id);
```

### Python

```python
import requests
import os
import time

class NFTOrderClient:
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
        if 'order_id' in kwargs:
            data['order_id'] = kwargs['order_id']
        
        response = requests.post(
            f'{self.base_url}/api/order',
            json=data,
            headers=headers
        )
        
        if response.status_code == 202:
            return response.json()
        else:
            raise Exception(response.json().get('error', 'Order failed'))
    
    def check_status(self, winner_id):
        response = requests.get(
            f'{self.base_url}/api/mint/status/{winner_id}'
        )
        return response.json()

# Usage
client = NFTOrderClient(
    os.getenv('API_KEY'),
    os.getenv('API_SECRET')
)

order = client.order_nft(
    'user@example.com',
    '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
    'rare'
)

# Wait and check status
time.sleep(30)
status = client.check_status(order['order']['winner_id'])
```

### cURL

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

## 🛡️ Best Practices

### For API Key Holders (External Apps)

1. **Store secrets securely**:
   - Use environment variables
   - Never commit to git
   - Use secret management services (AWS Secrets Manager, etc.)

2. **Handle errors gracefully**:
   - Check response status codes
   - Implement retry logic with exponential backoff
   - Log errors for debugging

3. **Respect rate limits**:
   - Don't exceed the configured rate limit
   - Implement request queuing if needed

4. **Monitor order status**:
   - Poll `/api/mint/status/{winner_id}` after ordering
   - Handle pending/completed/failed states

5. **Use IP restrictions**:
   - If possible, request IP restrictions for your key
   - Reduces risk if key is compromised

### For Dashboard Admins

1. **Rotate keys regularly**:
   - Create new keys periodically
   - Disable old keys
   - Notify clients before rotation

2. **Monitor usage**:
   - Check usage_count and last_used_at
   - Look for unusual patterns
   - Set up alerts for suspicious activity

3. **Use descriptive names**:
   - Name keys after the app/service using them
   - Makes management easier

4. **Set appropriate rate limits**:
   - Based on expected usage
   - Prevents abuse while allowing legitimate use

5. **Use IP restrictions when possible**:
   - If you know the client's IP(s)
   - Adds extra security layer

## 🐛 Troubleshooting

### 401 Unauthorized

**Possible causes:**
- Invalid API key
- Invalid API secret
- Key is inactive
- Secret hash mismatch

**Solutions:**
- Verify key and secret are correct
- Check key is active in dashboard
- Regenerate key if needed

### 403 Forbidden

**Possible causes:**
- IP address not in allowed list
- IP restriction configured but client IP doesn't match

**Solutions:**
- Check `allowed_ips` in dashboard
- Verify client IP matches
- Update IP restrictions if needed

### 429 Too Many Requests

**Possible causes:**
- Rate limit exceeded
- Too many requests in short time

**Solutions:**
- Wait before retrying
- Implement request throttling
- Request higher rate limit if needed

### 400 Bad Request

**Possible causes:**
- Missing required fields
- Invalid wallet address format
- Invalid NFT type

**Solutions:**
- Check request body matches schema
- Validate wallet address (0x + 40 hex chars)
- Use valid NFT type: common, rare, soulbound

## 📈 Monitoring & Analytics

### Dashboard Metrics

View in dashboard → API Keys:
- **Usage Count**: Total requests made
- **Last Used**: When key was last used
- **Status**: Active/Inactive
- **Rate Limit**: Current limit setting

### Logs

Server logs show:
- API key authentication attempts
- Successful/failed orders
- IP addresses making requests
- Error messages

## 🎯 Summary

The API key system provides:
- ✅ Secure authentication for external apps
- ✅ Flexible IP and rate limiting
- ✅ Usage tracking and monitoring
- ✅ Easy key management via dashboard
- ✅ Asynchronous NFT minting
- ✅ Status tracking for orders

External apps can seamlessly integrate and order NFTs while you maintain full control over access and usage.

