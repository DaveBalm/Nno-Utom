# Nno Utom — Developer State Document (DEVSTATE)
> ⚠️ AUTHORITATIVE SOURCE OF TRUTH. Update this file on every significant change.  
> Last updated: 2026-07-26 (Tagged dataset, proximity sort, hotel chip, synonym expansion)

---

## 🏗️ Project Identity

| Key | Value |
|---|---|
| **App name** | Nno Utom |
| **Bot name** | **Utom Agent** (was "Utom Bot" — renamed 2026-07-17) |
| **Tagline** | Find artisans in Uyo, Akwa Ibom |
| **Domain** | **nnoutom.pages.dev** (Cloudflare Pages) |
| **Language** | Efik/Ibibio-influenced English |
| **Primary market** | Uyo + Eket, Akwa Ibom, Nigeria |

---

## 🎨 Brand Identity

### Colors (Tailwind `@theme` in `src/index.css`)
| Token | Hex | Usage |
|---|---|---|
| `--color-utom-orange` | `#FF7A00` | Primary — buttons, user chat bubbles, quick chips |
| `--color-utom-green` | `#16a34a` | Success, verified badges |
| `--color-utom-slate` | `#1e293b` | Text |
| `--color-utom-light` | `#FFF6ED` | Background |
| `--color-akwa-orange` | `#FF7A00` | Legacy (Review.tsx only) |
| `--color-akwa-green` | `#228B22` | Legacy (Review.tsx only) |

> ⚠️ `tailwind.config.js` is IGNORED by Tailwind v4. All tokens are in `src/index.css` `@theme` block.

### Logo
| File | What it is | Status |
|---|---|---|
| `public/nno-utom-logo.png` | ✅ REAL brand logo — orange+green handshake swirl | USE THIS |
| `favicon.png` (root) | ❌ AutoRep logo — NOT a Nno Utom asset | DO NOT USE |
| `public/favicon.svg` | Generic SVG favicon | Used in index.html |

### Bot Greeting Phrases (Efik/Ibibio — rotate randomly)
> ⚠️ "Ndito Eka" = OLD greeting. NEVER USE IT AGAIN. It has been permanently retired.

**Current approved phrases (rotate on welcome):**
- **"Ufan Mmi"**
- **"EyenEka"**
- **"Owo Mmi"**
- **"Amedi"** (means "welcome")
- _(Owner will add more phrases later)_

---

## 📦 Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Framework | React + TypeScript | 19 / ~6.0 |
| Build tool | Vite | 8.1.4 |
| CSS | Tailwind CSS v4 | 4.3.2 |
| Animation | Framer Motion | 12.x |
| Icons | Lucide React | 1.24 |
| AI | Gemini Flash (`gemini-2.0-flash`) | `@google/generative-ai` |
| Database | Supabase (provisioned, not yet wired) | 2.110.2 |
| Routing | React Router DOM | 7.18.1 |
| PWA | vite-plugin-pwa + Workbox | 1.3.0 |

---

## 📁 File Map (Current State)

```
ROOT/
├── index.html                    Title: "Nno Utom — Find Artisans in Uyo", Google Fonts
├── vite.config.ts                PWA manifest, basic Workbox (NO navigateFallback yet)
├── tailwind.config.js            ⚠️ IGNORED by Tailwind v4
├── postcss.config.js             @tailwindcss/postcss + autoprefixer
├── .env.local                    Supabase keys + VITE_GEMINI_API_KEY="" (EMPTY)
├── DEVSTATE.md                   ← THIS FILE
│
├── public/
│   ├── nno-utom-logo.png         ✅ Brand logo
│   ├── nno_utom_merged.json      ✅ 718-artisan merged dataset (served online)
│   ├── favicon.svg               Generic favicon
│   └── icons.svg                 SVG sprite
│
├── src/
│   ├── main.tsx                  Routes: "/" → App, "/review/:id" → Review
│   ├── App.tsx                   Main chat shell
│   ├── Review.tsx                Review page (mock data, uses legacy akwa-* colors)
│   ├── index.css                 Tailwind v4 @theme tokens + utilities
│   ├── App.css                   Legacy (unused, safe to delete)
│   │
│   ├── lib/
│   │   ├── orchestrator.ts       Gemini Flash + 60+ synonym map → canonical tags
│   │   ├── dataset.ts            ✅ Loads nno_utom_tagged.json, searches tags[], proximity sort
│   │   ├── geo.ts                GPS haversine — wired into searchArtisans()
│   │   ├── db.ts                 IDB last-search cacheJSON
│   │   └── supabase.ts           ✅ Supabase client + helper fns
│   │
│   └── components/UtomBot/
│       ├── ChatCanvas.jsx         Scrollable chat, renders messages
│       ├── MessageBubble.jsx      Bot (white + logo) / User (orange) bubbles
│       ├── ArtisanList.jsx        Bot intro + SearchAdSlot + cards + InFeedAdSlot
│       ├── ArtisanCard.jsx        Artisan card → Contact button → LeadCaptureSheet
│       ├── AdSlots.jsx            InFeedAdSlot (AutoRep), SearchAdSlot, AnchorAdSlot
│       ├── QuickActionsTray.jsx   Horizontal category chips
│       ├── SourcingLoader.jsx     Typing indicator with logo avatar
│       ├── SponsoredAdSlot.jsx    Yellow-ring sponsored card wrapper
│       └── LeadCaptureSheet.jsx   2-step: WhatsApp / Call + AutoRep ad
│
├── scripts/
│   └── tag_dataset.js            ✅ Build-time tagger → public/nno_utom_tagged.json
│
└── Nno utom data set/
    ├── dataset_..._15-55-48.json  500 artisans (source)
    ├── dataset_..._17-45-05.json  336 artisans (source)
    ├── nno_utom_merged.json       1,673 artisans (merged — source, also in public/)
    ├── nno_utom_tagged.json       ✅ 1,673 artisans + tags[] + isArtisan (in public/)
    ├── NnoUtom_Contacts.vcf       ~254 VCF contacts
    └── NnoUtom_Contacts_All.vcf   All VCF contacts
```

