/**
 * tag_dataset.js — Build-time tagging script for Nno Utom
 *
 * Reads:  public/nno_utom_merged.json  (1,673 records)
 * Writes: public/nno_utom_tagged.json  (same records + tags[] + isArtisan)
 *
 * Run: node scripts/tag_dataset.js
 *
 * What it does:
 *  1. Normalises categoryName → canonical tags
 *  2. Folds categories[] into tags
 *  3. Infers tags from title keywords for records with empty categories[]
 *  4. Marks non-artisan records (banks, ATMs, churches…) with isArtisan=false
 *  5. Hotels are isArtisan=true, tagged ['Hotel', 'Accommodation'] — shown as suggestion only
 */

import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const INPUT  = join(__dirname, '..', 'public', 'nno_utom_merged.json');
const OUTPUT = join(__dirname, '..', 'public', 'nno_utom_tagged.json');

// ─────────────────────────────────────────────────────────────
// 1.  CATEGORY → CANONICAL TAGS  (277 categoryName values mapped)
// ─────────────────────────────────────────────────────────────
const NORMALIZE = {
  // ── MECHANICS ───────────────────────────────────────────────
  'Auto repair shop':                    ['Mechanic', 'Auto repair'],
  'Car repair and maintenance service':  ['Mechanic', 'Auto repair'],
  'Mechanic':                            ['Mechanic', 'Auto repair'],
  'Auto bodywork mechanic':              ['Mechanic', 'Panel beater', 'Auto repair'],
  'Mechanical contractor':               ['Mechanic'],
  'Motorcycle repair shop':              ['Mechanic', 'Motorcycle repair'],
  'Car detailing service':               ['Mechanic', 'Car wash'],
  'Used auto parts store':               ['Auto parts', 'Car'],
  'Motorcycle parts store':              ['Auto parts', 'Motorcycle repair'],
  'Car accessories store':               ['Auto parts', 'Car'],
  'Auto accessories wholesaler':         ['Auto parts', 'Car'],
  'Auto broker':                         ['Car', 'Auto parts'],
  'Car leasing service':                 ['Car', 'Transport'],
  'Car rental agency':                   ['Car', 'Transport'],
  'Truck rental agency':                 ['Transport', 'Logistics'],
  'Van rental agency':                   ['Transport', 'Logistics'],
  'Car dealer':                          ['Car', 'Auto parts'],
  'Auto market':                         ['Auto parts', 'Car'],
  'Tractor dealer':                      ['Car', 'Auto parts'],

  // ── CLEANING ────────────────────────────────────────────────
  'House cleaning service':              ['Cleaning', 'House cleaning', 'Janitorial'],
  'Cleaning service':                    ['Cleaning', 'Janitorial'],
  'Cleaners':                            ['Cleaning'],
  'Janitorial service':                  ['Janitorial', 'Cleaning'],
  'Blast cleaning service':              ['Cleaning', 'Industrial cleaning'],
  'Professional organizer':              ['Cleaning', 'Organizer'],
  'Property maintenance':                ['Cleaning', 'Builder'],

  // ── TAILORS / FASHION ────────────────────────────────────────
  'Tailor':                              ['Tailor', 'Fashion'],
  'Custom tailor':                       ['Tailor', 'Fashion'],
  "Men's tailor":                        ['Tailor', 'Men fashion'],
  'Sewing company':                      ['Tailor', 'Fashion'],
  'Fashion designer':                    ['Fashion designer', 'Fashion'],
  'Fashion design school':               ['Tailor', 'Fashion'],
  'Clothing store':                      ['Fashion', 'Boutique'],
  "Men's clothing store":                ['Fashion', 'Men fashion'],
  'Boutique':                            ['Boutique', 'Fashion'],
  'Fashion accessories store':           ['Fashion', 'Accessories'],
  'Shoe store':                          ['Fashion', 'Accessories'],
  'Handbags shop':                       ['Fashion', 'Accessories'],
  'Cosmetics store':                     ['Beauty', 'Cosmetics'],
  'Health and beauty shop':              ['Beauty', 'Health'],

  // ── BUILDERS / CONSTRUCTION ──────────────────────────────────
  'Home builder':                        ['Builder', 'Construction'],
  'Custom home builder':                 ['Builder', 'Construction'],
  'Building firm':                       ['Builder', 'Construction'],
  'Construction company':                ['Builder', 'Construction'],
  'General contractor':                  ['Builder', 'Contractor'],
  'Contractor':                          ['Builder', 'Contractor'],
  'Civil engineering company':           ['Builder', 'Engineer'],
  'Building designer':                   ['Builder', 'Architect', 'Building plan'],
  'Architecture firm':                   ['Architect', 'Building plan'],
  'Masonry contractor':                  ['Mason', 'Builder'],
  'Swimming pool contractor':            ['Builder', 'Pool contractor'],
  'Drilling contractor':                 ['Builder', 'Engineer'],
  'Building materials store':            ['Builder', 'Building materials'],
  'Building materials supplier':         ['Builder', 'Building materials'],
  'Building materials market':           ['Builder', 'Building materials'],
  'Cement supplier':                     ['Builder', 'Building materials'],
  'Cement manufacturer':                 ['Builder', 'Building materials'],
  'Tile store':                          ['Builder', 'Tiles'],
  'Tile contractor':                     ['Builder', 'Tiles'],
  'Kitchen remodeler':                   ['Carpenter', 'Kitchen', 'Builder'],
  'Handyman/Handywoman/Handyperson':     ['Handyman', 'Builder'],

  // ── PHOTOGRAPHERS / MEDIA ────────────────────────────────────
  'Photography studio':                  ['Photographer', 'Photography'],
  'Photography service':                 ['Photographer', 'Photography'],
  'Photographer':                        ['Photographer', 'Photography'],
  'Video production service':            ['Videographer', 'Photography'],
  'Media company':                       ['Media', 'Photography'],
  'Art studio':                          ['Artist', 'Photography'],

  // ── ELECTRICIANS ────────────────────────────────────────────
  'Electrician':                         ['Electrician'],
  'Electrical installation service':     ['Electrician', 'Electrical'],
  'Electrical engineer':                 ['Electrician', 'Engineer'],
  'Electrical supply store':             ['Electrician', 'Electrical'],
  'Electrical equipment supplier':       ['Electrician', 'Electrical'],
  'Computer service':                    ['Tech', 'Computer'],
  'Computer support and services':       ['Tech', 'Computer'],
  'Computer networking service':         ['Tech', 'Computer'],
  'Computer accessories store':          ['Tech', 'Computer'],
  'Computer training school':            ['Tech', 'Computer'],
  'Electronics store':                   ['Tech', 'Electronics'],
  'Electronics company':                 ['Tech', 'Electronics'],
  'Cell phone store':                    ['Tech', 'Electronics'],

  // ── WELDERS / FABRICATION ────────────────────────────────────
  'Welder':                              ['Welder', 'Fabrication'],
  'Aluminum welder':                     ['Welder', 'Aluminum work'],
  'Metal fabricator':                    ['Welder', 'Fabrication'],
  'Steelwork design service':            ['Welder', 'Steel work'],
  'Iron works':                          ['Welder', 'Fabrication'],
  'Iron ware dealer':                    ['Welder', 'Fabrication'],
  'Fabrication engineer':                ['Welder', 'Fabrication'],
  'Welding supply store':                ['Welder', 'Fabrication'],
  'Aluminum supplier':                   ['Welder', 'Aluminum work'],
  'Aluminum window':                     ['Welder', 'Aluminum work'],
  'Scrap metal dealer':                  ['Welder', 'Fabrication'],
  'Machine workshop':                    ['Welder', 'Fabrication'],

  // ── PAINTERS ────────────────────────────────────────────────
  'Painter':                             ['Painter', 'Painting'],
  'Painting':                            ['Painter', 'Painting'],
  'Paint store':                         ['Painter', 'Painting'],
  'Paint manufacturer':                  ['Painter', 'Painting'],
  'Paintings store':                     ['Painter', 'Painting'],

  // ── EVENTS / ENTERTAINMENT ──────────────────────────────────
  'Event planner':                       ['Event planner', 'Events'],
  'Event management company':            ['Event planner', 'Events'],
  'Entertainment agency':                ['Events', 'Entertainment'],
  'Event venue':                         ['Events', 'Venue'],
  'Entertainer':                         ['Events', 'Entertainment'],
  'DJ service':                          ['DJ', 'Entertainment', 'Events'],

  // ── FOOD / RESTAURANTS ──────────────────────────────────────
  'Restaurant':                          ['Restaurant', 'Food'],
  'Caterer':                             ['Caterer', 'Food'],
  'Fast food restaurant':                ['Restaurant', 'Food', 'Fast food'],
  'Shawarma restaurant':                 ['Restaurant', 'Food', 'Shawarma'],
  'African restaurant':                  ['Restaurant', 'Food'],
  'Chicken restaurant':                  ['Restaurant', 'Food'],
  'Seafood restaurant':                  ['Restaurant', 'Food'],
  'American restaurant':                 ['Restaurant', 'Food'],
  'Western restaurant':                  ['Restaurant', 'Food'],
  'Meat dish restaurant':                ['Restaurant', 'Food'],
  'Chop bar':                            ['Restaurant', 'Food'],
  'Bakery':                              ['Bakery', 'Food'],
  'Cake shop':                           ['Baker', 'Cake', 'Food'],
  'Pastry shop':                         ['Baker', 'Pastry', 'Food'],
  'Personal chef service':               ['Chef', 'Caterer', 'Food'],
  'Catering food and drink supplier':    ['Caterer', 'Food'],
  'Bar & grill':                         ['Restaurant', 'Food'],
  'Food court':                          ['Restaurant', 'Food'],
  'Bar restaurant furniture store':      ['Restaurant', 'Food'],
  'Bar PMU':                             ['Restaurant', 'Food'],
  'Bar':                                 ['Restaurant', 'Food'],
  'Stand bar':                           ['Restaurant', 'Food'],
  'Lounge bar':                          ['Restaurant', 'Food'],
  'Cafe':                                ['Restaurant', 'Food'],
  'Coffee shop':                         ['Restaurant', 'Food'],
  'Ice cream shop':                      ['Restaurant', 'Food'],
  'Confectionery store':                 ['Baker', 'Food'],
  'Food products supplier':              ['Caterer', 'Food'],
  'Soup kitchen':                        ['Restaurant', 'Food'],
  'Grocery store':                       ['Food', 'Grocery'],
  'Poultry farm':                        ['Food', 'Grocery'],
  'Poultry store':                       ['Food', 'Grocery'],
  'Animal feed store':                   ['Food', 'Grocery'],
  'Farm':                                ['Food', 'Grocery'],

  // ── BEAUTY ──────────────────────────────────────────────────
  'Beauty salon':                        ['Beauty salon', 'Beauty'],
  'Hair salon':                          ['Hair salon', 'Beauty'],
  'Hairdresser':                         ['Hairdresser', 'Beauty'],
  'Make-up artist':                      ['Make-up artist', 'Beauty'],
  'Nail salon':                          ['Nail salon', 'Beauty'],
  'Barber shop':                         ['Barber', 'Hair cut'],
  'Spa':                                 ['Spa', 'Massage'],
  'Massage spa':                         ['Spa', 'Massage'],
  'Massage therapist':                   ['Massage', 'Spa'],
  'Spa and health club':                 ['Spa', 'Massage'],
  'Beauty product supplier':             ['Beauty', 'Cosmetics'],

  // ── PRINTING / DESIGN ────────────────────────────────────────
  'Digital printing service':            ['Printing', 'Graphics'],
  'Print shop':                          ['Printing'],
  'Commercial printer':                  ['Printing'],
  'Screen printing shop':                ['Printing'],
  'Graphic designer':                    ['Graphic design', 'Design'],
  'Website designer':                    ['Web developer', 'Tech'],
  'Software company':                    ['Web developer', 'Tech'],
  'Design agency':                       ['Graphic design', 'Design'],
  'Branding agency':                     ['Graphic design', 'Design'],
  'Advertising agency':                  ['Graphic design', 'Marketing'],
  'Marketing agency':                    ['Marketing'],
  'Internet marketing service':          ['Marketing', 'Tech'],
  'Copywriting service':                 ['Marketing', 'Media'],
  'Information services':                ['Tech', 'Media'],

  // ── LOGISTICS ────────────────────────────────────────────────
  'Logistics service':                   ['Logistics', 'Delivery'],
  'Delivery service':                    ['Delivery', 'Logistics'],
  'Courier service':                     ['Courier', 'Delivery'],
  'Shipping company':                    ['Shipping', 'Logistics'],
  'Transportation service':              ['Transport', 'Logistics'],
  'Freight forwarding service':          ['Shipping', 'Logistics'],
  'Distribution service':                ['Delivery', 'Logistics'],

  // ── LAUNDRY ──────────────────────────────────────────────────
  'Laundry service':                     ['Laundry'],
  'Laundry':                             ['Laundry'],
  'Dry cleaner':                         ['Laundry', 'Dry cleaning'],
  'Laundromat':                          ['Laundry'],

  // ── PEST CONTROL ────────────────────────────────────────────
  'Pest control service':                ['Pest control', 'Fumigation'],

  // ── CARPENTRY / FURNITURE ────────────────────────────────────
  'Carpenter':                           ['Carpenter', 'Furniture'],
  'Furniture store':                     ['Furniture'],
  'Furniture maker':                     ['Carpenter', 'Furniture'],
  'Cabinet maker':                       ['Carpenter', 'Furniture'],

  // ── PLUMBING ────────────────────────────────────────────────
  'Plumber':                             ['Plumber', 'Plumbing'],
  'Plumbing supply store':               ['Plumber', 'Plumbing'],

  // ── ENERGY / SOLAR ──────────────────────────────────────────
  'Solar energy company':                ['Solar', 'Electrician'],
  'Electric generator shop':             ['Generator', 'Electrical'],
  'Air conditioning repair service':     ['AC repair', 'Electrician'],

  // ── INTERIOR / DÉCOR ─────────────────────────────────────────
  'Interior designer':                   ['Interior decorator', 'Decor'],
  'Interior Decorator':                  ['Interior decorator', 'Decor'],
  'Art gallery':                         ['Artist', 'Decor'],
  'Artist':                              ['Artist'],
  'Sculptor':                            ['Artist'],
  'Sculpture':                           ['Artist'],
  'Art school':                          ['Artist'],
  'Scrapbooking store':                  ['Artist', 'Decor'],
  'Home goods store':                    ['Decor', 'Furniture'],

  // ── PHARMACY / HEALTH ────────────────────────────────────────
  'Pharmacy':                            ['Pharmacy', 'Health'],
  'Drug store':                          ['Pharmacy', 'Health'],
  'Homeopathic pharmacy':                ['Pharmacy', 'Health'],
  'Veterinary pharmacy':                 ['Pharmacy', 'Health'],
  'Pharmaceutical company':              ['Pharmacy', 'Health'],
  'Pharmaceutical products wholesaler':  ['Pharmacy', 'Health'],
  'Diagnostic center':                   ['Health'],
  'Health consultant':                   ['Health'],
  'Veterinarian':                        ['Health', 'Vet'],
  'Veterinary care':                     ['Health', 'Vet'],
  'Emergency veterinarian service':      ['Health', 'Vet'],
  'Pet store':                           ['Health', 'Vet'],
  'Dog day care center':                 ['Health', 'Vet'],

  // ── AUTO PARTS / CAR WASH / GAS ──────────────────────────────
  'Auto parts store':                    ['Auto parts', 'Car'],
  'Car wash':                            ['Car wash'],
  'Gas station':                         ['Fuel', 'Gas station'],

  // ── DJ / MUSIC ──────────────────────────────────────────────
  // Already covered under Events

  // ── REAL ESTATE ─────────────────────────────────────────────
  'Real estate agency':                  ['Real estate', 'Property'],
  'Real estate consultant':              ['Real estate', 'Property'],
  'Real estate agent':                   ['Real estate', 'Property'],
  'Real estate developer':               ['Real estate', 'Property'],
  'Industrial real estate agency':       ['Real estate', 'Property'],
  'Commercial real estate agency':       ['Real estate', 'Property'],
  'Property management company':         ['Real estate', 'Property'],
  'Condominium complex':                 ['Real estate', 'Property'],

  // ── WASTE / ENVIRONMENT ──────────────────────────────────────
  'Waste management service':            ['Cleaning', 'Waste management'],
  'Garbage collection service':          ['Cleaning', 'Waste management'],
  'Environmental organization':          ['Cleaning', 'Waste management'],
  'Recycling center':                    ['Cleaning', 'Waste management'],

  // ── FINANCE / BUSINESS (keep but not search-prominent) ───────
  'Business management consultant':      ['Business', 'Consultant'],
  'Business center':                     ['Business'],
  'Financial planner':                   ['Finance'],
  'Loan agency':                         ['Finance'],
  'Check cashing service':               ['Finance'],
  'Business to business service':        ['Business'],
  'Consultant':                          ['Business', 'Consultant'],
  'Internet service provider':           ['Tech'],
  'Training center':                     ['Business'],
  'Education center':                    ['Business'],
  'Office supply wholesaler':            ['Business'],
  'Internet cafe':                       ['Tech', 'Business'],
  'Corporate office':                    ['Business'],

  // ── HOSPITALITY ─────────────────────────────────────────────
  // Hotels INCLUDED — shown as suggestion chip, not excluded
  'Hotel':                               ['Hotel', 'Accommodation'],
  'Resort hotel':                        ['Hotel', 'Accommodation'],
  'Lodging':                             ['Hotel', 'Accommodation'],
  'Serviced accommodation':              ['Hotel', 'Accommodation'],

  // ── EDUCATION ────────────────────────────────────────────────
  'Culinary school':                     ['Chef', 'Food'],
  'Piano instructor':                    ['Music', 'Education'],
  'Tutoring service':                    ['Education'],
  'Private educational institution':     ['Education'],
  'School center':                       ['Education'],

  // ── MISC SERVICES ────────────────────────────────────────────
  'Agricultural service':                ['Food', 'Farming'],
  'Food bank':                           ['Food'],
  'Park & ride':                         ['Transport'],
  'Warehouse':                           ['Logistics'],
  'Manufacturer':                        ['Business'],

  // ── NON-ARTISAN — mark isArtisan=false ──────────────────────
  'Bank':                                ['__exclude__'],
  'ATM':                                 ['__exclude__'],
  'Church':                              ['__exclude__'],
  'Catholic church':                     ['__exclude__'],
  'Church of Christ':                    ['__exclude__'],
  'Apostolic church':                    ['__exclude__'],
  'Lutheran church':                     ['__exclude__'],
  'Presbyterian church':                 ['__exclude__'],
  'Anglican church':                     ['__exclude__'],
  'Religious destination':               ['__exclude__'],
  'Medical laboratory':                  ['__exclude__'],
  'Laboratory':                          ['__exclude__'],
  'Medical Center':                      ['__exclude__'],
  'University hospital':                 ['__exclude__'],
  'Hospital':                            ['__exclude__'],
  'Library':                             ['__exclude__'],
  'State government office':             ['__exclude__'],
  'Court executive officer':             ['__exclude__'],
  'Credit union':                        ['__exclude__'],
  'Financial institution':               ['__exclude__'],
  'Department store':                    ['__exclude__'],
  'Shopping mall':                       ['__exclude__'],
};

