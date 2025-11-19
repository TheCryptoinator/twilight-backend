import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: `${__dirname}/../.env` });

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000';
const TEST_WALLET = process.env.TEST_WALLET || '0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea';
const TEST_EMAIL = process.env.TEST_EMAIL || 'test@example.com';
const TEST_NAME = process.env.TEST_NAME || 'Test User';

/**
 * Test minting one of each NFT type via backend API
 */
async function testMintAllTypes() {
  const nftTypes = ['soulbound', 'rare', 'common'];
  const results = [];

  console.log('\n' + '='.repeat(60));
  console.log('🧪 Testing NFT Minting - One of Each Type');
  console.log('='.repeat(60));
  console.log(`API Base URL: ${API_BASE_URL}`);
  console.log(`Test Wallet: ${TEST_WALLET}`);
  console.log(`Test Email: ${TEST_EMAIL}\n`);

  for (let i = 0; i < nftTypes.length; i++) {
    const nftType = nftTypes[i];
    console.log('\n' + '-'.repeat(60));
    console.log(`🎨 Testing ${nftType.toUpperCase()} NFT (${i + 1}/${nftTypes.length})`);
    console.log('-'.repeat(60));

    try {
      // Call the webhook endpoint
      const response = await fetch(`${API_BASE_URL}/api/mint/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_email: `${nftType}_${TEST_EMAIL}`,
          user_name: `${TEST_NAME} - ${nftType}`,
          wallet_address: TEST_WALLET,
          nft_type: nftType,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Unknown error');
      }

      if (data.winner_id) {
        console.log(`✅ Order created successfully!`);
        console.log(`   Winner ID: ${data.winner_id}`);
        console.log(`   Status: ${data.status || 'minting_started'}`);

        // Poll for status
        console.log(`\n⏳ Polling for mint status...`);
        const status = await pollMintStatus(data.winner_id, 30, 2000);

        if (status.status === 'completed') {
          console.log(`\n🎉 ${nftType.toUpperCase()} NFT Minted Successfully!`);
          console.log(`   NFT ID: ${status.nft_id}`);
          console.log(`   Transaction: ${status.transaction_hash}`);
          if (status.blockdag_explorer_url) {
            console.log(`   Explorer: ${status.blockdag_explorer_url}`);
          }
          results.push({
            type: nftType,
            success: true,
            winner_id: data.winner_id,
            nft_id: status.nft_id,
            transaction_hash: status.transaction_hash,
          });
        } else if (status.status === 'failed') {
          console.log(`\n❌ ${nftType.toUpperCase()} NFT Minting Failed`);
          console.log(`   Error: ${status.error_message || 'Unknown error'}`);
          results.push({
            type: nftType,
            success: false,
            winner_id: data.winner_id,
            error: status.error_message || 'Unknown error',
          });
        } else {
          console.log(`\n⏸️  ${nftType.toUpperCase()} NFT still processing...`);
          console.log(`   Status: ${status.status}`);
          results.push({
            type: nftType,
            success: false,
            winner_id: data.winner_id,
            status: status.status,
            message: 'Still processing',
          });
        }
      } else {
        throw new Error('No winner_id in response');
      }
    } catch (error) {
      console.error(`\n❌ Error testing ${nftType} NFT:`);
      console.error(`   ${error.message}`);
      results.push({
        type: nftType,
        success: false,
        error: error.message,
      });
    }

    // Small delay between tests
    if (i < nftTypes.length - 1) {
      console.log(`\n⏸️  Waiting 3 seconds before next test...`);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 Test Summary');
  console.log('='.repeat(60));

  for (const result of results) {
    if (result.success) {
      console.log(`✅ ${result.type.toUpperCase()}: Success`);
      console.log(`   NFT ID: ${result.nft_id}`);
      console.log(`   TX: ${result.transaction_hash}`);
    } else {
      console.log(`❌ ${result.type.toUpperCase()}: Failed`);
      if (result.error) {
        console.log(`   Error: ${result.error}`);
      } else if (result.status) {
        console.log(`   Status: ${result.status}`);
      }
    }
  }

  const successCount = results.filter((r) => r.success).length;
  console.log(`\n📈 Success Rate: ${successCount}/${results.length}`);

  return results;
}

/**
 * Poll mint status until complete or failed
 */
async function pollMintStatus(winnerId, maxAttempts = 30, interval = 2000) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/mint/status/${winnerId}`);
      const status = await response.json();

      if (status.status === 'completed' || status.status === 'failed') {
        return status;
      }

      // Show progress every 5 attempts
      if (i > 0 && i % 5 === 0) {
        process.stdout.write(`   (${i}/${maxAttempts}) Still processing...\r`);
      }

      await new Promise((resolve) => setTimeout(resolve, interval));
    } catch (error) {
      console.error(`\n   Error polling status: ${error.message}`);
      return { status: 'error', error_message: error.message };
    }
  }

  return { status: 'timeout', error_message: 'Minting timeout' };
}

// Run the test
testMintAllTypes()
  .then((results) => {
    const allSuccess = results.every((r) => r.success);
    process.exit(allSuccess ? 0 : 1);
  })
  .catch((error) => {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  });

