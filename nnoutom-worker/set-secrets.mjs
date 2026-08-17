// set-secrets.mjs — run once to upload all Cloudflare Worker secrets
// Usage: node set-secrets.mjs
// Requires: wrangler already installed in this directory

import { execSync } from 'child_process';

const WORKER_NAME = 'nnoutom-worker';

const secrets = {
  META_VERIFY_TOKEN:   process.env.META_VERIFY_TOKEN || '',
  WHATSAPP_TOKEN:      process.env.WHATSAPP_TOKEN || '',
  WHATSAPP_PHONE_ID:   process.env.WHATSAPP_PHONE_ID || '',
  GEMINI_API_KEY:      process.env.GEMINI_API_KEY || '',
  GROQ_API_KEY:        process.env.GROQ_API_KEY || '',
  GROQ_API_KEY_BACKUP: process.env.GROQ_API_KEY_BACKUP || '',
  PAYSTACK_SECRET_KEY: process.env.PAYSTACK_SECRET_KEY || '',
  // Firebase removed — session state and logs now stored in Cloudflare KV
};

for (const [name, value] of Object.entries(secrets)) {
  try {
    execSync(`echo ${JSON.stringify(value)} | npx wrangler secret put ${name} --name ${WORKER_NAME}`, {
      stdio: ['pipe', 'inherit', 'inherit'],
      shell: true,
    });
    console.log(`✅ ${name} set`);
  } catch (e) {
    console.error(`❌ ${name} failed:`, e.message);
  }
}

console.log('\nAll done. Now run: npx wrangler deploy');
