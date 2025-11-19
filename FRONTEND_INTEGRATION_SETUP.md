# Frontend Integration Setup Guide

## Overview
This guide explains how to set up the `twilight-fe` frontend to work with the `twilight-backend` API.

## Prerequisites

1. Backend server running on `http://localhost:3000`
2. Frontend repository cloned
3. Node.js and npm installed

## Backend Setup

### 1. Configure CORS

Update your backend `.env` file to allow the frontend origin:

```env
# Allow frontend origin (default Vite dev server runs on port 5173)
CORS_ORIGIN=http://localhost:5173,http://localhost:3000

# Or allow all origins (development only)
CORS_ORIGIN=*
```

### 2. Create API Key for Frontend

1. Start the backend server:
   ```bash
   npm run dev
   ```

2. Access the dashboard: `http://localhost:3000/dashboard`
3. Login with admin credentials
4. Navigate to "API Keys" section
5. Click "Create New API Key"
6. Configure:
   - **Key Name**: "Twilight Frontend"
   - **Rate Limit**: 100 requests/minute (or as needed)
   - **Allowed IPs**: Leave empty for development, or add production IPs
7. **Save the API Key and Secret** - you'll need these for the frontend

## Frontend Setup

### 1. Install Dependencies

```bash
cd twilight-fe
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the `twilight-fe` directory:

```env
# API Configuration
VITE_API_BASE_URL=http://localhost:3000
VITE_API_KEY=bdag_xxxxx...
VITE_API_SECRET=xxxxx...
```

**Important**: Replace `VITE_API_KEY` and `VITE_API_SECRET` with the values from the backend dashboard.

### 3. Start Frontend Development Server

```bash
npm run dev
```

The frontend will typically run on `http://localhost:5173` (Vite default).

## Testing the Integration

### Flow Test

1. **Register**: Go to `http://localhost:5173/register`
   - Enter name, email, country
   - Submit form

2. **Select Game**: Choose any game (Scratch, Spin, Reaction Time, Plinko)

3. **Play Game**: Complete the game to win a prize

4. **Claim Prize**: 
   - Enter wallet address (must be valid Ethereum format: `0x` + 40 hex chars)
   - Submit claim
   - Watch for status updates

### API Test

Check browser console for:
- API calls to `/api/order`
- Status polling to `/api/mint/status/:winner_id`
- Success/error messages

## Prize Type Mapping

Currently, all prizes map to NFT types as follows:
- Default: `common` (high supply)
- Prize contains "rare" or "special": `rare` (limited supply)
- Prize contains "soulbound" or "exclusive": `soulbound` (non-transferable)

You can customize this mapping in `src/services/api.js` in the `mapPrizeToNFTType` function.

## Troubleshooting

### CORS Errors

**Error**: `Access to fetch at 'http://localhost:3000/api/order' from origin 'http://localhost:5173' has been blocked by CORS policy`

**Solution**: 
1. Check backend `.env` has `CORS_ORIGIN=http://localhost:5173`
2. Restart backend server
3. Verify frontend is running on the port specified in CORS_ORIGIN

### API Key Errors

**Error**: `401 Unauthorized - Invalid API key or secret`

**Solution**:
1. Verify `.env` file has correct `VITE_API_KEY` and `VITE_API_SECRET`
2. Check API key is active in backend dashboard
3. Ensure no extra spaces in environment variables

### Wallet Address Validation

**Error**: `Invalid wallet address format`

**Solution**: 
- Wallet address must be exactly: `0x` followed by 40 hexadecimal characters
- Example: `0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb`

### User Data Not Found

**Error**: `User information not found. Please register first.`

**Solution**:
- Make sure you complete the registration form before playing games
- User data is stored in localStorage, so it persists across page refreshes

## Production Deployment

### Backend

1. Set `CORS_ORIGIN` to your production frontend URL:
   ```env
   CORS_ORIGIN=https://your-frontend-domain.com
   ```

2. Use production database and blockchain network

### Frontend

1. Update `.env` with production API URL:
   ```env
   VITE_API_BASE_URL=https://your-backend-api.com
   ```

2. Build for production:
   ```bash
   npm run build
   ```

3. Deploy the `dist` folder to your hosting service

## Files Modified/Created

### Frontend Files
- `src/services/api.js` - API service for backend communication
- `src/context/UserContext.jsx` - User data context/store
- `src/App.tsx` - Added UserProvider wrapper
- `src/pages/RegisterPage.jsx` - Store user data on registration
- `src/pages/ClaimPage.jsx` - Integrated API calls for NFT ordering
- `.env.example` - Environment variable template

### Backend Files
- No changes needed - CORS already configured
- Just need to set `CORS_ORIGIN` environment variable

## Next Steps

1. ✅ API integration complete
2. ✅ User data storage complete
3. ✅ Status polling complete
4. ⏳ Customize prize type mapping based on game logic
5. ⏳ Add error handling UI improvements
6. ⏳ Add loading states and animations
7. ⏳ Test with real BlockDAG network

