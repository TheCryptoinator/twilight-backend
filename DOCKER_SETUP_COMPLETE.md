# Docker Setup Complete ✅

## What's Been Set Up

### Docker Configuration Files Created

1. **docker-compose.yml** - Complete stack configuration
   - PostgreSQL database service
   - Backend API service
   - Frontend React service
   - Networking and volumes

2. **Dockerfile** (Backend) - Node.js backend container
3. **Dockerfile** (Frontend) - Multi-stage build with Nginx
4. **nginx.conf** (Frontend) - Nginx configuration for SPA
5. **.dockerignore** files - Exclude unnecessary files

### Services Configured

- **postgres**: PostgreSQL 15 database
- **backend**: Node.js API server
- **frontend**: React app served by Nginx

## Quick Start

### 1. Start Docker Desktop

Make sure Docker Desktop is running:
- macOS: Open Docker Desktop application
- Wait for Docker to fully start (whale icon in menu bar)

### 2. Start All Services

```bash
cd "nft Twilight"
docker-compose up -d --build
```

This will:
- Build backend and frontend images
- Start PostgreSQL database
- Start backend API
- Start frontend app

### 3. Wait for Services to Be Ready

```bash
# Check status
docker-compose ps

# Watch logs
docker-compose logs -f
```

Wait until all services show as "healthy" or "running".

### 4. Initialize Database

```bash
# Run migrations
docker-compose exec backend npm run migrate
```

### 5. Access Services

- **Backend API**: http://localhost:3000
- **Backend Dashboard**: http://localhost:3000/dashboard
- **Frontend**: http://localhost:5173
- **Database**: localhost:5432

## Environment Setup

### Backend `.env`

Make sure your `.env` file has:

```env
# Database (uses Docker service name 'postgres')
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

# Required: Blockchain and Security
PRIVATE_KEY=your_private_key
SMART_CONTRACT_ADDRESS=0xYourContractAddress
BLOCKDAG_AWAKENING_RPC_URL=https://rpc.awakening.bdagscan.com
JWT_SECRET=your_jwt_secret_min_32_chars
ADMIN_USERNAME=admin
ADMIN_PASSWORD=secure_password
```

### Frontend `.env` (Optional)

Create `twilight-fe/.env` if you want to customize:

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_API_KEY=bdag_xxxxx...
VITE_API_SECRET=xxxxx...
```

**Note**: API key is created in the backend dashboard after services are running.

## Common Commands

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
docker-compose up -d --build
```

### Execute Commands
```bash
# Run migration
docker-compose exec backend npm run migrate

# Backend shell
docker-compose exec backend sh

# Database shell
docker-compose exec postgres psql -U postgres -d nft_minting_db
```

## Service Details

### PostgreSQL
- **Container**: `nft-minting-db`
- **Port**: 5432
- **Database**: `nft_minting_db`
- **User/Password**: `postgres/postgres`
- **Volume**: Persists data across restarts

### Backend
- **Container**: `twilight-backend`
- **Port**: 3000
- **Health**: http://localhost:3000/health
- **Depends on**: PostgreSQL
- **Volumes**: 
  - `./storage` - Image storage
  - `./contracts/artifacts` - Contract artifacts

### Frontend
- **Container**: `twilight-frontend`
- **Port**: 5173 (host) → 80 (container)
- **Built with**: Nginx serving static files
- **Depends on**: Backend

## Network

All services communicate on `twilight-network`:
- Backend → Database: `postgres:5432`
- Frontend → Backend: `http://localhost:3000` (from browser)

## Troubleshooting

### Docker Not Running

**Error**: `Cannot connect to the Docker daemon`

**Solution**: 
1. Start Docker Desktop
2. Wait for it to fully initialize
3. Check with: `docker ps`

### Port Conflicts

**Error**: `port is already allocated`

**Solution**:
- Stop conflicting services
- Or change ports in `docker-compose.yml`

### Services Not Starting

**Check logs**:
```bash
docker-compose logs
```

**Check status**:
```bash
docker-compose ps
```

### Database Connection Issues

**Wait for database**:
```bash
docker-compose ps postgres
# Should show "healthy"
```

**Test connection**:
```bash
docker-compose exec postgres psql -U postgres -d nft_minting_db -c "SELECT 1;"
```

### Frontend Build Issues

**Rebuild frontend**:
```bash
docker-compose build frontend
docker-compose up -d frontend
```

## Next Steps After Starting

1. ✅ Services running
2. ✅ Database initialized
3. ⏳ Create API key in dashboard (http://localhost:3000/dashboard)
4. ⏳ Update frontend `.env` with API key (optional)
5. ⏳ Test integration flow

## Data Persistence

- **Database**: Data persists in `postgres_data` volume
- **Images**: Stored in `./storage` directory (mounted volume)
- **Remove all data**: `docker-compose down -v`

## Production Notes

For production:
- Use environment-specific `.env` files
- Set up proper secrets management
- Use production database credentials
- Configure production CORS origins
- Set up SSL/TLS certificates
- Use production blockchain network

---

**Status**: Docker configuration complete, ready to run
**Command**: `docker-compose up -d --build`

