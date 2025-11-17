# 🚀 Production Deployment Guide

## 📋 Pre-Deployment Checklist

### 1. Environment Variables
- [ ] Copy `.env.example` to `.env`
- [ ] Set `NODE_ENV=production`
- [ ] Configure all required variables (see `.env.example`)
- [ ] Change default dashboard password
- [ ] Set strong `JWT_SECRET` (min 32 characters)
- [ ] Configure `CORS_ORIGIN` (not `*`)
- [ ] Set up IPFS credentials (Pinata or Infura)
- [ ] Configure database connection string
- [ ] Set blockchain RPC URL and contract address

### 2. Security
- [ ] Review and update `helmet` CSP policies
- [ ] Configure rate limiting appropriately
- [ ] Set up API key IP restrictions
- [ ] Enable HTTPS/TLS
- [ ] Review firewall rules
- [ ] Set up monitoring and alerts

### 3. Database
- [ ] Run database migrations
- [ ] Set up database backups
- [ ] Configure connection pooling
- [ ] Test database connection

### 4. Testing
- [ ] Test all API endpoints
- [ ] Test NFT minting flow
- [ ] Test API key authentication
- [ ] Test error handling
- [ ] Load testing (if applicable)

## 🐳 Docker Deployment

### Dockerfile
```dockerfile
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application files
COPY . .

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Change ownership
RUN chown -R nodejs:nodejs /app

USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
CMD ["node", "src/server.js"]
```

### docker-compose.yml
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${DATABASE_URL}
      - PRIVATE_KEY=${PRIVATE_KEY}
      - SMART_CONTRACT_ADDRESS=${SMART_CONTRACT_ADDRESS}
      # Add other env vars
    env_file:
      - .env
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    volumes:
      - ./storage:/app/storage
    networks:
      - app-network

  # Optional: Add PostgreSQL if not using external DB
  # postgres:
  #   image: postgres:15-alpine
  #   environment:
  #     POSTGRES_DB: nft_minting_db
  #     POSTGRES_USER: postgres
  #     POSTGRES_PASSWORD: ${DB_PASSWORD}
  #   volumes:
  #     - postgres-data:/var/lib/postgresql/data
  #   networks:
  #     - app-network

networks:
  app-network:
    driver: bridge

# volumes:
#   postgres-data:
```

### Build and Run
```bash
# Build image
docker build -t nft-minting-backend .

# Run with docker-compose
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

## 🔄 PM2 Deployment

### Installation
```bash
npm install -g pm2
```

### Ecosystem File (ecosystem.config.js)
```javascript
module.exports = {
  apps: [{
    name: 'nft-minting-backend',
    script: 'src/server.js',
    instances: 'max', // Use all CPU cores
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    merge_logs: true,
    autorestart: true,
    max_memory_restart: '1G',
    watch: false,
    ignore_watch: ['node_modules', 'logs', 'storage'],
    env_production: {
      NODE_ENV: 'production'
    }
  }]
};
```

### PM2 Commands
```bash
# Start application
pm2 start ecosystem.config.js --env production

# View status
pm2 status

# View logs
pm2 logs

# Restart
pm2 restart nft-minting-backend

# Stop
pm2 stop nft-minting-backend

# Delete
pm2 delete nft-minting-backend

# Save PM2 configuration
pm2 save

# Setup PM2 to start on system boot
pm2 startup
pm2 save
```

## 🌐 Nginx Reverse Proxy

### Nginx Configuration
```nginx
upstream nft_backend {
    least_conn;
    server localhost:3000;
    # Add more instances for load balancing
    # server localhost:3001;
}

server {
    listen 80;
    server_name your-domain.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Logging
    access_log /var/log/nginx/nft-backend-access.log;
    error_log /var/log/nginx/nft-backend-error.log;

    # Client body size
    client_max_body_size 10M;

    location / {
        proxy_pass http://nft_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # WebSocket support
    location /socket.io {
        proxy_pass http://nft_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

## 📊 Monitoring

### Health Checks
```bash
# Basic health check
curl http://localhost:3000/health

# Expected response:
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "service": "NFT Minting Backend",
  "version": "1.0.0",
  "uptime": 3600,
  "environment": "production",
  "database": "connected",
  "blockchain": "connected"
}
```

### Logging
- Logs are structured (JSON format in production)
- Log levels: `error`, `warn`, `info`, `debug`
- Set `LOG_LEVEL=info` for production
- Set `LOG_FORMAT=json` for structured logging

### Metrics to Monitor
- Request rate and response times
- Error rates
- Database connection pool status
- Blockchain transaction success rate
- IPFS upload success rate
- API key usage
- Memory and CPU usage

## 🔒 Security Best Practices

1. **Environment Variables**
   - Never commit `.env` to git
   - Use secret management (AWS Secrets Manager, HashiCorp Vault)
   - Rotate secrets regularly

2. **API Keys**
   - Use IP restrictions when possible
   - Monitor usage for anomalies
   - Rotate keys periodically
   - Set appropriate rate limits

3. **Database**
   - Use connection pooling
   - Enable SSL/TLS
   - Regular backups
   - Limit database user permissions

4. **Network**
   - Use HTTPS/TLS
   - Configure firewall rules
   - Use VPN for database access
   - Implement DDoS protection

5. **Application**
   - Keep dependencies updated
   - Regular security audits
   - Enable rate limiting
   - Validate all inputs

## 🚨 Troubleshooting

### Database Connection Issues
```bash
# Check database connectivity
psql $DATABASE_URL -c "SELECT 1"

# Check connection pool
# View logs for pool statistics
```

### High Memory Usage
- Reduce `DB_POOL_MAX` if needed
- Check for memory leaks
- Consider increasing instance memory

### Slow Response Times
- Check database query performance
- Review IPFS upload times
- Monitor blockchain transaction times
- Check rate limiting settings

### Transaction Failures
- Verify wallet has sufficient funds
- Check gas limits
- Verify contract address
- Check RPC endpoint availability

## 📈 Scaling

### Horizontal Scaling
- Run multiple instances behind load balancer
- Use PM2 cluster mode or Docker Swarm
- Ensure database can handle connections
- Use Redis for session storage (if needed)

### Vertical Scaling
- Increase instance size
- Optimize database queries
- Increase connection pool size
- Add caching layer

## ✅ Post-Deployment

1. **Verify Health**
   ```bash
   curl https://your-domain.com/health
   ```

2. **Test API**
   ```bash
   curl -X POST https://your-domain.com/api/order \
     -H "X-API-Key: your-key" \
     -H "X-API-Secret: your-secret" \
     -H "Content-Type: application/json" \
     -d '{"user_email":"test@test.com","wallet_address":"0x...","nft_type":"common"}'
   ```

3. **Monitor Logs**
   ```bash
   # PM2
   pm2 logs
   
   # Docker
   docker-compose logs -f
   ```

4. **Set Up Alerts**
   - Health check failures
   - High error rates
   - Database connection issues
   - High memory/CPU usage

## 📝 Maintenance

### Regular Tasks
- Review logs weekly
- Update dependencies monthly
- Rotate API keys quarterly
- Review security settings quarterly
- Test disaster recovery procedures

### Backup Strategy
- Database: Daily automated backups
- Configuration: Version controlled
- Environment variables: Securely stored
- Images: IPFS (decentralized backup)

---

**Ready for Production!** 🎉

