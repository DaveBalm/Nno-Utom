import React from 'react';
import { motion } from 'framer-motion';

export default function MessageBubble({ type, text }) {
  const isBot = type === 'bot';

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isBot ? 'justify-start' : 'justify-end'} w-full`}
    >
      <div className={`flex max-w-[80%] ${isBot ? 'flex-row' : 'flex-row-reverse'} items-end gap-2`}>
        
        {isBot && (
          <div className="w-8 h-8 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center shrink-0 mb-1 shadow-sm">
            <span className="text-blue-600 text-xs font-bold">U</span>
          </div>
        )}
        
        <div 
          className={`px-4 py-3 rounded-2xl shadow-sm ${
            isBot 
              ? 'bg-white border border-gray-100 text-gray-800 rounded-bl-none' 
              : 'bg-blue-600 text-white rounded-br-none'
          }`}
        >
          <p className="text-sm leading-relaxed">{text}</p>
        </div>
        
      </div>
    </motion.div>
  );
}
