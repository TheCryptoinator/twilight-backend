import crypto from 'crypto';
import { ethers } from 'ethers';

/**
 * Verify HMAC signature from Zuas Prize Draw App
 */
export function verifyHMAC(req, res, next) {
  const signature = req.headers['x-signature'] || req.body.signature;
  const hmacSecret = process.env.HMAC_SECRET;

  if (!signature || !hmacSecret) {
    return res.status(401).json({ 
      error: 'Missing signature or HMAC secret not configured' 
    });
  }

  // Create HMAC hash from request body
  const payload = JSON.stringify(req.body);
  const expectedSignature = crypto
    .createHmac('sha256', hmacSecret)
    .update(payload)
    .digest('hex');

  // Compare signatures (constant-time comparison)
  const isValid = crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );

  if (!isValid) {
    return res.status(401).json({ error: 'Invalid signature' });
  }

  next();
}

/**
 * Validate wallet address format and checksum
 */
export function validateWalletAddress(address) {
  if (!address || typeof address !== 'string') {
    return false;
  }

  // Basic Ethereum address format validation
  const addressRegex = /^0x[a-fA-F0-9]{40}$/;
  if (!addressRegex.test(address)) {
    return false;
  }

  // Verify checksum (if address has mixed case)
  try {
    return ethers.isAddress(address);
  } catch (error) {
    return false;
  }
}

/**
 * Middleware to validate wallet address in request
 */
export function validateWallet(req, res, next) {
  const walletAddress = req.body?.user?.wallet_address;

  if (!walletAddress) {
    return res.status(400).json({ 
      error: 'Wallet address is required' 
    });
  }

  if (!validateWalletAddress(walletAddress)) {
    return res.status(400).json({ 
      error: 'Invalid wallet address format' 
    });
  }

  next();
}

