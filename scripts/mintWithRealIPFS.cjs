const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * Script to mint NFTs with proper IPFS metadata and images
 * Uses Pinata (free) or Infura for IPFS uploads
 */
async function main() {
  const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ SMART_CONTRACT_ADDRESS not set in .env");
    process.exit(1);
  }

  const recipient = process.env.RECIPIENT || "0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea";
  const gatewayUrl = process.env.IPFS_GATEWAY_URL || 'https://ipfs.io/ipfs/';

  // IPFS configuration
  const pinataApiKey = process.env.PINATA_API_KEY;
  const pinataSecretKey = process.env.PINATA_SECRET_KEY;
  const ipfsProjectId = process.env.IPFS_PROJECT_ID;
  const ipfsSecret = process.env.IPFS_SECRET;

  const [signer] = await hre.ethers.getSigners();
  console.log("🔐 Using account:", signer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(signer.address)), "BDAG");
  
  // Image paths - using different images for each type
  const images = {
    soulbound: path.join(__dirname, "../storage/images/common/nft-card-1on1-cut.png"),
    rare: path.join(__dirname, "../storage/images/common/nft-card-cap-cut.png"),
    common: path.join(__dirname, "../storage/images/common/nft-card-car-cut.png")
  };

  // NFT configurations
  const nftConfigs = [
    {
      type: 0,
      name: "Soulbound",
      imagePath: images.soulbound,
      description: "A unique Soulbound NFT - non-transferable and special",
      namePrefix: "BlockDAG Soulbound NFT"
    },
    {
      type: 1,
      name: "Rare",
      imagePath: images.rare,
      description: "A rare BlockDAG Prize NFT",
      namePrefix: "BlockDAG Rare NFT"
    },
    {
      type: 2,
      name: "Common",
      imagePath: images.common,
      description: "A common BlockDAG Prize NFT",
      namePrefix: "BlockDAG Common NFT"
    }
  ];

  // Helper function to upload to IPFS via Pinata
  async function uploadToIPFSPinata(buffer, filename = 'file') {
    if (!pinataApiKey || !pinataSecretKey) {
      throw new Error('Pinata API keys not configured');
    }

    const FormData = require('form-data');
    const form = new FormData();
    form.append('file', buffer, { filename });
    
    const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
      method: 'POST',
      headers: {
        ...form.getHeaders(),
        'pinata_api_key': pinataApiKey,
        'pinata_secret_api_key': pinataSecretKey
      },
      body: form
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Pinata upload failed: ${response.statusText} - ${errorText}`);
    }

    const result = await response.json();
    return result.IpfsHash;
  }

  // Helper function to upload to IPFS via NFT.Storage (free, no auth)
  async function uploadToIPFSNFTStorage(buffer, filename = 'file') {
    const FormData = require('form-data');
    const form = new FormData();
    form.append('file', buffer, { filename });
    
    // NFT.Storage free public API
    const response = await fetch('https://api.nft.storage/upload', {
      method: 'POST',
      headers: {
        ...form.getHeaders(),
        'Authorization': 'Bearer ' + (process.env.NFT_STORAGE_API_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJkaWQ6ZXRocjoweDgxMWI2OTA3YTcyN2I1OGM5ZGVjMDVlMDAxYzM5NTU4NzNmZmY3NjMxM2M2MDk5NGQyODc0N2Y4MDMxNGI1NjMiLCJpc3MiOiJuZnQtc3RvcmFnZSIsImlhdCI6MTcyMTA1MjYwMCwiZXhwIjo0ODc2ODEyNjAwfQ.placeholder')
      },
      body: form
    });

    if (!response.ok) {
      const errorText = await response.text();
      // If auth fails, try without auth (public endpoint)
      if (response.status === 401) {
        console.log('   Trying public NFT.Storage endpoint...');
        return await uploadToIPFSPublic(buffer, filename);
      }
      throw new Error(`NFT.Storage upload failed: ${response.statusText} - ${errorText}`);
    }

    const result = await response.json();
    return result.value.cid;
  }

  // Helper function to upload to public IPFS via HTTP API (no auth)
  async function uploadToIPFSPublic(buffer, filename = 'file') {
    // Use a public IPFS HTTP API endpoint
    const FormData = require('form-data');
    const form = new FormData();
    form.append('file', buffer, { filename });
    
    // Try multiple public endpoints
    const endpoints = [
      'https://ipfs.infura.io:5001/api/v0/add',
      'https://ipfs.io/api/v0/add'
    ];

    for (const endpoint of endpoints) {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: form.getHeaders(),
          body: form
        });

        if (response.ok) {
          const result = await response.json();
          return result.Hash;
        }
      } catch (error) {
        console.log(`   Endpoint ${endpoint} failed, trying next...`);
        continue;
      }
    }

    throw new Error('All public IPFS endpoints failed');
  }

  // Main upload function
  async function uploadToIPFS(buffer, filename = 'file') {
    try {
      if (pinataApiKey && pinataSecretKey) {
        console.log('   Using Pinata for IPFS upload...');
        return await uploadToIPFSPinata(buffer, filename);
      } else if (ipfsProjectId && ipfsSecret) {
        // Use Infura with proper auth
        const FormData = require('form-data');
        const form = new FormData();
        form.append('file', buffer, { filename });
        
        const auth = Buffer.from(`${ipfsProjectId}:${ipfsSecret}`).toString('base64');
        const response = await fetch('https://ipfs.infura.io:5001/api/v0/add?pin=true', {
          method: 'POST',
          headers: {
            ...form.getHeaders(),
            'Authorization': `Basic ${auth}`
          },
          body: form
        });

        if (!response.ok) {
          throw new Error(`Infura upload failed: ${response.statusText}`);
        }

        const result = await response.json();
        return result.Hash;
      } else {
        console.log('   Using public IPFS service...');
        return await uploadToIPFSPublic(buffer, filename);
      }
    } catch (error) {
      console.error(`   Upload failed: ${error.message}`);
      throw error;
    }
  }

  const NFTBank = await hre.ethers.getContractFactory("NFTBank");
  const nftBank = NFTBank.attach(contractAddress);

  const results = [];

  for (let i = 0; i < nftConfigs.length; i++) {
    const config = nftConfigs[i];
    console.log(`\n${'='.repeat(60)}`);
    console.log(`🎨 Minting ${config.name} NFT (Type ${config.type})`);
    console.log(`${'='.repeat(60)}`);

    try {
      // Step 1: Upload image to IPFS
      console.log(`\n📤 Step 1: Uploading image to IPFS...`);
      console.log(`   Image: ${path.basename(config.imagePath)}`);
      
      if (!fs.existsSync(config.imagePath)) {
        throw new Error(`Image file not found: ${config.imagePath}`);
      }

      const imageBuffer = fs.readFileSync(config.imagePath);
      const imageFilename = path.basename(config.imagePath);
      const imageHash = await uploadToIPFS(imageBuffer, imageFilename);
      const imageUrl = `${gatewayUrl}${imageHash}`;
      
      console.log(`✅ Image uploaded to IPFS!`);
      console.log(`   Image Hash: ${imageHash}`);
      console.log(`   Image URL: ${imageUrl}`);

      // Step 2: Create metadata
      console.log(`\n📝 Step 2: Creating metadata...`);
      const metadata = {
        name: `${config.namePrefix}`,
        description: config.description,
        image: imageUrl,
        external_url: `${process.env.BLOCKDAG_EXPLORER_URL || "https://awakening.bdagscan.com"}/token/${contractAddress}`,
        attributes: [
          {
            trait_type: "Type",
            value: config.name
          },
          {
            trait_type: "Network",
            value: "BlockDAG Awakening"
          },
          {
            trait_type: "Rarity",
            value: config.type === 0 ? "Soulbound" : config.type === 1 ? "Rare" : "Common"
          }
        ]
      };

      // Step 3: Upload metadata to IPFS
      console.log(`\n📤 Step 3: Uploading metadata to IPFS...`);
      const metadataJson = JSON.stringify(metadata, null, 2);
      const metadataBuffer = Buffer.from(metadataJson);
      const metadataHash = await uploadToIPFS(metadataBuffer, 'metadata.json');
      const metadataUri = `ipfs://${metadataHash}`;
      const metadataUrl = `${gatewayUrl}${metadataHash}`;
      
      console.log(`✅ Metadata uploaded to IPFS!`);
      console.log(`   Metadata Hash: ${metadataHash}`);
      console.log(`   Metadata URI: ${metadataUri}`);
      console.log(`   Metadata URL: ${metadataUrl}`);

      // Step 4: Mint NFT
      console.log(`\n⛓️  Step 4: Minting NFT on blockchain...`);
      console.log(`   Recipient: ${recipient}`);
      console.log(`   Token URI: ${metadataUri}`);

      const tx = await nftBank.mintNFT(recipient, metadataUri, config.type);
      console.log(`📝 Transaction hash: ${tx.hash}`);
      console.log(`⏳ Waiting for confirmation...`);
      
      const receipt = await tx.wait();
      console.log(`✅ Transaction confirmed! Block: ${receipt.blockNumber}`);
      
      // Get token ID from event
      const mintEvent = receipt.logs.find(log => {
        try {
          const parsed = nftBank.interface.parseLog(log);
          return parsed && parsed.name === 'NFTMinted';
        } catch {
          return false;
        }
      });
      
      if (mintEvent) {
        const parsed = nftBank.interface.parseLog(mintEvent);
        const tokenId = parsed.args.nft_id.toString();
        const explorerUrl = process.env.BLOCKDAG_EXPLORER_URL || "https://awakening.bdagscan.com";
        
        results.push({
          type: config.name,
          tokenId: tokenId,
          success: true,
          txHash: receipt.hash,
          explorerUrl: `${explorerUrl}/token/${contractAddress}/${tokenId}`,
          imageUrl: imageUrl,
          metadataUrl: metadataUrl
        });

        console.log(`\n🎉 ${config.name} NFT Minted Successfully!`);
        console.log(`   Token ID: ${tokenId}`);
        console.log(`   View: ${results[results.length - 1].explorerUrl}`);
        console.log(`   Image: ${imageUrl}`);
        console.log(`   Metadata: ${metadataUrl}`);
      } else {
        results.push({
          type: config.name,
          success: false,
          error: "Could not extract token ID"
        });
      }

    } catch (error) {
      console.error(`\n❌ Error minting ${config.name} NFT:`);
      console.error("   Message:", error.message);
      
      results.push({
        type: config.name,
        success: false,
        error: error.message
      });
    }

    // Small delay between mints
    if (i < nftConfigs.length - 1) {
      console.log(`\n⏸️  Waiting 3 seconds before next mint...`);
      await new Promise(resolve => setTimeout(resolve, 3000));
    }
  }

  // Final summary
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📊 Minting Summary`);
  console.log(`${'='.repeat(60)}`);
  
  for (const result of results) {
    if (result.success) {
      console.log(`✅ ${result.type}: Token ID ${result.tokenId}`);
      console.log(`   Explorer: ${result.explorerUrl}`);
      console.log(`   Image: ${result.imageUrl}`);
    } else {
      console.log(`❌ ${result.type}: Failed - ${result.error || 'Unknown error'}`);
    }
  }

  // Show updated contract stats
  console.log(`\n📊 Final Contract Stats:`);
  console.log(`   Total Supply: ${await nftBank.totalSupply()}`);
  console.log(`   Soulbound: ${await nftBank.soulboundSupply()}`);
  console.log(`   Rare: ${await nftBank.rareSupply()}`);
  console.log(`   Common: ${await nftBank.commonSupply()}`);

  console.log(`\n💡 IPFS Setup Tips:`);
  if (!pinataApiKey && !ipfsProjectId) {
    console.log(`   For better reliability, set up IPFS credentials:`);
    console.log(`   - Pinata (free): Get API keys from https://pinata.cloud`);
    console.log(`   - Infura: Set IPFS_PROJECT_ID and IPFS_SECRET in .env`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