// ─────────────────────────────────────────────────────────────
// 2.  TITLE KEYWORD → TAG INFERENCE
//     Runs when categories[] is empty
// ─────────────────────────────────────────────────────────────
const TITLE_KEYWORDS = [
  { words: ['dj ', 'disc jockey', ' dj', 'deejay'],        tags: ['DJ', 'Entertainment', 'Events'] },
  { words: ['band', 'live band', 'music'],                  tags: ['Entertainment', 'Events'] },
  { words: ['salon', 'saloon'],                             tags: ['Beauty salon', 'Beauty'] },
  { words: ['hair dressing', 'hairdressing', 'hairdress'],  tags: ['Hair salon', 'Hairdresser', 'Beauty'] },
  { words: ['nail'],                                        tags: ['Nail salon', 'Beauty'] },
  { words: ['clean', 'sparkleen', 'sparkle', 'janitor'],    tags: ['Cleaning', 'Janitorial'] },
  { words: ['event', 'decor', 'decoration', 'wedding'],     tags: ['Event planner', 'Events', 'Decor'] },
  { words: ['cater', 'chef', 'food'],                       tags: ['Caterer', 'Food'] },
  { words: ['photo', 'studio', 'portrait', 'videograph'],   tags: ['Photographer', 'Photography'] },
  { words: ['tailor', 'stitch', 'sew', 'seamstress'],       tags: ['Tailor', 'Fashion'] },
  { words: ['fashion', 'boutique', 'cloth'],                tags: ['Fashion designer', 'Fashion'] },
  { words: ['mechanic', 'auto repair', 'car repair', 'panel beat', 'vulcan'], tags: ['Mechanic', 'Auto repair'] },
  { words: ['plumb'],                                       tags: ['Plumber', 'Plumbing'] },
  { words: ['electric', 'electrician'],                     tags: ['Electrician'] },
  { words: ['build', 'construct', 'contractor', 'mason', 'bricklayer'], tags: ['Builder', 'Construction'] },
  { words: ['weld', 'fabricat', 'iron work', 'steel', 'aluminum'],      tags: ['Welder', 'Fabrication'] },
  { words: ['paint'],                                       tags: ['Painter', 'Painting'] },
  { words: ['print', 'graphic'],                            tags: ['Printing', 'Graphics'] },
  { words: ['laundry', 'dry clean', 'washing'],             tags: ['Laundry'] },
  { words: ['pest', 'fumig', 'sanit'],                      tags: ['Pest control', 'Fumigation'] },
  { words: ['carpent', 'furniture', 'cabinet', 'wood work'],tags: ['Carpenter', 'Furniture'] },
  { words: ['baker', 'bakery', 'cake', 'pastry', 'confect'],tags: ['Baker', 'Food'] },
  { words: ['solar'],                                       tags: ['Solar', 'Electrician'] },
  { words: ['delivery', 'logistics', 'courier', 'dispatch'],tags: ['Delivery', 'Logistics'] },
  { words: ['interior', 'décor', 'decor'],                  tags: ['Interior decorator', 'Decor'] },
  { words: ['massage', 'spa', 'relaxation'],                tags: ['Spa', 'Massage'] },
  { words: ['makeup', 'make-up', 'mua', 'beauty'],          tags: ['Make-up artist', 'Beauty'] },
  { words: ['web', 'developer', 'software', 'app dev'],     tags: ['Web developer', 'Tech'] },
  { words: ['real estate', 'property', 'realty'],           tags: ['Real estate', 'Property'] },
  { words: ['generator', 'gen set'],                        tags: ['Generator', 'Electrical'] },
  { words: ['ac repair', 'air condition', 'cooling'],       tags: ['AC repair', 'Electrician'] },
  { words: ['hotel', 'lodge', 'lodging', 'inn', 'motel'],   tags: ['Hotel', 'Accommodation'] },
  { words: ['restaurant', 'eatery', 'buka', 'suya', 'shawarma', 'kitchen'], tags: ['Restaurant', 'Food'] },
  { words: ['barber', 'barbing', 'haircut', 'hair cut'],    tags: ['Barber', 'Hair cut'] },
  { words: ['pharmacy', 'chemist', 'drug store', 'drugs'],  tags: ['Pharmacy', 'Health'] },
  { words: ['car wash'],                                    tags: ['Car wash'] },
  { words: ['fuel', 'petrol', 'gas station', 'filling stat'], tags: ['Fuel', 'Gas station'] },
];