---

## 📊 Dataset (Current — Tagged)

| Metric | Value |
|---|---|
| **Total Records** | **1,673** |
| With `tags[]` coverage | 1,487 (89%) |
| `isArtisan = true` | 1,477 |
| `isArtisan = false` (banks/ATMs/churches) | 196 |
| Hotels (included, not excluded) | 108 |
| With Phone Number | ~1,339 (80%) |
| With Coordinates | 1,673 (100%) |
| Deduplicated by | `placeId` |

### 🌍 City Breakdown
| City | Records |
|---|---|
| Uyo | 681 |
| Eket | 287 |
| Abak | 34 |
| Oron | 12 |
| Etinan | 10 |

### Top Categories
Beauty salon 74, Fashion designer 65, Pharmacy 63, Restaurant 46, Barber shop 41, Auto repair 31, Car wash 31, Event planner 30, Caterer 27, Gas station 26, Make-up artist 24, Hair salon 22, House cleaning 20, Tailor 20, Auto parts 18.

---

## 💬 Chat UX Rules

| Rule | Value |
|---|---|
| Results per search | **5 artisans** |
| Ad frequency | After every **2nd** result (not every 1) |
| Ad style | Same width/padding as chat bubble — NO layout jump |
| "More results" | Button at end of 5 → loads 5 more → ad appears again |
| Greetings | Rotate from approved list above — NEVER "Ndito Eka" |
| Artisan onboarding | Chat offers "Register your business" → collects WhatsApp Business number OR Google Business link |

---

## 📴 Offline Strategy

| What | Cached | How |
|---|---|---|
| App shell | ✅ | Workbox (on install) |
| Logo + fonts | ✅ | Workbox (on install) |
| Last 5 search results + query | ✅ | IndexedDB `db.ts` |
| Full dataset | ❌ | Stays ONLINE — ads must load |

**IDB Schema:**
```
DB: nno-utom-cache  v1
Store: last-search
  key: 'current'
  value: { query, results: Artisan[5], cachedAt: timestamp }
```

**Offline UX:** Amber banner → cached results → input disabled → "Connect to search more"
**New search:** Clear IDB → fresh fetch → cache new 5 results

---

## 🔍 SEO

**Flow:** Google → pSEO static page → redirect → `/?q=beauty+salon+uyo` → chat fires → results

### pSEO Pages (build-time generated)
| URL | Keyword target |
|---|---|
| `/find/beauty-salon-uyo` | "beauty salon Uyo" |
| `/find/fashion-designer-uyo` | "fashion designer Uyo" |
| `/find/barber-shop-uyo` | "barber shop Uyo" |
| `/find/beauty-salon-eket` | "beauty salon Eket" |
| `/find/event-planner-uyo` | "event planner Uyo" |
| `/find/auto-repair-uyo` | "mechanic Uyo" |

Each page: unique `<title>`, `<meta description>`, Schema.org `LocalBusiness` JSON-LD per artisan

---

## 📣 Ad Slots

| Slot | Location | Current | Planned |
|---|---|---|---|
| **A** | After every 2nd result in chat feed | AutoRep.biz (chat-bubble sized) | Google AdSense |
| **B** | Inside LeadCaptureSheet | AutoRep.biz | Google AdSense |

> Slot C+ — owner will pick additional locations after go-live

---

## ⚙️ Environment Variables

