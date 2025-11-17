# IPFS Integration Guide

This document explains how IPFS is integrated into the NFT Minting Backend and the hybrid storage architecture.

## Overview

The application uses a **hybrid storage approach**:
- **IPFS**: Decentralized storage for NFT images and metadata
- **PostgreSQL**: Relational data requiring queries (winners, API keys)
- **Filesystem**: Local image storage and metadata backup

## Why Hybrid Architecture?

### IPFS Benefits
- Decentralized and permanent storage
- Content-addressed (immutable)
- No single point of failure
- Global accessibility
- Perfect for NFT metadata and images

### PostgreSQL Benefits
- Fast queries and relationships
- Transaction support
- ACID compliance
- Status tracking
- API key management

### Filesystem Benefits
- Fast local access
- Backup/redundancy
- Development simplicity
- Fallback option

## IPFS Service

### Location
`src/services/ipfs.js`

### Configuration

Environment variables:
```env
IPFS_PROJECT_ID=your-infura-project-id
IPFS_SECRET=your-infura-secret
IPFS_URL=https://ipfs.infura.io:5001/api/v0
IPFS_GATEWAY_URL=https://ipfs.io/ipfs/
```

### Supported Providers

1. **Infura IPFS** (Default)
   - Requires project ID and secret
   - Reliable and fast
   - Recommended for production

2. **Pinata**
   - Alternative provider
   - Set `PINATA_API_KEY` and `PINATA_SECRET_KEY`
   - Custom implementation needed

3. **Public Gateway** (Development)
   - No authentication required
   - Less reliable
   - Good for testing

## IPFS Methods

### 1. Upload Image

```javascript
const ipfsService = getIPFSService();
const result = await ipfsService.uploadImage('/images/common/nft.png');

// Result:
{
  success: true,
  ipfsHash: 'QmXxxxx...',
  ipfsUrl: 'https://ipfs.io/ipfs/QmXxxxx...'
}
```

**Process:**
1. Read image file from filesystem or fetch from URL
2. Convert to buffer
3. Upload to IPFS with pinning
4. Get CID (Content Identifier)
5. Return hash and gateway URL

**Features:**
- Automatic pinning (content persists)
- CID version 1 (future-proof)
- Retry logic with exponential backoff
- Error handling

### 2. Upload Metadata

```javascript
const metadata = {
  name: "My NFT",
  description: "A rare NFT",
  image: "ipfs://QmXxxxx...",
  attributes: [...]
};

const result = await ipfsService.uploadMetadata(metadata);
```

**Process:**
1. Convert metadata object to JSON string
2. Convert to buffer
3. Upload to IPFS
4. Return hash and URL

### 3. Upload JSON Data

```javascript
const data = {
  config: {...},
  index: [...]
};

const result = await ipfsService.uploadJSON(data);
```

**Use Cases:**
- Configuration storage
- Metadata indexes
- Image bank metadata (optional)
- Any structured data

### 4. Retrieve JSON Data

```javascript
const result = await ipfsService.getJSON('QmXxxxx...');

// Result:
{
  success: true,
  data: { ... }
}
```

**Process:**
1. Construct IPFS gateway URL
2. Fetch JSON content
3. Parse and return

## Image Bank IPFS Integration

### Optional IPFS Storage

The ImageBank model supports optional IPFS storage:

```javascript
// Create with IPFS
const image = await ImageBank.create({
  image_name: "My NFT",
  image_type: "rare",
  filename: "nft.png"
}, true); // Second parameter enables IPFS
```

**What Happens:**
1. Image metadata created
2. Metadata uploaded to IPFS (if enabled)
3. IPFS hash stored in image data
4. Filesystem backup still created
5. Both available for retrieval

**Benefits:**
- Decentralized metadata storage
- Redundancy (filesystem + IPFS)
- Future-proof
- Optional (backward compatible)

## NFT Minting Flow with IPFS

### Complete Flow

1. **Image Upload**
   ```
   Local Image → IPFS Upload → IPFS Hash
   ```

2. **Metadata Creation**
   ```json
   {
     "name": "NFT Name",
     "description": "...",
     "image": "ipfs://QmXxxxx...",  // IPFS hash from step 1
     "attributes": [...]
   }
   ```

3. **Metadata Upload**
   ```
   Metadata JSON → IPFS Upload → IPFS Hash
   ```

4. **Blockchain Minting**
   ```
   Smart Contract.mintNFT(
     recipient,
     "ipfs://QmYyyyy...",  // Metadata IPFS hash
     nftType
   )
   ```

5. **Storage**
   ```
   Database stores:
   - IPFS hash (metadata)
   - IPFS URL (for display)
   - Transaction hash
   - NFT ID
   ```

## IPFS Hash Formats

### CID (Content Identifier)
- Format: `QmXxxxx...` (CIDv0) or `bafybeixxxxx...` (CIDv1)
- Content-addressed (hash of content)
- Immutable (same content = same hash)

### IPFS URLs

1. **IPFS Protocol**
   ```
   ipfs://QmXxxxx...
   ```

