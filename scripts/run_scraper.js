/**
 * Nno Utom — Google Maps Scraper Runner
 * 
 * Uses apify-client to trigger Google Maps Extractor runs for missing categories.
 * Splits searches across 4 accounts to maximize free-tier credits.
 * After all runs complete, merges everything into public/nno_utom_merged.json.
 * 
 * Run: node scripts/run_scraper.js
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ApifyClient } from 'apify-client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TARGET_FILE = path.join(__dirname, '../public/nno_utom_merged.json');

// ── Search Generation ──────────────────────────────────────────────────────
const categories = [
  'key duplicates',
  'building materials',
  'plumbing fittings and pipes shop',
  'car stands',
  'POP material shop',
  'shoe makers',
  'tyres and rims shops',
  'furnitures',
  'refill gas stations and kiosks',
  'vulganizers',
  'rental services',
  'alluminium material shops',
  'wine shops',
  'electronic repair and sales shops'
];

const streets = [
  'Oron Road', 'Aka Road', 'Abak Road', 'Ikot Ekpene Road', 'Nwaniba Road', 
  'Edet Akpan Avenue', 'Wellington Bassey Way', 'Nsikak Eduok Avenue', 'Udo Udoma Avenue', 
  'Atiku Abubakar Avenue', 'Brooks Street', 'Ewet Housing Estate', 'Ikpa Road', 
  'Idoro Road', 'Udo Umana Street', 'Itam Junction', 'Urua Ekpa Road', 'Akpakpan Street', 
  'Uyo Village Road', 'Dominic Utuk Avenue', 'Gibbs Street', 'Oku Street', 
  'Osong Ama Estate Road', 'Eka Street', 'Ebong Street', 'Nelson Mandela Road', 
  'Nkemba Street', 'Aka Itiam Street', 'Esuene Street', 'Udo Eduok Street'
];

let allSearches = [];
for (const cat of categories) {
  for (const street of streets) {
    allSearches.push(`${cat} ${street} Uyo Akwa Ibom`);
  }
}

// Split searches into 4 chunks for the 4 accounts
const chunkSize = Math.ceil(allSearches.length / 4);
const chunks = [];
for (let i = 0; i < allSearches.length; i += chunkSize) {
    chunks.push(allSearches.slice(i, i + chunkSize));
}

// ── Accounts — each token gets its own batch of searches ─────────────────
const ACCOUNTS = [
  {
    token: process.env.APIFY_TOKEN_1 || '',
    searches: chunks[0] || [],
  },
  {
    token: process.env.APIFY_TOKEN_2 || '',
    searches: chunks[1] || [],
  },
  {
    token: process.env.APIFY_TOKEN_3 || '',
    searches: chunks[2] || [],
  },
  {
    token: process.env.APIFY_TOKEN_4 || '',
    searches: chunks[3] || [],
  },
];

// ── Actor config ──────────────────────────────────────────────────────────
const ACTOR_ID = 'compass/crawler-google-places'; // Official Google Maps Extractor

function buildInput(searches) {
  return {
    language: 'en',
    maxCrawledPlacesPerSearch: 100, // 100 per search to stay in free limits
    scrapePlaceDetailPage: true,
    scrapeReviewsPersonalData: true,
    skipClosedPlaces: false,
    searchStringsArray: searches,
  };
}

// ── Normalizer ─────────────────────────────────────────────────────────────
function normalize(item) {
  const title = item.title || item.name || item.businessName;
  if (!title) return null;

  const website = item.website || '';
  let facebook = null;
  let instagram = null;

  if (website.toLowerCase().includes('facebook.com') || website.toLowerCase().includes('fb.com')) {
    facebook = website;
  }
  if (website.toLowerCase().includes('instagram.com')) {
    instagram = website;
  }

  return {
    title,
    categoryName: item.categoryName || item.category || item.type || 'Service',
    address: item.address || '',
    city: item.city || 'Unknown',
    state: item.state || 'Akwa Ibom',
    phone: item.phone || item.phoneUnformatted || '',
    website,
    facebook,
    instagram,
    location: item.location || (item.lat && item.lng ? { lat: item.lat, lng: item.lng } : null),
    placeId: item.placeId || item.id || title,
    scrapedAt: item.scrapedAt || new Date().toISOString(),
    totalScore: item.totalScore || null,
    reviewsCount: item.reviewsCount || 0,
    reviews: item.reviews || null,
    imageUrls: item.imageUrls || [],
    profileImageUrl: item.imageUrls && item.imageUrls.length > 0 ? item.imageUrls[0] : null,
  };
}

// ── Main ───────────────────────────────────────────────────────────────────
async function main() {
  console.log('🚀 Nno Utom — Apify Google Maps Scraper\n');

  // Load existing data
  let existing = [];
  try {
    existing = JSON.parse(fs.readFileSync(TARGET_FILE, 'utf-8'));
    console.log(`📂 Loaded ${existing.length} existing records.\n`);
  } catch {
    console.log('📂 No existing file. Starting fresh.\n');
  }

  const seen = new Set(existing.map(d => d.placeId || d.title));
  let totalAdded = 0;
  const runSummary = [];

  for (const { token, searches } of ACCOUNTS) {
    if (searches.length === 0) continue;
    const client = new ApifyClient({ token });

    console.log(`\n▶  Starting run with ${searches.length} searches...`);
    console.log(`   Searches: ${searches.slice(0, 3).join(', ')}...`);

    try {
      // Start the actor and WAIT for it to finish
      const run = await client.actor(ACTOR_ID).call(buildInput(searches), {
        waitSecs: 600, // Wait up to 10 minutes per account since we have more searches
      });

      console.log(`   ✅ Run finished: ${run.id} (status: ${run.status})`);

      // Fetch results
      const { items } = await client.dataset(run.defaultDatasetId).listItems({ limit: 5000 });
      console.log(`   📥 Got ${items.length} items`);

      let accountAdded = 0;
      for (const item of items) {
        const n = normalize(item);
        if (!n || seen.has(n.placeId)) continue;
        seen.add(n.placeId);
        existing.push(n);
        accountAdded++;
        totalAdded++;
      }

      console.log(`   ➕ ${accountAdded} new records added`);
      runSummary.push({ searches: searches.length, items: items.length, added: accountAdded, status: run.status });

    } catch (err) {
      console.error(`   ❌ Failed: ${err.message}`);
      runSummary.push({ searches: searches.length, error: err.message });
    }
  }

  // Save
  fs.writeFileSync(TARGET_FILE, JSON.stringify(existing, null, 2));

  console.log('\n\n══════════════════════════════════');
  console.log(`✅ DONE — ${totalAdded} new records added`);
  console.log(`📊 Dataset total: ${existing.length} records`);
  console.log('══════════════════════════════════');
  console.log('Run summary:', JSON.stringify(runSummary, null, 2));
}

main();
