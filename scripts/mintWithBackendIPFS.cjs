const hre = require("hardhat");
const path = require("path");
const { fileURLToPath } = require('url');
const { pathToFileURL } = require('url');

/**
 * Script to mint NFTs using the backend IPFS service
 * This uses the existing IPFS configuration from the backend
 */
async function main() {
  const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ SMART_CONTRACT_ADDRESS not set in .env");
    process.exit(1);
  }

  const recipient = process.env.RECIPIENT || "0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea";

  const [signer] = await hre.ethers.getSigners();
  console.log("🔐 Using account:", signer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(signer.address)), "BDAG");
  
  // Image paths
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

  try {
    // Import the backend IPFS service
    console.log("📦 Loading backend IPFS service...");
    const ipfsModulePath = path.join(__dirname, '../src/services/ipfs.js');
    const ipfsModuleUrl = pathToFileURL(ipfsModulePath).href;
    const { getIPFSService } = await import(ipfsModuleUrl);
    const ipfsService = getIPFSService();
    console.log("✅ IPFS service loaded\n");

    const NFTBank = await hre.ethers.getContractFactory("NFTBank");
    const nftBank = NFTBank.attach(contractAddress);

    const results = [];

    for (let i = 0; i < nftConfigs.length; i++) {
      const config = nftConfigs[i];
      console.log(`${'='.repeat(60)}`);
      console.log(`🎨 Minting ${config.name} NFT (Type ${config.type})`);
      console.log(`${'='.repeat(60)}`);

      try {
        // Step 1: Upload image to IPFS
        console.log(`\n📤 Step 1: Uploading image to IPFS...`);
        console.log(`   Image: ${path.basename(config.imagePath)}`);
        
        // Convert absolute path to relative path for IPFS service
        // The service expects paths like /images/common/filename.png
        const imageRelativePath = `/images/common/${path.basename(config.imagePath)}`;
        
        const imageUpload = await ipfsService.uploadImage(imageRelativePath);

        if (!imageUpload.success) {
          throw new Error(`IPFS image upload failed: ${imageUpload.error}`);
        }

        const imageHash = imageUpload.ipfsHash;
        const imageUrl = imageUpload.ipfsUrl;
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
        if (error.reason) {
          console.error("   Reason:", error.reason);
        }
        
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

  } catch (error) {
    console.error("\n❌ Fatal Error:");
    console.error("   Message:", error.message);
    if (error.stack) {
      console.error("   Stack:", error.stack);
    }
    console.error("\n💡 Tip: Make sure IPFS credentials are set in .env file");
    console.error("   See IPFS_SETUP.md for instructions");
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