```bash
VITE_SUPABASE_URL=https://wxcrmovljvejvnqvzmln.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_RXtvZ9mICrAbapUryp8OjQ_r20uylhr
VITE_GEMINI_API_KEY="AQ.Ab8RN6Ju-..."       # PRIMARY — key 1
VITE_GEMINI_API_KEY_2="AQ.Ab8RN6IEW..."     # BACKUP — key 2
VITE_GROQ_API_KEY="gsk_6zW7vKt..."          # 3rd fallback — llama-3.3-70b
```

> Fallback chain: Gemini key1 → Gemini key2 → Groq → keyword matching

---

## ✅ Done / 🔲 Planned

### Done ✅
- [x] Merged dataset → `public/nno_utom_merged.json` (1,673)
- [x] **Tagged dataset** → `public/nno_utom_tagged.json` — `tags[]` + `isArtisan` on all records
- [x] `scripts/tag_dataset.js` — build-time tagger (89% tag coverage, 196 non-artisans filtered)
- [x] `dataset.ts` — loads tagged JSON, searches `tags[]`, **proximity sort (nearest first)**
- [x] `orchestrator.ts` — 60+ synonym map, canonical CATEGORIES list, hotel routing
- [x] `QuickActionsTray.jsx` — 🏨 Hotel chip added next to AI WhatsApp Rep
- [x] Real brand logo everywhere (header, bot avatars)
- [x] **Utom Agent** rename (was Utom Bot)
- [x] 4-tier AI fallback: Gemini key1 → key2 → Groq → keywords
- [x] Streaming typewriter bot reply (StreamingBubble.jsx)
- [x] Staggered agentic card reveal (160ms per card)
- [x] Scrollbar hidden on all containers
- [x] Bubble overflow fixed (max-w-[78%] + break-words)
- [x] GPS LocationPill in header (replaces AI badge)
- [x] 5 results + "More results" + ad every 2nd card
- [x] InFeedAd matches chat bubble size (no jump)
- [x] IDB last-search cache (offline safety)
- [x] Workbox navigateFallback (no Chrome offline error)
- [x] `public/_redirects` for Cloudflare SPA routing
- [x] `npm run build` — clean build ✅
- [x] Deployed to **nnoutom.pages.dev** via Wrangler
- [x] **`dataset.ts` → full 1,673-entry merged JSON wired** (2026-07-22)
- [x] **Supabase `leads` table → WhatsApp + Direct Call both log leads** (2026-07-22)
- [x] `+234` prefix auto-applied to user phone before insert
- [x] Submit button shows loading spinner + ✅ success flash before opening WhatsApp

### Planned 🔲
- [ ] Wire `distanceKm` → show "X km away" badge on ArtisanCard
- [ ] pSEO generator script (categories × cities → /find/* static pages)
- [ ] Supabase lead save — verify wiring end-to-end
- [ ] Google AdSense (post-approval)
- [ ] Dataset expansion (restaurants, cleaning, tutors…)
- [ ] Greeting rotation — confirm in-app randomisation working
- [ ] Re-run `tag_dataset.js` after each dataset expansion

---

## 🤖 NWA Webhook Microservice (Cloudflare Workers)

> Updated 2026-07-24 to a 100% serverless edge-native architecture.

| Key | Value |
|---|---|
| **Location** | `nnoutom-worker/` (Cloudflare Worker — Edge Isolate) |
| **Runtime** | V8 Isolate (Cloudflare) |
| **Deploy target** | Global Edge Network |
| **Service name** | `nnoutom-worker` |
| **Endpoint** | `GET /webhook` (verify) + `POST /webhook` (messages) |
| **AI** | Gemini 2.0 Flash / Groq LLaMA 3.3 — JSON-mode intent parsing |
| **State** | Cloudflare KV (`SESSIONS`, `MERCHANTS`, `PIPELINE`, `LOGS`) |
| **Payments** | Flutterwave & Paystack → dynamic recurring links |

### Webhook Environment Variables & KV Bindings
| Variable/Binding | Description |
|---|---|
| `META_VERIFY_TOKEN` | Secret token for Meta webhook handshake |
| `WHATSAPP_TOKEN` | Meta System User access token |
| `WHATSAPP_PHONE_ID` | WhatsApp Business phone number ID |
| `GEMINI_API_KEY` | Gemini API key for the AI brain |
| `GROQ_API_KEY` | Groq API fallback |
| `FLW_CLIENT_SECRET` | Flutterwave secret for recurring checkout |
| `SESSIONS` (KV) | Active chat history & state management |
| `MERCHANTS` (KV) | Vendor tagging and auth state |
| `PIPELINE` (KV) | Revenue recovery and abandoned cart tracking |
| `LOGS` (KV) | System evidence and audit logs |

### Deploy Command
```bash
cd nnoutom-worker
npx wrangler deploy
```

