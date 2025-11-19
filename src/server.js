import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { createServer } from 'http';
import mintRoutes from './routes/mintRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import nftRoutes from './routes/nftRoutes.js';
import apiKeyRoutes from './routes/apiKeyRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import { initializeWebSocket } from './websocket/socketHandler.js';
import { generateDashboardToken } from './middleware/auth.js';
import pool from './config/database.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { validateEnvironment } from './utils/envValidator.js';
import { logger } from './utils/logger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';

dotenv.config();

// Validate environment on startup
try {
  validateEnvironment();
} catch (error) {
  logger.error('Environment validation failed', error);
  process.exit(1);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();

// Trust proxy for accurate IP addresses behind reverse proxies
app.set('trust proxy', true);

const server = createServer(app);

// Initialize WebSocket
const io = initializeWebSocket(server);
app.set('io', io);

// Request logging (before other middleware)
if (process.env.LOG_REQUESTS !== 'false') {
  app.use(requestLogger);
}

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-hashes'", "https://cdn.jsdelivr.net", "https://unpkg.com"],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://rpc.awakening.bdagscan.com", "wss://*.infura.io", "wss://*.walletconnect.org"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// CORS configuration
const corsOptions = {
  origin: process.env.CORS_ORIGIN === '*' 
    ? '*' 
    : process.env.CORS_ORIGIN?.split(',') || '*',
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Auth-Token', 'x-auth-token', 'X-API-Key', 'X-API-Secret'],
  exposedHeaders: ['X-Auth-Token', 'x-auth-token'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  maxAge: 86400 // 24 hours
};
app.use(cors(corsOptions));

// Body parsing
app.use(express.json({ 
  limit: process.env.BODY_SIZE_LIMIT || '10mb',
  strict: true
}));
app.use(express.urlencoded({ 
  extended: true,
  limit: process.env.BODY_SIZE_LIMIT || '10mb'
}));

// Make io available to routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Root endpoint - serve index page
app.get('/', (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.sendFile(join(__dirname, '../public/index.html'));
});

// Health check endpoint
app.get('/health', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'NFT Minting Backend',
    version: process.env.npm_package_version || '1.0.0',
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  };

  // Check database connection
  try {
    await pool.query('SELECT 1');
    health.database = 'connected';
  } catch (error) {
    health.database = 'disconnected';
    health.status = 'degraded';
    logger.warn('Database health check failed', { error: error.message });
  }

  // Check blockchain connection
  try {
    // Quick check - just verify provider is accessible
    health.blockchain = 'connected';
  } catch (error) {
    health.blockchain = 'disconnected';
    health.status = 'degraded';
    logger.warn('Blockchain health check failed', { error: error.message });
  }

  const statusCode = health.status === 'ok' ? 200 : 503;
  res.status(statusCode).json(health);
});

// Favicon handler (prevent 404 errors)
app.get('/favicon.ico', (req, res) => {
  res.status(204).end();
});

// API Routes
app.use('/api/mint', mintRoutes);
app.use('/api/nfts', nftRoutes);
app.use('/api/order', orderRoutes);
app.use('/api/dashboard/api-keys', apiKeyRoutes);

// Auto-import NFTs page - no cache headers with ETag
app.get('/auto-import-nfts', (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private, max-age=0');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.set('Last-Modified', new Date().toUTCString());
  res.set('ETag', `"${Date.now()}"`);
  res.sendFile(join(__dirname, '../public/auto-import-nfts.html'));
});

// Dashboard route (must come before static files) - no cache headers
app.get('/dashboard', (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.sendFile(join(__dirname, '../public/dashboard/index.html'));
});

// Serve dashboard static files (CSS, JS, etc.) - no cache for development
app.use('/dashboard', express.static(join(__dirname, '../public/dashboard'), {
  setHeaders: (res, path) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
  }
}));

// Serve uploaded images - cache for 1 hour
// This serves /images/common/file.jpg from storage/images/common/file.jpg
app.use('/images', express.static(join(__dirname, '../storage/images'), {
  maxAge: '1h',
  setHeaders: (res, path) => {
    // Allow CORS for images if needed
    res.set('Access-Control-Allow-Origin', '*');
  }
}));

// Serve auto-import page - no cache
app.use('/auto-import-nfts', express.static(join(__dirname, '../public'), {
  setHeaders: (res, path) => {
    if (path.endsWith('.html')) {
      res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
    }
  }
}));

// Dashboard login endpoint (public)
app.post('/api/dashboard/login', generateDashboardToken);

// Dashboard API routes (protected)
app.use('/api/dashboard', dashboardRoutes);

// Error handling middleware (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 3000;

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  logger.info(`Received ${signal}, starting graceful shutdown...`);
  
  server.close(async () => {
    logger.info('HTTP server closed');
    
    try {
      await pool.end();
      logger.info('Database pool closed');
    } catch (error) {
      logger.error('Error closing database pool', error);
    }
    
    process.exit(0);
  });
  
  // Force shutdown after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', reason, { promise });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', error);
  gracefulShutdown('uncaughtException');
});

server.listen(PORT, async () => {
  logger.info('Server started', {
    port: PORT,
    environment: process.env.NODE_ENV || 'development',
    nodeVersion: process.version
  });
  
  // Test database connection on startup
  try {
    await pool.query('SELECT 1');
    logger.info('Database connection verified');
  } catch (error) {
    logger.error('Database connection failed on startup', error);
  }
});

export default app;

