const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * Script to mint NFT with proper IPFS metadata using the backend IPFS service
 * This script uses the existing backend IPFS service which is already configured
 */
async function main() {
  const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ SMART_CONTRACT_ADDRESS not set in .env");
    process.exit(1);
  }

  // Get parameters
  const recipient = process.env.RECIPIENT || "0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea";
  const imagePath = process.env.IMAGE_PATH || path.join(__dirname, "../storage/images/common/nft-card-car-cut.png");
  const nftType = parseInt(process.env.NFT_TYPE || "2"); // 0 = Soulbound, 1 = Rare, 2 = Common
  const nftName = process.env.NFT_NAME || "BlockDAG Prize NFT";
  const nftDescription = process.env.NFT_DESCRIPTION || "A BlockDAG Prize NFT";
  const gatewayUrl = process.env.IPFS_GATEWAY_URL || 'https://ipfs.io/ipfs/';

  const [signer] = await hre.ethers.getSigners();
  console.log("🔐 Using account:", signer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(signer.address)), "BDAG");
  
  try {
    // Import the backend IPFS service (ESM module)
    const { fileURLToPath } = await import('url');
    const { pathToFileURL } = await import('url');
    const ipfsModulePath = path.join(__dirname, '../src/services/ipfs.js');
    const ipfsModuleUrl = pathToFileURL(ipfsModulePath).href;
    const { getIPFSService } = await import(ipfsModuleUrl);
    const ipfsService = getIPFSService();

    // Step 1: Upload image to IPFS
    console.log("\n📤 Step 1: Uploading image to IPFS...");
    console.log(`   Image path: ${imagePath}`);
    
    if (!fs.existsSync(imagePath)) {
      throw new Error(`Image file not found: ${imagePath}`);
    }

    // Convert absolute path to relative path for IPFS service
    const relativeImagePath = imagePath.includes('storage/images/') 
      ? '/images/' + imagePath.split('storage/images/')[1]
      : imagePath;

    const imageUpload = await ipfsService.uploadImage(relativeImagePath);

    if (!imageUpload.success) {
      throw new Error(`IPFS image upload failed: ${imageUpload.error}`);
    }

    const imageHash = imageUpload.ipfsHash;
    const imageUrl = imageUpload.ipfsUrl;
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
    const metadataUpload = await ipfsService.uploadMetadata(metadata);

    if (!metadataUpload.success) {
      throw new Error(`IPFS metadata upload failed: ${metadataUpload.error}`);
    }

    const metadataHash = metadataUpload.ipfsHash;
    const metadataUri = `ipfs://${metadataHash}`;
    const metadataUrl = metadataUpload.ipfsUrl;
    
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


