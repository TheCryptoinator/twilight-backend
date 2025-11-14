const hre = require("hardhat");

async function main() {
  const contractAddress = process.env.SMART_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ SMART_CONTRACT_ADDRESS not set in .env");
    process.exit(1);
  }

  console.log("Verifying contract at:", contractAddress);

  await hre.run("verify:verify", {
    address: contractAddress,
    constructorArguments: [
      "BlockDAG Prize NFTs",
      "BDNFT",
      process.env.OWNER_ADDRESS || (await hre.ethers.getSigners())[0].address
    ],
  });

  console.log("✅ Contract verified successfully!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

