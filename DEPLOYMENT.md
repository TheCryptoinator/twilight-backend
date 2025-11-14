# Smart Contract Deployment Guide

Complete guide for deploying the NFTBank smart contract to BlockDAG network.

## Prerequisites

1. **Node.js and npm** installed
2. **BlockDAG wallet** with sufficient funds for deployment
3. **BlockDAG RPC URL** (mainnet or testnet)
4. **Private key** of the deployment wallet

## Setup

### 1. Install Dependencies

```bash
npm install
```

This installs:
- Hardhat (development framework)
- OpenZeppelin Contracts (ERC-721 implementation)
- Ethers.js (blockchain interaction)

### 2. Configure Environment

Create or update your `.env` file:

```env
# BlockDAG Network Configuration
BLOCKDAG_RPC_URL=https://rpc.blockdag.io
BLOCKDAG_CHAIN_ID=12345

# Testnet (if available)
BLOCKDAG_TESTNET_RPC_URL=https://testnet-rpc.blockdag.io
BLOCKDAG_TESTNET_CHAIN_ID=54321

# Deployment Wallet
PRIVATE_KEY=0xYourPrivateKeyHere

# Block Explorer (optional, for verification)
BLOCK_EXPLORER_API_KEY=your_api_key_here
```

⚠️ **Security Warning**: Never commit your `.env` file or private keys to version control!

### 3. Compile Contract

```bash
npm run compile
```

This compiles the NFTBank.sol contract and checks for errors.

## Deployment

### Deploy to BlockDAG Mainnet

```bash
npm run deploy:blockdag
```

### Deploy to BlockDAG Testnet

```bash
npm run deploy:testnet
```

### Deploy to Local Hardhat Network

```bash
npm run deploy
```

## Deployment Process

1. **Contract Compilation**: Hardhat compiles the Solidity contract
2. **Network Connection**: Connects to specified BlockDAG network
3. **Contract Deployment**: Deploys NFTBank with constructor parameters:
   - Name: "BlockDAG Prize NFTs"
   - Symbol: "BDNFT"
   - Owner: Deployer address
4. **Confirmation**: Waits for transaction confirmation
5. **Verification**: Optionally verifies contract on block explorer

### Expected Output

```
Deploying NFTBank contract...
Deploying contracts with account: 0x...
Account balance: 1000000000000000000

✅ NFTBank deployed successfully!
Contract address: 0x1234567890abcdef...
Network: blockdag
Deployer: 0x...

📋 Deployment Information:
{
  "network": "blockdag",
  "contractAddress": "0x1234567890abcdef...",
  "deployer": "0x...",
  "timestamp": "2025-11-12T12:00:00.000Z"
}

⚠️  Don't forget to update your .env file:
SMART_CONTRACT_ADDRESS=0x1234567890abcdef...
```

## Post-Deployment

### 1. Update Backend Configuration

Update your backend `.env` file with the deployed contract address:

```env
SMART_CONTRACT_ADDRESS=0xYourDeployedContractAddress
```

### 2. Verify Contract (Optional)

If block explorer verification is supported:

```bash
npm run verify
```

Make sure to set `SMART_CONTRACT_ADDRESS` and `OWNER_ADDRESS` in `.env` first.

### 3. Test Contract Functions

Use Hardhat console or write a test script:

```bash
npx hardhat console --network blockdag
```

```javascript
const NFTBank = await ethers.getContractFactory("NFTBank");
const nftBank = NFTBank.attach("0xYourContractAddress");

// Test minting
await nftBank.mintNFT(
  "0xRecipientAddress",
  "ipfs://QmTest123",
  0  // Soulbound
);
```

## Contract Verification

### Manual Verification

If automatic verification fails, verify manually on the block explorer:

1. Go to BlockDAG block explorer
2. Navigate to your contract address
3. Click "Verify Contract"
4. Enter:
   - Compiler version: `0.8.20`
   - Optimization: `Enabled (200 runs)`
   - Contract code: Copy from `contracts/NFTBank.sol`
   - Constructor arguments: ABI-encoded values

### Constructor Arguments Encoding

```javascript
const { ethers } = require("hardhat");

const name = "BlockDAG Prize NFTs";
const symbol = "BDNFT";
const owner = "0xYourOwnerAddress";

// Encode constructor arguments
const encoded = ethers.AbiCoder.defaultAbiCoder().encode(
  ["string", "string", "address"],
  [name, symbol, owner]
);

console.log("Constructor args:", encoded);
```

## Testing

### Run Tests

```bash
npx hardhat test
```

### Test on Local Network

```bash
# Start local Hardhat node
npx hardhat node

# In another terminal, deploy to local network
npm run deploy

# Run tests against local network
npx hardhat test --network localhost
```

## Gas Estimation

Before deploying, estimate gas costs:

```bash
npx hardhat run scripts/deploy.js --network blockdag --dry-run
```

Or in Hardhat console:

```javascript
const estimatedGas = await NFTBank.signer.estimateGas(
  NFTBank.getDeployTransaction("BlockDAG Prize NFTs", "BDNFT", owner.address)
);
console.log("Estimated gas:", estimatedGas.toString());
```

## Troubleshooting

### "Insufficient funds"
- Ensure deployment wallet has enough native tokens for gas

### "Network not found"
- Check `hardhat.config.js` network configuration
- Verify RPC URL is correct and accessible

### "Contract verification failed"
- Wait for more block confirmations before verifying
- Ensure constructor arguments are correct
- Check compiler settings match deployment

### "Nonce too high"
- Reset nonce or wait for pending transactions

## Security Checklist

Before deploying to mainnet:

- [ ] Contract code reviewed
- [ ] Tests passing
- [ ] Gas costs acceptable
- [ ] Constructor parameters verified
- [ ] Owner address is correct
- [ ] Private key secured (not in code/repo)
- [ ] RPC endpoint is trusted
- [ ] Contract verified on block explorer

## Contract Address Management

After deployment, save the contract address securely:

1. **Update `.env`**: Set `SMART_CONTRACT_ADDRESS`
2. **Document**: Record in deployment log
3. **Backend**: Update backend configuration
4. **Team**: Share with team members (address only, not private keys)

## Next Steps

1. ✅ Deploy contract
2. ✅ Update backend `.env` with contract address
3. ✅ Test minting via backend API
4. ✅ Monitor contract events
5. ✅ Set up monitoring/alerts

## Support

For issues or questions:
- Check contract documentation: `contracts/README.md`
- Review test files: `test/NFTBank.test.js`
- Hardhat documentation: https://hardhat.org/docs

