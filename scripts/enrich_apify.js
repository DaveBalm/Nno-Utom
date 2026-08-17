/**
 * Nno Utom — Apify Multi-Account Dataset Enrichment Script
 * 
 * Each entry is a { token, userId } pair.
 * The script lists ALL datasets under each account, fetches up to 800 items
 * per dataset, deduplicates, and merges into public/nno_utom_merged.json.
 *
 * Run: node scripts/enrich_apify.js
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── Account credentials ────────────────────────────────────────────────────
const ACCOUNTS = [
  { token: process.env.APIFY_TOKEN_1 || '', userId: process.env.APIFY_USER_ID_1 || '' },
  { token: process.env.APIFY_TOKEN_2 || '', userId: process.env.APIFY_USER_ID_2 || '' },
  { token: process.env.APIFY_TOKEN_3 || '', userId: process.env.APIFY_USER_ID_3 || '' },
  { token: process.env.APIFY_TOKEN_4 || '', userId: process.env.APIFY_USER_ID_4 || '' },
];

const LIMIT = 800;
const TARGET_FILE = path.join(__dirname, '../public/nno_utom_merged.json');

// ── Fetch helpers ──────────────────────────────────────────────────────────
async function listDatasets(token) {
  const url = `https://api.apify.com/v2/datasets?token=${token}&limit=50`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`List datasets failed: ${res.statusText}`);
  const json = await res.json();
  return json.data?.items || [];
}

async function getDatasetItems(datasetId, token) {
  const url = `https://api.apify.com/v2/datasets/${datasetId}/items?token=${token}&limit=${LIMIT}&format=json`;
  const res = await fetch(url);
  if (!res.ok) { console.warn(`  ⚠️  Skipped ${datasetId}: ${res.statusText}`); return []; }
  return await res.json();
}

// ── Normalizer ─────────────────────────────────────────────────────────────
function normalize(item) {
  const title = item.title || item.name || item.businessName;
  if (!title) return null;
  return {
    title,
    categoryName: item.categoryName || item.category || item.type || 'Service',
    address: item.address || '',
    city: item.city || 'Unknown',
    state: item.state || 'Akwa Ibom',
    phone: item.phone || item.phoneUnformatted || '',
    location: item.location || (item.lat && item.lng ? { lat: item.lat, lng: item.lng } : null),
    placeId: item.placeId || item.id || title,
    scrapedAt: item.scrapedAt || new Date().toISOString(),
    totalScore: item.totalScore || null,
    reviewsCount: item.reviewsCount || 0,
    reviews: item.reviews || null,
  };
}

// ── Main ───────────────────────────────────────────────────────────────────
async function main() {
  // Load existing data
  let existing = [];
  try {
    existing = JSON.parse(fs.readFileSync(TARGET_FILE, 'utf-8'));
    console.log(`📂 Loaded ${existing.length} existing records.\n`);
  } catch {
    console.log('📂 No existing file found. Starting fresh.\n');
  }

  const seen = new Set(existing.map(d => d.placeId || d.title));
  let added = 0;

  for (const { token, userId } of ACCOUNTS) {
    console.log(`\n👤 Account: ${userId}`);

    let datasets = [];
    try {
      datasets = await listDatasets(token);
    } catch (e) {
      console.error(`  ❌ Could not list datasets: ${e.message}`);
      continue;
    }

    if (!datasets.length) {
      console.log('  ℹ️  No datasets found on this account.');
      continue;
    }

    console.log(`  ✅ Found ${datasets.length} dataset(s)`);

    for (const ds of datasets) {
      const label = ds.name || ds.id;
      console.log(`  📥 Fetching "${label}" (${ds.itemCount ?? '?'} items)...`);

      const items = await getDatasetItems(ds.id, token);
      console.log(`     → ${items.length} received`);

      for (const item of items) {
        const n = normalize(item);
        if (!n || seen.has(n.placeId)) continue;
        seen.add(n.placeId);
        existing.push(n);
        added++;
      }
    }
  }

  fs.writeFileSync(TARGET_FILE, JSON.stringify(existing, null, 2));
  console.log(`\n✅ Done! Added ${added} new records.`);
  console.log(`📊 Total in dataset: ${existing.length}`);
}

main();