// ─────────────────────────────────────────────────────────────
// 3.  NON-ARTISAN title keywords (override)
// ─────────────────────────────────────────────────────────────
const EXCLUDE_TITLE_WORDS = ['bank', 'atm', 'church', 'chapel', 'mosque', 'hospital', 'library'];

// ─────────────────────────────────────────────────────────────
// MAIN PROCESSING
// ─────────────────────────────────────────────────────────────
const raw = JSON.parse(readFileSync(INPUT, 'utf8'));
console.log(`\n📂 Loaded ${raw.length} records from ${INPUT}\n`);

let taggedCount   = 0;
let inferredCount = 0;
let excludedCount = 0;

const tagged = raw.map((record) => {
  const tags = new Set();
  let isArtisan = true;

  // Step 1 — normalize categoryName
  const catNorm = NORMALIZE[record.categoryName];
  if (catNorm) {
    catNorm.forEach(t => tags.add(t));
  } else if (record.categoryName) {
    // Unknown categoryName — keep as-is (don't drop)
    tags.add(record.categoryName);
  }

  // Step 2 — fold categories[] array
  (record.categories ?? []).forEach(c => {
    const norm = NORMALIZE[c];
    if (norm) norm.forEach(t => tags.add(t));
    else tags.add(c);
  });

  // Step 3 — title keyword inference (only when no tags yet, or to enrich)
  const titleLower = (record.title ?? '').toLowerCase();
  let inferred = false;
  for (const { words, tags: inferTags } of TITLE_KEYWORDS) {
    if (words.some(w => titleLower.includes(w))) {
      inferTags.forEach(t => tags.add(t));
      inferred = true;
    }
  }
  if (inferred) inferredCount++;

  // Step 4 — check exclude flag
  if (tags.has('__exclude__')) {
    isArtisan = false;
    tags.delete('__exclude__');
    excludedCount++;
  }

  // Step 5 — title-level non-artisan override (bank, church, etc.)
  if (EXCLUDE_TITLE_WORDS.some(w => titleLower.includes(w))) {
    isArtisan = false;
  }

  // Step 6 — remove lingering __exclude__ from categories[]
  tags.delete('__exclude__');

  if (tags.size > 0) taggedCount++;

  return {
    ...record,
    tags: [...tags],
    isArtisan,
  };
});

writeFileSync(OUTPUT, JSON.stringify(tagged, null, 2), 'utf8');

// ─── STATS REPORT ────────────────────────────────────────────
const withTags   = tagged.filter(r => r.tags.length > 0).length;
const artisans   = tagged.filter(r => r.isArtisan).length;
const noTags     = tagged.filter(r => r.tags.length === 0).length;
const hotels     = tagged.filter(r => r.tags.includes('Hotel')).length;

console.log('✅  Done! Tagged dataset written to:');
console.log(`    ${OUTPUT}\n`);
console.log('── STATS ──────────────────────────────────────');
console.log(`Total records      : ${tagged.length}`);
console.log(`With tags[]        : ${withTags} (${Math.round(withTags/tagged.length*100)}%)`);
console.log(`Still no tags      : ${noTags}`);
console.log(`isArtisan = true   : ${artisans}`);
console.log(`isArtisan = false  : ${tagged.length - artisans} (banks/ATMs/churches)`);
console.log(`Hotels (included)  : ${hotels}`);
console.log(`Title-inferred     : ${inferredCount}`);
console.log('───────────────────────────────────────────────\n');
