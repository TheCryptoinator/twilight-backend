-- Image Bank Table - Stores images that will become NFTs
CREATE TABLE IF NOT EXISTS image_bank (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    image_name VARCHAR(255) NOT NULL,
    image_url TEXT NOT NULL,
    image_type VARCHAR(50) NOT NULL CHECK (image_type IN ('common', 'rare', 'soulbound')),
    description TEXT,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Winners Table - Stores winner information from external app
CREATE TABLE IF NOT EXISTS winners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_email VARCHAR(255) NOT NULL,
    user_name VARCHAR(255),
    wallet_address VARCHAR(255) NOT NULL,
    image_bank_id UUID REFERENCES image_bank(id),
    nft_type VARCHAR(50) NOT NULL CHECK (nft_type IN ('common', 'rare', 'soulbound')),
    nft_id VARCHAR(255),
    transaction_hash VARCHAR(255),
    ipfs_hash VARCHAR(255),
    ipfs_metadata_url TEXT,
    blockdag_explorer_url TEXT,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'minting', 'completed', 'failed')),
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Mint Requests Table - Tracks all minting operations
CREATE TABLE IF NOT EXISTS mint_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    winner_id UUID REFERENCES winners(id) ON DELETE CASCADE,
    image_bank_id UUID REFERENCES image_bank(id),
    nft_type VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    transaction_hash VARCHAR(255),
    nft_id VARCHAR(255),
    ipfs_hash VARCHAR(255),
    ipfs_metadata_url TEXT,
    error_message TEXT,
    is_manual BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- API Keys Table - For external app authentication
CREATE TABLE IF NOT EXISTS api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key_name VARCHAR(255) NOT NULL,
    api_key VARCHAR(255) UNIQUE NOT NULL,
    api_secret VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    last_used_at TIMESTAMP,
    usage_count INTEGER DEFAULT 0,
    rate_limit_per_minute INTEGER DEFAULT 60,
    allowed_ips TEXT[], -- Array of allowed IP addresses (NULL = all IPs)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(255) -- Admin username who created it
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_image_bank_type ON image_bank(image_type);
CREATE INDEX IF NOT EXISTS idx_winners_email ON winners(user_email);
CREATE INDEX IF NOT EXISTS idx_winners_wallet ON winners(wallet_address);
CREATE INDEX IF NOT EXISTS idx_winners_status ON winners(status);
CREATE INDEX IF NOT EXISTS idx_winners_nft_id ON winners(nft_id);
CREATE INDEX IF NOT EXISTS idx_mint_requests_status ON mint_requests(status);
CREATE INDEX IF NOT EXISTS idx_mint_requests_winner_id ON mint_requests(winner_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_key ON api_keys(api_key);
CREATE INDEX IF NOT EXISTS idx_api_keys_active ON api_keys(is_active);
