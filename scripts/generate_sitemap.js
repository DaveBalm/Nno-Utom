import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CATEGORIES = [
  'Beauty salon', 'Fashion designer', 'Barber shop', 'Hair salon',
  'Event planner', 'Gas station', 'Tailor', 'Car wash', 'Auto repair shop',
  'Make-up artist', 'Logistics service', 'Caterer', 'Painter',
  'Delivery service', 'Mechanic', 'Plumber', 'Photographer', 'Photography studio',
  'Electrician', 'Electrical installation service', 'Carpenter', 'Welder',
  'Generator repair', 'DJ service', 'Bakery', 'Laundry service', 'Dry cleaner',
  'Restaurant', 'Cleaning service', 'Waste disposal', 'House agent', 'Private tutor',
  'Pharmacy', 'Chemist', 'Hospital', 'Laboratory', 'Medical clinic'
];

const CITIES = [
  'Uyo', 'Eket', 'Ikot Ekpene', 'Abak', 'Oron', 'Etinan', 
  'Itu', 'Uruan', 'Ibesikpo Asutan', 'Onna', 'Mkpat Enin', 
  'Ikot Abasi', 'Mbo', 'Ibiono Ibom'
];

const UYO_LANDMARKS = [
  'Aka Road', 'Oron Road', 'Ikot Ekpene Road', 'Abak Road', 
  'Nwaniba Road', 'Idoro Road', 'Wellington Bassey Way', 
  'Ewet Housing Estate', 'Shelter Afrique', 'Osongama Estate', 
  'Federal Housing Estate', 'Udo Udoma Avenue', 'Edet Akpan Avenue', 
  'Nsikak Eduok Avenue', 'Uyo Village Road', 'Ibb Avenue', 'Atiku Abubakar Avenue'
];

const DOMAIN = 'https://nnoutom.pages.dev';

function generateSitemap() {
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${DOMAIN}/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
`;

  let urlCount = 1;

  // 1. Generate URLs for main cities
  CATEGORIES.forEach(category => {
    CITIES.forEach(city => {
      const slug = `${category.toLowerCase().replace(/\s+/g, '-')}-in-${city.toLowerCase().replace(/\s+/g, '-')}`;
      xml += `  <url>
    <loc>${DOMAIN}/find/${slug}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>\n`;
      urlCount++;
    });
  });

  // 2. Generate URLs for specific Uyo metropolitan landmarks
  CATEGORIES.forEach(category => {
    UYO_LANDMARKS.forEach(landmark => {
      const slug = `${category.toLowerCase().replace(/\s+/g, '-')}-in-${landmark.toLowerCase().replace(/\s+/g, '-')}-uyo`;
      xml += `  <url>
    <loc>${DOMAIN}/find/${slug}</loc>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>\n`;
      urlCount++;
    });
  });

  xml += `</urlset>`;

  const outputPath = path.join(__dirname, '../public/sitemap.xml');
  fs.writeFileSync(outputPath, xml);
  console.log(`Successfully generated sitemap with ${urlCount} URLs at ${outputPath}`);
}

generateSitemap();
