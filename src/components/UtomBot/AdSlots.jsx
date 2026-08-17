import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/**
 * AdSlots — placeholder AutoRep ads until Google AdSense is approved.
 * DEVSTATE 2026-07-17:
 * - InFeedAdSlot must match chat bubble dimensions (no layout jump)
 * - Same px-4 py-2.5 padding, same rounded-2xl, same shadow-sm as MessageBubble
 * - 2 slots only: Slot A (InFeed, after 2nd+4th result) and Slot B (LeadCaptureSheet)
 */

const CUSTOM_ADS = [
  { img: '/custom-ads/IMG-20260321-WA0011.jpg', title: 'Natural Relief Balm', desc: 'Non-mentholated, plant-based balm for pains & arthritis.', link: 'https://wa.me/p/5980774082031170/2348135417227' },
  { img: '/custom-ads/898034577_1784565786583416.jpg', title: 'Quality Assured', desc: 'Tested and trusted by hundreds of users in Uyo.', link: 'https://wa.me/p/5980774082031170/2348135417227' },
  { img: '/custom-ads/Flyer 1.png', title: 'Special Offer', desc: 'Get fast delivery when you order the relief balm today.', link: 'https://wa.me/p/5980774082031170/2348135417227' }
];

// Slot A — In-feed between results (matches chat bubble style)
export function InFeedAdSlot({ index }) {
  const [adIdx, setAdIdx] = useState(0);
  
  useEffect(() => {
    if (index === 3) {
      const interval = setInterval(() => {
        setAdIdx(prev => (prev + 1) % CUSTOM_ADS.length);
      }, 7500);
      return () => clearInterval(interval);
    }
  }, [index]);

  // Alternate between AutoRep and the new Balm Ad based on index
  if (index === 3) {
    const ad = CUSTOM_ADS[adIdx];
    return (
      <div className="flex flex-col items-end gap-1 w-full pl-6">
        <a
          href={ad.link}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full h-[180px] bg-green-50 border border-green-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden block"
        >
          <span className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-green-700 text-[8px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider z-20 shadow-sm border border-green-200">
            Sponsored
          </span>
          <div className="w-full h-full relative">
            <AnimatePresence mode="wait">
              <motion.img 
                key={adIdx}
                src={ad.img}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0 w-full h-full object-cover z-10"
              />
            </AnimatePresence>
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-3 pt-10 z-20">
              <AnimatePresence mode="wait">
                <motion.div
                  key={adIdx}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <p className="text-sm font-bold text-white leading-tight drop-shadow-md">{ad.title}</p>
                  <p className="text-xs text-white/90 mt-0.5 line-clamp-1 drop-shadow-md">{ad.desc}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-row items-end gap-2 w-full">
      {/* Small "Ad" avatar to stay in chat flow */}
      <div className="w-8 h-8 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center shrink-0 mb-1 text-[8px] font-bold text-gray-400 uppercase">
        Ad
      </div>

      {/* Ad bubble — same size as a bot message bubble */}
      <a
        href="https://autorep.biz/?ref=AR-6058D635"
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 px-4 py-2.5 bg-white border border-gray-100 rounded-2xl rounded-bl-none shadow-sm hover:shadow-md transition-shadow relative overflow-hidden block"
      >
        <span className="absolute top-1.5 right-2 text-[8px] font-bold text-gray-300 uppercase tracking-wider">
          Sponsored
        </span>

        <div className="flex items-center gap-3 mt-1">
          <div className="w-9 h-9 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src="/autorep-logo.png"
              alt="AutoRep"
              className="w-full h-full object-cover"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-gray-900 leading-tight">AutoRep AI Sales</p>
            <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-2 leading-snug">
              Reply Facebook comments instantly. Move buyers to WhatsApp.
            </p>
          </div>
        </div>
      </a>
    </div>
  );
}

// Search channel ad (above results)
export function SearchAdSlot() {
  return (
    <div className="w-full bg-blue-50 border border-blue-100 rounded-2xl px-4 py-2.5 flex items-center justify-between mb-1">
      <div>
        <span className="text-[9px] text-blue-400 font-bold uppercase tracking-wider block mb-0.5">
          Sponsored
        </span>
        <span className="font-bold text-xs text-blue-900">Need quick help? Join our WhatsApp</span>
      </div>
      <a
        href="https://whatsapp.com/channel/0029Vb8gdF4E50UlC4j8Sj1S"
        target="_blank"
        rel="noopener noreferrer"
        className="bg-blue-600 text-white text-[11px] px-3 py-1.5 rounded-xl shadow-sm font-bold shrink-0 ml-3"
      >
        Join
      </a>
    </div>
  );
}

// Anchor placeholder (unused until Google AdSense approval)
export function AnchorAdSlot() {
  return null; // Disabled until owner picks ad slot locations
}
