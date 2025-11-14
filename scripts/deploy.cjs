const hre = require("hardhat");

async function main() {
  console.log("Deploying NFTBank contract...");

  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString());

  // Deploy NFTBank contract
  const NFTBank = await hre.ethers.getContractFactory("NFTBank");
  const nftBank = await NFTBank.deploy(
    "BlockDAG Prize NFTs",  // Name
    "BDNFT",                // Symbol
    deployer.address        // Initial owner
  );

  await nftBank.waitForDeployment();
  const contractAddress = await nftBank.getAddress();

  console.log("\n✅ NFTBank deployed successfully!");
  console.log("Contract address:", contractAddress);
  console.log("Network:", hre.network.name);
  console.log("Deployer:", deployer.address);

  // Verify contract on block explorer (if applicable)
  if (hre.network.name !== "hardhat" && process.env.BLOCK_EXPLORER_API_KEY) {
    console.log("\nWaiting for block confirmations...");
    await nftBank.deploymentTransaction().wait(5);

    console.log("Verifying contract on block explorer...");
    try {
      await hre.run("verify:verify", {
        address: contractAddress,
        constructorArguments: [
          "BlockDAG Prize NFTs",
          "BDNFT",
          deployer.address
        ],
      });
      console.log("✅ Contract verified!");
    } catch (error) {
      console.log("⚠️  Verification failed:", error.message);
    }
  }

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    contractAddress: contractAddress,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    constructorArgs: {
      name: "BlockDAG Prize NFTs",
      symbol: "BDNFT",
      owner: deployer.address
    }
  };

  console.log("\n📋 Deployment Information:");
  console.log(JSON.stringify(deploymentInfo, null, 2));

  // Update .env file reminder
  console.log("\n⚠️  Don't forget to update your .env file:");
  console.log(`SMART_CONTRACT_ADDRESS=${contractAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

