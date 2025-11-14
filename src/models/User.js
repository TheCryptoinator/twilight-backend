import pool from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

export class User {
  static async create({ first_name, last_name, email, wallet_address }) {
    const query = `
      INSERT INTO users (id, first_name, last_name, email, wallet_address)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) 
      DO UPDATE SET 
        first_name = EXCLUDED.first_name,
        last_name = EXCLUDED.last_name,
        wallet_address = EXCLUDED.wallet_address,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;
    
    const values = [uuidv4(), first_name, last_name, email, wallet_address];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findByEmail(email) {
    const query = 'SELECT * FROM users WHERE email = $1';
    const result = await pool.query(query, [email]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM users WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }
}

