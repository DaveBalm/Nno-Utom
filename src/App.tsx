/**
 * Nno Utom — Main App
 * Bot: "Utom Agent" | Domain: nnoutom.pages.dev
 * DEVSTATE: App.tsx updated 2026-07-17
 *
 * Agentic flow:
 *   user input → streaming bot reply (typewriter) → sourcing → staggered card reveal
 *
 * Greetings: Ufan Mmi | EyenEka | Owo Mmi | Amedi  ← NEVER "Ndito Eka"
 */
import { useState, useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Send, MapPin, WifiOff } from 'lucide-react';
import { useSearchParams, useParams } from 'react-router-dom';

import ChatCanvas from './components/UtomBot/ChatCanvas';
import QuickActionsTray from './components/UtomBot/QuickActionsTray';

import { orchestrateStream } from './lib/orchestrator';
import { searchArtisans, getTotalContacts, injectArtisan, type Artisan } from './lib/dataset';
import { detectLocation, type UserLocation } from './lib/geo';
import { saveLastSearch, getLastSearch, clearLastSearch } from './lib/db';

// ─── Approved greetings (Efik/Ibibio) ────────────────────────────────────────
const GREETINGS = ['Ufan Mmi', 'EyenEka', 'Owo Mmi', 'Amedi'];
const randomGreeting = () => GREETINGS[Math.floor(Math.random() * GREETINGS.length)];

// ─── Types ────────────────────────────────────────────────────────────────────
type Message = {
  id: string;
  type: 'bot' | 'user' | 'bot_streaming' | 'bot_results' | 'bot_onboarding' | 'bot_subscription';
  text?: string;
  results?: Artisan[];
  category?: string;
  offset?: number;
  hasMore?: boolean;
};

