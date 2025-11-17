/**
 * Environment variable validation for production
 */
import { logger } from './logger.js';

const requiredEnvVars = {
  production: [
    'PRIVATE_KEY',
    'SMART_CONTRACT_ADDRESS',
    'JWT_SECRET'
  ],
  development: []
};

const optionalEnvVars = {
  production: [
    'IPFS_PROJECT_ID',
    'IPFS_SECRET',
    'PINATA_API_KEY',
    'PINATA_SECRET_KEY'
  ]
};

export function validateEnvironment() {
  const env = process.env.NODE_ENV || 'development';
  const required = requiredEnvVars[env] || requiredEnvVars.development;
  const missing = [];
  const warnings = [];

  // Check required variables
  for (const varName of required) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }

  // Database validation - either DATABASE_URL or DB_HOST/DB_NAME
  const hasDatabaseUrl = !!process.env.DATABASE_URL;
  const hasDbConfig = !!(process.env.DB_HOST || process.env.DB_NAME);
  
  if (!hasDatabaseUrl && !hasDbConfig) {
    missing.push('DATABASE_URL or DB_HOST/DB_NAME');
  }

  // Check optional but recommended for production
  if (env === 'production') {
    for (const varName of optionalEnvVars.production) {
      if (!process.env[varName]) {
        warnings.push(varName);
      }
    }

    // Security checks
    if (process.env.DASHBOARD_PASSWORD === 'admin123') {
      warnings.push('DASHBOARD_PASSWORD should be changed from default');
    }

    if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
      warnings.push('JWT_SECRET should be at least 32 characters');
    }

    if (process.env.CORS_ORIGIN === '*') {
      warnings.push('CORS_ORIGIN should be specific in production');
    }
  }

  if (missing.length > 0) {
    logger.error('Missing required environment variables', null, { missing });
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (warnings.length > 0) {
    logger.warn('Environment variable warnings', { warnings });
  }

  logger.info('Environment validation passed', { 
    env,
    requiredCount: required.length,
    warningsCount: warnings.length 
  });

  return { missing, warnings };
}

