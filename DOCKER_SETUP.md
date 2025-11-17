# Docker Database Setup

## Quick Start

1. **Start Docker Desktop** (if not already running)
   - On macOS: Open Docker Desktop application
   - Wait for Docker to fully start (whale icon in menu bar)

2. **Start the database:**
   ```bash
   docker-compose up -d
   ```

3. **Check status:**
   ```bash
   docker-compose ps
   ```

4. **Run migrations:**
   ```bash
   npm run migrate
   ```

5. **Start the server:**
   ```bash
   npm start
   ```

## Docker Commands

### Start database
```bash
docker-compose up -d
```

### Stop database
```bash
docker-compose down
```

### View logs
```bash
docker-compose logs -f postgres
```

### Stop and remove volumes (clean slate)
```bash
docker-compose down -v
```

### Check database connection
```bash
docker-compose exec postgres psql -U postgres -d nft_minting_db -c "SELECT version();"
```

## Database Configuration

The docker-compose.yml sets up:
- **Database**: `nft_minting_db`
- **User**: `postgres`
- **Password**: `postgres`
- **Port**: `5432`

Update your `.env` file if needed:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=nft_minting_db
DB_USER=postgres
DB_PASSWORD=postgres
```

Or use DATABASE_URL:
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/nft_minting_db
```

## Troubleshooting

### Docker daemon not running
- Start Docker Desktop
- Wait for it to fully initialize
- Check with: `docker ps`

### Port already in use
- Check if PostgreSQL is already running: `lsof -ti:5432`
- Stop existing PostgreSQL or change port in docker-compose.yml

### Database connection refused
- Wait a few seconds after `docker-compose up -d`
- Check logs: `docker-compose logs postgres`
- Verify health: `docker-compose ps`

