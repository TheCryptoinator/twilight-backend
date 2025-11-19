# Starting Backend and Frontend with Docker

## Quick Start

### Option 1: Use the Startup Script

```bash
./start-docker.sh
```

### Option 2: Manual Commands

1. **Start Docker Desktop** (if not running)
   - Open Docker Desktop application
   - Wait for it to fully start

2. **Start all services:**
   ```bash
   docker-compose up -d --build
   ```

3. **Check status:**
   ```bash
   docker-compose ps
   ```

4. **Wait for services to be ready** (about 30 seconds)

5. **Run database migrations:**
   ```bash
   docker-compose exec backend npm run migrate
   ```

## Services

Once started, you'll have:

- **PostgreSQL Database**: Running on port 5432
- **Backend API**: http://localhost:3000
- **Backend Dashboard**: http://localhost:3000/dashboard
- **Frontend**: http://localhost:5173

## Useful Commands

### View Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres
```

### Restart Services
```bash
docker-compose restart
```

### Stop Services
```bash
docker-compose down
```

### Rebuild After Code Changes
```bash
docker-compose up -d --build
```

## Troubleshooting

### Docker Not Running
- Start Docker Desktop
- Wait for it to fully initialize
- Check with: `docker ps`

### Services Not Starting
- Check logs: `docker-compose logs`
- Check status: `docker-compose ps`
- Verify Docker is running: `docker info`

### Port Conflicts
- Stop conflicting services
- Or change ports in `docker-compose.yml`

## Next Steps After Starting

1. ✅ Services running
2. ⏳ Run migrations: `docker-compose exec backend npm run migrate`
3. ⏳ Create API key in dashboard
4. ⏳ Test integration flow

