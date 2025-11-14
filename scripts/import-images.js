import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { ImageBank } from '../src/models/ImageBank.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ASSETS_FOLDER = path.join(__dirname, '../nft assets');
const DEFAULT_TYPE = 'common'; // Default type if not specified

/**
 * Import images from nft assets folder
 * Usage: node scripts/import-images.js [type]
 * Example: node scripts/import-images.js common
 */
async function importImages() {
  try {
    // Get type from command line or use default
    const imageType = process.argv[2] || DEFAULT_TYPE;
    
    if (!['common', 'rare', 'soulbound'].includes(imageType)) {
      console.error('❌ Invalid type. Must be: common, rare, or soulbound');
      process.exit(1);
    }

    console.log(`📁 Reading images from: ${ASSETS_FOLDER}`);
    console.log(`🏷️  Importing as type: ${imageType}\n`);

    // Read all files from assets folder
    const files = await fs.readdir(ASSETS_FOLDER);
    const imageFiles = files.filter(file => 
      /\.(png|jpg|jpeg|gif|webp)$/i.test(file)
    );

    if (imageFiles.length === 0) {
      console.log('⚠️  No image files found in nft assets folder');
      return;
    }

    console.log(`Found ${imageFiles.length} image(s):\n`);

    let imported = 0;
    let skipped = 0;

    for (const filename of imageFiles) {
      try {
        const sourcePath = path.join(ASSETS_FOLDER, filename);
        
        // Check if image already exists in metadata
        const allImages = await ImageBank.findAll();
        const existing = allImages.find(img => 
          img.filename === filename || img.image_name === path.basename(filename, path.extname(filename))
        );

        if (existing) {
          console.log(`⏭️  Skipped: ${filename} (already exists)`);
          skipped++;
          continue;
        }

        // Copy file to storage
        const storagePath = ImageBank.getStoragePath(imageType);
        await fs.mkdir(storagePath, { recursive: true });
        const destPath = path.join(storagePath, filename);
        await fs.copyFile(sourcePath, destPath);

        // Create metadata entry
        const imageName = path.basename(filename, path.extname(filename))
          .replace(/-/g, ' ')
          .replace(/\b\w/g, l => l.toUpperCase());

        await ImageBank.create({
          image_name: imageName,
          image_type: imageType,
          description: `Imported from nft assets: ${filename}`,
          metadata: null,
          filename: filename
        });

        console.log(`✅ Imported: ${filename} → ${imageType}/${filename}`);
        imported++;
      } catch (error) {
        console.error(`❌ Error importing ${filename}:`, error.message);
      }
    }

    console.log(`\n📊 Summary:`);
    console.log(`   ✅ Imported: ${imported}`);
    console.log(`   ⏭️  Skipped: ${skipped}`);
    console.log(`   📁 Type: ${imageType}`);
  } catch (error) {
    console.error('❌ Import error:', error);
    process.exit(1);
  }
}

// Run import
importImages();

