# BlockDAG Awakening Testnet Chain Details

## Network Configuration

### Current Configuration

**Network Name:** BlockDAG Testnet  
**Chain ID:** `1043`  
**RPC URL:** `https://rpc.awakening.bdagscan.com`  
**Explorer URL:** `https://awakening.bdagscan.com`  
**Currency Symbol:** BDAG (testnet tokens)  
**Block Time:** ~1 second (typical for BlockDAG)  

### Network Features

- ✅ **EVM Compatible**: Full Ethereum Virtual Machine compatibility
- ✅ **High Throughput**: Up to 1,400 transactions per second (TPS)
- ✅ **Account Abstraction**: EIP-4337 support
- ✅ **NFT Support**: Native NFT module in explorer
- ✅ **Developer Tools**: Comprehensive IDE and tooling

## Environment Variables

Add these to your `.env` file:

```env
# BlockDAG Awakening Testnet
BLOCKDAG_AWAKENING_RPC_URL=https://rpc.awakening.bdagscan.com
BLOCKDAG_AWAKENING_CHAIN_ID=1043
BLOCKDAG_EXPLORER_URL=https://awakening.bdagscan.com

# For backward compatibility, also set:
BLOCKDAG_RPC_URL=https://rpc.awakening.bdagscan.com
BLOCKDAG_CHAIN_ID=1043

# Wallet Configuration
PRIVATE_KEY=your_private_key_here
SMART_CONTRACT_ADDRESS=0xYourDeployedContractAddress
```

## Hardhat Configuration

The network is configured in `contracts/hardhat.config.js`:

```javascript
blockdagAwakening: {
  url: process.env.BLOCKDAG_AWAKENING_RPC_URL || "https://rpc.awakening.bdagscan.com",
  chainId: parseInt(process.env.BLOCKDAG_AWAKENING_CHAIN_ID || "1043"),
  accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : []
}
```

## Deployment

Deploy to Awakening Testnet:

```bash
npm run deploy:awakening
```

Or manually:

```bash
npx hardhat run scripts/deploy.js --network blockdagAwakening
```

## Getting Testnet Tokens

You'll need testnet BDAG tokens to deploy contracts and mint NFTs. Check BlockDAG's official documentation or faucet for testnet tokens.

## Verifying Chain Details

⚠️ **Important**: The RPC URL, Chain ID, and Explorer URL above are configured based on typical BlockDAG network patterns. Please verify the exact details from:

1. **Official BlockDAG Documentation**: https://blockdag.network/testnet-awakening
2. **BlockDAG Discord/Telegram**: Community channels for latest updates
3. **BlockDAG Explorer**: Check the network info directly

## Adding to MetaMask

To add BlockDAG Awakening Testnet to MetaMask:

1. Open MetaMask
2. Go to Settings → Networks → Add Network
3. Enter:
   - **Network Name**: BlockDAG Testnet
   - **RPC URL**: `https://rpc.awakening.bdagscan.com`
   - **Chain ID**: `1043`
   - **Currency Symbol**: BDAG
   - **Block Explorer**: `https://awakening.bdagscan.com`

## Gas Configuration

BlockDAG networks typically have very low gas fees. The contract is configured with:
- **Gas Limit**: 500,000 (adjustable in `src/services/blockchain.js`)
- **Gas Price**: Auto (let the network determine)

## Network Status

Check network status and RPC availability:
- Official BlockDAG website
- BlockDAG explorer
- RPC endpoint health

## Troubleshooting

### Connection Issues

If you can't connect to the RPC:
1. Verify the RPC URL is correct
2. Check if the testnet is currently active
3. Try alternative RPC endpoints if available
4. Check your network connection

### Wrong Chain ID

If transactions fail with chain ID errors:
1. Verify the Chain ID from official sources
2. Update `BLOCKDAG_AWAKENING_CHAIN_ID` in `.env`
3. Restart the server

### Contract Deployment Fails

1. Ensure you have testnet BDAG tokens
2. Verify the RPC endpoint is accessible
3. Check contract compilation: `npm run compile`
4. Verify network configuration in Hardhat

## Resources

- **Official Website**: https://blockdag.network
- **Testnet Documentation**: https://blockdag.network/testnet-awakening
- **Explorer**: https://awakening.bdagscan.com
- **RPC Endpoint**: https://rpc.awakening.bdagscan.com
- **Developer Docs**: Check BlockDAG's official developer documentation

## Notes

- This is a **testnet** - use test tokens only
- Network details may change - always verify with official sources
- Keep your private keys secure - never commit them to version control
- Test thoroughly before deploying to mainnet