2. **HTTP Gateway**
   ```
   https://ipfs.io/ipfs/QmXxxxx...
   https://gateway.pinata.cloud/ipfs/QmXxxxx...
   ```

3. **Custom Gateway**
   ```
   https://your-gateway.com/ipfs/QmXxxxx...
   ```

## Retry Logic

### Implementation

```javascript
import { retryWithBackoff } from '../utils/retry.js';

const result = await retryWithBackoff(
  () => ipfs.add(buffer, { pin: true, cidVersion: 1 }),
  'IPFS upload'
);
```

### Retry Strategy

- **Max Attempts**: 3
- **Initial Delay**: 1 second
- **Backoff**: Exponential (2x)
- **Retries On**:
  - Network errors (ECONNREFUSED, ETIMEDOUT)
  - Rate limits
  - Temporary failures

### Non-Retryable Errors

- Authentication failures
- Invalid data
- Permanent errors

## Error Handling

### Upload Failures

```javascript
const result = await ipfsService.uploadImage(path);

if (!result.success) {
  logger.error('IPFS upload failed', { error: result.error });
  // Handle error (retry, fallback, etc.)
}
```

### Gateway Failures

If IPFS gateway is unavailable:
- Content still on IPFS network
- Try alternative gateway
- Use different provider's gateway

## Best Practices

### 1. Always Pin Content

```javascript
ipfs.add(buffer, { pin: true })
```

Pinning ensures content persists on IPFS nodes.

### 2. Use CIDv1

```javascript
ipfs.add(buffer, { cidVersion: 1 })
```

CIDv1 is more future-proof and supports different bases.

### 3. Store Both Hash and URL

```javascript
{
  ipfsHash: 'QmXxxxx...',      // For blockchain
  ipfsUrl: 'https://ipfs.io/ipfs/QmXxxxx...'  // For display
}
```

### 4. Implement Fallbacks

- Try primary gateway
- Fallback to alternative gateway
- Use filesystem as last resort

### 5. Monitor IPFS Health

- Track upload success rates
- Monitor gateway availability
- Log IPFS errors

## Migration to IPFS

### Current State

- Images: Filesystem + IPFS
- Metadata: IPFS only
- Image Bank Metadata: Filesystem (optional IPFS)

### Future Enhancements

1. **Full IPFS Migration**
   - Store all metadata in IPFS
   - Use IPFS as primary source
   - Filesystem as backup

2. **IPFS Indexing**
   - Create IPFS index of all images
   - Query IPFS for image lists
   - Decentralized image bank

3. **IPFS Pinning Service**
   - Dedicated pinning service
   - Multiple pinning providers
   - Redundancy

## Troubleshooting

### Common Issues

1. **Upload Timeout**
   - Check network connection
   - Verify IPFS provider status
   - Increase timeout values

2. **Authentication Errors**
   - Verify IPFS_PROJECT_ID and IPFS_SECRET
   - Check credentials are valid
   - Ensure proper encoding

3. **Gateway Unavailable**
   - Try alternative gateway
   - Use different provider
   - Check gateway status

4. **Content Not Found**
   - Verify hash is correct
   - Check if content is pinned
   - Try different gateway

## Performance Optimization

### Caching

- Cache IPFS hashes locally
- Store gateway URLs
- Avoid redundant uploads

### Batch Operations

- Upload multiple files in parallel
- Use IPFS batch API if available
- Optimize metadata structure

### Gateway Selection

- Use closest gateway
- Implement gateway health checks
- Rotate between gateways

## Security Considerations

### Content Verification

- Verify IPFS hash matches content
- Validate metadata structure
- Check for malicious content

### Access Control

- IPFS content is public by default
- Use encryption for sensitive data
- Implement access tokens if needed

## Example: Complete NFT Creation

```javascript
// 1. Upload image
const imageResult = await ipfsService.uploadImage('/images/rare/nft.png');
// imageResult.ipfsHash = 'QmImage...'

// 2. Create metadata
const metadata = {
  name: "Rare NFT",
  description: "A rare NFT",
  image: `ipfs://${imageResult.ipfsHash}`,
  attributes: [
    { trait_type: "Type", value: "rare" }
  ]
};

// 3. Upload metadata
const metadataResult = await ipfsService.uploadMetadata(metadata);
// metadataResult.ipfsHash = 'QmMetadata...'

// 4. Mint on blockchain
const mintResult = await blockchainService.mintNFT(
  walletAddress,
  `ipfs://${metadataResult.ipfsHash}`,
  'rare'
);

// 5. Store in database
await Winner.update(winnerId, {
  ipfs_hash: metadataResult.ipfsHash,
  ipfs_metadata_url: metadataResult.ipfsUrl,
  nft_id: mintResult.nftId,
  transaction_hash: mintResult.transactionId
});
```

## Conclusion

The hybrid IPFS + PostgreSQL + Filesystem architecture provides:
- **Reliability**: Multiple storage layers
- **Performance**: Fast local access
- **Decentralization**: IPFS for permanence
- **Flexibility**: Optional IPFS features
- **Scalability**: Can migrate fully to IPFS

This approach ensures the system works reliably while providing a path to full decentralization.

