import express from 'express';
import { ethers } from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

// ERC721 ABI (minimal for fetching NFTs)
const ERC721_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function ownerOf(uint256 tokenId) view returns (address)",
  "function tokenURI(uint256 tokenId) view returns (string)",
  "function totalSupply() view returns (uint256)",
  "function getNFTType(uint256 tokenId) view returns (uint256)"
];

/**
 * GET /api/nfts/:address
 * Get all NFTs owned by an address
 */
router.get('/:address', async (req, res) => {
  try {
    const address = req.params.address;
    
    if (!ethers.isAddress(address)) {
      return res.status(400).json({ error: 'Invalid address' });
    }

    const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
    if (!contractAddress) {
      return res.status(500).json({ error: 'Contract address not configured' });
    }

    const rpcUrl = process.env.BLOCKDAG_AWAKENING_RPC_URL || 'https://rpc.awakening.bdagscan.com';
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const contract = new ethers.Contract(contractAddress, ERC721_ABI, provider);

    // Get total supply
    const totalSupply = await contract.totalSupply();
    const nfts = [];

    // Check each token ID
    for (let i = 1; i <= totalSupply; i++) {
      try {
        const owner = await contract.ownerOf(i);
        if (owner.toLowerCase() === address.toLowerCase()) {
          try {
            const tokenURI = await contract.tokenURI(i);
            const nftType = await contract.getNFTType(i);
            const typeNames = ['Soulbound', 'Rare', 'Common'];
            
            nfts.push({
              tokenId: i.toString(),
              owner: owner,
              tokenURI: tokenURI,
              type: typeNames[nftType] || 'Unknown',
              typeId: nftType.toString()
            });
          } catch (error) {
            // Still add the NFT even if we can't get metadata
            nfts.push({
              tokenId: i.toString(),
              owner: owner,
              tokenURI: null,
              type: 'Unknown',
              typeId: null
            });
          }
        }
      } catch (error) {
        // Token doesn't exist, skip
        continue;
      }
    }

    res.json({
      address: address,
      contract: contractAddress,
      count: nfts.length,
      nfts: nfts
    });
  } catch (error) {
    console.error('Error fetching NFTs:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

