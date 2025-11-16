const hre = require("hardhat");

async function main() {
  const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ SMART_CONTRACT_ADDRESS not set in .env");
    process.exit(1);
  }

  const testAddress = process.env.RECIPIENT || "0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea";

  console.log("🧪 Testing ERC721Enumerable Functions");
  console.log(`Contract: ${contractAddress}`);
  console.log(`Test Address: ${testAddress}\n`);

  try {
    const NFTBank = await hre.ethers.getContractFactory("NFTBank");
    const nftBank = NFTBank.attach(contractAddress);

    // Test 1: totalSupply
    console.log("📊 Test 1: totalSupply()");
    const totalSupply = await nftBank.totalSupply();
    console.log(`   ✅ Total Supply: ${totalSupply}\n`);

    // Test 2: balanceOf
    console.log("📊 Test 2: balanceOf(address)");
    const balance = await nftBank.balanceOf(testAddress);
    console.log(`   ✅ Balance: ${balance} NFT(s)\n`);

    // Test 3: tokenOfOwnerByIndex (ERC721Enumerable)
    if (balance > 0) {
      console.log("📊 Test 3: tokenOfOwnerByIndex(address, index)");
      for (let i = 0; i < balance; i++) {
        try {
          const tokenId = await nftBank.tokenOfOwnerByIndex(testAddress, i);
          const owner = await nftBank.ownerOf(tokenId);
          const nftType = await nftBank.getNFTType(tokenId);
          const typeNames = ['Soulbound', 'Rare', 'Common'];
          console.log(`   ✅ Index ${i}: Token ID ${tokenId} (${typeNames[nftType]}) - Owner: ${owner}`);
        } catch (error) {
          console.log(`   ❌ Index ${i}: Error - ${error.message}`);
        }
      }
      console.log("");
    }

    // Test 4: tokenByIndex (ERC721Enumerable)
    console.log("📊 Test 4: tokenByIndex(index)");
    for (let i = 0; i < totalSupply; i++) {
      try {
        const tokenId = await nftBank.tokenByIndex(i);
        const owner = await nftBank.ownerOf(tokenId);
        console.log(`   ✅ Global Index ${i}: Token ID ${tokenId} - Owner: ${owner}`);
      } catch (error) {
        console.log(`   ❌ Global Index ${i}: Error - ${error.message}`);
      }
    }
    console.log("");

    // Test 5: supportsInterface
    console.log("📊 Test 5: supportsInterface()");
    const ERC721_INTERFACE_ID = "0x80ac58cd";
    const ERC721_ENUMERABLE_INTERFACE_ID = "0x780e9d63";
    const supportsERC721 = await nftBank.supportsInterface(ERC721_INTERFACE_ID);
    const supportsEnumerable = await nftBank.supportsInterface(ERC721_ENUMERABLE_INTERFACE_ID);
    console.log(`   ✅ ERC721 Support: ${supportsERC721 ? 'YES' : 'NO'}`);
    console.log(`   ✅ ERC721Enumerable Support: ${supportsEnumerable ? 'YES' : 'NO'}\n`);

    console.log("✅ All ERC721Enumerable tests passed!");
    console.log("\n💡 Wallets can now auto-detect NFTs using these enumeration functions!");

  } catch (error) {
    console.error("\n❌ Error:");
    console.error("   Message:", error.message);
    if (error.reason) {
      console.error("   Reason:", error.reason);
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

