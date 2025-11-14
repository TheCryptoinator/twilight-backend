# Quick Start Guide

## Prerequisites Setup

1. **Install PostgreSQL**
   ```bash
   # macOS
   brew install postgresql
   brew services start postgresql
   
   # Linux
   sudo apt-get install postgresql postgresql-contrib
   sudo systemctl start postgresql
   ```

2. **Create Database**
   ```bash
   createdb nft_minting_db
   ```

3. **Install Node.js Dependencies**
   ```bash
   npm install
   ```

## Configuration

1. **Create `.env` file** (copy from `.env.example` if available, or create manually):
   ```env
   PORT=3000
   NODE_ENV=development
   
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=nft_minting_db
   DB_USER=postgres
   DB_PASSWORD=your_password
   
   JWT_SECRET=your_jwt_secret_key_here
   HMAC_SECRET=your_hmac_secret_key_here
   
   BLOCKDAG_RPC_URL=https://rpc.blockdag.io
   BLOCKDAG_CHAIN_ID=12345
   PRIVATE_KEY=your_private_key_here
   SMART_CONTRACT_ADDRESS=0xYourContractAddressHere
   
   CORS_ORIGIN=http://localhost:3000
   ```

2. **Run Database Migrations**
   ```bash
   npm run migrate
   ```

## Start the Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000`

## Test the API

### 1. Health Check
```bash
curl http://localhost:3000/health
```

### 2. Test Mint Request

First, generate an HMAC signature:
```bash
HMAC_SECRET="your_hmac_secret"
PAYLOAD='{"event_id":"test-123","user":{"first_name":"Test","email":"test@example.com","wallet_address":"0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb"},"prize":{"prize_id":"PRZ-001","prize_name":"Test NFT","prize_type":"common","image_url":"https://example.com/nft.png"},"timestamp":"2025-11-12T12:00:00Z"}'
SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "$HMAC_SECRET" | cut -d' ' -f2)
```

Then make the request:
```bash
curl -X POST http://localhost:3000/api/mint \
  -H "Content-Type: application/json" \
  -H "X-Signature: $SIGNATURE" \
  -d "$PAYLOAD"
```

### 3. Check Mint Status
```bash
curl http://localhost:3000/api/mint-status/MINT-1234567890-ABC12345
```

## WebSocket Testing

Use a WebSocket client or the example code in `examples/client-example.js`:

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000');

socket.on('connect', () => {
  console.log('Connected!');
  socket.emit('subscribe', 'MINT-1234567890-ABC12345');
});

socket.on('mintComplete', (data) => {
  console.log('Mint completed:', data);
});
```

## Next Steps

1. Deploy your smart contract to BlockDAG network
2. Update `SMART_CONTRACT_ADDRESS` in `.env`
3. Update the contract ABI in `src/services/blockchain.js` to match your contract
4. Configure metadata storage (IPFS, AWS S3, etc.) in `src/services/metadata.js`
5. Set up production environment variables
6. Deploy to your hosting platform

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running: `pg_isready`
- Check database credentials in `.env`
- Ensure database exists: `psql -l | grep nft_minting_db`

### Blockchain Connection Issues
- Verify BlockDAG RPC URL is accessible
- Check private key format (should start with `0x`)
- Ensure contract address is correct and deployed

### HMAC Signature Issues
- Ensure `HMAC_SECRET` matches between Zuas app and this backend
- Verify signature is generated from the exact JSON payload
- Check that signature is sent in header `X-Signature` or in body

