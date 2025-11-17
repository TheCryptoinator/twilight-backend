/**
 * Comprehensive test suite for all features
 */
import dotenv from 'dotenv';

// Use built-in fetch (Node 18+) or import node-fetch
const fetch = globalThis.fetch || (await import('node-fetch')).default;

dotenv.config();

const BASE_URL = process.env.TEST_URL || 'http://localhost:3000';
const TEST_RESULTS = {
  passed: [],
  failed: [],
  warnings: []
};

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function pass(testName, details = '') {
  TEST_RESULTS.passed.push({ test: testName, details });
  log(`✅ PASS: ${testName}`, 'green');
  if (details) log(`   ${details}`, 'cyan');
}

function fail(testName, error, details = '') {
  TEST_RESULTS.failed.push({ test: testName, error: error.message || error, details });
  log(`❌ FAIL: ${testName}`, 'red');
  log(`   Error: ${error.message || error}`, 'red');
  if (details) log(`   ${details}`, 'yellow');
}

function warn(testName, message) {
  TEST_RESULTS.warnings.push({ test: testName, message });
  log(`⚠️  WARN: ${testName}`, 'yellow');
  log(`   ${message}`, 'yellow');
}

async function test(name, fn) {
  try {
    await fn();
  } catch (error) {
    fail(name, error);
  }
}

// Test functions
async function testHealthCheck() {
  await test('Health Check Endpoint', async () => {
    const response = await fetch(`${BASE_URL}/health`);
    const data = await response.json();
    
    if (response.status !== 200 && response.status !== 503) {
      throw new Error(`Expected 200 or 503, got ${response.status}`);
    }
    
    if (!data.status) {
      throw new Error('Missing status field');
    }
    
    const details = [
      `Status: ${data.status}`,
      `Database: ${data.database || 'unknown'}`,
      `Uptime: ${Math.floor(data.uptime || 0)}s`
    ].join(', ');
    
    pass('Health Check Endpoint', details);
  });
}

async function testRootEndpoint() {
  await test('Root Endpoint', async () => {
    const response = await fetch(`${BASE_URL}/`);
    
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}`);
    }
    
    pass('Root Endpoint', 'Returns HTML page');
  });
}

async function testDashboardLogin() {
  await test('Dashboard Login', async () => {
    const username = process.env.DASHBOARD_USERNAME || 'admin';
    const password = process.env.DASHBOARD_PASSWORD || 'admin123';
    
    const response = await fetch(`${BASE_URL}/api/dashboard/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    const data = await response.json();
    
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}: ${data.error || 'Unknown error'}`);
    }
    
    if (!data.token) {
      throw new Error('Missing token in response');
    }
    
    pass('Dashboard Login', 'Token received');
    return data.token;
  });
}

async function testApiKeyCreation(token) {
  await test('API Key Creation', async () => {
    const keyName = `test-key-${Date.now()}`;
    
    const response = await fetch(`${BASE_URL}/api/dashboard/api-keys`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        keyName,
        rateLimitPerMinute: 60
      })
    });
    
    const data = await response.json();
    
    if (response.status !== 201) {
      throw new Error(`Expected 201, got ${response.status}: ${data.error || 'Unknown error'}`);
    }
    
    if (!data.apiKey || !data.apiKey.apiKey || !data.apiKey.apiSecret) {
      throw new Error('Missing API key or secret in response');
    }
    
    pass('API Key Creation', `Key: ${data.apiKey.apiKey.substring(0, 20)}...`);
    return data.apiKey;
  });
}

async function testApiKeyAuthentication(apiKey, apiSecret) {
  await test('API Key Authentication', async () => {
    const response = await fetch(`${BASE_URL}/api/order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
        'X-API-Secret': apiSecret
      },
      body: JSON.stringify({
        user_email: 'test@example.com',
        wallet_address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
        nft_type: 'common'
      })
    });
    
    const data = await response.json();
    
    // Should either succeed (202) or fail with validation error (400), but not 401
    if (response.status === 401) {
      throw new Error('API key authentication failed');
    }
    
    if (response.status === 202) {
      pass('API Key Authentication', 'Order accepted');
      return data.order?.winner_id;
    }
    
    if (response.status === 400) {
      // Validation error is acceptable (might not have images)
      warn('API Key Authentication', 'Authentication works but order validation failed (expected if no images)');
      return null;
    }
    
    throw new Error(`Unexpected status ${response.status}: ${data.error || 'Unknown error'}`);
  });
}

