# Quick Start - Run Integration

## Current Status

✅ **Backend**: Running on `http://localhost:3000`
✅ **Frontend**: Starting on `http://localhost:5173`
✅ **CORS**: Configured for frontend origin
⏳ **API Key**: Needs to be created

## Next Steps

### 1. Create API Key

1. **Access Dashboard:**
   ```
   http://localhost:3000/dashboard
   ```

2. **Login:**
   - Username: `admin` (or check your `.env` for `ADMIN_USERNAME`)
   - Password: `admin123` (or check your `.env` for `ADMIN_PASSWORD`)

3. **Create API Key:**
   - Click "API Keys" in dashboard
   - Click "Create New API Key"
   - Name: "Twilight Frontend"
   - Rate Limit: 100/minute
   - Allowed IPs: (leave empty for dev)
   - **Copy the API Key and Secret**

### 2. Configure Frontend

Create/update `twilight-fe/.env`:

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_API_KEY=bdag_xxxxx...
VITE_API_SECRET=xxxxx...
```

Replace with the actual values from step 1.

### 3. Restart Frontend

```bash
cd twilight-fe
npm run dev
```

Or if already running, restart it.

### 4. Test Integration

1. **Open Frontend:**
   ```
   http://localhost:5173
   ```

2. **Test Flow:**
   - Go to `/register`
   - Enter name, email, country
   - Select a game
   - Play and win
   - Claim prize with wallet address
   - Watch for status updates

## Verify Servers

### Backend Health
```bash
curl http://localhost:3000/health
```

### Frontend
```bash
curl http://localhost:5173
```

## Troubleshooting

### Frontend Not Starting
- Check if port 5173 is available
- Check `twilight-fe/.env` exists
- Check dependencies: `cd twilight-fe && npm install`

### API Key Errors
- Verify `.env` has correct API key and secret
- Check API key is active in dashboard
- Restart frontend after updating `.env`

### CORS Errors
- Backend `.env` should have: `CORS_ORIGIN=http://localhost:5173,http://localhost:3000`
- Restart backend after changing `.env`

## Server Logs

### Backend Logs
```bash
tail -f /tmp/backend.log
```

### Frontend Logs
```bash
tail -f /tmp/frontend.log
```

## Stop Servers

```bash
# Find and kill backend
pkill -f "node.*server.js"

# Find and kill frontend
pkill -f "vite"
```

