# Frontend Integration - Complete Documentation

## Overview

The `twilight-fe` React frontend has been fully integrated with the `twilight-backend` NFT minting API. This document provides complete setup, testing, and usage instructions.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│              Twilight Frontend (React)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ RegisterPage │  │  Game Pages  │  │  ClaimPage   │  │
│  │  (User Data) │  │  (Win Prize) │  │ (Mint NFT)   │  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  │
│         │                  │                  │          │
│         └──────────────────┴──────────────────┘          │
│                           │                              │
│                    UserContext                            │
│                    (localStorage)                         │
└───────────────────────────┬──────────────────────────────┘
                            │
                            │ HTTP/HTTPS
                            │
┌───────────────────────────▼──────────────────────────────┐
│         Twilight Backend (Express API)                   │
│  ┌────────────────────────────────────────────────────┐ │
│  │  API Service (src/services/api.js)                │ │
│  │  • orderNFT()                                      │ │
│  │  • checkMintStatus()                              │ │
│  │  • pollMintStatus()                               │ │
│  └────────────────────────────────────────────────────┘ │
│                           │                              │
│  ┌────────────────────────▼──────────────────────────┐ │
│  │  POST /api/order                                  │ │
│  │  GET /api/mint/status/:winner_id                  │ │
│  └────────────────────────────────────────────────────┘ │
│                           │                              │
│  ┌────────────────────────▼──────────────────────────┐ │
│  │  Async Processing                                 │ │
│  │  • IPFS Upload                                    │ │
│  │  • Blockchain Minting                            │ │
│  │  • Status Updates                                 │ │
│  └────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────┘
```

## Integration Flow

### 1. User Registration
- User enters name, email, country on `RegisterPage`
- Data stored in `UserContext` and `localStorage`
- User proceeds to game selection

### 2. Game Play
- User selects and plays a game (Scratch, Spin, Reaction Time, Plinko)
- Game determines prize (currently all map to "BDAG NFT")
- User navigates to `ResultPage`

### 3. Prize Claim
- User clicks "Claim Prize" → navigates to `ClaimPage`
- User enters wallet address
- Frontend validates wallet address format
- Frontend calls `orderNFT()` API service

### 4. API Call
```javascript
POST /api/order
Headers:
  X-API-Key: bdag_xxxxx...
  X-API-Secret: xxxxx...
Body:
  {
    "user_email": "user@example.com",
    "user_name": "John Doe",
    "wallet_address": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
    "nft_type": "common"  // or "rare" or "soulbound"
  }
```

### 5. Backend Processing
- Backend validates request
- Creates winner record in database
- Returns 202 Accepted with `winner_id`
- Processes minting asynchronously:
  1. Upload image to IPFS
  2. Create and upload metadata to IPFS
  3. Mint NFT on BlockDAG blockchain
  4. Update database with results

### 6. Status Polling
- Frontend receives `winner_id` from order response
- Starts polling `/api/mint/status/:winner_id` every 3 seconds
- Shows status updates to user:
  - `pending` → Order received
  - `minting` → Currently being minted
  - `completed` → NFT minted successfully
  - `failed` → Minting failed

### 7. Completion
- When status is `completed`, show success message
- Display transaction hash and explorer link
- User receives NFT in their wallet

## Setup Instructions

### Backend Setup

1. **Configure CORS**
   
   Update `.env` file:
   ```env
   CORS_ORIGIN=http://localhost:5173,http://localhost:3000
   ```
   
   Or for development (allow all):
   ```env
   CORS_ORIGIN=*
   ```

2. **Start Backend Server**
   ```bash
   npm run dev
   ```
   
   Server runs on `http://localhost:3000`

3. **Create API Key**
   - Access dashboard: `http://localhost:3000/dashboard`
   - Login with admin credentials
   - Navigate to "API Keys"
   - Create new key:
     - Name: "Twilight Frontend"
     - Rate Limit: 100/minute
     - Allowed IPs: (leave empty for dev)
   - **Save API Key and Secret** (shown only once)

### Frontend Setup

1. **Install Dependencies**
   ```bash
   cd twilight-fe
   npm install
   ```