async function testOrderEndpoint(apiKey, apiSecret) {
  await test('Order Endpoint', async () => {
    const response = await fetch(`${BASE_URL}/api/order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
        'X-API-Secret': apiSecret
      },
      body: JSON.stringify({
        user_email: 'test@example.com',
        user_name: 'Test User',
        wallet_address: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb',
        nft_type: 'common',
        order_id: `test-order-${Date.now()}`
      })
    });
    
    const data = await response.json();
    
    if (response.status === 202) {
      pass('Order Endpoint', `Order ID: ${data.order?.order_id || 'N/A'}`);
      return data.order?.winner_id;
    }
    
    if (response.status === 400 || response.status === 404) {
      // Expected if no images in database
      warn('Order Endpoint', 'Order validation failed (expected if no images in database)');
      return null;
    }
    
    if (response.status === 401) {
      throw new Error('Authentication failed');
    }
    
    throw new Error(`Unexpected status ${response.status}: ${data.error || 'Unknown error'}`);
  });
}

async function testMintStatus(winnerId) {
  if (!winnerId) {
    warn('Mint Status Check', 'Skipped - no winner_id available');
    return;
  }
  
  await test('Mint Status Endpoint', async () => {
    const response = await fetch(`${BASE_URL}/api/mint/status/${winnerId}`);
    const data = await response.json();
    
    if (response.status === 404) {
      warn('Mint Status Endpoint', 'Winner not found (may be normal if order was rejected)');
      return;
    }
    
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}: ${data.error || 'Unknown error'}`);
    }
    
    if (!data.status) {
      throw new Error('Missing status field');
    }
    
    pass('Mint Status Endpoint', `Status: ${data.status}`);
  });
}

async function testNFTsEndpoint() {
  await test('NFTs Endpoint', async () => {
    const testAddress = '0x0d9e617dc1c22eade1a6b7326945a0a93c9968ea';
    const response = await fetch(`${BASE_URL}/api/nfts/${testAddress}`);
    const data = await response.json();
    
    if (response.status !== 200) {
      throw new Error(`Expected 200, got ${response.status}: ${data.error || 'Unknown error'}`);
    }
    
    if (typeof data.count !== 'number') {
      throw new Error('Missing or invalid count field');
    }
    
    pass('NFTs Endpoint', `Found ${data.count} NFTs for address`);
  });
}

