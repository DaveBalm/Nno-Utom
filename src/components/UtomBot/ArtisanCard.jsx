import React, { useState } from 'react';
import { MapPin, Star, UserCheck, Clock, MessageCircle, Bot } from 'lucide-react';
import ReviewSheet from './ReviewSheet';
import ArtisanChatUI from './ArtisanChatUI';

export default function ArtisanCard({ artisan, onHire }) {
  const [showReviews, setShowReviews] = useState(false);
  const [showChatUI, setShowChatUI] = useState(false);
  const displayLocation = [artisan.street, artisan.city].filter(Boolean).join(', ') || artisan.address || 'Uyo, Akwa Ibom';
  const rating = artisan.totalScore ? artisan.totalScore.toFixed(1) : 'New';
  const reviewCount = artisan.reviewsCount || 0;
  
  // Format WhatsApp Link
  const phoneStr = artisan.wa_id || artisan.phoneUnformatted || artisan.phone || '+2340000000000';
  const cleanPhone = phoneStr.replace(/\s+/g, '').replace('+', '');
  
  let whatsappLink = '';
  if (artisan.is_claimed) {
    whatsappLink = `https://wa.me/2349029442987?text=HELLO%20${encodeURIComponent(cleanPhone)}`;
  } else {
    const message = `Hi ${artisan.title || artisan.name}, I discovered your business on Nno Utom (a local-based business discovery channel) and I want to use your services.`;
    whatsappLink = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  }

  return (
    <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
      
      {/* Optional Top Image */}
      {artisan.imageUrl && (
        <div className="w-full h-32 mb-3 rounded-lg overflow-hidden bg-gray-100">
          <img src={artisan.imageUrl} alt={artisan.title} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="flex justify-between items-start mb-2">
        <div>
          <h3 className="font-bold text-utom-slate leading-tight group-hover:text-utom-orange transition-colors line-clamp-1">{artisan.title || artisan.name}</h3>
          <div className="flex items-center gap-1.5 flex-wrap mt-1">
            <p className="text-[10px] font-bold text-utom-slate bg-gray-100 px-2 py-0.5 rounded-full inline-block uppercase tracking-wider">
              {artisan.categoryName || artisan.category}
            </p>
            {artisan.isPrioritized && (
              <span className="text-[10px] font-extrabold text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full inline-flex items-center gap-1 uppercase tracking-wider">
                ⚡ Priority Partner
              </span>
            )}
          </div>
        </div>
      </div>
      
      {/* Trust Signals */}
      <div className="flex items-center gap-2 mt-2">
        <button 
          onClick={(e) => { e.stopPropagation(); setShowReviews(true); }}
          className="flex items-center gap-1 bg-green-50 hover:bg-green-100 transition-colors px-2 py-1 rounded-md border border-green-100 cursor-pointer"
        >
          <Star className="w-3.5 h-3.5 text-utom-green fill-utom-green" />
          <span className="text-xs font-bold text-utom-green">{rating}</span>
        </button>
        <button 
          onClick={(e) => { e.stopPropagation(); setShowReviews(true); }}
          className="text-xs text-gray-500 font-medium hover:text-gray-700 cursor-pointer underline-offset-2 hover:underline"
        >
          ({reviewCount} Reviews)
        </button>
        
        {artisan.isOpenNow && (
          <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 ml-auto">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            OPEN NOW
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 text-gray-500 text-sm mt-3 mb-4 line-clamp-1">
        <MapPin className="w-4 h-4 shrink-0" />
        <span className="truncate text-xs">
          {artisan.distanceKm !== undefined && artisan.distanceKm < 999 
            ? <span className="font-semibold text-utom-slate">{artisan.distanceKm.toFixed(1)} km away • </span> 
            : null}
          {displayLocation}
        </span>
      </div>
      
      <div className="flex items-center justify-between mt-2 pt-3 border-t border-gray-100">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <UserCheck className={`w-3.5 h-3.5 ${artisan.is_claimed || artisan.claimThisBusiness === false ? 'text-utom-green' : 'text-gray-400'}`} />
          <span className={artisan.is_claimed || artisan.claimThisBusiness === false ? 'text-utom-green font-bold' : ''}>
            {artisan.is_claimed ? '⚡ NWA Powered' : (artisan.claimThisBusiness === false ? 'Verified Utom' : 'Unverified')}
          </span>
        </div>
        
        <a 
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`${artisan.is_claimed ? 'bg-[#00A859] hover:bg-green-600' : 'bg-utom-orange hover:bg-orange-600'} text-white text-xs font-bold py-2 px-3 rounded-lg shadow-sm transition-transform active:scale-95 flex items-center gap-1.5`}
        >
          {artisan.is_claimed ? (
            <>
              <Bot className="w-4 h-4" />
              Chat with AI Rep
            </>
          ) : (
            <>
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </>
          )}
        </a>
      </div>
      
      {showReviews && (
        <ReviewSheet artisan={artisan} onClose={() => setShowReviews(false)} />
      )}

      {showChatUI && (
        <ArtisanChatUI artisan={artisan} onClose={() => setShowChatUI(false)} />
      )}
    </div>
  );
}
