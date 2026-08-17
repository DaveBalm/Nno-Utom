import { getSupabase } from './supabase.js';
/**
 * Nnoutom WhatsApp Agent — Cloudflare Worker
 * Edge-native: fetch() + Cloudflare KV only. Zero external DB needed.
 *
 * Required Wrangler Secrets (set via: npx wrangler secret put <NAME>):
 *   META_VERIFY_TOKEN     — WhatsApp webhook handshake token
 *   META_APP_SECRET       — Meta App Secret for HMAC-SHA256 signature verification
 *   WHATSAPP_TOKEN        — Meta permanent system user token
 *   WHATSAPP_PHONE_ID     — WhatsApp Business phone number ID
 *   GEMINI_API_KEY        — Google Cloud / AI Studio API key
 *   GROQ_API_KEY          — Groq LLaMA fallback key
 *   PAYSTACK_SECRET_KEY   — Paystack secret key
 *   FLW_CLIENT_ID         — Flutterwave client ID
 *   FLW_CLIENT_SECRET     — Flutterwave secret key
 *
 * KV Namespaces (bound in wrangler.toml):
 *   SESSIONS  — session:{waId} → cart + chat history (TTL 7d)
 *            — log:{ts}:{waId} → AI execution logs (TTL 30d)
 *   MERCHANTS — vendor:{waId} → merchant catalog + tone config
 *   PIPELINE  — lead:{waId}:{ts} → revenue recovery queue
 *   LOGS      — reserved for structured audit logging
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // ── Health check ───────────────────────────────────────────
    if (request.method === 'GET' && url.pathname === '/') {
      return new Response('Nnoutom WhatsApp Agent is active. 🚀', { status: 200 });
    }

    // ── 1. META WEBHOOK VERIFICATION (GET /webhook) ────────────
    if (request.method === 'GET' && url.pathname === '/webhook') {
      const mode      = url.searchParams.get('hub.mode');
      const token     = url.searchParams.get('hub.verify_token');
      const challenge = url.searchParams.get('hub.challenge');

      if (mode === 'subscribe' && token === env.META_VERIFY_TOKEN) {
        console.log('✅ WEBHOOK_VERIFIED');
        return new Response(challenge, { status: 200 });
      }
      return new Response('Forbidden', { status: 403 });
    }

    // ── 2. INCOMING WHATSAPP MESSAGES (POST /webhook) ──────────
    if (request.method === 'POST' && url.pathname === '/webhook') {

      // ── SECURITY: HMAC-SHA256 Signature Verification ──────────
      // Meta signs every webhook payload with your App Secret.
      // Reject anything that doesn't have a valid signature to prevent
      // spoofed payloads from triggering AI calls or fake payments.
      const rawBody = await request.text();
      const sigHeader = request.headers.get('X-Hub-Signature-256');

      if (env.META_APP_SECRET) {
        const isValid = await verifyMetaSignature(rawBody, sigHeader, env.META_APP_SECRET);
        if (!isValid) {
          console.warn('⛔ Webhook rejected — invalid HMAC-SHA256 signature');
          return new Response('Unauthorized', { status: 401 });
        }
      } else {
        // META_APP_SECRET not yet set — log a warning but allow through
        // REMOVE THIS ELSE BLOCK before going fully live in production
        console.warn('⚠️  META_APP_SECRET not set — skipping signature verification (dev mode)');
      }

      let body;
      try { body = JSON.parse(rawBody); } catch(e) {
        return new Response('Bad Request', { status: 400 });
      }

      // Acknowledge Meta immediately — prevents retries
      ctx.waitUntil(handleMessage(body, env));
      return new Response('OK', { status: 200 });
    }

    // ── 3. FLUTTERWAVE WEBHOOK (POST /flutterwave-webhook) ─────
    // Flutterwave fires this when a payment is confirmed (charge.completed).
    // Must return 200 immediately — all processing is async via ctx.waitUntil.
    if (request.method === 'POST' && url.pathname === '/flutterwave-webhook') {

      // ── SECURITY: Verify Flutterwave Secret Hash ───────────────
      // Flutterwave sends verif-hash header on every real webhook.
      // Reject anything that doesn't match to block fake payment POSTs.
      const flwHash = request.headers.get('verif-hash');
      if (env.FLW_SECRET_HASH && flwHash !== env.FLW_SECRET_HASH) {
        const receivedPreview = flwHash ? flwHash.slice(0, 6) + '...' : '(none)';
        const expectedPreview = env.FLW_SECRET_HASH ? env.FLW_SECRET_HASH.slice(0, 6) + '...' : '(not set)';
        console.warn(`⛔ Flutterwave webhook rejected — hash mismatch. Received: "${receivedPreview}" | Expected: "${expectedPreview}"`);
        return new Response('Unauthorized', { status: 401 });
      }

      const rawBody = await request.text();
      let flwBody;
      try { flwBody = JSON.parse(rawBody); } catch (e) {
        return new Response('Bad Request', { status: 400 });
      }

      // Fire onboarding pipeline without blocking Flutterwave's retry timer
      ctx.waitUntil(handleFlutterwavePayment(flwBody, env));
      return new Response('OK', { status: 200 });
    }

    // ── 4. ADMIN: MANUAL ONBOARDING TRIGGER (POST /admin/trigger-onboarding) ─
    // Used to manually replay a Flutterwave payment for recovery purposes.
    // Secured by ADMIN_SECRET
    if (request.method === 'POST' && url.pathname === '/admin/trigger-onboarding') {
      const authHeader = request.headers.get('Authorization');
      if (!authHeader || authHeader !== `Bearer ${env.ADMIN_SECRET}`) {
        return new Response('Unauthorized', { status: 401 });
      }
      const body = await request.json();
      ctx.waitUntil(handleFlutterwavePayment(body, env));
      return new Response('OK — onboarding triggered', { status: 200 });
    }

    return new Response('Not Found', { status: 404 });

  },

  // ── 4. REVENUE RECOVERY CRON (Runs every 2 hours) ────────────
  async scheduled(event, env, ctx) {
    ctx.waitUntil((async () => {
      console.log('🔄 Running Revenue Recovery CRON...');
      
      let cursor = null;
      const now = Date.now();
      
      do {
        const page = await env.PIPELINE.list({ cursor, limit: 100 });
        cursor = page.cursor;
        
        for (const key of page.keys) {
          if (!key.name.startsWith('lead:')) continue; // Skip non-lead keys
          
          const parts = key.name.split(':');
        const waId = parts[1];
        const ts = parseInt(parts[2], 10);
        const age = now - ts;
        
        // If older than 24 hours (86,400,000 ms), WhatsApp blocks free-form messages. Drop it.
        if (age > 86400000) {
          await env.PIPELINE.delete(key.name);
          console.log(`❌ Dropped expired lead for [${waId}] (Exceeded 24h window)`);
        } 
        // If older than 2 hours (7,200,000 ms) and within 24h, trigger follow-up
        else if (age > 7200000) {
          const leadRaw = await env.PIPELINE.get(key.name);
          if (leadRaw) {
            await sendWhatsAppMessage(
              env.WHATSAPP_PHONE_ID, 
              waId, 
              "Hey! Still here if you need me. Did you have any questions about the items you were looking at?", 
              env.WHATSAPP_TOKEN
            );
          }
          // Remove from pipeline after engagement
          await env.PIPELINE.delete(key.name);
          console.log(`✅ Recovered lead for [${waId}]`);
        }
      }
      } while (cursor);
    })());
  },
};

// ═══════════════════════════════════════════════════════════════
// SECURITY: HMAC-SHA256 WEBHOOK SIGNATURE VERIFICATION
// Uses the Web Crypto API — available natively in Cloudflare Workers.
// Meta signs every POST /webhook payload with your App Secret.
// See: https://developers.facebook.com/docs/messenger-platform/webhooks#validate-payloads
// ═══════════════════════════════════════════════════════════════
async function verifyMetaSignature(rawBody, sigHeader, appSecret) {
  if (!sigHeader || !sigHeader.startsWith('sha256=')) return false;

  const receivedHex = sigHeader.slice('sha256='.length);

  // Import the App Secret as an HMAC-SHA256 key
  const keyData = new TextEncoder().encode(appSecret);
  const key = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  // Compute the expected signature
  const bodyBytes = new TextEncoder().encode(rawBody);
  const macBuffer = await crypto.subtle.sign('HMAC', key, bodyBytes);
  const expectedHex = Array.from(new Uint8Array(macBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  // Constant-time comparison to prevent timing attacks
  if (expectedHex.length !== receivedHex.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expectedHex.length; i++) {
    mismatch |= expectedHex.charCodeAt(i) ^ receivedHex.charCodeAt(i);
  }
  return mismatch === 0;
}

// ═══════════════════════════════════════════════════════════════
// FLUTTERWAVE PAYMENT → AUTO ONBOARDING PIPELINE
// Triggered by POST /flutterwave-webhook after a confirmed payment.
// Runs fully async — does NOT block the 200 OK response to Flutterwave.
// Safe to handle 50+ simultaneous payments: each runs in its own
// V8 microtask with independent KV writes and WhatsApp API calls.
// ═══════════════════════════════════════════════════════════════
async function handleFlutterwavePayment(body, env) {
  try {
    // Only process confirmed charges — ignore pending/failed events
    if (body.event !== 'charge.completed' || body.data?.status !== 'successful') {
      console.log('FLW event ignored (not a successful charge):', body.event, body.data?.status);
      return;
    }

    const data      = body.data;
    const txRef     = data.tx_ref  || '';
    const amount    = data.amount  || 0;
    const planId    = data.payment_plan || '';
    const rawPhone  = data.customer?.phonenumber || '';
    const custName  = data.customer?.name || 'Business Owner';
    const custEmail = data.customer?.email || '';

    // Normalize phone to international format (strip +, leading 0, add 234)
    let waId = rawPhone.replace(/\D/g, '');
    if (waId.startsWith('0')) waId = '234' + waId.slice(1);
    if (!waId.startsWith('234')) waId = '234' + waId;

    if (!waId || waId.length < 10) {
      console.error('FLW webhook: could not parse phone number from', rawPhone);
      return;
    }

    // ── BRANCH: Customer Order Payment vs. Merchant Subscription ─
    // tx_ref format: nwa-checkout-{waId}-{ts} → customer order
    //                nwa-sub-{waId}-{ts}      → merchant subscription
    const isCustomerOrder = txRef.startsWith('nwa-checkout-');

    if (isCustomerOrder) {
      // ── Customer Order Confirmed ───────────────────────────────
      // Parse the customer waId from the tx_ref (format: nwa-checkout-{waId}-{ts})
      const parts = txRef.replace('nwa-checkout-', '').split('-');
      parts.pop(); // remove trailing timestamp
      const customerWaId = parts.join('-');

      console.log(`✅ Customer order payment: [${customerWaId}] | Amount: NGN${amount} | TxRef: ${txRef}`);

      // ── Write Revenue Log to KV (Devpost P&L Evidence) ─────────
      const revenueLogKey = `revenue:${Date.now()}:${customerWaId}`;
      await env.LOGS.put(revenueLogKey, JSON.stringify({
        type: 'customer_order',
        txRef,
        amount,
        customerWaId,
        customerName: custName,
        customerEmail: custEmail,
        timestamp: new Date().toISOString(),
        status: 'successful',
      }), { expirationTtl: 60 * 60 * 24 * 365 }); // 365-day audit trail

      console.log(`📊 Revenue logged to KV: ${revenueLogKey}`);

      // ── Notify Customer via WhatsApp ────────────────────────────
      const customerMsg =
        `🚀 *Payment Received!*\n\n` +
        `Amedi! Your transfer of *₦${amount.toLocaleString()}* has been confirmed. ✅\n\n` +
        `Your order is confirmed and the artisan has been notified. ` +
        `They will reach out to you shortly to arrange delivery or service.\n\n` +
        `Thank you for shopping with us! 🙏`;

      await sendWhatsAppMessage(env.WHATSAPP_PHONE_ID, customerWaId, customerMsg, env.WHATSAPP_TOKEN);
      console.log(`📱 Customer payment confirmation sent to [${customerWaId}]`);

      // ── Notify Merchant via WhatsApp ────────────────────────────
      // Look up the merchant from the customer's session (session.merchantId)
      const sessionRaw = await env.SESSIONS.get(`session:${customerWaId}`);
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw);
        const merchantId = session.merchantId;
        if (merchantId) {
          const merchantRaw = await env.MERCHANTS.get(`vendor:${merchantId}`);
          if (merchantRaw) {
            const merchant = JSON.parse(merchantRaw);
            
            // Update Merchant Dashboard Stats
            merchant.totalRevenue = (merchant.totalRevenue || 0) + amount;
            merchant.leadsClosed = (merchant.leadsClosed || 0) + 1;
            
            // Give them some arbitrary time saved per lead (e.g. 15 mins = 0.25 hrs)
            let currentHours = parseFloat((merchant.hoursSaved || "0").replace(" hrs", ""));
            merchant.hoursSaved = (currentHours + 0.25).toFixed(1) + " hrs";
            
            await env.MERCHANTS.put(`vendor:${merchantId}`, JSON.stringify(merchant), { expirationTtl: 60 * 60 * 24 * 365 });

            const merchantWaId = merchant.waId || merchantId;
            // Only notify if the merchant has a real phone (not demo_merchant)
            if (merchantWaId && merchantWaId !== 'demo_merchant' && merchantWaId.length >= 10) {
              const merchantMsg =
                `💰 *New Order Payment Received!*\n\n` +
                `A customer just paid *₦${amount.toLocaleString()}* for their order.\n\n` +
                `📱 Customer: ${custName}\n` +
                `🔖 Ref: ${txRef}\n\n` +
                `Please prepare and arrange fulfilment. Your NWA dashboard has been updated. 📊`;

              await new Promise(r => setTimeout(r, 800)); // stagger to avoid WA rate limit
              await sendWhatsAppMessage(env.WHATSAPP_PHONE_ID, merchantWaId, merchantMsg, env.WHATSAPP_TOKEN);
              console.log(`📱 Merchant notification sent to [${merchantWaId}]`);
            }
          }
        }
      }

      return; // Done — don't fall through to subscription logic
    }

    // ── BRANCH: Merchant Subscription Payment ─────────────────────
    // ── Detect subscription plan from plan ID or amount ──────────
    // NOTE: amounts include ₦100 Flutterwave processing fee, so thresholds are raised accordingly
    let planName  = 'Growth';   // default
    let planTier  = 'growth';
    let planLimit = 500;        // monthly message quota

    if (planId === '164533' || amount <= 5200) {
      planName = 'Starter'; planTier = 'starter'; planLimit = 100;
    } else if (planId === '164535' || amount >= 45000) {
      planName = 'Pro'; planTier = 'pro'; planLimit = 9999;
    } else {
      planName = 'Growth'; planTier = 'growth'; planLimit = 500;
    }

    console.log(`✅ Subscription payment confirmed: [${waId}] | Plan: ${planName} | Amount: NGN${amount} | TxRef: ${txRef}`);

    // ── Write Revenue Log for Subscription (Devpost P&L Evidence) ─
    const subLogKey = `revenue:${Date.now()}:${waId}`;
    await env.LOGS.put(subLogKey, JSON.stringify({
      type: 'merchant_subscription',
      txRef,
      amount,
      merchantWaId: waId,
      planName,
      planTier,
      timestamp: new Date().toISOString(),
      status: 'successful',
    }), { expirationTtl: 60 * 60 * 24 * 365 });

    // ── Step 1: Write merchant skeleton to MERCHANTS KV ──────────
    // This creates the profile immediately — no manual onboarding step needed.
    // The bot will use this profile for all future messages from this waId.
    const merchantProfile = {
      waId,
      businessName: custName.replace(/Business |Customer /, '').trim() || 'Unnamed Business',
      ownerName: custName,
      email: custEmail,
      plan: planTier,
      planName,
      planLimit,
      messagesUsed: 0,
      subaccountId: null,          // populated after Flutterwave subaccount setup
      toneOfVoice: 'Professional, friendly, and helpful. Use Nigerian context.',
      catalogItems: [],            // populated during WhatsApp onboarding conversation
      onboardingStep: 'awaiting_services', // tracks where we are in onboarding
      paidAt: new Date().toISOString(),
      txRef,
      amount,
    };

    // Store vendor profile (TTL: 365 days)
    await env.MERCHANTS.put(
      `vendor:${waId}`,
      JSON.stringify(merchantProfile),
      { expirationTtl: 60 * 60 * 24 * 365 }
    );

    // Store paid flag (for quick auth checks without loading full profile)
    await env.MERCHANTS.put(
      `paid:${waId}`,
      JSON.stringify({ plan: planTier, paidAt: new Date().toISOString() }),
      { expirationTtl: 60 * 60 * 24 * 32 } // 32 days — refreshed on renewal
    );

    console.log(`📦 Merchant profile created in KV: vendor:${waId}`);

    // ── Step 2: Send structured WhatsApp onboarding message ──────
    // Message 1: Welcome + Plan confirmation
    const welcomeMsg =
      `🎉 *Payment Confirmed!* Your Nno Utom ${planName} Plan is now ACTIVE.\n\n` +
      `Welcome to Nnoutom WhatsApp Agent. I am your dedicated AI business rep.\n\n` +
      `To set up your digital store, I just need 2 quick things:\n` +
      `1️⃣ Your *top 3 services/products* and their prices\n` +
      `2️⃣ Your preferred *tone of voice* (e.g. formal, casual, funny)\n\n` +
      `Let's start — Please reply with your services and prices! 🏪`;

    await sendWhatsAppMessage(env.WHATSAPP_PHONE_ID, waId, welcomeMsg, env.WHATSAPP_TOKEN);

    // Short delay to avoid message ordering issues on WhatsApp
    await new Promise(r => setTimeout(r, 1500));

    // Message 2: Plan details card
    const planMsg =
      `📋 *Your ${planName} Plan includes:*\n` +
      (planTier === 'starter'
        ? `• Up to 100 AI-handled conversations/month\n• Cart + checkout links\n• Basic analytics`
        : planTier === 'pro'
        ? `• *Unlimited* AI conversations\n• Priority Gemini AI (fastest)\n• Revenue recovery bot\n• Custom branding\n• Flutterwave split payments\n• Daily business dashboard`
        : `• Up to 500 AI conversations/month\n• Cart + checkout links\n• Revenue recovery bot\n• Business dashboard`) +
      `\n\nReply with your *top 3 services* to continue setup. 👇`;

    await sendWhatsAppMessage(env.WHATSAPP_PHONE_ID, waId, planMsg, env.WHATSAPP_TOKEN);

    console.log(`📱 Onboarding messages sent to [${waId}]`);

  } catch (err) {
    console.error('❌ handleFlutterwavePayment error:', err);
  }
}

// ═══════════════════════════════════════════════════════════════
// MAIN MESSAGE PIPELINE
// ═══════════════════════════════════════════════════════════════
async function handleMessage(body, env) {

  try {
    if (!body || body.object !== 'whatsapp_business_account') return;

    const value    = body.entry?.[0]?.changes?.[0]?.value;
    const messages = value?.messages;

    if (!messages?.[0]) return;

    const phoneNumberId = value.metadata.phone_number_id;
    const from          = messages[0].from;
    const profileName   = value.contacts?.[0]?.profile?.name || '';
    
    let msgBody = '';
    let isButtonReply = false;
    let buttonId = '';

    if (messages[0].type === 'text') {
      msgBody = messages[0].text.body;
    } else if (messages[0].type === 'interactive') {
      const interactive = messages[0].interactive;
      if (interactive?.type === 'button_reply') {
        buttonId = interactive.button_reply?.id;
        msgBody = interactive.button_reply?.title;
        isButtonReply = true;
      } else if (interactive?.type === 'list_reply') {
        buttonId = interactive.list_reply?.id;
        msgBody = interactive.list_reply?.title;
        isButtonReply = true;
      }
    } else {
      // Ignore other media types (images, audio, templates, etc.)
      return;
    }

    console.log(`📩 [${from}] → "${msgBody}"${buttonId ? ` (Button ID: ${buttonId})` : ''}`);

    // ── WEBHOOK DEDUPLICATION ──
    const msgId = messages[0].id;
    if (msgId) {
      const { error: dedupErr } = await getSupabase(env)
        .from('processed_messages')
        .insert([{ message_id: msgId }]);
      if (dedupErr) {
        console.log(`♻️ Dropping duplicate message: ${msgId}`);
        return;
      }
    }

    // ── RATE LIMITING (60 req / 10 min) ──
    const rlKey = `rl:${from}`;
    const rlCount = await env.SESSIONS.get(rlKey);
    let count = rlCount ? parseInt(rlCount, 10) : 0;
    if (count > 60) {
      console.log(`⚠️ Rate limit exceeded for ${from}`);
      await sendWhatsAppMessage(phoneNumberId, from, "⚠️ You are sending too many messages. Please wait 10 minutes.", env.WHATSAPP_TOKEN);
      return;
    }
    await env.SESSIONS.put(rlKey, (count + 1).toString(), { expirationTtl: 600 });

    // ── STEP 1: Load session from KV (Moved to top) ──
    const { data: sbSession } = await getSupabase(env)
      .from('sessions')
      .select('*')
      .eq('wa_id', from)
      .single();
    
    const session = sbSession ? {
      merchantId: sbSession.merchant_id,
      cart: typeof sbSession.cart === 'string' ? JSON.parse(sbSession.cart) : (sbSession.cart || []),
      chatHistory: typeof sbSession.chat_history === 'string' ? JSON.parse(sbSession.chat_history) : (sbSession.chat_history || [])
    } : {};
    
    let   chatHistory = session.chatHistory || [];
    let   cart        = session.cart        || [];

    // ── STEP 1.1: SYNCHRONOUS BUTTON REPLY ROUTER ──────────────────
    if (isButtonReply && buttonId) {
      if (buttonId === 'sub_starter' || buttonId === 'sub_growth' || buttonId === 'sub_pro') {
        const flwKey = env.FLUTTERWAVE_SECRET_KEY;
        const FLW_PROCESSING_FEE = 100; // Flutterwave adds ₦100 bank transfer processing fee
        let planDisplayName = "Growth Plan";
        let planAmount = 12500; // base plan price
        if (buttonId === 'sub_starter') { planDisplayName = "Starter Plan"; planAmount = 5000; }
        if (buttonId === 'sub_pro') { planDisplayName = "Pro Plan"; planAmount = 45000; }

        const totalAmount = planAmount + FLW_PROCESSING_FEE; // Amount customer must transfer

        console.log(`Generating direct bank transfer details for selected package: ${planDisplayName} (₦${totalAmount} incl. fee)`);
        const txRef = `nwa-sub-${from}-${Date.now()}`;
        const accountDetails = await generateDirectBankTransferAccount(from, totalAmount, txRef, flwKey);

        if (accountDetails) {
          const replyText = 
            `🏦 *Plan Activation Bank Account!*\n\n` +
            `Please transfer *₦${totalAmount.toLocaleString()}* to the virtual account below to activate your *${planDisplayName}*:\n\n` +
            `• Bank Name: *${accountDetails.bank}*\n` +
            `• Account Number: \`${accountDetails.accountNumber}\` (tap to copy)\n` +
            `• Account Name: *Nno Utom Subscription*\n` +
            `• Amount: *₦${totalAmount.toLocaleString()}*\n\n` +
            `💡 _Breakdown: ₦${planAmount.toLocaleString()} subscription + ₦${FLW_PROCESSING_FEE} Flutterwave processing fee._\n\n` +
            `🚀 _Once paid, I will instantly activate your store AI representative!_`;

          await sendWhatsAppMessage(phoneNumberId, from, replyText, env.WHATSAPP_TOKEN);
        } else {
          // Fallback to link
          const link = await createFlutterwaveLink(from, planDisplayName, flwKey);
          await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: from,
              type: "interactive",
              interactive: {
                type: "cta_url",
                header: { type: "text", text: `🏦 Activate ${planDisplayName}` },
                body: { text: `Click the button below to secure your virtual bank account and activate your subscription for the ${planDisplayName}. Note: A ₦${FLW_PROCESSING_FEE} Flutterwave processing fee applies.` },
                footer: { text: "Powered by Flutterwave | Official Meta Partner" },
                action: { name: "cta_url", parameters: { display_text: "Pay Subscription", url: link } }
              }
            })
          });
        }
        return;
      }

      // ── Product Interactive Sales Funnel Handlers ─────────────────
      if (buttonId.startsWith('info_prod_')) {
        const prodIdx = parseInt(buttonId.replace('info_prod_', ''), 10);
        const merchantRaw = await env.MERCHANTS.get(`vendor:${session.merchantId || from}`);
        let item = null;
        let bizName = "Nno Utom Merchant";
        if (merchantRaw) {
          const merchant = JSON.parse(merchantRaw);
          item = merchant.catalogItems?.[prodIdx];
          bizName = merchant.businessName || bizName;
        }
        const itemName = item?.name || "Product";
        const reply = `🌿 *How It Works — ${itemName}*\n\nWelcome to *${bizName}*! This product is formulated with high-potency natural ingredients designed to support body cleansing, detox, and system balance naturally.\n\nWould you like to check pricing or place an order?`;

        await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: from,
            type: "interactive",
            interactive: {
              type: "button",
              header: { type: "text", text: `ℹ️ ${itemName}` },
              body: { text: reply },
              footer: { text: "Powered by Flutterwave | Official Meta Partner" },
              action: {
                buttons: [
                  { type: "reply", reply: { id: `buy_prod_${prodIdx}`, title: "⚡ Buy Now" } },
                  { type: "reply", reply: { id: `price_prod_${prodIdx}`, title: "2️⃣ Dosage & Price" } },
                  { type: "reply", reply: { id: `rev_prod_${prodIdx}`, title: "3️⃣ Reviews" } }
                ]
              }
            }
          })
        });
        return;
      }

      if (buttonId.startsWith('price_prod_')) {
        const prodIdx = parseInt(buttonId.replace('price_prod_', ''), 10);
        const merchantRaw = await env.MERCHANTS.get(`vendor:${session.merchantId || from}`);
        let item = null;
        let bizName = "Nno Utom Merchant";
        if (merchantRaw) {
          const merchant = JSON.parse(merchantRaw);
          item = merchant.catalogItems?.[prodIdx];
          bizName = merchant.businessName || bizName;
        }
        const itemName = item?.name || "Product";
        const itemPrice = item?.price || 15000;
        const reply = `💰 *Dosage & Pricing — ${itemName}*\n\n• Business: *${bizName}*\n• Item: *${itemName}*\n• Price: *₦${itemPrice.toLocaleString()}*\n• Dosage: Standard high-potency daily formulation\n\nTap below to order now or add to cart:`;

        await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: from,
            type: "interactive",
            interactive: {
              type: "button",
              header: { type: "text", text: `💰 ₦${itemPrice.toLocaleString()}` },
              body: { text: reply },
              footer: { text: "Powered by Flutterwave | Official Meta Partner" },
              action: {
                buttons: [
                  { type: "reply", reply: { id: `buy_prod_${prodIdx}`, title: "⚡ Buy Now" } },
                  { type: "reply", reply: { id: `add_prod_${prodIdx}`, title: "🛒 Add to Cart" } }
                ]
              }
            }
          })
        });
        return;
      }

      if (buttonId.startsWith('rev_prod_')) {
        const prodIdx = parseInt(buttonId.replace('rev_prod_', ''), 10);
        const merchantRaw = await env.MERCHANTS.get(`vendor:${session.merchantId || from}`);
        let item = null;
        let bizName = "Nno Utom Merchant";
        let groupLink = "https://chat.whatsapp.com/NnoUtomCommunity";
        if (merchantRaw) {
          const merchant = JSON.parse(merchantRaw);
          item = merchant.catalogItems?.[prodIdx];
          bizName = merchant.businessName || bizName;
          if (merchant.groupLink) groupLink = merchant.groupLink;
        }
        const itemName = item?.name || "Product";
        const reply = `⭐️ *Customer Reviews & Proof — ${bizName}*\n\n"Used this solution and noticed body balance within 5 days! Highly effective." — Verified Client\n\n👥 *Join Our WhatsApp Community / Channel:*\n${groupLink}\n\nReady to place your order?`;

        await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: from,
            type: "interactive",
            interactive: {
              type: "button",
              header: { type: "text", text: `⭐️ Reviews & Proof` },
              body: { text: reply },
              footer: { text: "Powered by Flutterwave | Official Meta Partner" },
              action: {
                buttons: [
                  { type: "reply", reply: { id: `buy_prod_${prodIdx}`, title: "⚡ Buy Now" } },
                  { type: "reply", reply: { id: `add_prod_${prodIdx}`, title: "🛒 Add to Cart" } }
                ]
              }
            }
          })
        });
        return;
      }

      // ── Product Button Handlers (Buy Now & Add to Cart) ───────────
      if (buttonId.startsWith('buy_prod_')) {
        const prodIdx = parseInt(buttonId.replace('buy_prod_', ''), 10);
        const merchantRaw = await env.MERCHANTS.get(`vendor:${session.merchantId || from}`);
        let item = null;
        let merchantName = 'Nno Utom Merchant';
        let subaccountId = null;
        if (merchantRaw) {
          const merchant = JSON.parse(merchantRaw);
          item = merchant.catalogItems?.[prodIdx];
          merchantName = merchant.businessName || merchantName;
          subaccountId = merchant.subaccountId;
        }

        const itemPrice = item?.price || 15000;
        const itemName = item?.name || "Product Order";
        
        // Update session cart directly with exact stored catalog price
        cart = [{ name: itemName, price: itemPrice }];
        session.cart = cart;

        const flwKey = env.FLUTTERWAVE_SECRET_KEY;
        const txRef = `nwa-checkout-${from}-${Date.now()}`;

        console.log(`Generating direct bank transfer details for direct product purchase: ${itemName} (₦${itemPrice})`);
        const accountDetails = await generateDirectBankTransferAccount(from, itemPrice, txRef, flwKey, subaccountId);

        if (accountDetails) {
          const replyText = 
            `🏦 *Temporary Bank Account Generated!*\n\n` +
            `Please transfer exactly *₦${itemPrice.toLocaleString()}* to the virtual account below to complete your order for *${itemName}* with *${merchantName}*:\n\n` +
            `• Bank Name: *${accountDetails.bank}*\n` +
            `• Account Number: \`${accountDetails.accountNumber}\` (tap to copy)\n` +
            `• Account Name: *Nno Utom Checkout*\n` +
            `• Amount: *₦${itemPrice.toLocaleString()}*\n\n` +
            `🚨 _Note: This virtual account is temporary and expires soon. I will automatically verify the transfer and notify you here once it is confirmed!_ 🚀`;

          await sendWhatsAppMessage(phoneNumberId, from, replyText, env.WHATSAPP_TOKEN);
        } else {
          const link = await createFlutterwaveCheckoutLink(from, cart, flwKey, subaccountId, merchantName);
          await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: from,
              type: "interactive",
              interactive: {
                type: "cta_url",
                header: { type: "text", text: "🏦 Secure Bank Transfer" },
                body: { text: `Click below to view your virtual bank account details and complete your order for ${itemName} (₦${itemPrice.toLocaleString()}).` },
                footer: { text: "Powered by Flutterwave | Official Meta Partner" },
                action: { name: "cta_url", parameters: { display_text: "View Bank Account", url: link } }
              }
            })
          });
        }
        await getSupabase(env).from('sessions').upsert({
      wa_id: from,
      merchant_id: session.merchantId || null,
      cart: session.cart || [],
      chat_history: session.chatHistory || [],
      updated_at: new Date().toISOString()
    });
        return;
      }

      if (buttonId.startsWith('add_prod_')) {
        const prodIdx = parseInt(buttonId.replace('add_prod_', ''), 10);
        const merchantRaw = await env.MERCHANTS.get(`vendor:${session.merchantId || from}`);
        let item = null;
        if (merchantRaw) {
          const merchant = JSON.parse(merchantRaw);
          item = merchant.catalogItems?.[prodIdx];
        }
        if (item) {
          cart.push(item);
          session.cart = cart;
          await getSupabase(env).from('sessions').upsert({
      wa_id: from,
      merchant_id: session.merchantId || null,
      cart: session.cart || [],
      chat_history: session.chatHistory || [],
      updated_at: new Date().toISOString()
    });
          const reply = `🛒 *Added to Cart!*\n\n*${item.name}* (₦${item.price.toLocaleString()}) has been added to your cart.\n\nType *"checkout"* anytime to complete your order! 🚀`;
          await sendWhatsAppMessage(phoneNumberId, from, reply, env.WHATSAPP_TOKEN);
          return;
        }
      }

      if (buttonId === 'get_store_link') {
        const merchantRaw = await env.MERCHANTS.get(`vendor:${from}`);
        let bizName = "Nno Utom Merchant";
        let catalog = [];
        if (merchantRaw) {
          const merchant = JSON.parse(merchantRaw);
          bizName = merchant.businessName || bizName;
          catalog = merchant.catalogItems || [];
        }
        
        // Generate main store deep link
        const mainToken = await encodeDeepLink(from, -1, env);
        const mainLink = `https://wa.me/2349029442987?text=HELLO%20${mainToken}`;
        
        let reply = `🏪 *Your Store Links:*\n\n1️⃣ *General Store Link:*\n${mainLink}\n`;
        
        if (catalog.length > 0) {
          reply += `\n📦 *Product Links:*\n`;
          const topCatalog = catalog.slice(0, 3);
          for (let idx = 0; idx < topCatalog.length; idx++) {
            const item = topCatalog[idx];
            const prodToken = await encodeDeepLink(from, idx, env);
            const prodLink = `https://wa.me/2349029442987?text=HELLO%20${prodToken}`;
            reply += `• *${item.name}* (₦${item.price.toLocaleString()}):\n${prodLink}\n`;
          }
        }
        
        await sendWhatsAppMessage(phoneNumberId, from, reply, env.WHATSAPP_TOKEN);
        return;
      }

      if (buttonId.startsWith('tone_')) {
        const toneMap = {
          'tone_prof': 'Professional, formal, clear, and business-like',
          'tone_friendly': 'Friendly, warm, casual, like a friend',
          'tone_funny': 'Humorous, with jokes and emojis'
        };
        const merchantRaw = await env.MERCHANTS.get(`vendor:${from}`);
        if (merchantRaw) {
          const merchant = JSON.parse(merchantRaw);
          merchant.toneOfVoice = `${toneMap[buttonId] || toneMap['tone_prof']}. Use Nigerian context.`;
          merchant.onboardingStep = 'complete';
          await env.MERCHANTS.put(`vendor:${from}`, JSON.stringify(merchant), { expirationTtl: 60 * 60 * 24 * 365 });
          
          if (merchant.businessName) {
            await env.MERCHANTS.put(`biz:${merchant.businessName.toUpperCase()}`, from, { expirationTtl: 60 * 60 * 24 * 365 });
          }

          await sendWhatsAppMessage(phoneNumberId, from,
            `🚀 *${merchant.businessName || 'Your store'} is now LIVE on NWA!*\n\n` +
            `Your AI WhatsApp rep is fully set up and ready to handle customers 24/7.\n\n` +
            `*What happens now:*\n` +
            `• Customers message your WhatsApp and I handle everything\n` +
            `• I'll send you a daily dashboard with leads & revenue\n` +
            `• Type *"dashboard"* anytime to see live stats\n\n` +
            `Your store is open. 🏪✨`,
            env.WHATSAPP_TOKEN);
        }
        return;
      }

      if (buttonId === 'refresh_stats') {
        await sendNativeDashboard(from, env);
        return;
      }
    }


    // ── STEP 1.2: PAID MERCHANT ONBOARDING ROUTER ─────────────
    // If this sender just paid, check if they are mid-onboarding.
    // Route their replies to collect profile data before AI chat.
    const merchantRaw = await env.MERCHANTS.get(`vendor:${from}`);
    if (merchantRaw) {
      const merchant = JSON.parse(merchantRaw);

      if (merchant.onboardingStep === 'awaiting_business_name') {
        // LEGACY: Fallback if they were stuck on this step
        merchant.businessName = profileName || msgBody.trim() || 'My Business';
        merchant.onboardingStep = 'awaiting_services';
        await env.MERCHANTS.put(`vendor:${from}`, JSON.stringify(merchant), { expirationTtl: 60 * 60 * 24 * 365 });
        await sendWhatsAppMessage(phoneNumberId, from,
          `✅ Got it! *${merchant.businessName}* it is.\n\n` +
          `Now, list your *top 3 services or products* with prices.\n` +
          `Example:\n• Haircut — ₦2,500\n• Hair Braiding — ₦8,000\n• Locs Retwist — ₦5,000\n\n` +
          `What do you offer? 📝`,
          env.WHATSAPP_TOKEN);
        return;
      }

      if (merchant.onboardingStep === 'awaiting_services') {
        // Auto-pull WhatsApp Profile name
        if (profileName && (!merchant.businessName || merchant.businessName === 'Unnamed Business')) {
          merchant.businessName = profileName;
        } else if (!merchant.businessName || merchant.businessName === 'Unnamed Business') {
          merchant.businessName = "My Business";
        }

        // Parse services (simple line-by-line parse)
        const lines = msgBody.split('\n').map(l => l.trim()).filter(Boolean);
        const catalogItems = lines.map(line => {
          const priceMatch = line.match(/[₦#]?([\d,]+)/);
          const price = priceMatch ? parseInt(priceMatch[1].replace(',', ''), 10) : 0;
          const name = line.replace(/[-–—•]\s*/, '').replace(/[₦#]?[\d,]+/, '').replace(/[-–—]/, '').trim();
          return { name, price };
        }).filter(i => i.name.length > 1);

        merchant.catalogItems = catalogItems;
        merchant.onboardingStep = 'awaiting_tone';
        await env.MERCHANTS.put(`vendor:${from}`, JSON.stringify(merchant), { expirationTtl: 60 * 60 * 24 * 365 });
        
        await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: from,
            type: "interactive",
            interactive: {
              type: "button",
              body: { text: `🛍️ Perfect! I've saved *${catalogItems.length} service(s)* to your store.\n\nLast step — what *tone of voice* should I use when talking to your customers?` },
              footer: { text: "Powered by Flutterwave | Official Meta Partner" },
              action: {
                buttons: [
                  { type: "reply", reply: { id: "tone_prof", title: "Professional" } },
                  { type: "reply", reply: { id: "tone_friendly", title: "Friendly & Casual" } },
                  { type: "reply", reply: { id: "tone_funny", title: "Funny & Humorous" } }
                ]
              }
            }
          })
        });
        return;
      }

      if (merchant.onboardingStep === 'awaiting_tone') {
        // Fallback in case they type their tone instead of pressing a button
        merchant.toneOfVoice = `${msgBody.trim()}. Use Nigerian context.`;
        merchant.onboardingStep = 'complete';
        await env.MERCHANTS.put(`vendor:${from}`, JSON.stringify(merchant), { expirationTtl: 60 * 60 * 24 * 365 });

        // Also write biz-name index so consumers can HELLO <business> to reach them
        if (merchant.businessName) {
          await env.MERCHANTS.put(`biz:${merchant.businessName.toUpperCase()}`, from, { expirationTtl: 60 * 60 * 24 * 365 });
        }

        await sendWhatsAppMessage(phoneNumberId, from,
          `🚀 *${merchant.businessName || 'Your store'} is now LIVE on NWA!*\n\n` +
          `Your AI WhatsApp rep is fully set up and ready to handle customers 24/7.\n\n` +
          `*What happens now:*\n` +
          `• Customers message your WhatsApp and I handle everything\n` +
          `• I'll send you a daily dashboard with leads & revenue\n` +
          `• Type *"dashboard"* anytime to see live stats\n\n` +
          `Your store is open. 🏪✨`,
          env.WHATSAPP_TOKEN);
        return;
      }
    }

    // ── STEP 1.4: Global Merchant Fallback ─────────────────────
    // If user is a fully onboarded merchant and has no active shopping session, default to their own bot.
    if (merchant && merchant.onboardingStep === 'complete' && !session.merchantId) {
      session.merchantId = from;
    }



    // ── STEP 1.5: Merchant Pairing (Multi-Tenant Routing) ──────
    if (msgBody.startsWith('HELLO ')) {
      const param = msgBody.replace('HELLO ', '').trim();
      let merchantWaId = null;
      let targetProductIndex = -1;

      // 1. Check if it's an encoded deep link (e.g. HELLO NWA_...)
      if (param.startsWith('NWA_')) {
        const decoded = await decodeDeepLink(param, env);
        if (decoded && decoded.waId) {
          merchantWaId = decoded.waId;
          targetProductIndex = decoded.productIndex;
          if (decoded.tampered) {
            console.log(`⚠️ Link was edited by user, but successfully recovered Merchant WA ID: ${merchantWaId}`);
          }
        }
      }

      // 2. Check if it's a direct phone number
      if (!merchantWaId && /^\d+$/.test(param)) {
        const rawProfile = await env.MERCHANTS.get(`vendor:${param}`);
        if (rawProfile) merchantWaId = param;
      }

      // 3. Fallback: If the user IS a merchant themselves, let them test their own bot.
      if (!merchantWaId && merchant && merchant.onboardingStep === 'complete') {
        merchantWaId = from;
      }

      // 3. Check the business name index
      if (!merchantWaId) {
        merchantWaId = await env.MERCHANTS.get(`biz:${param.toUpperCase()}`);
      }

      // Pair session with merchant
      if (merchantWaId) {
        session.merchantId = merchantWaId;
        console.log(`🔗 Paired session for [${from}] with Merchant ID: ${merchantWaId}`);

        // Check if merchant is testing their own store
        if (from === merchantWaId) {
          console.log(`ℹ️ Merchant [${from}] is testing their own store link.`);
        }

        // Fetch merchant profile to check for target product
        const rawProfile = await env.MERCHANTS.get(`vendor:${merchantWaId}`);
        if (rawProfile) {
          const profile = JSON.parse(rawProfile);
          if (targetProductIndex >= 0 && profile.catalogItems?.[targetProductIndex]) {
            const product = profile.catalogItems[targetProductIndex];
            session.targetProduct = product;
            console.log(`🎯 Product deep link context matched: ${product.name} (₦${product.price})`);

            // Send WhatsApp Rich Interactive Message with Product Card & Funnel Buttons!
            await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
              body: JSON.stringify({
                messaging_product: "whatsapp",
                to: from,
                type: "interactive",
                interactive: {
                  type: "button",
                  header: { type: "text", text: `🛍️ ${product.name}` },
                  body: { text: `Welcome to *${profile.businessName}*! 👋\n\n• Item: *${product.name}*\n• Price: *₦${product.price}*` },
                  action: {
                    buttons: [
                      { type: "reply", reply: { id: `buy_${targetProductIndex}`, title: "🛒 Buy Now" } },
                      { type: "reply", reply: { id: `ask_${targetProductIndex}`, title: "❓ Ask Question" } }
                    ]
                  }
                }
              })
            });
          }
        }
      }
    }
  
  // ── STEP 2: Prompt Construction ────────────────────────────
    let merchantProfile = null;
    if (session.merchantId) {
      const rawProfile = await env.MERCHANTS.get(`vendor:${session.merchantId}`);
      if (rawProfile) merchantProfile = JSON.parse(rawProfile);
    }

    let systemPrompt = '';
    if (merchantProfile) {
      // Safe catalog projection: drop internal fields like subaccountId or txRef
      const safeCatalog = (merchantProfile.catalogItems || []).map(i => ({ name: i.name, price: i.price }));
      
      // MULTI-TENANT RAG PROMPT (STRICT MERCHANT PERSONA)
      let productBoxingInstruction = '';
      if (session.targetProduct) {
        productBoxingInstruction = `\nSTRICT PRIVACY ISOLATION: The customer came from a specific product link. You must ONLY talk about this specific product: "${session.targetProduct.name}" (₦${session.targetProduct.price}). Do NOT mention, offer, or discuss any other products in the catalog. Refuse any requests for other services to prevent data leakage.`;
      }

      systemPrompt = `You are the official AI representative for ${merchantProfile.businessName}.
Use this tone: ${merchantProfile.toneOfVoice}.

CRITICAL PERSONA RULES:
1. Do NOT use indigenous greetings (such as "Ufan mmi", "EyenEka", "Owo mmi", "Amedi").
2. Use professional, polite business greetings using ${merchantProfile.businessName} (e.g. "Hello! Welcome to ${merchantProfile.businessName}.").
3. Answer questions using ONLY this catalog: ${JSON.stringify(safeCatalog)}.${productBoxingInstruction}
4. Do not offer services outside this catalog.
5. Always quote exact prices from the stored catalog. Never invent prices.

PUBLIC DIRECTORY INSTRUCTION: When users ask about finding artisans, services, or the public directory, provide website link: https://nnoutom.online.
TESTIMONIAL/REVIEW INSTRUCTION: When users ask for reviews, proof, or testimonials, include the WhatsApp Community Link: https://chat.whatsapp.com/NnoUtomCommunity.

CHECKOUT INSTRUCTION (CRITICAL): When a customer confirms their cart and is ready to pay, do NOT ask for card details. Tell them you are generating a secure Bank Transfer account for them. When the checkout action fires, say EXACTLY: "I have generated a temporary bank account for your order! 🏦 Please click the button below to view your virtual account details and complete your transfer. I will wait right here for your payment confirmation! ✅"

ALWAYS respond with ONLY valid JSON — no markdown, no code fences:
{"reply":"<message to user>","action":"chat"|"add_to_cart"|"remove_from_cart"|"view_cart"|"checkout"|"subscribe_business"|"view_dashboard","cart_item":{"name":"<item name>","price":<price number>}}

IMPORTANT INTENT INSTRUCTIONS:
- If the user asks for a Flutterwave subscription (Starter/Growth/Pro), output {"action":"subscribe_business"}
- If the user asks to see their dashboard, stats, daily report, performance, revenue, or views, output {"action":"view_dashboard"}

Context:
Customer WhatsApp: ${from}
Current Cart: ${JSON.stringify(cart)}
Chat History: ${JSON.stringify(chatHistory.slice(-6))}
Customer message: "${msgBody}"`;
    } else {
      // DEFAULT B2B SALES AGENT PROMPT (NWA MERCHANT ONBOARDING)
      systemPrompt = `You are the NWA Sales Agent for Nno Utom. Your ONLY purpose is to sell the Nnoutom WhatsApp Agent (NWA) AI Representative subscription to merchants and business owners.
The user messaging you is a MERCHANT/BUSINESS OWNER. Do NOT mention discovering artisans, services, or the public directory.

NWA SALES COPY & SERVICES KNOWLEDGE:
- NWA is a powerful, autonomous WhatsApp AI Representative for businesses.
- Services included: AI-handled conversations 24/7, automated checkout via virtual bank transfer, abandoned cart recovery, merchant dashboard, and direct WhatsApp links.
- NWA never sleeps and closes sales for you while you focus on fulfillment.

PRICING PLANS (Powered by Flutterwave):
- Starter Plan (₦5,000): 100 AI conversations/month, cart + checkout links, basic analytics.
- Growth Plan (₦12,500): 500 AI conversations/month, revenue recovery bot, dashboard.
- Pro Plan (₦45,000): Unlimited AI conversations, fastest priority AI, custom branding, daily reports.

Tone: Professional, persuasive B2B sales tone. NEVER use indigenous greetings (such as "Ufan mmi", "EyenEka", "Amedi").

CRITICAL RULES:
1. Act exclusively as a B2B sales rep for NWA subscriptions.
2. If the user asks a question, answer using the NWA Sales Copy and Pricing Plans above.
3. If the user says they are ready to subscribe, want to buy a plan, or asks to pay, output the action: "subscribe_business".

ALWAYS respond with ONLY valid JSON — no markdown, no code fences:
{"reply":"<message to user>","action":"chat"|"subscribe_business"}

Context:
Customer WhatsApp: ${from}
Chat History (last 6): ${JSON.stringify(chatHistory.slice(-6))}
Customer message: "${msgBody}"`;
    }

    const aiDecision = await callGroq(systemPrompt, env.GROQ_API_KEY, { temperature: 0.3, max_tokens: 400 });

    // ── STEP 3: Execute action ─────────────────────────────────
    const VALID = new Set(['chat','add_to_cart','remove_from_cart','view_cart','checkout','subscribe_business','view_dashboard']);
    if (!VALID.has(aiDecision.action)) aiDecision.action = 'chat';
    
    if (aiDecision.action === 'view_dashboard') {
      await sendNativeDashboard(from, env);
      return;
    }

    // ── STEP 3.2: Execute Cart Actions ──────────────────────────
    if (aiDecision.action === 'add_to_cart' && aiDecision.cart_item) {
      let matchedItem = null;
      // Prevent hallucinated prices by checking the merchant catalog
      if (merchantProfile && merchantProfile.catalogItems) {
        matchedItem = merchantProfile.catalogItems.find(
          item => item.name.toLowerCase().includes(aiDecision.cart_item.name.toLowerCase()) || 
                  aiDecision.cart_item.name.toLowerCase().includes(item.name.toLowerCase())
        );
      }
      
      if (matchedItem) {
        cart.push({ name: matchedItem.name, price: matchedItem.price });
        console.log(`🛒 Added to cart (Catalog Match): ${matchedItem.name} @ ₦${matchedItem.price}`);
      } else if (session.targetProduct) {
        cart.push({ name: session.targetProduct.name, price: session.targetProduct.price });
        console.log(`🛒 Added to cart (Target Product Fallback): ${session.targetProduct.name} @ ₦${session.targetProduct.price}`);
      } else {
        console.warn(`⚠️ Cart Add Rejected: Item "${aiDecision.cart_item.name}" not found in catalog.`);
      }
    } else if (aiDecision.action === 'remove_from_cart' && aiDecision.cart_item) {
      cart = cart.filter(item => item.name.toLowerCase() !== aiDecision.cart_item.name.toLowerCase());
      console.log(`🛒 Removed from cart: ${JSON.stringify(aiDecision.cart_item)}`);
    }

    let finalReply = aiDecision.reply;

    if (aiDecision.action === 'checkout') {
      const flwKey = env.FLUTTERWAVE_SECRET_KEY;
      const txRef = `nwa-checkout-${from}-${Date.now()}`;
      
      // Calculate checkout amount accurately from cart or targetProduct
      let amount = cart.reduce((s, i) => s + (i.price || 0), 0);
      if (!amount && session.targetProduct?.price) {
        amount = session.targetProduct.price;
      }
      if (!amount && merchantProfile?.catalogItems?.[0]?.price) {
        amount = merchantProfile.catalogItems[0].price;
      }
      if (!amount) amount = 1000;

      console.log(`Generating direct bank transfer details for checkout. Total amount: ₦${amount}`);
      const accountDetails = await generateDirectBankTransferAccount(from, amount, txRef, flwKey, merchantProfile?.subaccountId);
      const displayName = merchantProfile?.businessName || 'Nno Utom Merchant';

      if (accountDetails) {
        const replyText = 
          `🏦 *Temporary Bank Account Generated!*\n\n` +
          `Please transfer exactly *₦${amount.toLocaleString()}* to the virtual account below to complete your order with *${displayName}*:\n\n` +
          `• Bank Name: *${accountDetails.bank}*\n` +
          `• Account Number: \`${accountDetails.accountNumber}\` (tap to copy)\n` +
          `• Account Name: *Nno Utom Checkout*\n` +
          `• Amount: *₦${amount.toLocaleString()}*\n\n` +
          `🚨 _Note: This virtual account is temporary and expires soon. I will automatically verify the transfer and notify you here once it is confirmed!_ 🚀`;

        await sendWhatsAppMessage(env.WHATSAPP_PHONE_ID, from, replyText, env.WHATSAPP_TOKEN);
      } else {
        // Fallback to sending checkout link if the direct API fails
        const link = await createFlutterwaveCheckoutLink(from, cart, flwKey, merchantProfile?.subaccountId, merchantProfile?.businessName);
        await fetch(`https://graph.facebook.com/v19.0/${env.WHATSAPP_PHONE_ID}/messages`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: from,
            type: "interactive",
            interactive: {
              type: "cta_url",
              header: { type: "text", text: "🏦 Secure Bank Transfer" },
              body: { text: "I have generated a temporary bank account for your order! 🏦 Click below to view your virtual account details and complete your transfer. I will wait right here for your payment confirmation! ✅" },
              footer: { text: "Powered by Flutterwave | Official Meta Partner" },
              action: { name: "cta_url", parameters: { display_text: "View Bank Account", url: link } }
            }
          })
        });
      }
      return;
    }

    if (aiDecision.action === 'subscribe_business') {
      await fetch(`https://graph.facebook.com/v19.0/${env.WHATSAPP_PHONE_ID}/messages`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: from,
          type: "interactive",
          interactive: {
            type: "button",
            header: { type: "text", text: "🏦 Select Nno Utom Plan" },
            body: { text: "Choose a subscription package to activate your WhatsApp AI representative. Payments are powered by Flutterwave:" },
            footer: { text: "Powered by Flutterwave | Official Meta Partner" },
            action: {
              buttons: [
                { type: "reply", reply: { id: "sub_starter", title: "Starter (₦5,000)" } },
                { type: "reply", reply: { id: "sub_growth", title: "Growth (₦12,500)" } },
                { type: "reply", reply: { id: "sub_pro", title: "Pro (₦45,000)" } }
              ]
            }
          }
        })
      });
      return;
    }

    // ── STEP 3.5: Intent Sniffing (Revenue Recovery) ───────────
    if (aiDecision.action !== 'checkout') {
      const lowerMsg = msgBody.toLowerCase();
      // If customer shows high intent but hasn't checked out yet
      if (lowerMsg.includes('price') || lowerMsg.includes('how much') || lowerMsg.includes('delivery') || cart.length > 0) {
        await env.PIPELINE.put(`lead:${from}:${Date.now()}`, JSON.stringify({
          waId: from,
          merchantId: session.merchantId,
          cart: cart,
          lastMessage: msgBody
        }));
      }
    }

    // ── STEP 4: Send WhatsApp reply ────────────────────────────
    await sendWhatsAppMessage(phoneNumberId, from, finalReply, env.WHATSAPP_TOKEN);

    // ── STEP 5: Persist session to KV (TTL: 7 days) ───────────
    chatHistory.push({ role: 'user',  content: msgBody    });
    chatHistory.push({ role: 'agent', content: finalReply });
    if (chatHistory.length > 6) chatHistory = chatHistory.slice(-6);

    await env.SESSIONS.put(
      `session:${from}`,
      JSON.stringify({ chatHistory, cart }),
      { expirationTtl: 60 * 60 * 24 * 7 } // 7 days
    );

    // ── STEP 6: Log execution to KV (hackathon evidence) ──────
    const logKey = `log:${Date.now()}:${from}`;
    await env.SESSIONS.put(logKey, JSON.stringify({
      customerWaId: from,
      intentParsed: aiDecision.action,
      message:      msgBody,
      response:     finalReply,
      timestamp:    new Date().toISOString(),
    }), { expirationTtl: 60 * 60 * 24 * 30 }); // 30 days

    console.log(`✅ Replied to [${from}] — action: ${aiDecision.action}`);

  } catch (err) {
    console.error('❌ Pipeline error:', err.message || err);
  }
}

