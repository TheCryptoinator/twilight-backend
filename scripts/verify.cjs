const hre = require("hardhat");

async function main() {
  const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ SMART_CONTRACT_ADDRESS not set in .env");
    process.exit(1);
  }

  console.log("Verifying contract at:", contractAddress);

  const [deployer] = await hre.ethers.getSigners();
  const ownerAddress = process.env.OWNER_ADDRESS || deployer.address;

  try {
    await hre.run("verify:verify", {
      address: contractAddress,
      constructorArguments: [
        "BlockDAG Prize NFTs",
        "BDNFT",
        ownerAddress
      ],
    });

    console.log("✅ Contract verified successfully!");
  } catch (error) {
    if (error.message.includes("Already Verified")) {
      console.log("✅ Contract already verified!");
    } else {
      console.log("⚠️  Verification failed (may not be supported on this network):", error.message);
      console.log("\n💡 You can verify manually on the block explorer:");
      console.log(`   https://awakening.bdagscan.com/address/${contractAddress}#code`);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

