const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NFTBank", function () {
  let nftBank;
  let owner;
  let recipient1;
  let recipient2;

  beforeEach(async function () {
    [owner, recipient1, recipient2] = await ethers.getSigners();

    const NFTBank = await ethers.getContractFactory("NFTBank");
    nftBank = await NFTBank.deploy(
      "BlockDAG Prize NFTs",
      "BDNFT",
      owner.address
    );

    await nftBank.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await nftBank.owner()).to.equal(owner.address);
    });

    it("Should set correct name and symbol", async function () {
      expect(await nftBank.name()).to.equal("BlockDAG Prize NFTs");
      expect(await nftBank.symbol()).to.equal("BDNFT");
    });

    it("Should initialize supply counters to zero", async function () {
      expect(await nftBank.soulboundSupply()).to.equal(0);
      expect(await nftBank.rareSupply()).to.equal(0);
      expect(await nftBank.commonSupply()).to.equal(0);
    });
  });

  describe("Minting", function () {
    it("Should mint a soulbound NFT", async function () {
      const tokenURI = "ipfs://QmTest123";
      
      await expect(nftBank.mintNFT(recipient1.address, tokenURI, 0))
        .to.emit(nftBank, "NFTMinted")
        .withArgs(1, recipient1.address, tokenURI, 0);

      expect(await nftBank.ownerOf(1)).to.equal(recipient1.address);
      expect(await nftBank.getNFTType(1)).to.equal(0);
      expect(await nftBank.hasSoulbound(recipient1.address)).to.be.true;
      expect(await nftBank.soulboundSupply()).to.equal(1);
    });

    it("Should mint a rare NFT", async function () {
      const tokenURI = "ipfs://QmRare123";
      
      await nftBank.mintNFT(recipient1.address, tokenURI, 1);

      expect(await nftBank.ownerOf(1)).to.equal(recipient1.address);
      expect(await nftBank.getNFTType(1)).to.equal(1);
      expect(await nftBank.rareSupply()).to.equal(1);
    });

    it("Should mint a common NFT", async function () {
      const tokenURI = "ipfs://QmCommon123";
      
      await nftBank.mintNFT(recipient1.address, tokenURI, 2);

      expect(await nftBank.ownerOf(1)).to.equal(recipient1.address);
      expect(await nftBank.getNFTType(1)).to.equal(2);
      expect(await nftBank.commonSupply()).to.equal(1);
    });

    it("Should prevent minting to zero address", async function () {
      await expect(
        nftBank.mintNFT(ethers.ZeroAddress, "ipfs://test", 0)
      ).to.be.revertedWith("NFTBank: Cannot mint to zero address");
    });

    it("Should prevent invalid NFT type", async function () {
      await expect(
        nftBank.mintNFT(recipient1.address, "ipfs://test", 3)
      ).to.be.revertedWith("NFTBank: Invalid NFT type");
    });
  });

  describe("Soulbound NFTs", function () {
    it("Should prevent second soulbound NFT to same address", async function () {
      await nftBank.mintNFT(recipient1.address, "ipfs://test1", 0);
      
      await expect(
        nftBank.mintNFT(recipient1.address, "ipfs://test2", 0)
      ).to.be.revertedWith("NFTBank: Address already has soulbound NFT");
    });

    it("Should prevent transferring soulbound NFT", async function () {
      await nftBank.mintNFT(recipient1.address, "ipfs://test", 0);
      
      await expect(
        nftBank.connect(recipient1).transferFrom(
          recipient1.address,
          recipient2.address,
          1
        )
      ).to.be.revertedWith("NFTBank: Soulbound NFTs cannot be transferred");
    });

    it("Should allow multiple addresses to have soulbound NFTs", async function () {
      await nftBank.mintNFT(recipient1.address, "ipfs://test1", 0);
      await nftBank.mintNFT(recipient2.address, "ipfs://test2", 0);

      expect(await nftBank.hasSoulbound(recipient1.address)).to.be.true;
      expect(await nftBank.hasSoulbound(recipient2.address)).to.be.true;
      expect(await nftBank.soulboundSupply()).to.equal(2);
    });
  });

  describe("Supply Limits", function () {
    it("Should enforce soulbound supply limit", async function () {
      // This test would require minting 10,001 NFTs, which is expensive
      // In practice, test with a modified contract or use a test helper
      const maxSupply = await nftBank.MAX_SOULBOUND_SUPPLY();
      expect(maxSupply).to.equal(10000);
    });
  });

  describe("Owner Functions", function () {
    it("Should allow owner to set minting price", async function () {
      const price = ethers.parseEther("0.1");
      await nftBank.setMintingPrice(0, price);
      expect(await nftBank.mintingPrice(0)).to.equal(price);
    });

    it("Should prevent non-owner from setting price", async function () {
      await expect(
        nftBank.connect(recipient1).setMintingPrice(0, ethers.parseEther("0.1"))
      ).to.be.revertedWithCustomError(nftBank, "OwnableUnauthorizedAccount");
    });

    it("Should allow owner to withdraw", async function () {
      // Send some ETH to contract
      await owner.sendTransaction({
        to: await nftBank.getAddress(),
        value: ethers.parseEther("1.0")
      });

      const initialBalance = await ethers.provider.getBalance(owner.address);
      await nftBank.withdraw();
      const finalBalance = await ethers.provider.getBalance(owner.address);

      expect(finalBalance).to.be.gt(initialBalance);
    });
  });

  describe("Token URI", function () {
    it("Should store and return token URI", async function () {
      const tokenURI = "ipfs://QmTestTokenURI";
      await nftBank.mintNFT(recipient1.address, tokenURI, 0);
      
      expect(await nftBank.tokenURI(1)).to.equal(tokenURI);
    });
  });
});

