import pg from 'pg';
import dotenv from 'dotenv';
import { logger } from '../utils/logger.js';

dotenv.config();

const { Pool } = pg;

// Production-ready connection pool configuration
// Disable SSL for local Docker PostgreSQL connections
const isLocalDocker = process.env.DATABASE_URL && (
  process.env.DATABASE_URL.includes('localhost') || 
  process.env.DATABASE_URL.includes('postgres:') || 
  process.env.DATABASE_URL.includes('@postgres')
);

const poolConfig = process.env.DATABASE_URL 
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: (process.env.NODE_ENV === 'production' && !isLocalDocker) ? { rejectUnauthorized: false } : false
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'nft_minting_db',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
    };

const pool = new Pool({
  ...poolConfig,
  // Explicitly disable SSL for local Docker connections
  ssl: isLocalDocker ? false : poolConfig.ssl,
  max: parseInt(process.env.DB_POOL_MAX || '20'), // Maximum number of clients
  min: parseInt(process.env.DB_POOL_MIN || '5'),  // Minimum number of clients
  idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT || '30000'), // Close idle clients after 30s
  connectionTimeoutMillis: parseInt(process.env.DB_POOL_CONNECTION_TIMEOUT || '2000'), // Return error after 2s if connection cannot be established
});

// Test database connection
pool.on('connect', (client) => {
  logger.info('Database client connected', {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount
  });
});

pool.on('error', (err) => {
  logger.error('Unexpected database error on idle client', err, {
    code: err.code,
    severity: err.severity
  });
  
  // In production, don't exit immediately - let the app handle reconnection
  if (process.env.NODE_ENV === 'production') {
    logger.warn('Database error in production - continuing operation');
  } else {
    process.exit(-1);
  }
});

export default pool;

