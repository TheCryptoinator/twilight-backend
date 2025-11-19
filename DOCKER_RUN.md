# Running with Docker - Complete Setup

## Overview

This guide shows how to run the entire stack (database, backend, frontend) using Docker Compose.

## Prerequisites

- Docker Desktop installed and running
- Docker Compose v2 (included with Docker Desktop)

## Quick Start

### 1. Start All Services

```bash
docker-compose up -d
```

This will start:
- PostgreSQL database
- Backend API server
- Frontend React app

### 2. Run Database Migrations

```bash
# Wait for backend to be ready (about 30 seconds)
sleep 30

# Run migrations
docker-compose exec backend npm run migrate
```

### 3. Access Services

- **Backend API**: http://localhost:3000
- **Backend Dashboard**: http://localhost:3000/dashboard
- **Frontend**: http://localhost:5173
- **Database**: localhost:5432

## Detailed Setup

### Step 1: Configure Environment Variables

#### Backend `.env`

Create/update `.env` in the backend directory:

```env
# Database (uses Docker service name)
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/nft_minting_db
DB_HOST=postgres
DB_PORT=5432
DB_NAME=nft_minting_db
DB_USER=postgres
DB_PASSWORD=postgres

# Server
PORT=3000
NODE_ENV=production

# CORS
CORS_ORIGIN=http://localhost:5173,http://localhost:3000,http://localhost:80

# Blockchain (required)
PRIVATE_KEY=your_private_key
SMART_CONTRACT_ADDRESS=0xYourContractAddress
BLOCKDAG_AWAKENING_RPC_URL=https://rpc.awakening.bdagscan.com

# Security (required)
JWT_SECRET=your_jwt_secret_min_32_chars
ADMIN_USERNAME=admin
ADMIN_PASSWORD=secure_password

# IPFS (optional)
IPFS_PROJECT_ID=your_infura_project_id
IPFS_SECRET=your_infura_secret
IPFS_GATEWAY_URL=https://ipfs.io/ipfs/
```

#### Frontend `.env`

Create/update `twilight-fe/.env`:

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_API_KEY=bdag_xxxxx...
VITE_API_SECRET=xxxxx...
```

**Note**: You'll need to create an API key in the backend dashboard first.

### Step 2: Build and Start Services

```bash
# Build and start all services
docker-compose up -d --build

# View logs
docker-compose logs -f

# Check status
docker-compose ps
```

### Step 3: Initialize Database

```bash
# Wait for services to be healthy
docker-compose ps

# Run migrations
docker-compose exec backend npm run migrate
```

### Step 4: Create API Key

1. Access dashboard: http://localhost:3000/dashboard
2. Login with admin credentials
3. Navigate to "API Keys"
4. Create new key for "Twilight Frontend"
5. Update `twilight-fe/.env` with the API key and secret
6. Restart frontend:
   ```bash
   docker-compose restart frontend
   ```

## Docker Commands

### Start Services
```bash
docker-compose up -d
```

### Stop Services
```bash
docker-compose down
```

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres
```

### Restart Service
```bash
docker-compose restart backend
docker-compose restart frontend
```

### Rebuild After Code Changes
```bash
# Rebuild and restart
docker-compose up -d --build

# Rebuild specific service
docker-compose build backend
docker-compose up -d backend
```

### Execute Commands in Container
```bash
# Backend shell
docker-compose exec backend sh

# Run migration
docker-compose exec backend npm run migrate

# Frontend shell
docker-compose exec frontend sh
```

### Stop and Remove Everything
```bash
# Stop and remove containers
docker-compose down

# Stop, remove containers, and volumes (clean slate)
docker-compose down -v
```

## Service Details

### PostgreSQL Database
- **Container**: `nft-minting-db`
- **Port**: 5432
- **Database**: `nft_minting_db`
- **User**: `postgres`
- **Password**: `postgres`
- **Volume**: `postgres_data` (persists data)

