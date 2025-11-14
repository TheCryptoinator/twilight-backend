const hre = require("hardhat");
const path = require("path");

/**
 * Script to mint NFT with metadata that includes a public image URL
 * This allows the image to show on the explorer immediately
 * For production, use IPFS for decentralized storage
 */
async function main() {
  const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ SMART_CONTRACT_ADDRESS not set in .env");
    process.exit(1);
  }

  // Get parameters
  const recipient = process.env.RECIPIENT || "0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea";
  const nftType = parseInt(process.env.NFT_TYPE || "2"); // 0 = Soulbound, 1 = Rare, 2 = Common
  const nftName = process.env.NFT_NAME || "BlockDAG Prize NFT #1";
  const nftDescription = process.env.NFT_DESCRIPTION || "A BlockDAG Prize NFT";
  
  // Use a public image URL - in production, this should be an IPFS URL
  // For now, using a placeholder that can be replaced with actual hosted image
  const imageUrl = process.env.IMAGE_URL || "https://via.placeholder.com/512/000000/FFFFFF?text=BlockDAG+NFT";
  const gatewayUrl = process.env.IPFS_GATEWAY_URL || 'https://ipfs.io/ipfs/';

  const [signer] = await hre.ethers.getSigners();
  console.log("🔐 Using account:", signer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(signer.address)), "BDAG");
  
  try {
    // Create metadata JSON (we'll store this as a data URI or use a metadata service)
    // For now, we'll create a simple JSON and encode it
    console.log("\n📝 Step 1: Creating metadata...");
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

    // For testing, we'll use a data URI or a simple JSON hosting
    // In production, upload to IPFS
    // For now, let's use a JSON data URI
    const metadataJson = JSON.stringify(metadata, null, 2);
    const metadataBase64 = Buffer.from(metadataJson).toString('base64');
    const metadataUri = `data:application/json;base64,${metadataBase64}`;
    
    // Alternatively, use ipfs:// with a hash if you have IPFS
    // For now, using data URI so it works immediately
    console.log(`✅ Metadata created!`);
    console.log(`   Name: ${nftName}`);
    console.log(`   Image: ${imageUrl}`);
    console.log(`   Metadata URI: data:application/json;base64,... (${metadataJson.length} bytes)`);

    // Step 2: Mint NFT with metadata URI
    console.log("\n⛓️  Step 2: Minting NFT on blockchain...");
    console.log(`   Contract: ${contractAddress}`);
    console.log(`   Recipient: ${recipient}`);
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
      console.log(`\n💡 Note: Using data URI for metadata. For production, use IPFS!`);
      console.log(`   The image URL in metadata: ${imageUrl}`);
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