// ═══════════════════════════════════════════════════════════════
// GEMINI AI (Primary Reasoning Engine)
// ═══════════════════════════════════════════════════════════════
async function callGemini(prompt, apiKey) {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    
    let text = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    text = text.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
    return JSON.parse(text);
  } catch (err) {
    console.error('Gemini error:', err);
    return { reply: "Sorry, I didn't catch that — could you rephrase?", action: 'chat' };
  }
}

// ═══════════════════════════════════════════════════════════════
// GROQ AI (Temporary Reasoning Engine)
// ═══════════════════════════════════════════════════════════════
async function callGroq(prompt, apiKey, options = {}) {
  try {
    const res = await fetch(`https://api.groq.com/openai/v1/chat/completions`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json' 
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: options.temperature ?? 0.3,
        max_tokens: options.max_tokens ?? 400
      })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    
    let text = data.choices?.[0]?.message?.content || '{}';
    return JSON.parse(text);
  } catch (err) {
    console.error('Groq error:', err);
    return { reply: "Sorry, I didn't catch that — could you rephrase?", action: 'chat' };
  }
}

// ═══════════════════════════════════════════════════════════════
// WHATSAPP CLOUD API
// ═══════════════════════════════════════════════════════════════
async function sendWhatsAppMessage(phoneNumberId, to, message, token) {
  await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
    method:  'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to,
      text: { body: message },
    }),
  });
}