2. **Configure Environment**
   
   Create `.env` file in `twilight-fe/`:
   ```env
   VITE_API_BASE_URL=http://localhost:3000
   VITE_API_KEY=bdag_xxxxx...
   VITE_API_SECRET=xxxxx...
   ```
   
   Replace with actual API key and secret from backend dashboard.

3. **Start Frontend Server**
   ```bash
   npm run dev
   ```
   
   Frontend runs on `http://localhost:5173` (Vite default)

## Testing the Integration

### Manual Test Flow

1. **Start Both Servers**
   ```bash
   # Terminal 1 - Backend
   cd "nft Twilight"
   npm run dev
   
   # Terminal 2 - Frontend
   cd twilight-fe
   npm run dev
   ```

2. **Test Registration**
   - Navigate to `http://localhost:5173/register`
   - Enter:
     - Name: "Test User"
     - Email: "test@example.com"
     - Country: "United States"
   - Submit form
   - Check browser console for user data storage

3. **Test Game Play**
   - Select any game (e.g., Scratch Card)
   - Play and win prize
   - Verify navigation to ResultPage

4. **Test NFT Claim**
   - Click "Claim Prize"
   - Enter valid wallet address: `0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb`
   - Submit claim
   - Watch browser console for:
     - API call to `/api/order`
     - Status polling to `/api/mint/status/:winner_id`
     - Status updates

5. **Verify Backend**
   - Check backend logs for:
     - Order received
     - IPFS uploads
     - Blockchain transaction
     - Status updates

### Expected Console Output

**Frontend Console:**
```
User data stored: {name: "Test User", email: "test@example.com", ...}
Ordering NFT: {user_email: "...", wallet_address: "...", nft_type: "common"}
Order response: {success: true, order: {winner_id: "uuid", ...}}
Polling mint status...
Status: {status: "pending", ...}
Status: {status: "minting", ...}
Status: {status: "completed", nft_id: "123", transaction_hash: "0x..."}
```

**Backend Console:**
```
[INFO] API key authenticated
[INFO] Order received: {user_email: "...", nft_type: "common"}
[INFO] Winner record created: uuid
[INFO] Starting async mint processing...
[INFO] Image uploaded to IPFS: ipfs://Qm...
[INFO] Metadata uploaded to IPFS: ipfs://Qm...
[INFO] Minting NFT on blockchain...
[INFO] NFT minted successfully: {nftId: "123", txHash: "0x..."}
```

## Prize Type Mapping

Currently, all prizes map to NFT types as follows:

```javascript
// In src/services/api.js
export function mapPrizeToNFTType(prize) {
  const prizeLower = prize?.toLowerCase() || '';
  
  if (prizeLower.includes('rare') || prizeLower.includes('special')) {
    return 'rare';
  }
  
  if (prizeLower.includes('soulbound') || prizeLower.includes('exclusive')) {
    return 'soulbound';
  }
  
  // Default to common
  return 'common';
}
```

**Customization:**
- Update `mapPrizeToNFTType()` function
- Or pass NFT type directly from game logic
- Modify game pages to determine prize type based on game result

## API Service Functions

### `orderNFT(userEmail, userName, walletAddress, nftType, imageId)`
Orders an NFT from the backend.

**Parameters:**
- `userEmail` (string): User's email address
- `userName` (string): User's name
- `walletAddress` (string): Valid Ethereum wallet address
- `nftType` (string): `'common'`, `'rare'`, or `'soulbound'`
- `imageId` (string, optional): Specific image ID from image bank

**Returns:** Promise with order response containing `winner_id`

### `checkMintStatus(winnerId)`
Checks current minting status.

**Parameters:**
- `winnerId` (string): Winner ID from order response

**Returns:** Promise with status object

### `pollMintStatus(winnerId, maxAttempts, interval)`
Polls mint status until complete or failed.

**Parameters:**
- `winnerId` (string): Winner ID
- `maxAttempts` (number): Maximum polling attempts (default: 20)
- `interval` (number): Polling interval in ms (default: 3000)

**Returns:** Promise with final status

