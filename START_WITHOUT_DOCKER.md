# Starting Services Without Docker

If Docker Desktop is not working, you can run the services directly on your machine.

## Option 1: Run Services Locally (No Docker)

### Prerequisites
- Node.js installed
- PostgreSQL installed (or use Docker just for database)

### Step 1: Start Database (Docker or Local)

**Option A: Just Database in Docker**
```bash
# Start only PostgreSQL
docker-compose up -d postgres
```

**Option B: Local PostgreSQL**
- Install PostgreSQL
- Create database: `createdb nft_minting_db`
- Update `.env` with local connection

### Step 2: Start Backend

```bash
# In backend directory
npm install
npm run migrate
npm run dev
```

Backend will run on: http://localhost:3000

### Step 3: Start Frontend

```bash
# In new terminal, go to frontend directory
cd ../twilight-fe
npm install
npm run dev
```

Frontend will run on: http://localhost:5173

## Option 2: Fix Docker Desktop

### Check Docker Desktop Status

1. **Open Docker Desktop manually:**
   - Applications → Docker
   - Or Spotlight: Cmd+Space, type "Docker"

2. **Check if it's starting:**
   - Look for Docker icon in menu bar
   - Wait for it to show "Docker Desktop is running"

3. **Troubleshooting:**
   ```bash
   # Check Docker status
   docker info
   
   # Restart Docker Desktop
   # Quit Docker Desktop, then reopen it
   ```

### Common Issues

**Issue: Docker Desktop won't start**
- Check system requirements
- Restart your Mac
- Reinstall Docker Desktop

**Issue: Docker daemon not running**
- Open Docker Desktop
- Wait for full initialization
- Check menu bar icon

**Issue: Permission errors**
- Docker Desktop needs admin permissions
- Check System Preferences → Security

## Quick Start Script (No Docker)

Create a script to start everything locally:

```bash
#!/bin/bash
# start-local.sh

# Terminal 1: Database (if using Docker for DB only)
docker-compose up -d postgres

# Terminal 2: Backend
cd "nft Twilight"
npm run dev &

# Terminal 3: Frontend  
cd twilight-fe
npm run dev
```

## Recommended: Hybrid Approach

1. **Database in Docker** (easiest):
   ```bash
   docker-compose up -d postgres
   ```

2. **Backend locally** (for development):
   ```bash
   npm run dev
   ```

3. **Frontend locally** (for development):
   ```bash
   cd twilight-fe
   npm run dev
   ```

This gives you:
- ✅ Easy database setup
- ✅ Fast development with hot reload
- ✅ No need for full Docker setup

