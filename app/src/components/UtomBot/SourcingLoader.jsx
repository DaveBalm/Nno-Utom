import React from 'react';
import { motion } from 'framer-motion';

export default function SourcingLoader() {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex justify-start w-full"
    >
      <div className="flex max-w-[80%] flex-row items-end gap-2">
        <div className="w-8 h-8 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center shrink-0 mb-1">
          <span className="text-blue-600 text-xs font-bold">U</span>
        </div>
        
        <div className="px-4 py-3 bg-white border border-gray-100 rounded-2xl rounded-bl-none shadow-sm flex items-center gap-2">
          <div className="flex gap-1">
            <motion.div className="w-2 h-2 bg-blue-400 rounded-full" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0 }} />
            <motion.div className="w-2 h-2 bg-blue-400 rounded-full" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }} />
            <motion.div className="w-2 h-2 bg-blue-400 rounded-full" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }} />
          </div>
          <span className="text-xs text-gray-500 font-medium ml-1">Sourcing best matches in Uyo...</span>
        </div>
      </div>
    </motion.div>
  );
}
