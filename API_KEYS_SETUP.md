# 🔑 API Key System - Complete Setup

## ✅ What's Been Added

### 1. Database Schema
- New `api_keys` table with:
  - Key name, API key, API secret (hashed)
  - Active/inactive status
  - Usage tracking (count, last used)
  - Rate limiting (per minute)
  - IP restrictions (optional)
  - Created by tracking

### 2. Backend Components

#### Models
- **`src/models/ApiKey.js`**: Full CRUD operations for API keys
  - Generate key pairs
  - Verify keys and secrets
  - Track usage
  - IP filtering

#### Middleware
- **`src/middleware/apiKeyAuth.js`**: Authenticates requests with API keys
  - Validates X-API-Key and X-API-Secret headers
  - Checks IP restrictions
  - Updates usage stats

#### Controllers
- **`src/controllers/apiKeyController.js`**: Dashboard API key management
- **`src/controllers/orderController.js`**: External app NFT ordering endpoint

#### Routes
- **`src/routes/apiKeyRoutes.js`**: Dashboard API key routes (protected)
- **`src/routes/orderRoutes.js`**: Public ordering endpoint (API key required)

### 3. Dashboard UI
- New "API Keys" button in header
- API key list view with stats
- Create API key modal
- API key details modal with:
  - Full API key and secret (shown once)
  - Endpoint URL
  - Example curl command
  - Copy buttons
- Activate/deactivate keys
- Delete keys

## 🚀 How to Use

### For Dashboard Admins

1. **Login to Dashboard**: http://localhost:3000/dashboard
2. **Click "API Keys"** button
3. **Create API Key**:
   - Click "Create API Key"
   - Enter key name (e.g., "Production App")
   - Set rate limit (default: 60/min)
   - Optionally add IP restrictions
   - Click "Create"
4. **Save Credentials**:
   - Copy API Key
   - Copy API Secret (⚠️ shown only once!)
   - Save securely

### For External Apps

#### Endpoint
```
POST http://localhost:3000/api/order
```

#### Headers Required
```
X-API-Key: bdag_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
X-API-Secret: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
Content-Type: application/json
```

#### Request Body
```json
{
  "user_email": "user@example.com",
  "user_name": "John Doe",
  "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "nft_type": "rare",
  "image_id": null,
  "order_id": "order-123"
}
```

#### Response (202 Accepted)
```json
{
  "success": true,
  "message": "NFT order received and processing",
  "order": {
    "order_id": "order-123",
    "winner_id": "uuid-here",
    "user_email": "user@example.com",
    "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "nft_type": "rare",
    "image_id": "uuid-here",
    "image_name": "NFT Name",
    "status": "pending",
    "estimated_time": "30-60 seconds"
  },
  "status_endpoint": "/api/mint/status/uuid-here"
}
```

#### Example cURL
```bash
curl -X POST http://localhost:3000/api/order \
  -H "Content-Type: application/json" \
  -H "X-API-Key: bdag_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
  -H "X-API-Secret: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
  -d '{
    "user_email": "user@example.com",
    "user_name": "John Doe",
    "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "nft_type": "rare"
  }'
```

#### Check Order Status
```bash
GET http://localhost:3000/api/mint/status/{winner_id}
```

## 📋 Request Fields

### Required
- `user_email`: User's email address
- `wallet_address`: Ethereum wallet address (0x...)
- `nft_type`: One of `"common"`, `"rare"`, `"soulbound"`

### Optional
- `user_name`: User's display name
- `image_id`: Specific image UUID (if null, random image of type is selected)
- `order_id`: External app's order ID for tracking

## 🔒 Security Features

1. **API Key Authentication**: Required for all `/api/order` requests
2. **Secret Verification**: Secrets are hashed (SHA-256) in database
3. **IP Restrictions**: Optional IP whitelist per key
4. **Rate Limiting**: Configurable per key (default: 60/min)
5. **Usage Tracking**: Monitor usage count and last used time
6. **Active/Inactive**: Can disable keys without deleting

## 📊 API Key Management

### View All Keys
- Dashboard → API Keys
- Shows: Name, key (masked), status, usage, rate limit, last used

### Activate/Deactivate
- Click "Activate" or "Deactivate" button
- Disabled keys cannot be used

### Delete Key
- Click "Delete" button
- ⚠️ Cannot be undone
- Key immediately stops working

## 🎯 Integration Example

### Node.js
```javascript
const axios = require('axios');

async function orderNFT(userEmail, walletAddress, nftType) {
  try {
    const response = await axios.post('http://localhost:3000/api/order', {
      user_email: userEmail,
      wallet_address: walletAddress,
      nft_type: nftType
    }, {
      headers: {
        'X-API-Key': process.env.API_KEY,
        'X-API-Secret': process.env.API_SECRET,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Order placed:', response.data);
    return response.data.order.winner_id;
  } catch (error) {
    console.error('Order failed:', error.response?.data || error.message);
    throw error;
  }
}
```

### Python
```python
import requests

def order_nft(user_email, wallet_address, nft_type):
    headers = {
        'X-API-Key': os.getenv('API_KEY'),
        'X-API-Secret': os.getenv('API_SECRET'),
        'Content-Type': 'application/json'
    }
    
    data = {
        'user_email': user_email,
        'wallet_address': wallet_address,
        'nft_type': nft_type
    }
    
    response = requests.post(
        'http://localhost:3000/api/order',
        json=data,
        headers=headers
    )
    
    if response.status_code == 202:
        return response.json()['order']
    else:
        raise Exception(response.json()['error'])
```

## 🗄️ Database Migration

The `api_keys` table will be created automatically when the server starts (if it doesn't exist).

To manually run migration:
```bash
node src/database/migrate.js
```

## ✅ Testing

1. **Create API Key** via dashboard
2. **Test Order Endpoint**:
   ```bash
   curl -X POST http://localhost:3000/api/order \
     -H "X-API-Key: YOUR_KEY" \
     -H "X-API-Secret: YOUR_SECRET" \
     -H "Content-Type: application/json" \
     -d '{"user_email":"test@test.com","wallet_address":"0x...","nft_type":"common"}'
   ```
3. **Check Status**:
   ```bash
   curl http://localhost:3000/api/mint/status/{winner_id}
   ```

## 🎉 Ready to Use!

The API key system is fully integrated and ready for external apps to order NFTs!

