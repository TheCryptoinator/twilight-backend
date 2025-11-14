# IPFS Setup Guide

To make NFT images display correctly, you need to set up IPFS. Here are the easiest options:

## Option 1: Pinata (Recommended - Free & Easy)

1. **Sign up for free**: https://pinata.cloud/
2. **Get API keys**:
   - Go to https://app.pinata.cloud/developers/api-keys
   - Click "New Key"
   - Name it (e.g., "NFT Minting")
   - Copy the `API Key` and `Secret API Key`

3. **Add to `.env` file**:
   ```env
   PINATA_API_KEY=your_api_key_here
   PINATA_SECRET_KEY=your_secret_key_here
   ```

4. **That's it!** The scripts will automatically use Pinata.

## Option 2: Infura IPFS

1. **Sign up**: https://infura.io/
2. **Create IPFS project**:
   - Go to Dashboard → IPFS
   - Create new project
   - Copy `Project ID` and `Project Secret`

3. **Add to `.env` file**:
   ```env
   IPFS_PROJECT_ID=your_project_id
   IPFS_SECRET=your_project_secret
   ```

## Option 3: Use Backend Service

The backend already has IPFS configured. You can mint through the API which handles IPFS automatically.

## After Setup

Once you've added the credentials, run:
```bash
cd contracts && npx hardhat run ../scripts/mintWithRealIPFS.cjs --network blockdagAwakening
```

This will:
1. Upload images to IPFS
2. Create metadata with IPFS image URLs
3. Upload metadata to IPFS
4. Mint NFTs with proper `ipfs://` URIs

Your NFTs will then display correctly in wallets and explorers! 🎉

