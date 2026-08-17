const fs = require('fs');
const path = require('path');

const downloadsDir = path.join('C:', 'Users', 'hp', 'Downloads');
const files = fs.readdirSync(downloadsDir);

let allItems = [];

// Find all Apify dataset files in Downloads folder
files.forEach(file => {
  if (file.startsWith('dataset_google-maps') && file.endsWith('.json')) {
    try {
      const filePath = path.join(downloadsDir, file);
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (Array.isArray(data)) {
        allItems = allItems.concat(data);
        console.log(`Loaded ${data.length} records from ${file}`);
      }
    } catch (e) {
      console.error(`Could not parse ${file}`);
    }
  }
});

let vcfContent = '';
let contactCount = 0;
const seenPhones = new Set();

allItems.forEach((item) => {
  // Only include contacts with a valid phone number
  const phone = item.phoneUnformatted || item.phone;
  if (phone && !seenPhones.has(phone)) {
    seenPhones.add(phone);
    const name = item.title ? item.title.replace(/[;\n]/g, ' ') : 'Unknown Business';
    
    // Build vCard 3.0 format
    vcfContent += 'BEGIN:VCARD\n';
    vcfContent += 'VERSION:3.0\n';
    vcfContent += `FN:${name}\n`;
    vcfContent += `TEL:${phone}\n`;
    if (item.categoryName) {
      vcfContent += `ORG:${item.categoryName}\n`;
    }
    vcfContent += 'END:VCARD\n';
    contactCount++;
  }
});

// Output paths
const downloadsOutputPath = path.join(downloadsDir, 'NnoUtom_Contacts_All.vcf');

fs.writeFileSync(downloadsOutputPath, vcfContent, 'utf8');

console.log(`Successfully extracted ${contactCount} UNIQUE contacts from all datasets into VCF format.`);
console.log(`Saved to: ${downloadsOutputPath}`);
