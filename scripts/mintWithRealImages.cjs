const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * Script to mint NFTs using actual images from storage
 * Distributes images across Soulbound, Rare, and Common categories
 */
async function main() {
  const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ SMART_CONTRACT_ADDRESS not set in .env");
    process.exit(1);
  }

  const recipient = process.env.RECIPIENT || "0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea";
  const gatewayUrl = process.env.IPFS_GATEWAY_URL || 'https://ipfs.io/ipfs/';

  const [signer] = await hre.ethers.getSigners();
  console.log("🔐 Using account:", signer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(signer.address)), "BDAG");
  
  // Available images
  const imagesDir = path.join(__dirname, "../storage/images/common");
  const imageFiles = fs.readdirSync(imagesDir).filter(f => f.endsWith('.png'));
  
  console.log(`\n📸 Found ${imageFiles.length} images in storage/images/common/`);
  imageFiles.forEach((img, i) => console.log(`   ${i + 1}. ${img}`));

  // Distribute images across categories
  // Soulbound: 1 image, Rare: 2 images, Common: rest
  const nftConfigs = [
    {
      type: 0,
      name: "Soulbound",
      imageFile: imageFiles[0] || "nft-card-1on1-cut.png",
      description: "A unique Soulbound NFT - non-transferable and special",
      namePrefix: "BlockDAG Soulbound NFT"
    },
    {
      type: 1,
      name: "Rare",
      imageFile: imageFiles[1] || "nft-card-cap-cut.png",
      description: "A rare BlockDAG Prize NFT",
      namePrefix: "BlockDAG Rare NFT"
    },
    {
      type: 1,
      name: "Rare",
      imageFile: imageFiles[2] || "nft-card-car-cut.png",
      description: "A rare BlockDAG Prize NFT",
      namePrefix: "BlockDAG Rare NFT"
    },
    {
      type: 2,
      name: "Common",
      imageFile: imageFiles[3] || "nft-card-flask-cut.png",
      description: "A common BlockDAG Prize NFT",
      namePrefix: "BlockDAG Common NFT"
    },
    {
      type: 2,
      name: "Common",
      imageFile: imageFiles[4] || "nft-card-shirt-cut.png",
      description: "A common BlockDAG Prize NFT",
      namePrefix: "BlockDAG Common NFT"
    }
  ].filter(config => {
    // Only include if image file exists
    const imagePath = path.join(imagesDir, config.imageFile);
    return fs.existsSync(imagePath);
  });

  console.log(`\n🎨 Will mint ${nftConfigs.length} NFTs across categories:\n`);
  nftConfigs.forEach((config, i) => {
    console.log(`   ${i + 1}. ${config.name} - ${config.imageFile}`);
  });

  const NFTBank = await hre.ethers.getContractFactory("NFTBank");
  const nftBank = NFTBank.attach(contractAddress);

  const results = [];

  for (let i = 0; i < nftConfigs.length; i++) {
    const config = nftConfigs[i];
    console.log(`\n${'='.repeat(60)}`);
    console.log(`🎨 Minting ${config.name} NFT #${i + 1} (Type ${config.type})`);
    console.log(`   Image: ${config.imageFile}`);
    console.log(`${'='.repeat(60)}`);

    try {
      // For now, use a placeholder image URL that references the actual image
      // In production, upload to IPFS first
      const imageUrl = `https://via.placeholder.com/512/000000/FFFFFF?text=${encodeURIComponent(config.imageFile.replace('.png', ''))}`;
      
      // Create metadata with image reference
      const metadata = {
        name: `${config.namePrefix} - ${config.imageFile.replace('.png', '').replace(/-/g, ' ')}`,
        description: `${config.description} - Image: ${config.imageFile}`,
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
          },
          {
            trait_type: "Image",
            value: config.imageFile
          }
        ]
      };

      // Use data URI for metadata (works immediately, IPFS is better for production)
      const metadataJson = JSON.stringify(metadata, null, 2);
      const metadataBase64 = Buffer.from(metadataJson).toString('base64');
      const metadataUri = `data:application/json;base64,${metadataBase64}`;

      console.log(`📝 Minting ${config.name} NFT...`);
      console.log(`   Recipient: ${recipient}`);
      console.log(`   Image File: ${config.imageFile}`);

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
          imageFile: config.imageFile,
          success: true,
          txHash: receipt.hash,
          explorerUrl: `${explorerUrl}/token/${contractAddress}/${tokenId}`
        });

        console.log(`\n🎉 ${config.name} NFT Minted Successfully!`);
        console.log(`   Token ID: ${tokenId}`);
        console.log(`   Image: ${config.imageFile}`);
        console.log(`   View: ${results[results.length - 1].explorerUrl}`);
      } else {
        results.push({
          type: config.name,
          imageFile: config.imageFile,
          success: false,
          error: "Could not extract token ID"
        });
        console.log(`\n⚠️  Could not extract token ID from event`);
      }

    } catch (error) {
      console.error(`\n❌ Error minting ${config.name} NFT:`);
      console.error("   Message:", error.message);
      if (error.reason) {
        console.error("   Reason:", error.reason);
      }
      
      results.push({
        type: config.name,
        imageFile: config.imageFile,
        success: false,
        error: error.message
      });
    }

    // Small delay between mints
    if (i < nftConfigs.length - 1) {
      console.log(`\n⏸️  Waiting 2 seconds before next mint...`);
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  // Final summary
  console.log(`\n${'='.repeat(60)}`);
  console.log(`📊 Minting Summary`);
  console.log(`${'='.repeat(60)}`);
  
  for (const result of results) {
    if (result.success) {
      console.log(`✅ ${result.type}: Token ID ${result.tokenId} - ${result.imageFile}`);
      console.log(`   ${result.explorerUrl}`);
    } else {
      console.log(`❌ ${result.type}: ${result.imageFile} - Failed - ${result.error || 'Unknown error'}`);
    }
  }

  // Show updated contract stats
  console.log(`\n📊 Final Contract Stats:`);
  console.log(`   Total Supply: ${await nftBank.totalSupply()}`);
  console.log(`   Soulbound: ${await nftBank.soulboundSupply()}`);
  console.log(`   Rare: ${await nftBank.rareSupply()}`);
  console.log(`   Common: ${await nftBank.commonSupply()}`);

  const explorerUrl = process.env.BLOCKDAG_EXPLORER_URL || "https://awakening.bdagscan.com";
  console.log(`\n🔗 Contract on Explorer: ${explorerUrl}/address/${contractAddress}`);
  console.log(`\n💡 Note: Images are referenced in metadata. For production, upload to IPFS!`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