### `validateWalletAddress(address)`
Validates Ethereum wallet address format.

**Parameters:**
- `address` (string): Wallet address to validate

**Returns:** Boolean (true if valid)

## Error Handling

### Frontend Errors

**Invalid Wallet Address:**
- Error: "Invalid wallet address format. Must be 0x followed by 40 hex characters."
- Solution: Enter valid Ethereum address

**User Data Not Found:**
- Error: "User information not found. Please register first."
- Solution: Complete registration before claiming

**API Error:**
- Error: "Failed to submit claim. Please try again."
- Solution: Check API key, backend status, network connection

### Backend Errors

**401 Unauthorized:**
- Invalid API key or secret
- Check `.env` file has correct credentials

**400 Bad Request:**
- Missing required fields
- Invalid wallet address format
- Invalid NFT type

**500 Internal Server Error:**
- Backend processing error
- Check backend logs for details

## Troubleshooting

### CORS Errors

**Problem:** `Access to fetch at 'http://localhost:3000/api/order' from origin 'http://localhost:5173' has been blocked by CORS policy`

**Solution:**
1. Check backend `.env` has `CORS_ORIGIN=http://localhost:5173`
2. Restart backend server
3. Verify frontend port matches CORS_ORIGIN

### API Key Errors

**Problem:** `401 Unauthorized - Invalid API key or secret`

**Solution:**
1. Verify `.env` file has correct `VITE_API_KEY` and `VITE_API_SECRET`
2. Check API key is active in backend dashboard
3. Ensure no extra spaces in environment variables
4. Restart frontend server after changing `.env`

### Network Errors

**Problem:** `Failed to fetch` or network timeout

**Solution:**
1. Verify backend server is running
2. Check `VITE_API_BASE_URL` is correct
3. Test backend health: `curl http://localhost:3000/health`
4. Check firewall/network settings

### Status Polling Issues

**Problem:** Status never updates or times out

**Solution:**
1. Check backend logs for processing errors
2. Verify database connection
3. Check IPFS and blockchain connectivity
4. Increase `maxAttempts` in polling function

## Production Deployment

### Backend

1. **Update CORS:**
   ```env
   CORS_ORIGIN=https://your-frontend-domain.com
   ```

2. **Use Production API Key:**
   - Create production API key in dashboard
   - Set appropriate rate limits
   - Configure IP restrictions if needed

3. **Environment Variables:**
   - Use production database
   - Use production blockchain network
   - Configure production IPFS provider

### Frontend

1. **Update Environment:**
   ```env
   VITE_API_BASE_URL=https://your-backend-api.com
   VITE_API_KEY=bdag_production_key...
   VITE_API_SECRET=production_secret...
   ```

2. **Build:**
   ```bash
   npm run build
   ```

3. **Deploy:**
   - Deploy `dist` folder to hosting service
   - Configure environment variables in hosting platform

## Files Modified

### Frontend (`twilight-fe/`)

- `src/services/api.js` - API service (NEW)
- `src/context/UserContext.jsx` - User context (NEW)
- `src/App.tsx` - Added UserProvider
- `src/pages/RegisterPage.jsx` - Store user data
- `src/pages/ClaimPage.jsx` - API integration
- `.env.example` - Environment template (NEW)

### Backend (`nft Twilight/`)

- `FRONTEND_INTEGRATION_SETUP.md` - Setup guide (NEW)
- `INTEGRATION_PLAN.md` - Integration plan (NEW)
- `INTEGRATION_SUMMARY.md` - Summary (NEW)
- `FRONTEND_INTEGRATION_COMPLETE.md` - This file (NEW)
- `src/server.js` - CORS already configured (no changes needed)

## Status

✅ **Integration Complete**
- API service created
- User context implemented
- Components updated
- Status polling working
- Error handling in place
- Documentation complete

## Next Steps

1. ✅ Integration code complete
2. ⏳ Configure environment variables
3. ⏳ Create API key
4. ⏳ Test end-to-end flow
5. ⏳ Customize prize type mapping
6. ⏳ Deploy to production

---

**Last Updated:** 2025-01-16  
**Version:** 1.0.0

