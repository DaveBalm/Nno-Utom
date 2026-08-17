/**
 * Local dataset merger — no API keys needed.
 * 
 * 1. Download your Apify datasets as JSON from console.apify.com → Storage → Datasets → Export
 * 2. Put the downloaded files inside the "Nno utom data set" folder
 * 3. Run: node scripts/merge_local.js
 * 
 * It will automatically read every .json file in that folder and merge them into
 * public/nno_utom_merged.json, removing all duplicates.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SOURCE_FOLDER = path.join(__dirname, '../Nno utom data set');
const TARGET_FILE = path.join(__dirname, '../public/nno_utom_merged.json');

function normalizeRecord(item) {
  const title = item.title || item.name || item.businessName;
  if (!title) return null;

  return {
    title,
    categoryName: item.categoryName || item.category || item.type || 'Service',
    address: item.address || item.formatted_address || '',
    city: item.city || 'Unknown',
    state: item.state || 'Akwa Ibom',
    phone: item.phone || item.phoneUnformatted || item.phoneNumber || '',
    location: item.location || (item.lat && item.lng ? { lat: item.lat, lng: item.lng } : null),
    placeId: item.placeId || item.id || title,
    scrapedAt: item.scrapedAt || new Date().toISOString(),
    totalScore: item.totalScore || item.rating || null,
    reviewsCount: item.reviewsCount || 0,
    imagesCount: item.imagesCount || 0,
    imageUrl: item.imageUrl || null,
    // Keep reviews if present
    reviews: item.reviews || null,
  };
}

async function main() {
  // Load existing merged dataset
  let existingData = [];
  try {
    existingData = JSON.parse(fs.readFileSync(TARGET_FILE, 'utf-8'));
    console.log(`Loaded ${existingData.length} existing records from nno_utom_merged.json.`);
  } catch (e) {
    console.log('No existing merged dataset found. Starting fresh.');
  }

  const seenIds = new Set(existingData.map(d => d.placeId || d.title));
  let addedCount = 0;
  let skippedCount = 0;

  // Find all JSON files in the source folder
  const files = fs.readdirSync(SOURCE_FOLDER).filter(f => f.endsWith('.json'));
  
  if (files.length === 0) {
    console.log(`\nNo JSON files found in "${SOURCE_FOLDER}".`);
    console.log('Please download your Apify datasets and put the JSON files in that folder.');
    return;
  }
  
  console.log(`\nFound ${files.length} JSON file(s) to process:`);
  
  for (const file of files) {
    const filePath = path.join(SOURCE_FOLDER, file);
    console.log(`  Processing: ${file}`);
    
    let records = [];
    try {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      // Handle both array and { items: [...] } formats
      records = Array.isArray(raw) ? raw : (raw.items || raw.data?.items || []);
    } catch (e) {
      console.error(`  Error reading ${file}:`, e.message);
      continue;
    }
    
    console.log(`  → ${records.length} records found`);
    
    for (const item of records) {
      const normalized = normalizeRecord(item);
      if (!normalized) continue;
      
      if (seenIds.has(normalized.placeId)) {
        skippedCount++;
        continue;
      }
      
      seenIds.add(normalized.placeId);
      existingData.push(normalized);
      addedCount++;
    }
  }

  fs.writeFileSync(TARGET_FILE, JSON.stringify(existingData, null, 2));
  
  console.log(`\n✅ Done!`);
  console.log(`   Added: ${addedCount} new records`);
  console.log(`   Skipped (duplicates): ${skippedCount}`);
  console.log(`   Total records in dataset: ${existingData.length}`);
  console.log(`\nSaved to: ${TARGET_FILE}`);
}

main();
