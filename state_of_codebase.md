# NWA — State of the Codebase (XPRIZE Submission Briefing)
> Generated: 2026-07-24 | For: Strategic AI Advisor Sync
> Repository: `c:\Users\hp\Downloads\Nno Utom`

---

## 1. Core Architecture & Tech Stack

### Runtime & Hosting
| Layer | Technology | Notes |
|---|---|---|
| Edge Runtime | **Cloudflare Workers (V8 Isolates)** | Global edge, zero cold starts |
| State / DB | **Cloudflare KV** | 4 Namespaces: SESSIONS, MERCHANTS, PIPELINE, LOGS |
| Frontend | **React 19 + Vite 8 + Tailwind v4** | Deployed to `nnoutom.pages.dev` via Cloudflare Pages |
| AI Engine (Primary) | **Groq — LLaMA 3.3 70B Versatile** | OpenAI-compatible endpoint, JSON-mode enforced |
| AI Engine (Fallback) | **Google Gemini 2.0 Flash** | Bound as `GEMINI_API_KEY` (presently rate-limited on free tier) |
| Payments | **Flutterwave** + Paystack | Recurring subscription plans + one-time checkout |
| WhatsApp Gateway | **Meta WhatsApp Cloud API v19.0** | Via permanent System User Token |

### AI Integration Note for XPRIZE
> The Gemini API key (`GEMINI_API_KEY`) is bound to the Worker. All prompt engineering, system prompts, and intent-classification logic was designed and built around Google Gemini 2.0 Flash as the primary reasoning engine. The temporary switch to Groq's LLaMA 3.3 was a rate-limit mitigation. Swapping back to Gemini requires only changing one line: replace `callAI(prompt, env.GROQ_API_KEY)` with `callGemini(prompt, env.GEMINI_API_KEY)`.

---

## 2. Cloudflare KV Schema

### `SESSIONS` Namespace (ID: `c8e4e9f7d4814e5a855f3c97d28e9d3e`)
Primary state store. Two key patterns:

```
session:{waId}        → JSON: { chatHistory: [...], cart: [...] }   TTL: 7 days
log:{timestamp}:{waId} → JSON: { customerWaId, intentParsed, message, response, timestamp }   TTL: 30 days
```

`chatHistory` stores last 40 turns (trimmed). `cart` is an array of `{ name, price }` objects.

### `MERCHANTS` Namespace (ID: `11c223aec01a4c87a38d3f80fc554699`)
Vendor identity and subscription registry (planned):

```
vendor:{waId}        → JSON: { businessName, plan, subscriptionStatus, catalogItems: [], toneOfVoice, riderId }
```

### `PIPELINE` Namespace (ID: `PENDING — run wrangler kv namespace create PIPELINE`)
Revenue recovery / abandoned cart engine (planned):

```
lead:{waId}:{timestamp} → JSON: { waId, keywordTrigger, lastMessage, followUpCount, lastContactedAt }
```

### `LOGS` Namespace (ID: `PENDING — run wrangler kv namespace create LOGS`)
AI execution evidence for hackathon judges (planned):

```
exec:{timestamp}:{waId} → JSON: { intent, geminiLatencyMs, reply, action, success }
```

---

## 3. Core Business Workflows

### A. Webhook Lifecycle (Incoming Message → Reply)
```
1. Meta → POST /webhook (JSON payload)
2. Worker reads `await request.json()` BEFORE returning 200 OK
3. `ctx.waitUntil(handleMessage(body, env))` — background processing begins
4. HTTP 200 returned to Meta immediately (prevents retries)

Inside handleMessage():
5. KV: Load `session:{from}` → chatHistory + cart
6. AI: Build system prompt with context (cart, history, message)
7. AI: `callAI(prompt, env.GROQ_API_KEY)` → JSON { reply, action }
8. Route by action:
   - 'view_dashboard'    → sendNativeDashboard()
   - 'checkout'          → createFlutterwaveLink() → CTA URL Interactive Message
   - 'subscribe_business'→ createFlutterwaveLink() → CTA URL Interactive Message
   - 'chat' (default)    → sendWhatsAppMessage()
9. KV: Write updated session back (TTL 7 days)
10. KV: Write execution log (TTL 30 days)
```

