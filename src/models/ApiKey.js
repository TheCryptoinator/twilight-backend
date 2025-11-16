import pool from '../config/database.js';
import crypto from 'crypto';

export class ApiKey {
  /**
   * Generate a new API key and secret
   */
  static generateKeyPair() {
    const apiKey = `bdag_${crypto.randomBytes(32).toString('hex')}`;
    const apiSecret = crypto.randomBytes(64).toString('hex');
    return { apiKey, apiSecret };
  }

  /**
   * Create a new API key
   */
  static async create({ keyName, createdBy, rateLimitPerMinute = 60, allowedIps = null }) {
    const { apiKey, apiSecret } = this.generateKeyPair();
    const hashedSecret = crypto.createHash('sha256').update(apiSecret).digest('hex');

    const query = `
      INSERT INTO api_keys (key_name, api_key, api_secret, rate_limit_per_minute, allowed_ips, created_by)
      VALUES ($1, $2, $3, $4, $5::text[], $6)
      RETURNING id, key_name, api_key, is_active, rate_limit_per_minute, created_at, created_by
    `;

    const result = await pool.query(query, [
      keyName,
      apiKey,
      hashedSecret,
      rateLimitPerMinute,
      allowedIps && allowedIps.length > 0 ? allowedIps : null,
      createdBy
    ]);

    return {
      ...result.rows[0],
      apiSecret // Return the plain secret only once
    };
  }

  /**
   * Find API key by key string
   */
  static async findByKey(apiKey) {
    const query = 'SELECT *, CASE WHEN allowed_ips IS NULL THEN NULL ELSE allowed_ips::text[] END as allowed_ips FROM api_keys WHERE api_key = $1';
    const result = await pool.query(query, [apiKey]);
    if (result.rows[0]) {
      // Parse allowed_ips if it's a string
      if (typeof result.rows[0].allowed_ips === 'string') {
        try {
          result.rows[0].allowed_ips = JSON.parse(result.rows[0].allowed_ips);
        } catch {
          result.rows[0].allowed_ips = null;
        }
      }
    }
    return result.rows[0] || null;
  }

  /**
   * Verify API key and secret
   */
  static async verify(apiKey, apiSecret) {
    const keyRecord = await this.findByKey(apiKey);
    if (!keyRecord || !keyRecord.is_active) {
      return null;
    }

    const hashedSecret = crypto.createHash('sha256').update(apiSecret).digest('hex');
    if (keyRecord.api_secret !== hashedSecret) {
      return null;
    }

    // Update last used and increment usage count
    await pool.query(
      'UPDATE api_keys SET last_used_at = CURRENT_TIMESTAMP, usage_count = usage_count + 1 WHERE id = $1',
      [keyRecord.id]
    );

    return keyRecord;
  }

  /**
   * Get all API keys
   */
  static async findAll() {
    const query = `
      SELECT id, key_name, api_key, is_active, last_used_at, usage_count, 
             rate_limit_per_minute, 
             CASE WHEN allowed_ips IS NULL THEN NULL ELSE allowed_ips::text[] END as allowed_ips,
             created_at, created_by
      FROM api_keys
      ORDER BY created_at DESC
    `;
    const result = await pool.query(query);
    return result.rows.map(row => {
      // Parse allowed_ips if it's a string
      if (typeof row.allowed_ips === 'string') {
        try {
          row.allowed_ips = JSON.parse(row.allowed_ips);
        } catch {
          row.allowed_ips = null;
        }
      }
      return row;
    });
  }

  /**
   * Get API key by ID
   */
  static async findById(id) {
    const query = 'SELECT * FROM api_keys WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  /**
   * Update API key
   */
  static async update(id, updates) {
    const allowedFields = ['key_name', 'is_active', 'rate_limit_per_minute', 'allowed_ips'];
    const fields = [];
    const values = [];
    let paramCount = 1;

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        fields.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `UPDATE api_keys SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`;
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  /**
   * Delete API key
   */
  static async delete(id) {
    const query = 'DELETE FROM api_keys WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  /**
   * Check if IP is allowed
   */
  static isIpAllowed(keyRecord, ipAddress) {
    if (!keyRecord.allowed_ips || keyRecord.allowed_ips.length === 0) {
      return true; // No restrictions
    }
    return keyRecord.allowed_ips.includes(ipAddress);
  }
}

