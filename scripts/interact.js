const hre = require("hardhat");

/**
 * Interactive script for testing NFTBank contract functions
 * Usage: node scripts/interact.js <function> [args...]
 */

async function main() {
  const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ SMART_CONTRACT_ADDRESS not set in .env");
    process.exit(1);
  }

  const [signer] = await hre.ethers.getSigners();
  console.log("Using account:", signer.address);
  console.log("Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(signer.address)), "ETH");

  const NFTBank = await hre.ethers.getContractFactory("NFTBank");
  const nftBank = NFTBank.attach(contractAddress);

  const command = process.argv[2];

  try {
    switch (command) {
      case "mint":
        const recipient = process.argv[3] || signer.address;
        const tokenURI = process.argv[4] || "ipfs://QmTest123";
        const nftType = parseInt(process.argv[5] || "0");
        
        console.log(`\nMinting NFT...`);
        console.log(`Recipient: ${recipient}`);
        console.log(`Token URI: ${tokenURI}`);
        console.log(`NFT Type: ${nftType} (${nftType === 0 ? 'Soulbound' : nftType === 1 ? 'Rare' : 'Common'})`);
        
        const tx = await nftBank.mintNFT(recipient, tokenURI, nftType);
        console.log(`Transaction hash: ${tx.hash}`);
        
        const receipt = await tx.wait();
        console.log(`✅ Minted successfully! Block: ${receipt.blockNumber}`);
        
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
          console.log(`Token ID: ${parsed.args.nft_id.toString()}`);
        }
        break;

      case "info":
        console.log(`\n📊 Contract Information:`);
        console.log(`Address: ${contractAddress}`);
        console.log(`Name: ${await nftBank.name()}`);
        console.log(`Symbol: ${await nftBank.symbol()}`);
        console.log(`Owner: ${await nftBank.owner()}`);
        console.log(`Total Supply: ${await nftBank.totalSupply()}`);
        console.log(`Soulbound Supply: ${await nftBank.soulboundSupply()}`);
        console.log(`Rare Supply: ${await nftBank.rareSupply()}`);
        console.log(`Common Supply: ${await nftBank.commonSupply()}`);
        break;

      case "token":
        const tokenId = process.argv[3];
        if (!tokenId) {
          console.error("❌ Token ID required");
          process.exit(1);
        }
        
        console.log(`\n🪙 Token Information:`);
        console.log(`Token ID: ${tokenId}`);
        console.log(`Owner: ${await nftBank.ownerOf(tokenId)}`);
        console.log(`Type: ${await nftBank.getNFTType(tokenId)}`);
        console.log(`URI: ${await nftBank.tokenURI(tokenId)}`);
        break;

      case "soulbound":
        const address = process.argv[3] || signer.address;
        const hasSoulbound = await nftBank.hasSoulbound(address);
        console.log(`\n🔒 Soulbound Status:`);
        console.log(`Address: ${address}`);
        console.log(`Has Soulbound NFT: ${hasSoulbound}`);
        break;

      case "price":
        const type = parseInt(process.argv[3] || "0");
        const price = await nftBank.mintingPrice(type);
        console.log(`\n💰 Minting Price:`);
        console.log(`NFT Type: ${type}`);
        console.log(`Price: ${hre.ethers.formatEther(price)} ETH`);
        break;

      case "setPrice":
        if (signer.address !== await nftBank.owner()) {
          console.error("❌ Only owner can set prices");
          process.exit(1);
        }
        
        const priceType = parseInt(process.argv[3] || "0");
        const newPrice = process.argv[4] || "0";
        const priceWei = hre.ethers.parseEther(newPrice);
        
        console.log(`\nSetting minting price...`);
        const priceTx = await nftBank.setMintingPrice(priceType, priceWei);
        await priceTx.wait();
        console.log(`✅ Price set to ${newPrice} ETH for type ${priceType}`);
        break;

      default:
        console.log(`
Usage: node scripts/interact.js <command> [args...]

Commands:
  mint [recipient] [tokenURI] [nftType]  - Mint an NFT
  info                                   - Show contract information
  token <tokenId>                        - Get token information
  soulbound [address]                    - Check soulbound status
  price [nftType]                        - Get minting price
  setPrice <nftType> <price>             - Set minting price (owner only)

Examples:
  node scripts/interact.js mint 0x... ipfs://QmTest 0
  node scripts/interact.js info
  node scripts/interact.js token 1
  node scripts/interact.js soulbound 0x...
        `);
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
    if (error.reason) {
      console.error("Reason:", error.reason);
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

