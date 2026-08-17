import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { join } from 'path';

// Load environment variables if available
dotenv.config({ path: '../.env.local' });
dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.VITE_SUPABASE_SERVICE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY; // Fallback to publishable if service not available for testing

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error("Missing Supabase URL or Key");
  process.exit(1);
}

const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function migrate() {
  const dataPath = join(process.cwd(), '../public/nno_utom_tagged.json');
  console.log(`Reading dataset from ${dataPath}`);
  
  let data;
  try {
    data = JSON.parse(readFileSync(dataPath, 'utf-8'));
  } catch (err) {
    console.error("Failed to read JSON file. Make sure you are running from the scripts/ directory.", err);
    process.exit(1);
  }
  
  const rows = data.map((record) => ({
    business_name: record.name || record.business_name,
    phone:         record.phone,
    wa_id:         normalizePhone(record.phone),
    address:       record.address,
    area:          record.area || extractArea(record.address),
    city:          record.city || 'Uyo',
    state:         record.state || 'Akwa Ibom',
    location:      record.lat && record.lng
                     ? `POINT(${record.lng} ${record.lat})`
                     : null,
    category:      record.category,
    tags:          record.tags || [],
    rating:        record.rating,
    review_count:  record.reviewCount,
    source:        'scraper',
    external_id:   record.id || record.placeId,
    is_verified:   false,
    is_claimed:    false,
  }));

  console.log(`Preparing to migrate ${rows.length} records...`);

  // Batch insert in chunks of 100
  for (let i = 0; i < rows.length; i += 100) {
    const chunk = rows.slice(i, i + 100);
    const { error } = await sb.from('artisans').upsert(chunk, {
      onConflict: 'external_id',
      ignoreDuplicates: true
    });
    
    if (error) {
      console.error(`Chunk ${i} error:`, error);
    } else {
      console.log(`Migrated ${i + chunk.length} / ${rows.length}`);
    }
  }
  
  console.log('Migration complete.');
}

function normalizePhone(raw) {
  if (!raw) return null;
  let n = raw.replace(/\D/g, '');
  if (n.startsWith('0')) n = '234' + n.slice(1);
  if (!n.startsWith('234')) n = '234' + n;
  return n.length >= 13 ? n : null;
}

function extractArea(address) {
  if (!address) return null;
  // Simple heuristic: parts before city
  const parts = address.split(',');
  if (parts.length > 2) {
    return parts[parts.length - 3].trim();
  }
  return null;
}

migrate();