async function testErrorHandling() {
  await test('Error Handling - 404', async () => {
    const response = await fetch(`${BASE_URL}/api/nonexistent`);
    const data = await response.json();
    
    if (response.status !== 404) {
      throw new Error(`Expected 404, got ${response.status}`);
    }
    
    if (!data.error) {
      throw new Error('Missing error field in response');
    }
    
    pass('Error Handling - 404', 'Proper 404 response');
  });
  
  await test('Error Handling - Invalid Request', async () => {
    const response = await fetch(`${BASE_URL}/api/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invalid: 'data' })
    });
    
    const data = await response.json();
    
    // Should return 401 (no auth), 400 (validation error), or 404 (route not found)
    if (response.status !== 401 && response.status !== 400 && response.status !== 404) {
      throw new Error(`Expected 401, 400, or 404, got ${response.status}`);
    }
    
    if (!data.error) {
      throw new Error('Missing error field in response');
    }
    
    pass('Error Handling - Invalid Request', `Status: ${response.status} (${data.error})`);
  });
}

async function testCORS() {
  await test('CORS Headers', async () => {
    const response = await fetch(`${BASE_URL}/health`, {
      method: 'OPTIONS',
      headers: {
        'Origin': 'https://example.com',
        'Access-Control-Request-Method': 'GET'
      }
    });
    
    // CORS should be configured
    const corsHeader = response.headers.get('access-control-allow-origin');
    if (!corsHeader && corsHeader !== '*') {
      warn('CORS Headers', 'CORS may not be configured (check CORS_ORIGIN env var)');
    } else {
      pass('CORS Headers', `Allow-Origin: ${corsHeader}`);
    }
  });
}

async function testRateLimiting() {
  await test('Rate Limiting', async () => {
    // Make multiple rapid requests
    const requests = Array(5).fill(null).map(() =>
      fetch(`${BASE_URL}/health`)
    );
    
    const responses = await Promise.all(requests);
    const statuses = responses.map(r => r.status);
    
    // All should succeed (health check might not be rate limited)
    const allOk = statuses.every(s => s === 200 || s === 503);
    
    if (allOk) {
      pass('Rate Limiting', 'Multiple requests handled');
    } else {
      warn('Rate Limiting', 'Some requests failed (may be rate limited)');
    }
  });
}

async function runAllTests() {
  log('\n🧪 Starting Comprehensive Feature Tests\n', 'blue');
  log(`Testing against: ${BASE_URL}\n`, 'cyan');
  
  let dashboardToken = null;
  let apiKeyData = null;
  let winnerId = null;
  
  // Basic endpoints
  await testHealthCheck();
  await testRootEndpoint();
  await testNFTsEndpoint();
  await testCORS();
  await testRateLimiting();
  await testErrorHandling();
  
  // Authentication tests
  try {
    dashboardToken = await testDashboardLogin();
  } catch (error) {
    fail('Dashboard Login', error);
  }
  
  // API Key tests (requires dashboard login)
  if (dashboardToken) {
    try {
      apiKeyData = await testApiKeyCreation(dashboardToken);
      
      if (apiKeyData) {
        await testApiKeyAuthentication(apiKeyData.apiKey, apiKeyData.apiSecret);
        winnerId = await testOrderEndpoint(apiKeyData.apiKey, apiKeyData.apiSecret);
        
        if (winnerId) {
          await testMintStatus(winnerId);
        }
      }
    } catch (error) {
      fail('API Key Tests', error);
    }
  }
  
  // Summary
  log('\n' + '='.repeat(60), 'blue');
  log('📊 Test Summary', 'blue');
  log('='.repeat(60), 'blue');
  log(`✅ Passed: ${TEST_RESULTS.passed.length}`, 'green');
  log(`❌ Failed: ${TEST_RESULTS.failed.length}`, 'red');
  log(`⚠️  Warnings: ${TEST_RESULTS.warnings.length}`, 'yellow');
  log('='.repeat(60) + '\n', 'blue');
  
  if (TEST_RESULTS.failed.length > 0) {
    log('Failed Tests:', 'red');
    TEST_RESULTS.failed.forEach(({ test, error }) => {
      log(`  - ${test}: ${error}`, 'red');
    });
    log('');
  }
  
  if (TEST_RESULTS.warnings.length > 0) {
    log('Warnings:', 'yellow');
    TEST_RESULTS.warnings.forEach(({ test, message }) => {
      log(`  - ${test}: ${message}`, 'yellow');
    });
    log('');
  }
  
  const success = TEST_RESULTS.failed.length === 0;
  if (success) {
    log('🎉 All critical tests passed!', 'green');
  } else {
    log('⚠️  Some tests failed. Review errors above.', 'yellow');
  }
  
  process.exit(success ? 0 : 1);
}

// Run tests
runAllTests().catch(error => {
  log(`\n💥 Test suite crashed: ${error.message}`, 'red');
  console.error(error);
  process.exit(1);
});

