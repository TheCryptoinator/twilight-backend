import { Server } from 'socket.io';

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
    console.log(`Client connected: ${socket.id}`);

    // Join room for specific mint_id
    socket.on('subscribe', (mintId) => {
      socket.join(`mint:${mintId}`);
      console.log(`Client ${socket.id} subscribed to mint:${mintId}`);
    });

    // Leave room
    socket.on('unsubscribe', (mintId) => {
      socket.leave(`mint:${mintId}`);
      console.log(`Client ${socket.id} unsubscribed from mint:${mintId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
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