### Backend API
- **Container**: `twilight-backend`
- **Port**: 3000
- **Health Check**: http://localhost:3000/health
- **Depends on**: PostgreSQL
- **Volumes**: 
  - `./storage` - Image storage
  - `./contracts/artifacts` - Contract artifacts

### Frontend
- **Container**: `twilight-frontend`
- **Port**: 5173 (mapped to 80 in container)
- **Depends on**: Backend
- **Built with**: Nginx serving static files

## Networking

All services are on the `twilight-network` bridge network:
- Services can communicate using service names
- Backend connects to database using `postgres:5432`
- Frontend connects to backend using `http://localhost:3000`

## Environment Variables

### Backend Environment
- Uses `.env` file from project root
- Can override with `environment:` in docker-compose.yml
- Database connection uses Docker service name `postgres`

### Frontend Environment
- Uses `twilight-fe/.env` file
- Vite variables must start with `VITE_`
- API URL should point to `http://localhost:3000`

## Troubleshooting

### Services Won't Start

**Check Docker is running:**
```bash
docker ps
```

**Check logs:**
```bash
docker-compose logs
```

**Check service status:**
```bash
docker-compose ps
```

### Database Connection Issues

**Wait for database to be healthy:**
```bash
docker-compose ps postgres
# Should show "healthy"
```

**Test connection:**
```bash
docker-compose exec postgres psql -U postgres -d nft_minting_db -c "SELECT version();"
```

### Backend Health Check Failing

**Check backend logs:**
```bash
docker-compose logs backend
```

**Check if backend is responding:**
```bash
curl http://localhost:3000/health
```

**Common issues:**
- Database not ready (wait longer)
- Missing environment variables
- Port conflicts

### Frontend Not Loading

**Check frontend logs:**
```bash
docker-compose logs frontend
```

**Rebuild frontend:**
```bash
docker-compose build frontend
docker-compose up -d frontend
```

**Check API URL:**
- Verify `VITE_API_BASE_URL` in `twilight-fe/.env`
- Should be `http://localhost:3000`

### Port Conflicts

If ports are already in use:

**Change ports in docker-compose.yml:**
```yaml
services:
  backend:
    ports:
      - "3001:3000"  # Change host port
  frontend:
    ports:
      - "5174:80"    # Change host port
```

**Or stop conflicting services:**
```bash
# Find what's using the port
lsof -ti:3000
lsof -ti:5173

# Kill the process
kill -9 <PID>
```

## Development vs Production

### Development
- Use `docker-compose up` (not `-d`) to see logs
- Mount volumes for live code changes
- Use nodemon for auto-reload (if configured)

### Production
- Use `docker-compose up -d` (detached)
- Build optimized images
- Use production environment variables
- Set up proper secrets management

## Data Persistence

### Database Data
- Stored in `postgres_data` volume
- Persists across container restarts
- Remove with `docker-compose down -v`

### Image Storage
- Backend `storage/` directory is mounted
- Images persist on host filesystem
- Backed up with repository

## Monitoring

### Check All Services
```bash
docker-compose ps
```

### Resource Usage
```bash
docker stats
```

### Service Health
```bash
# Backend
curl http://localhost:3000/health

# Database
docker-compose exec postgres pg_isready -U postgres
```

## Cleanup

### Stop Everything
```bash
docker-compose down
```

### Remove Volumes (Fresh Start)
```bash
docker-compose down -v
```

### Remove Images
```bash
docker-compose down --rmi all
```

## Next Steps

1. ✅ Services running
2. ✅ Database initialized
3. ⏳ Create API key in dashboard
4. ⏳ Configure frontend `.env`
5. ⏳ Test integration flow

---

**Quick Reference:**
- Start: `docker-compose up -d`
- Logs: `docker-compose logs -f`
- Stop: `docker-compose down`
- Rebuild: `docker-compose up -d --build`