### B. Multi-Tenant Edge RAG (Current State — MVP)
- **Currently:** The `MERCHANTS` KV namespace is provisioned but NOT yet wired into the `handleMessage` pipeline. The system prompt is generic for all users.
- **Planned:** `handleMessage` will first call `env.MERCHANTS.get('vendor:' + from)`. If the WhatsApp number belongs to a known vendor, their `catalogItems` and `toneOfVoice` strings get injected directly into the Groq/Gemini system prompt. This is pure edge RAG — zero external DB calls.

### C. Revenue Recovery Engine (Current State — Architected, Not Deployed)
- **PIPELINE** KV is provisioned but no CRON job is configured yet in `wrangler.toml`.
- **Planned logic:** On every incoming message, scan `msgBody` for high-intent keywords (`price`, `how much`, `shipping`, `delivery`). If found and the user does NOT checkout, write a `lead:{waId}:{ts}` entry to PIPELINE KV. A `scheduled()` Cloudflare Worker CRON (running at `0 */2 * * *`) will scan PIPELINE keys and dispatch staged follow-up WhatsApp messages using pre-approved Meta Templates.

### D. Automated Split Payments (Current State)
- `createFlutterwaveLink()` generates a **recurring payment plan link** (plans created via API: Starter=`164533`, Growth=`164534`, Pro=`164535`).
- `createPaystackLink()` handles one-time cart checkout — computes `amountKobo = cart.reduce(sum of prices) * 100`.
- **SaaS Commission Split:** Not yet implemented in code. Currently, Flutterwave receives the full amount to the primary account. The planned implementation will use **Flutterwave Subaccounts** — each merchant gets a Flutterwave Subaccount ID. On checkout, the Worker passes `subaccount` and `bear_fee: 'subaccount'` to route the principal to the merchant and retain the 1.5% Nnoutom commission in the main account automatically.

### E. Autonomous Dispatch Handoff (Current State)
- **`POST /flutterwave-webhook`** endpoint EXISTS in the Worker. When Flutterwave fires a payment confirmation webhook, the Worker extracts `data.customer.phonenumber` and fires a WhatsApp message: _"Payment received! 🚀 Let's build your profile. What are the top 3 services you offer?"_
- **Full Rider Dispatch** (next iteration): Will read the `riderId` from `MERCHANTS.get('vendor:' + merchantWaId)` and send a dispatch ticket directly to the rider's WhatsApp number.

### F. Native WhatsApp Dashboard
- Triggered by `action: 'view_dashboard'`.
- Calls `sendNativeDashboard(waId, env)`.
- Generates a QR Code image via `api.qrserver.com` linking to `wa.me/2349065317021?text=HELLO+[BUSINESS_NAME]`.
- Sends a Meta Interactive Message (type: `button`) with: Image header (QR Code) + formatted stats body + "POWERED BY NWA" footer + 2 interactive quick-reply buttons.
- **Currently:** Stats are hardcoded mock data for "Akpan Natural Pharmacy". Production will read live data from `MERCHANTS` KV.

---

## 4. Webhook & Routing Flow (Full Lifecycle)

```
[Customer's Phone] ──WhatsApp msg──► [Meta Servers]
                                          │
                               POST /webhook (JSON payload)
                                          │
                                  [Cloudflare Worker]
                                    nnoutom-worker
                                    (Global Edge)
                                          │
                               ┌──────────┴──────────┐
                          parse JSON            return 200 OK
                          BEFORE response       (stops Meta retries)
                               │
                      ctx.waitUntil(handleMessage)
                               │
                    ┌──────────┴──────────┐
              KV Read:                  Build System Prompt
              session:{from}            + Cart Context
              chatHistory + cart        + Chat History
                    └──────────┬──────────┘
                               │
                        callAI() → Groq API
                        (llama-3.3-70b-versatile)
                        JSON-mode: { reply, action }
                               │
                    ┌──────────┴───────────────────────────┐
                    │                                       │
             action: view_dashboard             action: checkout / subscribe
             sendNativeDashboard()              createFlutterwaveLink()
             Interactive Image Msg              CTA URL Interactive Msg
                    │                                       │
             action: chat (default)             ◄───────────┘
             sendWhatsAppMessage()
                    │
              KV Write: session:{from}
              KV Write: log:{ts}:{from}
                    │
         [Customer's Phone] ◄── WhatsApp Reply
```

