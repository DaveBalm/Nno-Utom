/**
 * Orchestrator — AI intent routing for Nno Utom chat
 * DEVSTATE: updated 2026-07-26
 *
 * Flow:
 *   user message → POST /api/chat (Cloudflare Worker)
 *     → Gemini Flash key 1 → key 2 → Groq → localFallback()
 *
 * localFallback() uses SEARCH_SYNONYMS + CATEGORIES for offline matching.
 */

export type OrchestratorResult =
  | { type: 'search'; category: string; botReply: string }
  | { type: 'clarify'; botReply: string }
  | { type: 'fallback'; botReply: string }
  | { type: 'onboarding'; botReply: string };

// ─── Canonical category list (used by AI prompt + local fallback) ─────────────
const CATEGORIES = [
  "AC repair", "Accommodation", "Architect", "Artist", "Auto parts", "Auto repair",
  "Baker", "Barber", "Beauty salon", "Builder", "Cake", "Car wash", "Carpenter",
  "Caterer", "Cleaning", "Courier", "Decor", "Delivery", "DJ", "Dry cleaning",
  "Electrician", "Events", "Event planner", "Fabrication", "Fashion designer",
  "Fuel", "Fumigation", "Gas station", "Generator", "Graphic design",
  "Hair salon", "Hairdresser", "Handyman", "Hotel", "Accommodation",
  "House cleaning", "Interior decorator", "Janitorial", "Laundry",
  "Logistics", "Make-up artist", "Mason", "Massage", "Mechanic",
  "Motorcycle repair", "Nail salon", "Painter", "Panel beater",
  "Pest control", "Pharmacy", "Photographer", "Plumber", "Printing",
  "Real estate", "Restaurant", "Solar", "Spa", "Tailor",
  "Transport", "Vet", "Videographer", "Welder", "Web developer",
];

// ─── Synonym map: user natural language → canonical tag ──────────────────────
const SEARCH_SYNONYMS: Record<string, string> = {
  // Mechanics
  'mechanic':          'Mechanic',
  'car repair':        'Mechanic',
  'auto repair':       'Mechanic',
  'panel beater':      'Mechanic',
  'vulcanizer':        'Mechanic',
  'vulcanise':         'Mechanic',
  'okada repair':      'Motorcycle repair',
  'bike repair':       'Motorcycle repair',
  'motorcycle':        'Motorcycle repair',

  // Cleaning
  'cleaner':           'Cleaning',
  'cleaners':          'Cleaning',
  'house cleaning':    'House cleaning',
  'cleaning':          'Cleaning',
  'fumigation':        'Pest control',
  'fumigate':          'Pest control',
  'pest control':      'Pest control',
  'janitorial':        'Janitorial',
  'janitor':           'Janitorial',
  'sanitation':        'Cleaning',

  // Beauty & Hair
  'barber':            'Barber',
  'barbing':           'Barber',
  'haircut':           'Barber',
  'hair cut':          'Barber',
  'hair':              'Hair salon',
  'hairdresser':       'Hairdresser',
  'salon':             'Beauty salon',
  'beauty salon':      'Beauty salon',
  'makeup':            'Make-up artist',
  'make up':           'Make-up artist',
  'make-up':           'Make-up artist',
  'mua':               'Make-up artist',
  'nails':             'Nail salon',
  'nail':              'Nail salon',
  'pedicure':          'Nail salon',
  'manicure':          'Nail salon',
  'lashes':            'Beauty salon',
  'lash':              'Beauty salon',
  'brow':              'Beauty salon',

  // Food
  'caterer':           'Caterer',
  'catering':          'Caterer',
  'chef':              'Caterer',
  'food vendor':       'Caterer',
  'cook':              'Caterer',
  'baker':             'Baker',
  'bakery':            'Baker',
  'cake':              'Baker',
  'pastry':            'Baker',
  'buka':              'Restaurant',
  'suya':              'Restaurant',
  'restaurant':        'Restaurant',
  'shawarma':          'Restaurant',
  'eatery':            'Restaurant',
  'food':              'Restaurant',

  // Fashion
  'tailor':            'Tailor',
  'dress maker':       'Tailor',
  'dressmaker':        'Tailor',
  'seamstress':        'Tailor',
  'sewing':            'Tailor',
  'ankara':            'Fashion designer',
  'fashion':           'Fashion designer',
  'designer':          'Fashion designer',
  'boutique':          'Fashion designer',

  // Events
  'decorator':         'Event planner',
  'decoration':        'Event planner',
  'wedding planner':   'Event planner',
  'wedding decorator': 'Event planner',
  'mc':                'Events',
  'dj':                'DJ',
  'disc jockey':       'DJ',
  'band':              'Events',
  'live band':         'Events',
  'entertainment':     'Events',
  'event':             'Event planner',

  // Trades
  'electrician':       'Electrician',
  'electrical':        'Electrician',
  'electric':          'Electrician',
  'plumber':           'Plumber',
  'plumbing':          'Plumber',
  'painter':           'Painter',
  'painting':          'Painter',
  'paint':             'Painter',
  'welder':            'Welder',
  'welding':           'Welder',
  'fabricator':        'Welder',
  'fabrication':       'Welder',
  'carpenter':         'Carpenter',
  'carpentry':         'Carpenter',
  'furniture':         'Carpenter',
  'handyman':          'Handyman',

  // Construction
  'builder':           'Builder',
  'contractor':        'Builder',
  'bricklayer':        'Builder',
  'mason':             'Builder',
  'masonry':           'Builder',
  'construction':      'Builder',
  'building':          'Builder',
  'architect':         'Architect',
  'building plan':     'Architect',
  'architectural':     'Architect',

  // Tech / Digital
  'web developer':     'Web developer',
  'programmer':        'Web developer',
  'website':           'Web developer',
  'app developer':     'Web developer',
  'software':          'Web developer',
  'computer':          'Web developer',
  'graphics':          'Graphic design',
  'graphic':           'Graphic design',
  'printer':           'Printing',
  'printing':          'Printing',
  'branding':          'Graphic design',

  // Laundry
  'laundry':           'Laundry',
  'dry cleaning':      'Dry cleaning',
  'dry cleaner':       'Dry cleaning',
  'washing':           'Laundry',

  // Logistics
  'delivery':          'Delivery',
  'dispatch rider':    'Delivery',
  'courier':           'Courier',
  'logistics':         'Logistics',
  'shipping':          'Logistics',
  'transport':         'Transport',

  // Health
  'pharmacy':          'Pharmacy',
  'chemist':           'Pharmacy',
  'drug store':        'Pharmacy',
  'drugs':             'Pharmacy',
  'vet':               'Vet',
  'veterinary':        'Vet',

  // Photographer
  'photographer':      'Photographer',
  'photo studio':      'Photographer',
  'photography':       'Photographer',
  'videographer':      'Videographer',
  'video':             'Videographer',

  // Energy
  'solar':             'Solar',
  'generator':         'Generator',
  'gen':               'Generator',
  'ac':                'AC repair',
  'air condition':     'AC repair',
  'aircon':            'AC repair',

  // Decor / Interior
  'interior':          'Interior decorator',
  'décor':             'Decor',
  'decor':             'Decor',
  'interior design':   'Interior decorator',

  // Wellness
  'massage':           'Massage',
  'spa':               'Spa',
  'relaxation':        'Spa',

  // Auto
  'car wash':          'Car wash',
  'carwash':           'Car wash',
  'fuel':              'Gas station',
  'petrol':            'Gas station',
  'gas station':       'Gas station',
  'filling station':   'Gas station',
  'auto parts':        'Auto parts',
  'spare parts':       'Auto parts',

  // Real estate
  'real estate':       'Real estate',
  'property':          'Real estate',
  'land agent':        'Real estate',
  'agent':             'Real estate',

  // Hospitality
  'hotel':             'Hotel',
  'lodge':             'Hotel',
  'accommodation':     'Hotel',
  'inn':               'Hotel',
  'guesthouse':        'Hotel',
  'guest house':       'Hotel',
};

