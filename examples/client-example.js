/**
 * Example client code for integrating with NFT Minting Backend
 * This demonstrates how to call the API and connect to WebSocket
 */

import crypto from 'crypto';
import { io } from 'socket.io-client';

const API_BASE_URL = 'http://localhost:3000';
const HMAC_SECRET = process.env.HMAC_SECRET || 'your_hmac_secret';

/**
 * Generate HMAC signature for API request
 */
function generateSignature(payload) {
  const payloadString = JSON.stringify(payload);
  return crypto
    .createHmac('sha256', HMAC_SECRET)
    .update(payloadString)
    .digest('hex');
}

/**
 * Example: Mint NFT request
 */
async function mintNFT() {
  const payload = {
    event_id: '550e8400-e29b-41d4-a716-446655440000',
    user: {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@example.com',
      wallet_address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb'
    },
    prize: {
      prize_id: 'PRZ-001',
      prize_name: 'Golden NFT',
      prize_type: 'rare',
      image_url: 'https://cdn.blockdag.io/nfts/golden-nft.png'
    },
    timestamp: new Date().toISOString()
  };

  // Generate signature
  const signature = generateSignature(payload);
  payload.signature = signature;

  try {
    const response = await fetch(`${API_BASE_URL}/api/mint`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Signature': signature
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    console.log('Mint request response:', result);
    return result.mint_id;
  } catch (error) {
    console.error('Mint request failed:', error);
    throw error;
  }
}

/**
 * Example: Check mint status
 */
async function checkMintStatus(mintId) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/mint-status/${mintId}`);
    const result = await response.json();
    console.log('Mint status:', result);
    return result;
  } catch (error) {
    console.error('Status check failed:', error);
    throw error;
  }
}

/**
 * Example: WebSocket connection for real-time updates
 */
function connectWebSocket(mintId) {
  const socket = io(API_BASE_URL);

  socket.on('connect', () => {
    console.log('Connected to WebSocket server');
    
    // Subscribe to specific mint updates
    socket.emit('subscribe', mintId);
  });

  socket.on('mintStarted', (data) => {
    console.log('Mint started:', data);
  });

  socket.on('mintProgress', (data) => {
    console.log('Mint progress:', data);
  });

  socket.on('mintComplete', (data) => {
    console.log('Mint completed:', data);
    socket.disconnect();
  });

  socket.on('mintFailed', (data) => {
    console.error('Mint failed:', data);
    socket.disconnect();
  });

  socket.on('disconnect', () => {
    console.log('Disconnected from WebSocket server');
  });

  return socket;
}

/**
 * Complete example workflow
 */
async function exampleWorkflow() {
  try {
    // 1. Request NFT mint
    console.log('Step 1: Requesting NFT mint...');
    const mintId = await mintNFT();
    
    // 2. Connect to WebSocket for updates
    console.log('Step 2: Connecting to WebSocket...');
    const socket = connectWebSocket(mintId);
    
    // 3. Poll for status (alternative to WebSocket)
    console.log('Step 3: Polling for status...');
    const checkInterval = setInterval(async () => {
      const status = await checkMintStatus(mintId);
      
      if (status.status === 'completed' || status.status === 'failed') {
        clearInterval(checkInterval);
        socket.disconnect();
        console.log('Final status:', status);
      }
    }, 5000); // Check every 5 seconds
    
  } catch (error) {
    console.error('Workflow error:', error);
  }
}

// Run example
// exampleWorkflow();

export { mintNFT, checkMintStatus, connectWebSocket };

