import React from 'react';
import { motion } from 'framer-motion';

// Actions list:
// - 'Hire an AI WhatsApp Rep' → opens AutoRep link (handled in parent)
// - 'Hotel' → placed next to AI chip as per design brief
// - All others → fire a chat search query
const ACTIONS = [
  { icon: '🤖', label: 'Hire an AI WhatsApp Rep' },
  { icon: '🏨', label: 'Hotel' },
  { icon: '🧹', label: 'Cleaning service' },
  { icon: '💅', label: 'Beauty salon' },
  { icon: '✂️', label: 'Barber shop' },
  { icon: '👗', label: 'Fashion designer' },
  { icon: '💄', label: 'Make-up artist' },
  { icon: '🎉', label: 'Event planner' },
  { icon: '🚗', label: 'Auto repair shop' },
  { icon: '🍽️', label: 'Caterer' },
  { icon: '📸', label: 'Photographer' },
  { icon: '🎂', label: 'Cake Baker' },
  { icon: '🔧', label: 'Plumber' },
];

export default function QuickActionsTray({ onActionSelect }) {
  return (
    <div className="w-full overflow-x-auto pb-1 scrollbar-hide">
      <div className="flex gap-2 min-w-max px-1">
        {ACTIONS.map((action, idx) => (
          <motion.button
            key={idx}
            onClick={() => onActionSelect(action.label)}
            whileTap={{ scale: 0.94 }}
            className="flex items-center gap-1.5 bg-orange-50 border border-orange-200/60 hover:bg-orange-100 hover:border-orange-300 active:bg-orange-200 transition-colors rounded-full px-3.5 py-1.5 text-xs font-semibold text-orange-700 shadow-sm shrink-0"
          >
            <span className="text-base leading-none">{action.icon}</span>
            <span>{action.label}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
