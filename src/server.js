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

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const server = createServer(app);

// Initialize WebSocket
const io = initializeWebSocket(server);
app.set('io', io);

// Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-hashes'", "https://cdn.jsdelivr.net"],
      scriptSrcAttr: ["'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://rpc.awakening.bdagscan.com"],
    },
  },
}));
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Auth-Token', 'x-auth-token'],
  exposedHeaders: ['X-Auth-Token', 'x-auth-token']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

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
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'NFT Minting Backend'
  });
});

// Favicon handler (prevent 404 errors)
app.get('/favicon.ico', (req, res) => {
  res.status(204).end();
});

// API Routes
app.use('/api', mintRoutes);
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
app.use('/images', express.static(join(__dirname, '../storage/images'), {
  maxAge: '1h'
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

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
const PORT = process.env.PORT || 3000;

server.listen(PORT, async () => {
  console.log(`🚀 NFT Minting Backend server running on port ${PORT}`);
  console.log(`📡 WebSocket server initialized`);
  
  // Test database connection
  try {
    await pool.query('SELECT NOW()');
    console.log('✅ Database connection successful');
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
  }
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('HTTP server closed');
    pool.end(() => {
      console.log('Database pool closed');
      process.exit(0);
    });
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('HTTP server closed');
    pool.end(() => {
      console.log('Database pool closed');
      process.exit(0);
    });
  });
});

export default app;

