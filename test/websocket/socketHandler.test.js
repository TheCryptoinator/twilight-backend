import { jest } from '@jest/globals';
import { initializeWebSocket, emitToMintRoom, emitToAll } from '../../src/websocket/socketHandler.js';
import { createServer } from 'http';
import { createWebSocketMock } from '../utils/mocks.js';

jest.mock('socket.io');
jest.mock('../../src/utils/logger.js', () => ({
  logger: {
    info: jest.fn(),
  },
}));

describe('WebSocket Handler', () => {
  let server;
  let mockIO;

  beforeEach(() => {
    server = createServer();
    const { Server } = require('socket.io');
    mockIO = {
      on: jest.fn(),
      emit: jest.fn(),
      to: jest.fn().mockReturnValue({
        emit: jest.fn(),
      }),
    };
    Server.mockReturnValue(mockIO);
  });

  describe('initializeWebSocket', () => {
    it('should initialize WebSocket server', () => {
      const io = initializeWebSocket(server);

      expect(io).toBeDefined();
      expect(mockIO.on).toHaveBeenCalledWith('connection', expect.any(Function));
    });

    it('should handle client connection', () => {
      const io = initializeWebSocket(server);
      const connectionHandler = mockIO.on.mock.calls.find(
        call => call[0] === 'connection'
      )?.[1];

      const mockSocket = {
        id: 'test-socket',
        join: jest.fn(),
        leave: jest.fn(),
        on: jest.fn(),
      };

      if (connectionHandler) {
        connectionHandler(mockSocket);
        expect(mockSocket.on).toHaveBeenCalled();
      }
    });

    it('should handle subscribe event', () => {
      const io = initializeWebSocket(server);
      const connectionHandler = mockIO.on.mock.calls.find(
        call => call[0] === 'connection'
      )?.[1];

      const mockSocket = {
        id: 'test-socket',
        join: jest.fn(),
        leave: jest.fn(),
        on: jest.fn((event, handler) => {
          if (event === 'subscribe') {
            handler('mint-123');
          }
        }),
      };

      if (connectionHandler) {
        connectionHandler(mockSocket);
        expect(mockSocket.join).toHaveBeenCalledWith('mint:mint-123');
      }
    });
  });

  describe('emitToMintRoom', () => {
    it('should emit event to specific mint room', () => {
      const mockRoomIO = {
        emit: jest.fn(),
      };
      mockIO.to.mockReturnValue(mockRoomIO);

      emitToMintRoom(mockIO, 'mint-123', 'mint_completed', { data: 'test' });

      expect(mockIO.to).toHaveBeenCalledWith('mint:mint-123');
      expect(mockRoomIO.emit).toHaveBeenCalledWith('mint_completed', { data: 'test' });
    });
  });

  describe('emitToAll', () => {
    it('should emit event to all clients', () => {
      emitToAll(mockIO, 'test_event', { data: 'test' });

      expect(mockIO.emit).toHaveBeenCalledWith('test_event', { data: 'test' });
    });
  });
});

