import pool from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

export class MintRequest {
  static async create({ mint_id, event_id, user_id, prize_id }) {
    const query = `
      INSERT INTO mint_requests (id, mint_id, event_id, user_id, prize_id, status)
      VALUES ($1, $2, $3, $4, $5, 'pending')
      RETURNING *
    `;
    
    const values = [uuidv4(), mint_id, event_id, user_id, prize_id];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findByMintId(mint_id) {
    const query = 'SELECT * FROM mint_requests WHERE mint_id = $1';
    const result = await pool.query(query, [mint_id]);
    return result.rows[0];
  }

  static async updateStatus(mint_id, updates) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    if (updates.status) {
      fields.push(`status = $${paramCount++}`);
      values.push(updates.status);
    }
    if (updates.transaction_id) {
      fields.push(`transaction_id = $${paramCount++}`);
      values.push(updates.transaction_id);
    }
    if (updates.nft_id) {
      fields.push(`nft_id = $${paramCount++}`);
      values.push(updates.nft_id);
    }
    if (updates.metadata_url) {
      fields.push(`metadata_url = $${paramCount++}`);
      values.push(updates.metadata_url);
    }
    if (updates.error_message) {
      fields.push(`error_message = $${paramCount++}`);
      values.push(updates.error_message);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(mint_id);

    const query = `
      UPDATE mint_requests 
      SET ${fields.join(', ')}
      WHERE mint_id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }
}

