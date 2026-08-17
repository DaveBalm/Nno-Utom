import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

/**
 * StreamingBubble — bot message that types itself in character by character.
 * Used during orchestrator response streaming.
 * Bot is "Utom Agent" — DEVSTATE 2026-07-17
 */
export default function StreamingBubble({ textRef, onDone }) {
  const [displayed, setDisplayed] = useState('');
  const frameRef = useRef(null);

  useEffect(() => {
    let lastText = '';
    const tick = () => {
      const current = textRef.current ?? '';
      if (current !== lastText) {
        lastText = current;
        setDisplayed(current);
      }
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [textRef]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className="flex justify-start w-full"
    >
      <div className="flex flex-row items-end gap-2 max-w-[78%]">
        <img
          src="/nno-utom-logo.png"
          alt="Utom Agent"
          className="w-8 h-8 rounded-full object-cover shrink-0 mb-1 shadow-sm border border-orange-100"
        />
        <div className="px-4 py-3 bg-white border border-gray-100 rounded-2xl rounded-bl-none shadow-sm text-sm leading-relaxed text-gray-800 break-words">
          {displayed || <span className="opacity-0">.</span>}
          {/* Blinking cursor while streaming */}
          <span className="inline-block w-[2px] h-[14px] bg-orange-400 ml-0.5 rounded-full animate-pulse align-middle" />
        </div>
      </div>
    </motion.div>
  );
}
