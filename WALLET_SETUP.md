# Adding NFTs to Your Wallet

Your NFTs **ARE** minted and owned by your wallet on the blockchain! The issue is that your wallet might not be detecting them automatically.

## ✅ Verification

The contract confirms:
- **5 NFTs** are owned by `0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea`
- Token IDs: 1, 2, 3, 4, 5
- Types: 2 Common, 1 Rare, 1 Soulbound

## 🔧 Adding NFTs to MetaMask

### Method 1: Import NFT Manually

1. Open MetaMask
2. Make sure you're on **BlockDAG Awakening Testnet** (Chain ID: 1043)
3. Go to the **NFTs** tab
4. Click **"Import NFTs"**
5. Enter:
   - **Contract Address**: `0x76dA037e53504092b27EF76a919b34a20CbF48d3`
   - **Token ID**: Start with `1`, then add `2`, `3`, `4`, `5`
6. Click **"Add"**

### Method 2: View on Block Explorer

Visit these links to see your NFTs:
- Token #1: https://awakening.bdagscan.com/token/0x76dA037e53504092b27EF76a919b34a20CbF48d3/1
- Token #2: https://awakening.bdagscan.com/token/0x76dA037e53504092b27EF76a919b34a20CbF48d3/2
- Token #3 (Soulbound): https://awakening.bdagscan.com/token/0x76dA037e53504092b27EF76a919b34a20CbF48d3/3
- Token #4 (Rare): https://awakening.bdagscan.com/token/0x76dA037e53504092b27EF76a919b34a20CbF48d3/4
- Token #5 (Common): https://awakening.bdagscan.com/token/0x76dA037e53504092b27EF76a919b34a20CbF48d3/5

## 📋 NFT Details

| Token ID | Type | Owner | Status |
|----------|------|-------|--------|
| 1 | Common | ✅ Your Wallet | Minted |
| 2 | Common | ✅ Your Wallet | Minted |
| 3 | Soulbound | ✅ Your Wallet | Minted |
| 4 | Rare | ✅ Your Wallet | Minted |
| 5 | Common | ✅ Your Wallet | Minted |

## 🔍 Verify Ownership

Run this command to verify:
```bash
cd contracts && npx hardhat run ../scripts/checkNFTs.cjs --network blockdagAwakening
```

## ⚠️ Common Issues

1. **Wrong Network**: Make sure MetaMask is on BlockDAG Awakening Testnet (Chain ID: 1043)
2. **Wallet Not Detecting**: Some wallets don't auto-detect NFTs on custom networks - you need to import manually
3. **Contract Not Added**: The contract address needs to be added to your wallet's NFT list

## 💡 Quick Fix

If MetaMask still doesn't show them:
1. Check you're on the correct network
2. Manually import each token ID
3. Or use a different wallet that better supports BlockDAG NFTs

The NFTs are definitely there on the blockchain - it's just a wallet display issue!

