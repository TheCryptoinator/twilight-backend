// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title NFTBank
 * @dev NFT Minting Contract for BlockDAG Prize Draw Integration
 * Supports three NFT types: Soulbound (non-transferable), Rare, and Common
 */
contract NFTBank is ERC721, ERC721URIStorage, Ownable, ReentrancyGuard {
    // NFT Type Enum
    enum NFTType {
        Soulbound,  // 0 - Non-transferable
        Rare,       // 1 - Limited supply, tradable
        Common      // 2 - High supply, tradable
    }

    // Token counter
    uint256 private _tokenIdCounter;

    // Mapping from token ID to NFT type
    mapping(uint256 => NFTType) private _tokenTypes;

    // Mapping to track if an address has a soulbound NFT (one per address)
    mapping(address => bool) private _hasSoulbound;

    // Supply limits for each NFT type
    uint256 public constant MAX_SOULBOUND_SUPPLY = 10000;
    uint256 public constant MAX_RARE_SUPPLY = 1000;
    uint256 public constant MAX_COMMON_SUPPLY = 100000;

    // Current supply counters
    uint256 public soulboundSupply;
    uint256 public rareSupply;
    uint256 public commonSupply;

    // Minting price (can be set by owner, 0 for free minting)
    mapping(NFTType => uint256) public mintingPrice;

    // Events
    event NFTMinted(
        uint256 indexed nft_id,
        address indexed owner_address,
        string metadata,
        NFTType nftType
    );

    event MintFailed(
        string reason,
        address indexed owner_address,
        NFTType nftType
    );

    event NFTTypeChanged(uint256 indexed tokenId, NFTType oldType, NFTType newType);

    /**
     * @dev Constructor
     * @param name Token name
     * @param symbol Token symbol
     * @param initialOwner Initial contract owner
     */
    constructor(
        string memory name,
        string memory symbol,
        address initialOwner
    ) ERC721(name, symbol) Ownable(initialOwner) {
        _tokenIdCounter = 1; // Start token IDs at 1

        // Set default minting prices (0 = free)
        mintingPrice[NFTType.Soulbound] = 0;
        mintingPrice[NFTType.Rare] = 0;
        mintingPrice[NFTType.Common] = 0;
    }

    /**
     * @dev Mint NFT to recipient address
     * @param to Address to receive the NFT
     * @param tokenURI Metadata URI for the NFT
     * @param nftType Type of NFT (0 = Soulbound, 1 = Rare, 2 = Common)
     * @return tokenId The ID of the newly minted token
     */
    function mintNFT(
        address to,
        string memory tokenURI,
        uint256 nftType
    ) public payable nonReentrant returns (uint256) {
        require(to != address(0), "NFTBank: Cannot mint to zero address");
        require(nftType <= 2, "NFTBank: Invalid NFT type");

        NFTType typeEnum = NFTType(nftType);

        // Check supply limits
        if (typeEnum == NFTType.Soulbound) {
            require(soulboundSupply < MAX_SOULBOUND_SUPPLY, "NFTBank: Soulbound supply exhausted");
            require(!_hasSoulbound[to], "NFTBank: Address already has soulbound NFT");
        } else if (typeEnum == NFTType.Rare) {
            require(rareSupply < MAX_RARE_SUPPLY, "NFTBank: Rare supply exhausted");
        } else if (typeEnum == NFTType.Common) {
            require(commonSupply < MAX_COMMON_SUPPLY, "NFTBank: Common supply exhausted");
        }

        // Check minting price
        uint256 price = mintingPrice[typeEnum];
        if (price > 0) {
            require(msg.value >= price, "NFTBank: Insufficient payment");
        }

        // Mint the token
        uint256 tokenId = _tokenIdCounter;
        _tokenIdCounter++;

        _safeMint(to, tokenId);
        _setTokenURI(tokenId, tokenURI);
        _tokenTypes[tokenId] = typeEnum;

        // Update supply counters
        if (typeEnum == NFTType.Soulbound) {
            soulboundSupply++;
            _hasSoulbound[to] = true;
        } else if (typeEnum == NFTType.Rare) {
            rareSupply++;
        } else if (typeEnum == NFTType.Common) {
            commonSupply++;
        }

        // Emit event
        emit NFTMinted(tokenId, to, tokenURI, typeEnum);

        // Refund excess payment
        if (msg.value > price) {
            payable(to).transfer(msg.value - price);
        }

        return tokenId;
    }

    /**
     * @dev Batch mint multiple NFTs (owner only)
     * @param recipients Array of recipient addresses
     * @param tokenURIs Array of metadata URIs
     * @param nftTypes Array of NFT types
     */
    function batchMint(
        address[] memory recipients,
        string[] memory tokenURIs,
        uint256[] memory nftTypes
    ) public onlyOwner {
        require(
            recipients.length == tokenURIs.length && recipients.length == nftTypes.length,
            "NFTBank: Array length mismatch"
        );

        for (uint256 i = 0; i < recipients.length; i++) {
            mintNFT(recipients[i], tokenURIs[i], nftTypes[i]);
        }
    }

    /**
     * @dev Override transfer functions to prevent soulbound NFT transfers
     */
    function _update(
        address to,
        uint256 tokenId,
        address auth
    ) internal override returns (address) {
        // Check if token is soulbound
        if (_tokenTypes[tokenId] == NFTType.Soulbound) {
            // Only allow minting (from zero address) or burning (to zero address)
            require(
                auth == address(0) || to == address(0),
                "NFTBank: Soulbound NFTs cannot be transferred"
            );
        }

        return super._update(to, tokenId, auth);
    }

    /**
     * @dev Get NFT type for a token
     * @param tokenId Token ID
     * @return NFT type (0 = Soulbound, 1 = Rare, 2 = Common)
     */
    function getNFTType(uint256 tokenId) public view returns (uint256) {
        require(_ownerOf(tokenId) != address(0), "NFTBank: Token does not exist");
        return uint256(_tokenTypes[tokenId]);
    }

    /**
     * @dev Check if address has a soulbound NFT
     * @param account Address to check
     * @return True if address has a soulbound NFT
     */
    function hasSoulbound(address account) public view returns (bool) {
        return _hasSoulbound[account];
    }

    /**
     * @dev Get total supply of all NFTs
     * @return Total number of minted tokens
     */
    function totalSupply() public view returns (uint256) {
        return _tokenIdCounter - 1;
    }

    /**
     * @dev Get token ID by owner and index (for enumeration)
     * @param owner Token owner
     * @param index Index in owner's token list
     * @return Token ID
     */
    function getTokenId(address owner, uint256 index) public view returns (uint256) {
        // This is a simplified version - in production, use ERC721Enumerable
        // For now, this would require additional storage
        revert("NFTBank: Use tokenOfOwnerByIndex from ERC721Enumerable");
    }

    /**
     * @dev Set minting price for an NFT type (owner only)
     * @param nftType NFT type
     * @param price New minting price in wei
     */
    function setMintingPrice(NFTType nftType, uint256 price) public onlyOwner {
        mintingPrice[nftType] = price;
    }

    /**
     * @dev Withdraw contract balance (owner only)
     */
    function withdraw() public onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "NFTBank: No funds to withdraw");
        payable(owner()).transfer(balance);
    }

    /**
     * @dev Override tokenURI to use ERC721URIStorage
     */
    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    /**
     * @dev Override supportsInterface
     */
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

    /**
     * @dev Burn token (only owner of token or contract owner)
     */
    function burn(uint256 tokenId) public {
        require(
            _isAuthorized(_ownerOf(tokenId), msg.sender, tokenId),
            "NFTBank: Not authorized to burn"
        );

        NFTType tokenType = _tokenTypes[tokenId];

        // Update supply counters
        if (tokenType == NFTType.Soulbound) {
            soulboundSupply--;
            _hasSoulbound[_ownerOf(tokenId)] = false;
        } else if (tokenType == NFTType.Rare) {
            rareSupply--;
        } else if (tokenType == NFTType.Common) {
            commonSupply--;
        }

        _burn(tokenId);
    }
}