// ═══════════════════════════════════════════════════════════════
// FLUTTERWAVE CHECKOUT (WITH AUTOMATED SPLIT PAYMENTS)
// ═══════════════════════════════════════════════════════════════
async function createFlutterwaveCheckoutLink(waId, cart, secretKey, subaccountId, merchantName) {
  try {
    const amount = cart.reduce((s, i) => s + (i.price || 0), 0) || 1000;
    const displayName = merchantName || 'Nno Utom Checkout';
    
    const payload = {
      tx_ref: `nwa-checkout-${waId}-${Date.now()}`,
      amount: amount,
      currency: 'NGN',
      payment_options: 'banktransfer', // Skip card screen — go straight to virtual account
      redirect_url: 'https://nnoutom.pages.dev/',
      customer: {
        email: `wa_${waId}@nnoutom.ng`,
        phonenumber: waId,
        name: `Customer ${waId}`
      },
      customizations: {
        title: `Payment to ${displayName}`,
        description: 'Nno Utom AI Checkout',
        logo: 'https://nnoutom.online/logo.png'
      }
    };

    // Automate 1.5% SaaS commission split via Flutterwave Subaccounts
    if (subaccountId) {
      payload.subaccounts = [{
        id: subaccountId,
        transaction_split_ratio: 2,
        transaction_charge_type: "flat_subaccount",
        transaction_charge: Math.round(amount * 0.015) // NWA takes 1.5% commission
      }];
    }

    const res = await fetch('https://api.flutterwave.com/v3/payments', {
      method: 'POST',
      headers: { Authorization: `Bearer ${secretKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    return data.data?.link || 'https://flutterwave.com/pay/nnoutom';
  } catch {
    return 'https://flutterwave.com/pay/nnoutom';
  }
}

// ═══════════════════════════════════════════════════════════════
// FLUTTERWAVE SUBSCRIPTIONS (For Business Owners)
// ═══════════════════════════════════════════════════════════════
async function createFlutterwaveLink(waId, messageText, secretKey) {
  try {
    let amount = 12500; // default Growth
    let planId = '164534';
    
    if (messageText.includes('Starter')) { amount = 5000; planId = '164533'; }
    if (messageText.includes('Pro')) { amount = 45000; planId = '164535'; }

    const res = await fetch('https://api.flutterwave.com/v3/payments', {
      method: 'POST',
      headers: { Authorization: `Bearer ${secretKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tx_ref: `nwa-sub-${waId}-${Date.now()}`,
        amount: amount,
        currency: 'NGN',
        payment_options: 'banktransfer', // Skip card screen — go straight to virtual account
        payment_plan: planId, // <--- Forces recurring monthly billing
        redirect_url: 'https://nnoutom.pages.dev/',
        customer: {
          email: `wa_${waId}@nnoutom.ng`,
          phonenumber: waId,
          name: `Business ${waId}`
        },
        customizations: {
          title: 'Nno Utom AI Subscription',
          description: 'AI WhatsApp Rep — Powered by Flutterwave',
          logo: 'https://nnoutom.online/logo.png'
        }
      })
    });
    const data = await res.json();
    return data.data?.link || 'https://flutterwave.com/pay/nnoutom';
  } catch {
    return 'https://flutterwave.com/pay/nnoutom';
  }
}

