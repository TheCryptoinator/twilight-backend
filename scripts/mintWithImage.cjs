const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * Script to mint NFT with proper IPFS metadata so image shows on explorer
 * Note: This uses top-level await, so it needs to be run with Node.js that supports it
 */
async function main() {
  const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ SMART_CONTRACT_ADDRESS not set in .env");
    process.exit(1);
  }

  // IPFS configuration - try multiple methods
  const ipfsProjectId = process.env.IPFS_PROJECT_ID;
  const ipfsSecret = process.env.IPFS_SECRET;
  const pinataApiKey = process.env.PINATA_API_KEY;
  const pinataSecretKey = process.env.PINATA_SECRET_KEY;
  const gatewayUrl = process.env.IPFS_GATEWAY_URL || 'https://ipfs.io/ipfs/';

  // Helper function to upload to IPFS via Pinata (preferred)
  async function uploadToIPFSPinata(buffer, filename = 'file') {
    if (!pinataApiKey || !pinataSecretKey) {
      throw new Error('Pinata API keys not configured. Please set PINATA_API_KEY and PINATA_SECRET_KEY in .env');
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
    return result.IpfsHash; // Returns the IPFS hash (CID)
  }

  // Helper function to upload to IPFS via Infura
  async function uploadToIPFSInfura(buffer, filename = 'file') {
    if (!ipfsProjectId || !ipfsSecret) {
      throw new Error('Infura IPFS credentials not configured. Please set IPFS_PROJECT_ID and IPFS_SECRET in .env');
    }

    const FormData = require('form-data');
    const form = new FormData();
    form.append('file', buffer, { filename });
    
    // Infura IPFS uses project ID and secret in the subdomain
    const auth = Buffer.from(`${ipfsProjectId}:${ipfsSecret}`).toString('base64');
    const infuraUrl = `https://ipfs.infura.io:5001/api/v0/add?pin=true`;
    
    const response = await fetch(infuraUrl, {
      method: 'POST',
      headers: {
        ...form.getHeaders(),
        'Authorization': `Basic ${auth}`
      },
      body: form
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`   Infura response status: ${response.status}`);
      console.error(`   Infura response: ${errorText}`);
      throw new Error(`Infura IPFS upload failed: ${response.statusText}`);
    }

    const result = await response.json();
    return result.Hash; // Returns the IPFS hash (CID)
  }

  // Helper function to upload to IPFS via Estuary (free public service)
  async function uploadToIPFSEstuary(buffer, filename = 'file') {
    console.log('   Using Estuary.tech public IPFS service (no auth required)...');
    
    const FormData = require('form-data');
    const form = new FormData();
    form.append('data', buffer, { filename });
    
    // Estuary.tech public endpoint (no auth required)
    const response = await fetch('https://api.estuary.tech/content/add', {
      method: 'POST',
      headers: {
        ...form.getHeaders(),
        'Accept': 'application/json'
      },
      body: form
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Estuary upload failed: ${response.statusText} - ${errorText}`);
    }

    const result = await response.json();
    // Estuary returns cid in the format: { cid: "Qm..." }
    return result.cid || result['/']; // Returns the IPFS hash (CID)
  }

  // Main upload function - tries Pinata first, then Infura, then Web3.Storage
  async function uploadToIPFS(buffer, filename = 'file') {
    try {
      if (pinataApiKey && pinataSecretKey) {
        console.log('   Using Pinata for IPFS upload...');
        return await uploadToIPFSPinata(buffer, filename);
      } else if (ipfsProjectId && ipfsSecret) {
        console.log('   Using Infura for IPFS upload...');
        return await uploadToIPFSInfura(buffer, filename);
      } else {
        console.log('   No IPFS credentials found, using Estuary.tech public service...');
        return await uploadToIPFSEstuary(buffer, filename);
      }
    } catch (error) {
      console.error(`   Upload failed: ${error.message}`);
      // If all methods fail, provide helpful error message
      if (!pinataApiKey && !ipfsProjectId) {
        console.error('\n💡 Tip: For better reliability, configure IPFS credentials:');
        console.error('   - Pinata (recommended): Set PINATA_API_KEY and PINATA_SECRET_KEY');
        console.error('   - Infura: Set IPFS_PROJECT_ID and IPFS_SECRET');
        console.error('   - Or use Estuary.tech (free, no auth required)');
      }
      throw error;
    }
  }

  // Get parameters
  const recipient = process.env.RECIPIENT || "0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea";
  const imagePath = process.env.IMAGE_PATH || path.join(__dirname, "../storage/images/common/nft-card-car-cut.png");
  const nftType = parseInt(process.env.NFT_TYPE || "2"); // 0 = Soulbound, 1 = Rare, 2 = Common
  const nftName = process.env.NFT_NAME || "BlockDAG Prize NFT";
  const nftDescription = process.env.NFT_DESCRIPTION || "A BlockDAG Prize NFT";

  const [signer] = await hre.ethers.getSigners();
  console.log("🔐 Using account:", signer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(signer.address)), "BDAG");
  
  try {
    // Step 1: Upload image to IPFS
    console.log("\n📤 Step 1: Uploading image to IPFS...");
    console.log(`   Image path: ${imagePath}`);
    
    if (!fs.existsSync(imagePath)) {
      throw new Error(`Image file not found: ${imagePath}`);
    }

    const imageBuffer = fs.readFileSync(imagePath);
    const imageFilename = path.basename(imagePath);
    const imageHash = await uploadToIPFS(imageBuffer, imageFilename);
    const imageUrl = `${gatewayUrl}${imageHash}`;
    console.log(`✅ Image uploaded to IPFS!`);
    console.log(`   Image Hash: ${imageHash}`);
    console.log(`   Image URL: ${imageUrl}`);

    // Step 2: Create metadata JSON
    console.log("\n📝 Step 2: Creating metadata...");
    const metadata = {
      name: nftName,
      description: nftDescription,
      image: imageUrl,
      external_url: `${process.env.BLOCKDAG_EXPLORER_URL || "https://awakening.bdagscan.com"}/token/${contractAddress}`,
      attributes: [
        {
          trait_type: "Type",
          value: nftType === 0 ? "Soulbound" : nftType === 1 ? "Rare" : "Common"
        },
        {
          trait_type: "Network",
          value: "BlockDAG Awakening"
        }
      ]
    };

    // Step 3: Upload metadata to IPFS
    console.log("\n📤 Step 3: Uploading metadata to IPFS...");
    const metadataJson = JSON.stringify(metadata, null, 2);
    const metadataBuffer = Buffer.from(metadataJson);
    const metadataHash = await uploadToIPFS(metadataBuffer, 'metadata.json');
    const metadataUri = `ipfs://${metadataHash}`;
    const metadataUrl = `${gatewayUrl}${metadataHash}`;
    
    console.log(`✅ Metadata uploaded to IPFS!`);
    console.log(`   Metadata Hash: ${metadataHash}`);
    console.log(`   Metadata URI: ${metadataUri}`);
    console.log(`   Metadata URL: ${metadataUrl}`);

    // Step 4: Mint NFT with IPFS metadata URI
    console.log("\n⛓️  Step 4: Minting NFT on blockchain...");
    console.log(`   Contract: ${contractAddress}`);
    console.log(`   Recipient: ${recipient}`);
    console.log(`   Token URI: ${metadataUri}`);
    console.log(`   NFT Type: ${nftType} (${nftType === 0 ? 'Soulbound' : nftType === 1 ? 'Rare' : 'Common'})`);

    const NFTBank = await hre.ethers.getContractFactory("NFTBank");
    const nftBank = NFTBank.attach(contractAddress);

    const tx = await nftBank.mintNFT(recipient, metadataUri, nftType);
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
      
      console.log(`\n🎉 NFT Minted Successfully!`);
      console.log(`   Token ID: ${tokenId}`);
      console.log(`   Owner: ${recipient}`);
      console.log(`   Type: ${nftType === 0 ? 'Soulbound' : nftType === 1 ? 'Rare' : 'Common'}`);
      console.log(`\n📄 View on explorer:`);
      console.log(`   NFT: ${explorerUrl}/token/${contractAddress}/${tokenId}`);
      console.log(`   Transaction: ${explorerUrl}/tx/${receipt.hash}`);
      console.log(`\n🔗 IPFS Links:`);
      console.log(`   Image: ${imageUrl}`);
      console.log(`   Metadata: ${metadataUrl}`);
      console.log(`\n💡 The image should now display on the block explorer!`);
    } else {
      console.log("\n⚠️  Could not extract token ID from event");
    }

    // Show updated contract info
    console.log(`\n📊 Updated Contract Stats:`);
    console.log(`   Total Supply: ${await nftBank.totalSupply()}`);
    console.log(`   Soulbound: ${await nftBank.soulboundSupply()}`);
    console.log(`   Rare: ${await nftBank.rareSupply()}`);
    console.log(`   Common: ${await nftBank.commonSupply()}`);

  } catch (error) {
    console.error("\n❌ Error:");
    console.error("   Message:", error.message);
    if (error.reason) {
      console.error("   Reason:", error.reason);
    }
    if (error.stack) {
      console.error("   Stack:", error.stack);
    }
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

