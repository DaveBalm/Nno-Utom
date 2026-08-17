import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Star, UserCheck } from 'lucide-react';
import { InFeedAdSlot } from './AdSlots';

export default function ReviewSheet({ artisan, onClose }) {
  const rating = artisan.totalScore ? artisan.totalScore.toFixed(1) : '5.0';
  const reviewCount = artisan.reviewsCount || 3;

  // Mock reviews for demo if no real reviews
  const reviews = artisan.reviews || [
    { id: 1, name: "Emeka O.", date: "2 weeks ago", text: "Excellent service! Arrived on time and did a very clean job.", rating: 5 },
    { id: 2, name: "Sarah Udoh", date: "1 month ago", text: "Very professional. Highly recommended for anyone needing this service.", rating: 5 },
    { id: 3, name: "Abasiama", date: "2 months ago", text: "Good work, no complaints.", rating: 4 },
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        />
        
        {/* Sheet */}
        <motion.div 
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
          className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        >
          <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-white z-10 sticky top-0">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-gray-900">Reviews</h2>
              <div className="flex items-center gap-1 bg-green-50 px-2 py-0.5 rounded-md border border-green-100">
                <Star className="w-3.5 h-3.5 text-utom-green fill-utom-green" />
                <span className="text-xs font-bold text-utom-green">{rating}</span>
              </div>
              <span className="text-xs text-gray-500">({reviewCount})</span>
            </div>
            <button 
              onClick={onClose}
              className="p-2 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-500 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="p-4 overflow-y-auto pb-10">
            {reviews.map((review, index) => (
              <React.Fragment key={review.id || index}>
                <div className="mb-4 bg-white p-3 border border-gray-100 rounded-xl shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-bold text-xs uppercase">
                        {review.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900 leading-tight">{review.name}</p>
                        <p className="text-[10px] text-gray-500">{review.date}</p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${i < review.rating ? 'text-utom-green fill-utom-green' : 'text-gray-200'}`} />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-gray-700">{review.text}</p>
                </div>
                
                {/* 2 Google Ad slots in between reviews. Insert after 1st and 2nd review */}
                {(index === 0 || index === 1) && (
                  <div className="mb-4">
                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1 px-1">Sponsored - Google Ads</div>
                    <InFeedAdSlot />
                  </div>
                )}
              </React.Fragment>
            ))}
            
            <button 
              onClick={onClose}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold py-3.5 rounded-xl transition-colors mt-2 text-sm"
            >
              Close Reviews
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
