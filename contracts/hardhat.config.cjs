require("@nomicfoundation/hardhat-toolbox");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    hardhat: {
      chainId: 1337
    },
    blockdag: {
      url: process.env.BLOCKDAG_RPC_URL || "https://rpc.blockdag.io",
      chainId: parseInt(process.env.BLOCKDAG_CHAIN_ID || "12345"),
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
    },
    blockdagTestnet: {
      url: process.env.BLOCKDAG_TESTNET_RPC_URL || "https://testnet-rpc.blockdag.io",
      chainId: parseInt(process.env.BLOCKDAG_TESTNET_CHAIN_ID || "54321"),
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
    },
    blockdagAwakening: {
      url: process.env.BLOCKDAG_AWAKENING_RPC_URL || "https://rpc.awakening.bdagscan.com",
      chainId: parseInt(process.env.BLOCKDAG_AWAKENING_CHAIN_ID || "1043"),
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
    }
  },
  paths: {
    sources: "./",
    tests: "../test",
    cache: "./cache",
    artifacts: "./artifacts"
  }
};

