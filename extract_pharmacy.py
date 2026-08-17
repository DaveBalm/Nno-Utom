import csv
import re
import os

input_file = r"c:\Users\hp\Downloads\Nno Utom\Nno utom data set\Cleaned_Contacts.csv"
output_file = r"c:\Users\hp\Downloads\Nno Utom\pharmacy.vcf"

vcard_template = """BEGIN:VCARD
VERSION:3.0
FN:{name}
TEL:{phone}
CATEGORIES:{category}
END:VCARD
"""

pattern = re.compile(r'pharmac|chemist', re.IGNORECASE)

count = 0
with open(input_file, 'r', encoding='utf-8') as csvfile, \
     open(output_file, 'w', encoding='utf-8') as vcffile:
    
    reader = csv.DictReader(csvfile)
    for row in reader:
        name = row.get('Name', '').strip()
        phone = row.get('Phone', '').strip()
        category = row.get('Category', '').strip()
        
        if pattern.search(name) or pattern.search(category):
            vcard = vcard_template.format(
                name=name,
                phone=phone,
                category=category
            )
            vcffile.write(vcard)
            count += 1

print(f"Generated {count} vCards in {output_file}")
