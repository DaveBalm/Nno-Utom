import React from 'react';
import ArtisanCard from './ArtisanCard';
import { InFeedAdSlot, SearchAdSlot } from './AdSlots';
import { motion } from 'framer-motion';

export default function ArtisanList({ results, onHire }) {
  if (!results || results.length === 0) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex justify-start w-full"
    >
      <div className="flex w-full md:max-w-[85%] max-w-[95%] flex-row items-start gap-2">
        <div className="w-8 h-8 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center shrink-0 shadow-sm mt-1">
          <span className="text-blue-600 text-xs font-bold">U</span>
        </div>
        
        <div className="flex-1 flex flex-col gap-3">
          <div className="px-4 py-2 bg-white border border-gray-100 rounded-2xl rounded-tl-none shadow-sm inline-block w-max mb-1">
            <p className="text-sm text-gray-800">Perfect. Here are the top matches right in your area who are currently open:</p>
          </div>
          
          <div className="flex flex-col gap-3 w-full">
            <SearchAdSlot />

            {results.map((artisan, index) => (
              <React.Fragment key={artisan.id || index}>
                <ArtisanCard artisan={artisan} onHire={onHire} />
                
                {/* Insert an InFeedAd between every card, except after the very last one */}
                {index < results.length - 1 && (
                  <InFeedAdSlot />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