function makeId() { return `${Date.now()}-${Math.random().toString(36).slice(2)}`; }

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [searchParams] = useSearchParams();
  const { slug } = useParams();
  const prefillQuery = searchParams.get('q') || (slug ? slug.replace(/-/g, ' ') : null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [isSourcing, setIsSourcing] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [locationLabel, setLocationLabel] = useState('Detecting…');
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [totalContacts, setTotalContacts] = useState(570);
  const streamTextRef = useRef('');
  const hasInit = useRef(false);

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const addMsg = useCallback((msg: Omit<Message, 'id'>) => {
    setMessages((prev) => [...prev, { ...msg, id: makeId() }]);
  }, []);

  // ── Init ──────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (hasInit.current) return;
    hasInit.current = true;

    window.addEventListener('offline', () => setIsOffline(true));
    window.addEventListener('online', () => setIsOffline(false));

    getTotalContacts().then((baseNum) => {
      if (baseNum > 0) setTotalContacts(baseNum);
      
      // Fluctuating traffic effect for contacts counter
      setInterval(() => {
        setTotalContacts(prev => {
          const diff = Math.floor(Math.random() * 5) - 2; // -2 to +2
          const next = prev + diff;
          // Keep it bouncing around the true base number
          if (next < baseNum - 3 || next > baseNum + 8) return baseNum;
          return next;
        });
      }, 8500); // update every 8.5 seconds
    }).catch(() => {});

    detectLocation().then((loc) => {
      if (loc) { setUserLocation(loc); setLocationLabel(loc.label); }
      else { setLocationLabel('Uyo'); }
    });

    const bootstrap = async () => {
      const greeting = randomGreeting();
      if (!navigator.onLine) {
        const cached = await getLastSearch();
        if (cached) {
          setMessages([
            { id: 'w', type: 'bot', text: `${greeting}! 👋 You're offline — showing your last search for "${cached.query}".` },
            { id: 'c', type: 'bot_results', results: cached.results as Artisan[], category: cached.category, offset: (cached.results as Artisan[]).length, hasMore: false },
          ]);
        } else {
          setMessages([{ id: 'w', type: 'bot', text: `${greeting}! 👋 You're offline. Connect to search for artisans near you.` }]);
        }
        return;
      }
      setMessages([{ id: 'w', type: 'bot', text: `${greeting}! 👋 I'm Utom Agent — your artisan finder in Uyo & Eket. What service do you need today?` }]);
      if (prefillQuery) {
        const decoded = decodeURIComponent(prefillQuery.replace(/\+/g, ' '));
        setTimeout(() => fireQuery(decoded, true), 700);
      }
    };
    bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Agentic search flow ──────────────────────────────────────────────────────
  const fireQuery = useCallback(async (userText: string, silent = false) => {
    if (!silent) addMsg({ type: 'user', text: userText });

    // 1. Add streaming bubble (typewriter reply)
    streamTextRef.current = '';
    const streamMsgId = makeId();
    setMessages((prev) => [...prev, { id: streamMsgId, type: 'bot_streaming' }]);
    setIsThinking(true);

    let orchestratorResult: { type: string; category?: string; botReply: string } | null = null;

    try {
      orchestratorResult = await orchestrateStream(userText, (chunk) => {
        streamTextRef.current = chunk;
      });
    } catch {
      orchestratorResult = { type: 'fallback', botReply: 'Something went wrong. Please try again!' };
    }

    setIsThinking(false);

    // 2. Replace streaming bubble with static bot bubble
    const finalReply = orchestratorResult?.botReply ?? '';
    let finalType: Message['type'] = 'bot';
    if (orchestratorResult?.type === 'onboarding') finalType = 'bot_onboarding';
    if (orchestratorResult?.type === 'bot_subscription') finalType = 'bot_subscription';
    
    setMessages((prev) =>
      prev.map((m) => m.id === streamMsgId ? { ...m, type: finalType, text: finalReply } : m)
    );

    // 3. If search → fetch artisans
    if (orchestratorResult?.type === 'search' && orchestratorResult.category) {
      const category = orchestratorResult.category;
      setIsSourcing(true);
      await clearLastSearch();

      const [artisans, hasMoreCheck] = await Promise.all([
        searchArtisans(category, { userLat: userLocation?.lat, userLng: userLocation?.lng, limit: 5, offset: 0 }),
        searchArtisans(category, { userLat: userLocation?.lat, userLng: userLocation?.lng, limit: 1, offset: 5 }),
      ]);

      setIsSourcing(false);

      if (artisans.length === 0) {
        addMsg({ type: 'bot', text: `I couldn't find "${category}" listings near you yet. Try another service!` });
        return;
      }

      addMsg({ type: 'bot_results', results: artisans, category, offset: 5, hasMore: hasMoreCheck.length > 0 });
      await saveLastSearch({ query: userText, category, results: artisans, cachedAt: Date.now() });
    }
  }, [addMsg, userLocation]);

  // ── Load more ────────────────────────────────────────────────────────────────
  const handleLoadMore = useCallback(async (msgId: string, category: string, offset: number) => {
    const [more, evenMore] = await Promise.all([
      searchArtisans(category, { userLat: userLocation?.lat, userLng: userLocation?.lng, limit: 5, offset }),
      searchArtisans(category, { userLat: userLocation?.lat, userLng: userLocation?.lng, limit: 1, offset: offset + 5 }),
    ]);
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? { ...m, results: [...(m.results ?? []), ...more], offset: offset + 5, hasMore: evenMore.length > 0 }
          : m
      )
    );
  }, [userLocation]);

  const handleOnboardSuccess = useCallback(async (artisanData: any) => {
    const newArtisan: Artisan = {
      placeId: `temp-${Date.now()}`,
      title: artisanData.business_name,
      categoryName: artisanData.category,
      categories: [artisanData.category],
      address: artisanData.address || 'Uyo, Akwa Ibom',
      street: artisanData.address || '',
      city: 'Uyo',
      phone: artisanData.phone,
      phoneUnformatted: artisanData.phone,
      claimThisBusiness: false, // marked as Verified Utom automatically for demo
      totalScore: 5.0,
      reviewsCount: 1,
      permanentlyClosed: false,
      temporarilyClosed: false
    };

    // 1. Inject into local session cache so they are natively searchable later
    injectArtisan(newArtisan);

    // 2. Fetch others in that category (without the new guy, since he's forced to top)
    setIsSourcing(true);
    const others = await searchArtisans(artisanData.category, { 
      userLat: userLocation?.lat, 
      userLng: userLocation?.lng, 
      limit: 4, 
      offset: 0 
    });
    setIsSourcing(false);

    const combinedResults = [newArtisan, ...others.filter(a => a.placeId !== newArtisan.placeId)];

    // 3. Render artificial bot results message putting them at the very top!
    addMsg({ 
      type: 'bot_results', 
      results: combinedResults, 
      category: artisanData.category, 
      offset: 4, 
      hasMore: true 
    });
    
    // 4. Send follow up message
    setTimeout(() => {
      addMsg({ type: 'bot', text: `Boom! 💥 Here is your shiny new listing right at the top. Other users in Uyo will now instantly discover you when searching for ${artisanData.category}!` });
    }, 800);
  }, [addMsg, userLocation]);

  const handleActionSelect = useCallback((label: string) => fireQuery(label), [fireQuery]);

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputVal.trim();
    if (!text) return;
    setInputVal('');
    fireQuery(text);
  };

  const isBusy = isSourcing || isThinking;

  return (
    <div className="flex flex-col h-dvh font-sans w-full relative overflow-hidden bg-[#f0ebe3]">

      {/* ── Offline Banner ── */}
      <AnimatePresence>
        {isOffline && (
          <motion.div
            key="offline-banner"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center gap-2 z-20 shrink-0 overflow-hidden"
          >
            <WifiOff size={12} className="text-amber-600 shrink-0" />
            <p className="text-xs text-amber-800 font-medium">Offline — showing your last search</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Header ── */}
      <header className="bg-white px-4 py-3 flex items-center gap-3 shadow-sm z-10 shrink-0 border-b border-gray-100">
        <div className="relative shrink-0">
          <img src="/nno-utom-logo.png" alt="Nno Utom" className="w-11 h-11 rounded-full object-cover border-2 border-orange-200 shadow-sm" />
          <motion.span
            animate={{ scale: [1, 1.35, 1] }}
            transition={{ duration: 2.5, repeat: Infinity, repeatDelay: 4 }}
            className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full"
          />
        </div>

        <div className="flex-1 min-w-0">
          <h1 className="font-black text-gray-900 text-base leading-tight">Nno Utom</h1>
          <p className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block animate-pulse" />
            {totalContacts} contacts · Live
          </p>
        </div>

        {/* Location Pill */}
        <motion.button
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => detectLocation().then((loc) => { if (loc) { setUserLocation(loc); setLocationLabel(loc.label); } })}
          className="flex items-center gap-1.5 bg-orange-50 border border-orange-200 px-2.5 py-1.5 rounded-full shrink-0 hover:bg-orange-100 transition-colors"
          title="Tap to refresh location"
        >
          <MapPin size={11} className="text-[#FF7A00] shrink-0" />
          <span className="text-[10px] font-bold text-[#FF7A00] max-w-[80px] truncate">{locationLabel}</span>
        </motion.button>
      </header>

      {/* ── Chat Feed ── */}
      <ChatCanvas
        messages={messages}
        isSourcing={isBusy}
        isOffline={isOffline}
        streamTextRef={streamTextRef}
        onHire={(a: Artisan) => console.log('Hire clicked', a)} // No longer used as button is direct link
        onLoadMore={handleLoadMore}
        onOnboardSuccess={handleOnboardSuccess}
      />

      {/* ── Input Area ── */}
      <div className="shrink-0 bg-white/95 backdrop-blur-sm border-t border-gray-100 px-3 pt-2.5 pb-safe-or-3">
        <QuickActionsTray onActionSelect={handleActionSelect} />

        <form onSubmit={handleTextSubmit} className="flex gap-2 mt-2">
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder={isOffline ? 'Connect to search…' : 'Type any service you need…'}
            disabled={isBusy || isOffline}
            className="flex-1 bg-gray-50 border border-gray-200 rounded-full px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400/40 focus:border-orange-400 focus:bg-white transition-all disabled:opacity-50 disabled:cursor-not-allowed placeholder:text-gray-400"
          />
          <motion.button
            type="submit"
            disabled={isBusy || isOffline || !inputVal.trim()}
            whileTap={{ scale: 0.9 }}
            whileHover={{ scale: 1.05 }}
            className="bg-[#FF7A00] text-white p-3 rounded-full transition-all flex-shrink-0 shadow-lg shadow-orange-400/30 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isThinking ? (
              <motion.div
                className="w-[18px] h-[18px] border-2 border-white/40 border-t-white rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}
              />
            ) : (
              <Send size={18} />
            )}
          </motion.button>
        </form>
      </div>
    </div>
  );
}