// ─── Greeting helpers ────────────────────────────────────────────────────────
const GREETINGS = ['Amedi', 'Ufan Mmi', 'EyenEka', 'Owo Mmi'];
const randGreeting = () => GREETINGS[Math.floor(Math.random() * GREETINGS.length)];

export function parseQueryToTags(query: string): { tags: string[]; category: string | null } {
  const lower = query.toLowerCase();
  
  const synonymEntries = Object.entries(SEARCH_SYNONYMS).sort((a, b) => b[0].length - a[0].length);
  for (const [keyword, canonical] of synonymEntries) {
    if (lower.includes(keyword)) {
      return { tags: [canonical], category: canonical };
    }
  }

  const matched = CATEGORIES.find((c) => lower.includes(c.toLowerCase()));
  if (matched) {
    return { tags: [matched], category: matched };
  }

  return { tags: [], category: null };
}

// ─── Local keyword fallback (no network) ─────────────────────────────────────
function localFallback(userMessage: string): OrchestratorResult {
  const lower = userMessage.toLowerCase();

  // Onboarding intent
  if (lower.includes('register') || lower.includes('join') || lower.includes('add my') || lower.includes('list my')) {
    return {
      type: 'onboarding',
      botReply: `Welcome ufan mmi! 🎉 If you're a skilled artisan in Akwa Ibom, we'd love to have you on Nno Utom. I've opened the registration form for you.`,
    };
  }

  const { category: canonical } = parseQueryToTags(userMessage);
  
  if (canonical) {
    return {
      type: 'search',
      category: canonical,
      botReply: `${randGreeting()}! Let me find the best ${canonical} around for you. 🔍`,
    };
  }

  // Pass-through — let search handle the raw query
  return {
    type: 'search',
    category: userMessage.trim(),
    botReply: `Let me search for "${userMessage.trim()}" for you! 🔍`,
  };
}

// ─── Streaming orchestration (primary path) ──────────────────────────────────
/** Stream the bot reply char by char. Returns the final parsed result. */
export async function orchestrateStream(
  userMessage: string,
  onChunk: (text: string) => void
): Promise<OrchestratorResult> {
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: userMessage }),
    });

    if (!res.ok) throw new Error(`API error: ${res.status}`);

    const parsed = (await res.json()) as OrchestratorResult;
    await streamText(
      parsed.botReply || "I'm having a little trouble connecting right now — please try again.",
      onChunk
    );
    return parsed;
  } catch (err) {
    console.warn('[Orchestrator] Secure API unavailable, using smart local fallback:', err);
    const fallbackResult = localFallback(userMessage);
    await streamText(fallbackResult.botReply, onChunk);
    return fallbackResult;
  }
}

// ─── Typewriter streaming ────────────────────────────────────────────────────
/** Simulate streaming for the Chat UI at ~18ms per character */
async function streamText(text: string, onChunk: (t: string) => void): Promise<void> {
  return new Promise((resolve) => {
    let i = 0;
    const interval = setInterval(() => {
      i++;
      onChunk(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(interval);
        resolve();
      }
    }, 18);
  });
}
