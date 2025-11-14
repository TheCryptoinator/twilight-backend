import pool from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

export class Winner {
  static async create({ user_email, user_name, wallet_address, image_bank_id, nft_type }) {
    const query = `
      INSERT INTO winners (id, user_email, user_name, wallet_address, image_bank_id, nft_type, status)
      VALUES ($1, $2, $3, $4, $5, $6, 'pending')
      RETURNING *
    `;
    
    const values = [uuidv4(), user_email, user_name || null, wallet_address, image_bank_id || null, nft_type];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findAll(filters = {}) {
    let query = `
      SELECT w.*, ib.image_name, ib.image_url, ib.description
      FROM winners w
      LEFT JOIN image_bank ib ON w.image_bank_id = ib.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;

    if (filters.status) {
      query += ` AND w.status = $${paramCount++}`;
      params.push(filters.status);
    }

    if (filters.nft_type) {
      query += ` AND w.nft_type = $${paramCount++}`;
      params.push(filters.nft_type);
    }

    query += ' ORDER BY w.created_at DESC';
    const result = await pool.query(query, params);
    return result.rows;
  }

  static async findById(id) {
    const query = `
      SELECT w.*, ib.image_name, ib.image_url, ib.description
      FROM winners w
      LEFT JOIN image_bank ib ON w.image_bank_id = ib.id
      WHERE w.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async update(id, updates) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    const allowedFields = ['nft_id', 'transaction_hash', 'ipfs_hash', 'ipfs_metadata_url', 
                           'blockdag_explorer_url', 'status', 'error_message'];
    
    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key) && value !== undefined) {
        fields.push(`${key} = $${paramCount++}`);
        values.push(value);
      }
    }

    if (fields.length === 0) {
      return null;
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `
      UPDATE winners 
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }
}