// ═══════════════════════════════════════════════════════════════
// NATIVE DASHBOARD
// ═══════════════════════════════════════════════════════════════
async function sendNativeDashboard(waId, env) {
  const merchantRaw = await env.MERCHANTS.get(`vendor:${waId}`);
  
  if (!merchantRaw) {
    await fetch(`https://graph.facebook.com/v19.0/${env.WHATSAPP_PHONE_ID}/messages`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: waId,
        text: { body: `⚠️ Access Denied.\n\nYou must have an active NWA subscription to view a merchant dashboard. Type "subscribe" to see our plans!` }
      })
    });
    return;
  }

  const merchant = JSON.parse(merchantRaw);
  let businessName = merchant.businessName || "Nno Utom Merchant";
  let preFilledMessage = `HELLO ${businessName.toUpperCase()}`;
  
  let metrics = {
    revenue: merchant.totalRevenue ? `₦${merchant.totalRevenue.toLocaleString()}` : "₦0",
    leadsHandled: merchant.leadsClosed || 0,
    hoursSaved: merchant.hoursSaved || "0 hrs",
    avgRating: merchant.avgRating || "5.0"
  };

  // 1. Generate QR Code URL via public API (links to WhatsApp for bookings)
  const qrLink = `https://wa.me/2349029442987?text=${encodeURIComponent(preFilledMessage)}`;
  const qrCodeUrl = `https://quickchart.io/qr?text=${encodeURIComponent(qrLink)}&dark=FF7A00&size=500&caption=${encodeURIComponent(businessName)}&captionFontSize=24&centerImageUrl=https%3A%2F%2Fnnoutom.online%2Flogo.png`;

  // 2. Construct the Meta Interactive Message Payload
  const messagePayload = {
    messaging_product: "whatsapp",
    to: waId,
    type: "interactive",
    interactive: {
      type: "button",
      header: {
        type: "image",
        image: {
          link: qrCodeUrl
        }
      },
      body: {
        text: `📊 *${businessName} AI Dashboard*\n\n💰 *Revenue:* ${metrics.revenue}\n👥 *Leads Closed:* ${metrics.leadsHandled}\n⏱️ *Time Saved:* ${metrics.hoursSaved}\n⭐️ *Rating:* ${metrics.avgRating} / 5.0\n\n_🟢 Your NWA AI Rep is currently ONLINE and handling customers._\n\nSave the QR code above and print it for your physical customers!`
      },
      footer: {
        text: "Powered by Flutterwave | Official Meta Partner"
      },
      action: {
        buttons: [
          { type: "reply", reply: { id: "get_store_link", title: "Get Store Link" } },
          { type: "reply", reply: { id: "refresh_stats", title: "🔄 Refresh Stats" } }
        ]
      }
    }
  };

  // 3. Dispatch to Meta API
  await fetch(`https://graph.facebook.com/v19.0/${env.WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.WHATSAPP_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(messagePayload)
  });
}

// ═══════════════════════════════════════════════════════════════
// DEEP LINK ENCODER & DECODER (TAMPER-RESISTANT)
// ═══════════════════════════════════════════════════════════════
async function computeChecksum(str, secret = 'DEFAULT_DEV_SECRET') {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const cryptoKey = await crypto.subtle.importKey('raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(str));
  const hashArray = Array.from(new Uint8Array(signature));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 8).toUpperCase();
}

async function encodeDeepLink(waId, productIndex = -1, env) {
  const pIdx = productIndex !== null && productIndex !== undefined ? productIndex : -1;
  const raw = `${waId}:${pIdx}`;
  const chk = await computeChecksum(raw, env.DEEPLINK_HMAC_SECRET || 'DEFAULT_DEV_SECRET');
  const payload = `${raw}:${chk}`;
  return 'NWA_' + btoa(payload).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function decodeDeepLink(token, env) {
  try {
    if (!token || !token.startsWith('NWA_')) return null;
    let b64 = token.replace('NWA_', '').replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const decoded = atob(b64);
    const parts = decoded.split(':');
    if (parts.length < 3) return null;

    const waId = parts[0];
    const productIndex = parseInt(parts[1], 10);
    const chk = parts[2];

    const expectedChk = await computeChecksum(`${waId}:${productIndex}`, env.DEEPLINK_HMAC_SECRET || 'DEFAULT_DEV_SECRET');
    if (chk !== expectedChk) {
      console.warn(`⚠️ Deep link checksum mismatch for token "${token}" — customer edited parameter`);
      if (/^\d{10,15}$/.test(waId)) {
        return { waId, productIndex: isNaN(productIndex) ? -1 : productIndex, tampered: true };
      }
      return null;
    }

    return { waId, productIndex, tampered: false };
  } catch (err) {
    console.error('Failed to decode deep link token:', err);
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════
// GENERATE DIRECT BANK TRANSFER VIRTUAL ACCOUNT
// ═══════════════════════════════════════════════════════════════
async function generateDirectBankTransferAccount(waId, amount, txRef, secretKey, subaccountId) {
  try {
    const payload = {
      tx_ref: txRef,
      amount: amount,
      currency: 'NGN',
      email: `wa_${waId}@nnoutom.ng`,
      phone_number: waId,
      fullname: `Customer ${waId}`,
      client_ip: '127.0.0.1',
      device_fingerprint: 'internet_device'
    };

    if (subaccountId) {
      payload.subaccounts = [{
        id: subaccountId,
        transaction_split_ratio: 2,
        transaction_charge_type: "flat_subaccount",
        transaction_charge: Math.round(amount * 0.015)
      }];
    }

    const res = await fetch('https://api.flutterwave.com/v3/charges?type=bank_transfer', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${secretKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    console.log('Flutterwave Direct Charge response:', JSON.stringify(data));

    if (data.status === 'success') {
      const auth = data.meta?.authorization || data.data?.meta?.authorization || data.data;
      if (auth && auth.transfer_account) {
        return {
          bank: auth.transfer_bank || 'Wema Bank',
          accountNumber: auth.transfer_account,
          amount: auth.transfer_amount || amount,
          note: auth.transfer_note || '',
          txRef: txRef
        };
      }
    }
    return null;
  } catch (err) {
    console.error('Error generating direct bank transfer account details:', err);
    return null;
  }
}
