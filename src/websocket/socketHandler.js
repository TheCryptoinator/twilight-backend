import { Server } from 'socket.io';
import { logger } from '../utils/logger.js';

/**
 * Initialize WebSocket server for real-time minting updates
 */
export function initializeWebSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.CORS_ORIGIN || '*',
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    logger.info('WebSocket client connected', { socketId: socket.id });

    // Join room for specific mint_id
    socket.on('subscribe', (mintId) => {
      socket.join(`mint:${mintId}`);
      logger.info('Client subscribed to mint', { socketId: socket.id, mintId });
    });

    // Leave room
    socket.on('unsubscribe', (mintId) => {
      socket.leave(`mint:${mintId}`);
      logger.info('Client unsubscribed from mint', { socketId: socket.id, mintId });
    });

    socket.on('disconnect', () => {
      logger.info('WebSocket client disconnected', { socketId: socket.id });
    });
  });

  return io;
}

/**
 * Emit event to specific mint room
 */
export function emitToMintRoom(io, mintId, event, data) {
  io.to(`mint:${mintId}`).emit(event, data);
}

/**
 * Emit event to all connected clients
 */
export function emitToAll(io, event, data) {
  io.emit(event, data);
}

