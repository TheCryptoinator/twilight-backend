import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STORAGE_DIR = path.join(__dirname, '../../storage/images');
const METADATA_FILE = path.join(STORAGE_DIR, 'metadata.json');

// Ensure storage directories exist
async function ensureDirectories() {
  await fs.mkdir(path.join(STORAGE_DIR, 'common'), { recursive: true });
  await fs.mkdir(path.join(STORAGE_DIR, 'rare'), { recursive: true });
  await fs.mkdir(path.join(STORAGE_DIR, 'soulbound'), { recursive: true });
}

// Load metadata from JSON file
async function loadMetadata() {
  try {
    await ensureDirectories();
    const data = await fs.readFile(METADATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      // File doesn't exist, create it
      await fs.writeFile(METADATA_FILE, '[]', 'utf-8');
      return [];
    }
    throw error;
  }
}

// Save metadata to JSON file
async function saveMetadata(metadata) {
  await ensureDirectories();
  await fs.writeFile(METADATA_FILE, JSON.stringify(metadata, null, 2), 'utf-8');
}

export class ImageBank {
  /**
   * Create a new image entry
   * @param {Object} params - { image_name, image_type, description, metadata, filename }
   */
  static async create({ image_name, image_type, description, metadata, filename }) {
    await ensureDirectories();

    const id = uuidv4();
    const imageData = {
      id,
      image_name,
      image_type,
      description: description || null,
      metadata: metadata || null,
      filename,
      image_url: `/images/${image_type}/${filename}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const allMetadata = await loadMetadata();
    allMetadata.push(imageData);
    await saveMetadata(allMetadata);

    return imageData;
  }

  /**
   * Find all images with optional filters
   */
  static async findAll(filters = {}) {
    const allMetadata = await loadMetadata();
    let filtered = [...allMetadata];

    if (filters.image_type) {
      filtered = filtered.filter(img => img.image_type === filters.image_type);
    }

    // Sort by created_at descending
    filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return filtered;
  }

  /**
   * Find image by ID
   */
  static async findById(id) {
    const allMetadata = await loadMetadata();
    return allMetadata.find(img => img.id === id) || null;
  }

  /**
   * Find images by type
   */
  static async findByType(image_type) {
    return this.findAll({ image_type });
  }

  /**
   * Delete an image
   */
  static async delete(id) {
    const allMetadata = await loadMetadata();
    const image = allMetadata.find(img => img.id === id);
    
    if (!image) {
      return false;
    }

    // Delete the file
    const filePath = path.join(STORAGE_DIR, image.image_type, image.filename);
    try {
      await fs.unlink(filePath);
    } catch (error) {
      console.error(`Failed to delete file ${filePath}:`, error);
    }

    // Remove from metadata
    const updated = allMetadata.filter(img => img.id !== id);
    await saveMetadata(updated);

    return true;
  }

  /**
   * Get the storage directory path for a type
   */
  static getStoragePath(image_type) {
    return path.join(STORAGE_DIR, image_type);
  }
}