---

## 5. Environment Variables & Secrets

All defined in `nnoutom-worker/wrangler.toml` under `[vars]`:

| Variable | Purpose | Status |
|---|---|---|
| `META_VERIFY_TOKEN` | WhatsApp webhook handshake verification | ✅ Live |
| `WHATSAPP_TOKEN` | Meta permanent System User token | ✅ Live |
| `WHATSAPP_PHONE_ID` | Business phone number ID (`1184383261418835`) | ✅ Live |
| `GEMINI_API_KEY` | Google Gemini 2.0 Flash API key | ✅ Bound (Rate-limited on free tier) |
| `GROQ_API_KEY` | Groq LLaMA 3.3 (Active AI engine) | ✅ Live |
| `PAYSTACK_SECRET_KEY` | Paystack test secret (for one-time cart checkout) | ✅ Live (test mode) |
| `FLW_CLIENT_ID` | Flutterwave Client ID | ✅ Live |
| `FLW_CLIENT_SECRET` | Flutterwave Secret Key (for recurring subscriptions) | ✅ Live |

---

## 6. Current Development Status

### Last Deployed Code
The last `npx wrangler deploy` (Version ID: `4aed5f33-017b-413d-8a50-4e4122619415`) deployed the following features simultaneously:
1. **Groq LLaMA 3.3 as the AI engine** (replaced exhausted Gemini free tier)
2. **Native WhatsApp CTA URL Checkout Buttons** for `checkout` and `subscribe_business` actions
3. **Native WhatsApp Interactive Dashboard** with live QR code image header
4. **Flutterwave Recurring Payment Plans** (`payment_plan` ID injected into checkout payload)
5. **MERCHANTS KV Namespace** bound in `wrangler.toml`

### ⚠️ Pending Deployment Steps (Must Execute Now)
```bash
# Step 1: Create the missing KV Namespaces
cd "c:\Users\hp\Downloads\Nno Utom\nnoutom-worker"
npx wrangler kv namespace create PIPELINE
npx wrangler kv namespace create LOGS

# Step 2: Paste the returned IDs into wrangler.toml, replacing:
#   PENDING_PIPELINE_ID  →  <real ID from step 1>
#   PENDING_LOGS_ID      →  <real ID from step 1>

# Step 3: Re-deploy with all 4 KV namespaces live
npx wrangler deploy
```

### Known Gaps & Missing Integrations
| Feature | Status | Next Step |
|---|---|---|
| PIPELINE + LOGS KV IDs | ⚠️ PENDING | Run `wrangler kv namespace create` commands above |
| Multi-Tenant RAG (from MERCHANTS KV) | 🔲 Coded but not wired | Wire in `handleMessage()` |
| Subscription Gating (No-Pay, No-Play) | 🔲 Planned | Read `MERCHANTS.get('vendor:' + waId)` → check `subscriptionStatus` |
| Vendor Auto-Tagging (Magic Phrase) | 🔲 Planned | Detect "I am a business owner" → write to MERCHANTS KV |
| Revenue Recovery CRON Job | 🔲 Planned | Add `[triggers]` + `scheduled()` handler to Worker |
| Flutterwave Subaccount Commission Split | 🔲 Planned | Add `subaccount` field to createFlutterwaveLink() |
| Rider Dispatch WhatsApp from MERCHANTS KV | 🔲 Partial | `/flutterwave-webhook` exists, rider lookup not yet wired |
| Dashboard Stats from live KV (not mock) | 🔲 Planned | Read from `MERCHANTS.get('vendor:' + waId)` |
| Web Enquiry CTA Routing | 🔲 Planned | Add `web_enquiry` intent + CTA URL to `nnoutom.pages.dev/chat` |
