const hre = require("hardhat");

async function main() {
  const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ SMART_CONTRACT_ADDRESS not set in .env");
    process.exit(1);
  }

  const checkAddress = process.env.CHECK_ADDRESS || "0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea";

  console.log("🔍 Checking NFT ownership...");
  console.log(`Contract: ${contractAddress}`);
  console.log(`Wallet: ${checkAddress}`);
  console.log(`Network: ${hre.network.name}\n`);

  try {
    const NFTBank = await hre.ethers.getContractFactory("NFTBank");
    const nftBank = NFTBank.attach(contractAddress);

    // Get contract info
    console.log("📊 Contract Information:");
    console.log(`   Name: ${await nftBank.name()}`);
    console.log(`   Symbol: ${await nftBank.symbol()}`);
    console.log(`   Total Supply: ${await nftBank.totalSupply()}`);
    console.log(`   Soulbound Supply: ${await nftBank.soulboundSupply()}`);
    console.log(`   Rare Supply: ${await nftBank.rareSupply()}`);
    console.log(`   Common Supply: ${await nftBank.commonSupply()}\n`);

    // Check each token ID
    const totalSupply = await nftBank.totalSupply();
    console.log(`🔍 Checking ownership of ${totalSupply} tokens...\n`);

    for (let i = 1; i <= totalSupply; i++) {
      try {
        const owner = await nftBank.ownerOf(i);
        const tokenType = await nftBank.getNFTType(i);
        const tokenURI = await nftBank.tokenURI(i);
        const typeName = tokenType == 0 ? "Soulbound" : tokenType == 1 ? "Rare" : "Common";
        
        console.log(`Token ID ${i}:`);
        console.log(`   Owner: ${owner}`);
        console.log(`   Type: ${typeName} (${tokenType})`);
        console.log(`   URI: ${tokenURI.substring(0, 50)}...`);
        console.log(`   Matches wallet: ${owner.toLowerCase() === checkAddress.toLowerCase() ? "✅ YES" : "❌ NO"}`);
        console.log("");
      } catch (error) {
        console.log(`Token ID ${i}: Error - ${error.message}`);
      }
    }

    // Check if address has soulbound
    const hasSoulbound = await nftBank.hasSoulbound(checkAddress);
    console.log(`\n🔒 Soulbound Status for ${checkAddress}:`);
    console.log(`   Has Soulbound NFT: ${hasSoulbound ? "✅ YES" : "❌ NO"}`);

    // Try to get balance (if contract supports balanceOf)
    try {
      const balance = await nftBank.balanceOf(checkAddress);
      console.log(`\n💰 Balance: ${balance} NFT(s)`);
    } catch (error) {
      console.log(`\n⚠️  Could not get balance: ${error.message}`);
    }

  } catch (error) {
    console.error("\n❌ Error:");
    console.error("   Message:", error.message);
    if (error.reason) {
      console.error("   Reason:", error.reason);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

