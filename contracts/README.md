# NFTBank Smart Contract

ERC-721 compatible NFT minting contract for BlockDAG Prize Draw integration. Supports three NFT types with different transferability rules.

## Features

- ✅ **ERC-721 Standard**: Full compatibility with NFT marketplaces and wallets
- ✅ **Three NFT Types**:
  - **Soulbound (0)**: Non-transferable, one per address
  - **Rare (1)**: Limited supply (1,000 max), tradable
  - **Common (2)**: High supply (100,000 max), tradable
- ✅ **Supply Limits**: Enforced maximum supply for each type
- ✅ **Metadata Support**: Token URI storage for off-chain metadata
- ✅ **Owner Controls**: Configurable minting prices and withdrawals
- ✅ **Reentrancy Protection**: Secure against reentrancy attacks

## Contract Functions

### Public Functions

#### `mintNFT(address to, string tokenURI, uint256 nftType)`
Mint a new NFT to the specified address.

**Parameters:**
- `to`: Recipient address
- `tokenURI`: Metadata URI (IPFS, HTTP, etc.)
- `nftType`: 0 (Soulbound), 1 (Rare), or 2 (Common)

**Returns:** `uint256` - The token ID of the minted NFT

**Requirements:**
- Recipient address cannot be zero
- NFT type must be 0, 1, or 2
- Supply limit for NFT type must not be exceeded
- For Soulbound: Address must not already have a soulbound NFT
- If minting price > 0, sufficient payment must be sent

#### `getNFTType(uint256 tokenId)`
Get the NFT type for a specific token.

**Returns:** `uint256` - 0 (Soulbound), 1 (Rare), or 2 (Common)

#### `hasSoulbound(address account)`
Check if an address has a soulbound NFT.

**Returns:** `bool` - True if address has a soulbound NFT

#### `totalSupply()`
Get total number of minted NFTs across all types.

**Returns:** `uint256` - Total supply

#### `tokenURI(uint256 tokenId)`
Get the metadata URI for a token (ERC-721 standard).

**Returns:** `string` - Token metadata URI

### Owner-Only Functions

#### `batchMint(address[] recipients, string[] tokenURIs, uint256[] nftTypes)`
Mint multiple NFTs in a single transaction.

#### `setMintingPrice(NFTType nftType, uint256 price)`
Set the minting price for an NFT type (in wei).

#### `withdraw()`
Withdraw contract balance to owner address.

### Events

#### `NFTMinted(uint256 indexed nft_id, address indexed owner_address, string metadata, NFTType nftType)`
Emitted when an NFT is successfully minted.

#### `MintFailed(string reason, address indexed owner_address, NFTType nftType)`
Emitted when minting fails (note: contract reverts on failure, this is for logging).

## Supply Limits

| NFT Type | Maximum Supply |
|----------|----------------|
| Soulbound | 10,000 |
| Rare | 1,000 |
| Common | 100,000 |

## Deployment

### Prerequisites

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables in `.env`:
```env
BLOCKDAG_RPC_URL=https://rpc.blockdag.io
BLOCKDAG_CHAIN_ID=12345
PRIVATE_KEY=your_private_key_here
BLOCK_EXPLORER_API_KEY=your_api_key (optional, for verification)
```

### Compile Contract

```bash
npm run compile
```

### Deploy to BlockDAG

```bash
# Mainnet
npm run deploy:blockdag

# Testnet
npm run deploy:testnet

# Local Hardhat network
npm run deploy
```

### Verify Contract

After deployment, verify on block explorer:

```bash
npm run verify
```

Make sure to set `SMART_CONTRACT_ADDRESS` and `OWNER_ADDRESS` in `.env` first.

## Integration with Backend

The contract is designed to work seamlessly with the NFT Minting Backend:

1. **Backend calls `mintNFT()`** with winner's wallet address, metadata URI, and NFT type
2. **Contract mints NFT** and emits `NFTMinted` event
3. **Backend listens for events** to track minting status
4. **Token ID is returned** and stored in database

### Example Backend Integration

```javascript
// In src/services/blockchain.js
const tx = await contract.mintNFT(
  recipientAddress,  // Winner's wallet
  metadataURI,       // IPFS or HTTP URL
  nftType           // 0, 1, or 2
);

const receipt = await tx.wait();
// Extract token ID from receipt logs
```

## Security Features

1. **ReentrancyGuard**: Prevents reentrancy attacks
2. **Access Control**: Owner-only functions protected
3. **Input Validation**: All inputs validated before processing
4. **Soulbound Protection**: Overrides transfer functions to prevent transfers
5. **Supply Limits**: Hard-coded maximums prevent over-minting

## Testing

Create test files in the `test/` directory:

```bash
npx hardhat test
```

Example test structure:
```javascript
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NFTBank", function () {
  it("Should mint a soulbound NFT", async function () {
    const NFTBank = await ethers.getContractFactory("NFTBank");
    const nftBank = await NFTBank.deploy("Test", "TEST", owner.address);
    
    await nftBank.mintNFT(recipient.address, "ipfs://...", 0);
    // Assertions...
  });
});
```

## Gas Optimization

The contract uses:
- Custom errors instead of strings (saves gas)
- Packed structs where possible
- Efficient supply tracking
- Minimal storage operations

## License

MIT

