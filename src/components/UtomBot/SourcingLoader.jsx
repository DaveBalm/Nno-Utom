import React from 'react';
import { motion } from 'framer-motion';

/**
 * SourcingLoader — animated dots shown while Utom Agent searches the dataset.
 * DEVSTATE 2026-07-17: Bot renamed to "Utom Agent"
 */
export default function SourcingLoader() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex justify-start w-full"
    >
      <div className="flex flex-row items-end gap-2 max-w-[78%]">
        <img
          src="/nno-utom-logo.png"
          alt="Utom Agent"
          className="w-8 h-8 rounded-full object-cover shrink-0 mb-1 shadow-sm border border-orange-100"
        />
        <div className="px-4 py-3 bg-white border border-gray-100 rounded-2xl rounded-bl-none shadow-sm flex items-center gap-2.5">
          <div className="flex gap-1">
            {[0, 0.15, 0.30].map((delay, i) => (
              <motion.div
                key={i}
                className="w-2 h-2 bg-[#FF7A00] rounded-full"
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 0.5, repeat: Infinity, delay, ease: 'easeInOut' }}
              />
            ))}
          </div>
          <span className="text-xs text-gray-500 font-medium">Utom Agent is sourcing…</span>
        </div>
      </div>
    </motion.div>
  );
}
