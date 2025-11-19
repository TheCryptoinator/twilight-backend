# Frontend Integration Plan

## Overview
Integrating `twilight-fe` React frontend with `twilight-backend` NFT minting API.

## Current Frontend Flow
1. **RegisterPage** - User enters name, email, country
2. **GameSelectionPage** - User selects a game
3. **Game Pages** - User plays (Scratch, Spin, Reaction Time, Plinko)
4. **ResultPage** - Shows prize won
5. **ClaimPage** - User enters wallet address to claim NFT

## Integration Points

### 1. User Data Storage
- Store user email/name from RegisterPage
- Use localStorage or React Context
- Pass to ClaimPage for API call

### 2. Prize Type Mapping
Currently all prizes are "BDAG NFT". Need to map to:
- `common` - Common NFT (high supply)
- `rare` - Rare NFT (limited supply)
- `soulbound` - Soulbound NFT (non-transferable, one per address)

**Proposed Mapping:**
- Default: `common`
- Special wins: `rare`
- First-time winners: `soulbound` (if they don't have one)

### 3. API Integration
- Create API service utility
- Call `/api/order` endpoint with API key
- Handle async minting (202 response)
- Poll `/api/mint/status/:winner_id` for completion
- Show status updates to user

### 4. Backend Configuration
- Update CORS to allow frontend origin
- Create API key for frontend
- Configure environment variables

## Implementation Steps

1. ✅ Create API service in frontend
2. ✅ Update ClaimPage to use API
3. ✅ Store user data (email/name) from RegisterPage
4. ✅ Map prize types (common/rare/soulbound)
5. ✅ Configure CORS in backend
6. ✅ Add environment variables
7. ✅ Add status polling/updates
8. ✅ Test end-to-end

