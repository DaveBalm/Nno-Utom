import React from 'react';

const ACTIONS = [
  { icon: '⚡', label: 'Plumber' },
  { icon: '✂️', label: 'Barber' },
  { icon: '💄', label: 'Make-up' },
  { icon: '🚗', label: 'Mechanic' },
  { icon: '📸', label: 'Photographer' },
  { icon: '🎂', label: 'Cake Baker' },
];

export default function QuickActionsTray({ onActionSelect }) {
  return (
    <div className="w-full overflow-x-auto pb-2 scrollbar-hide">
      <div className="flex gap-2 min-w-max px-1">
        {ACTIONS.map((action, idx) => (
          <button
            key={idx}
            onClick={() => onActionSelect(action.label)}
            className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 transition-colors rounded-full px-4 py-1.5 text-sm font-medium text-gray-700 shadow-sm"
          >
            <span>{action.icon}</span>
            <span>{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
