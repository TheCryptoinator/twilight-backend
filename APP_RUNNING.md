# 🚀 App is Running!

## ✅ Server Status

**Status**: ✅ **RUNNING**  
**URL**: http://localhost:3000  
**Port**: 3000

## 📱 Available Pages

### 1. Home Page
- **URL**: http://localhost:3000/
- **Description**: Landing page with links to all features
- **Status**: ✅ Accessible

### 2. Dashboard
- **URL**: http://localhost:3000/dashboard
- **Description**: Admin dashboard for minting NFTs and managing winners
- **Login**: 
  - Username: `admin`
  - Password: `admin123`
- **Status**: ✅ Accessible

### 3. Auto-Import NFTs
- **URL**: http://localhost:3000/auto-import-nfts
- **Description**: Auto-import NFTs to MetaMask wallet
- **Status**: ✅ Accessible

## 🔌 API Endpoints

### Health Check
```bash
GET http://localhost:3000/health
```
Returns server status

### Get NFTs by Address
```bash
GET http://localhost:3000/api/nfts/:address
```
Example:
```bash
curl http://localhost:3000/api/nfts/0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea
```

### Mint NFT (via API)
```bash
POST http://localhost:3000/api/mint
```
Requires authentication and signature

### Dashboard API
```bash
POST http://localhost:3000/api/dashboard/login
POST http://localhost:3000/api/dashboard/stats
GET http://localhost:3000/api/dashboard/images
POST http://localhost:3000/api/dashboard/mint
```

## 📊 Current Status

- **Contract**: `0x9D50BC97B07Ed44154E6697f35a649A20DE823aC`
- **Network**: BlockDAG Awakening Testnet
- **NFTs Minted**: 3 (1 Soulbound, 1 Rare, 1 Common)
- **Database**: Connected
- **WebSocket**: Initialized

## 🎯 Quick Start

1. **Open Dashboard**:
   - Go to: http://localhost:3000/dashboard
   - Login: `admin` / `admin123`
   - Start minting NFTs!

2. **Auto-Import NFTs**:
   - Go to: http://localhost:3000/auto-import-nfts
   - Enter your wallet address
   - Click "Fetch My NFTs"
   - Click "Import All to MetaMask"

3. **View NFTs**:
   - Connect MetaMask to BlockDAG Awakening Testnet
   - NFTs should automatically appear!

## 🔧 Server Management

### Start Server
```bash
npm start
```

### Development Mode (with auto-reload)
```bash
npm run dev
```

### Stop Server
Press `Ctrl + C` in the terminal, or:
```bash
pkill -f "node src/server.js"
```

## 📝 Logs

Server logs will show:
- ✅ Server startup
- ✅ Database connection status
- ✅ WebSocket initialization
- ✅ API requests
- ✅ NFT minting operations

## 🎉 Everything is Ready!

The app is fully running and ready to use. All endpoints are accessible and the contract is deployed with auto-detection support!

