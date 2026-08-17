import React from 'react';
import { motion } from 'framer-motion';

/**
 * MessageBubble — static bot or user chat bubble.
 * DEVSTATE 2026-07-17: Bot is "Utom Agent". max-w-[78%] prevents overflow.
 */
export default function MessageBubble({ type, text }) {
  const isBot = type === 'bot';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      className={`flex ${isBot ? 'justify-start' : 'justify-end'} w-full`}
    >
      <div className={`flex max-w-[78%] ${isBot ? 'flex-row' : 'flex-row-reverse'} items-end gap-2`}>
        {isBot && (
          <img
            src="/nno-utom-logo.png"
            alt="Utom Agent"
            className="w-8 h-8 rounded-full object-cover shrink-0 mb-1 shadow-sm border border-orange-100"
          />
        )}
        <div
          className={`px-4 py-3 rounded-2xl shadow-sm text-sm leading-relaxed break-words overflow-hidden ${
            isBot
              ? 'bg-white border border-gray-100 text-gray-800 rounded-bl-none'
              : 'bg-[#FF7A00] text-white rounded-br-none shadow-orange-200'
          }`}
        >
          {text}
        </div>
      </div>
    </motion.div>
  );
}
