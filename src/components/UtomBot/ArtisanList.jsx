import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ArtisanCard from './ArtisanCard';
import { InFeedAdSlot } from './AdSlots';

/**
 * ArtisanList — staggered agentic card reveal.
 * Cards appear one by one (180ms stagger) — feels like Utom Agent finding them.
 * DEVSTATE 2026-07-17:
 *   - 5 results default, ad after 2nd + 4th card
 *   - "Show more" appends 5 more + ad cycle repeats
 *   - Constrained to chat width (no overflow)
 */

const CUSTOM_ADS = [
  '/custom-ads/IMG-20260321-WA0011.jpg',
  '/custom-ads/898034577_1784565786583416.jpg',
  '/custom-ads/Flyer 1.png'
];

function CustomAdCard() {
  const [currentAdIndex, setCurrentAdIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentAdIndex((prev) => (prev + 1) % CUSTOM_ADS.length);
    }, 15000); // Cycle every 15 seconds as requested
    return () => clearInterval(interval);
  }, []);

  return (
    <a 
      href="https://wa.me/p/5980774082031170/2348135417227"
      target="_blank"
      rel="noopener noreferrer"
      className="block bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group mb-2.5 h-[240px]"
    >
      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-gray-800 text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider z-20 shadow-sm border border-gray-200">
        Sponsored
      </div>
      
      {/* Full Bubble Image cycling */}
      <div className="w-full h-full relative bg-gray-100">
        <AnimatePresence mode="wait">
          <motion.img
            key={currentAdIndex}
            src={CUSTOM_ADS[currentAdIndex]}
            alt="Exclusive WA Catalog Ad"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="absolute inset-0 w-full h-full object-cover z-10"
          />
        </AnimatePresence>
      </div>
    </a>
  );
}

export default function ArtisanList({ msgId, results, category, offset, hasMore, isOffline, onHire, onLoadMore }) {
  const [loadingMore, setLoadingMore] = useState(false);

  if (!results || results.length === 0) return null;

  const handleLoadMore = async () => {
    if (loadingMore || isOffline) return;
    setLoadingMore(true);
    await onLoadMore(msgId, category, offset);
    setLoadingMore(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex justify-start w-full"
    >
      <div className="flex w-full flex-row items-start gap-2" style={{ maxWidth: 'calc(100% - 0px)' }}>
        {/* Utom Agent avatar */}
        <img
          src="/nno-utom-logo.png"
          alt="Utom Agent"
          className="w-8 h-8 rounded-full object-cover shrink-0 shadow-sm border border-orange-100 mt-1"
        />

        <div className="flex-1 flex flex-col gap-2.5 min-w-0">
          {/* Intro bubble */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="px-4 py-2.5 bg-white border border-gray-100 rounded-2xl rounded-tl-none shadow-sm self-start max-w-full"
          >
            <p className="text-sm text-gray-800">
              Found <span className="font-bold text-[#FF7A00]">{results.length}</span> artisan{results.length !== 1 ? 's' : ''} — here are the best matches:
            </p>
          </motion.div>

          {/* Staggered cards */}
          <div className="flex flex-col gap-2.5 w-full">
            {results.map((artisan, index) => (
              <React.Fragment key={artisan.placeId || index}>
                <motion.div
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: Math.min(index, 4) * 0.16,
                    type: 'spring',
                    stiffness: 320,
                    damping: 28,
                  }}
                >
                  <ArtisanCard artisan={artisan} onHire={onHire} />
                </motion.div>

                {/* Ad after 2nd card (index=1) and 4th card (index=3) — not last */}
                {(index === 1 || index === 3) && index < results.length - 1 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: (Math.min(index, 4) * 0.16) + 0.1 }}
                  >
                    <InFeedAdSlot index={index} />
                  </motion.div>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Custom Ad Card (6th card) */}
          {(!offset || offset === 0) && (
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(results.length, 5) * 0.16 + 0.1 }}
            >
              <CustomAdCard />
            </motion.div>
          )}

          {/* More results */}
          <AnimatePresence>
            {hasMore && !isOffline && (
              <motion.button
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(results.length, 5) * 0.16 + 0.15 }}
                onClick={handleLoadMore}
                disabled={loadingMore}
                whileTap={{ scale: 0.97 }}
                className="self-start px-4 py-2.5 bg-white border border-orange-200 rounded-2xl rounded-tl-none shadow-sm text-sm text-[#FF7A00] font-semibold hover:bg-orange-50 transition-colors disabled:opacity-60 disabled:cursor-wait"
              >
                {loadingMore ? (
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 border-2 border-orange-300 border-t-orange-500 rounded-full animate-spin" />
                    Finding more…
                  </span>
                ) : (
                  `Show more ${category || 'artisans'} →`
                )}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
