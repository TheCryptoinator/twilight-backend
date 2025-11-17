/**
 * Test utilities and mocks
 */

// Database mock
export const createDbMock = () => {
  const mockQuery = jest.fn();
  const mockPool = {
    query: mockQuery,
    connect: jest.fn(),
    end: jest.fn(),
    totalCount: 0,
    idleCount: 0,
    waitingCount: 0,
  };

  return { mockPool, mockQuery };
};

// IPFS service mock
export const createIPFSMock = () => {
  const mockIPFS = {
    add: jest.fn(),
    get: jest.fn(),
    pin: jest.fn(),
  };

  const mockIPFSService = {
    uploadImage: jest.fn(),
    uploadMetadata: jest.fn(),
    uploadJSON: jest.fn(),
    getJSON: jest.fn(),
    getIPFSUrl: jest.fn(),
  };

  return { mockIPFS, mockIPFSService };
};

// Blockchain service mock
export const createBlockchainMock = () => {
  const mockContract = {
    mintNFT: jest.fn(),
    totalSupply: jest.fn(),
    ownerOf: jest.fn(),
    tokenURI: jest.fn(),
    getNFTType: jest.fn(),
  };

  const mockProvider = {
    getTransactionReceipt: jest.fn(),
    getBlockNumber: jest.fn(),
  };

  const mockWallet = {
    address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
    sendTransaction: jest.fn(),
  };

  const mockBlockchainService = {
    mintNFT: jest.fn(),
    getTransactionStatus: jest.fn(),
    getNFTType: jest.fn(),
    contract: mockContract,
    provider: mockProvider,
    wallet: mockWallet,
  };

  return { mockContract, mockProvider, mockWallet, mockBlockchainService };
};

// Express request/response mocks
export const createRequestMock = (overrides = {}) => {
  return {
    body: {},
    params: {},
    query: {},
    headers: {},
    ip: '127.0.0.1',
    method: 'GET',
    path: '/',
    ...overrides,
  };
};

export const createResponseMock = () => {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    send: jest.fn().mockReturnThis(),
    sendFile: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis(),
    end: jest.fn().mockReturnThis(),
  };
  return res;
};

// Logger mock
export const createLoggerMock = () => {
  return {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  };
};

// WebSocket mock
export const createWebSocketMock = () => {
  const mockSocket = {
    id: 'test-socket-id',
    join: jest.fn(),
    leave: jest.fn(),
    emit: jest.fn(),
    on: jest.fn(),
  };

  const mockIO = {
    on: jest.fn(),
    emit: jest.fn(),
    to: jest.fn().mockReturnValue({
      emit: jest.fn(),
    }),
  };

  return { mockSocket, mockIO };
};

