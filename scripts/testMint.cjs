const hre = require("hardhat");

async function main() {
  const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ SMART_CONTRACT_ADDRESS not set in .env");
    process.exit(1);
  }

  // Recipient address from environment or use default
  const recipient = process.env.RECIPIENT || "0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea";
  const tokenURI = process.env.TOKEN_URI || "ipfs://QmTestNFT123";
  const nftType = parseInt(process.env.NFT_TYPE || "2"); // 0 = Soulbound, 1 = Rare, 2 = Common

  const [signer] = await hre.ethers.getSigners();
  console.log("🔐 Using account:", signer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(signer.address)), "BDAG");
  console.log("\n📋 Minting Details:");
  console.log(`   Contract: ${contractAddress}`);
  console.log(`   Recipient: ${recipient}`);
  console.log(`   Token URI: ${tokenURI}`);
  console.log(`   NFT Type: ${nftType} (${nftType === 0 ? 'Soulbound' : nftType === 1 ? 'Rare' : 'Common'})`);

  try {
    const NFTBank = await hre.ethers.getContractFactory("NFTBank");
    const nftBank = NFTBank.attach(contractAddress);

    console.log("\n⛓️  Minting NFT on blockchain...");
    const tx = await nftBank.mintNFT(recipient, tokenURI, nftType);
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
      console.log(`   📄 View on explorer: ${explorerUrl}/token/${contractAddress}/${tokenId}`);
      console.log(`   🔗 Transaction: ${explorerUrl}/tx/${receipt.hash}`);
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
    console.error("\n❌ Error minting NFT:");
    console.error("   Message:", error.message);
    if (error.reason) {
      console.error("   Reason:", error.reason);
    }
    if (error.data) {
      console.error("   Data:", error.data);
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

