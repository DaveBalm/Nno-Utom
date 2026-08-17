import React from 'react';
import { MapPin, Star, UserCheck, Clock, MessageCircle } from 'lucide-react';

export default function ArtisanCard({ artisan, onHire }) {
  const displayLocation = [artisan.street, artisan.city].filter(Boolean).join(', ') || artisan.address || 'Uyo, Akwa Ibom';
  const rating = artisan.totalScore ? artisan.totalScore.toFixed(1) : 'New';
  const reviewCount = artisan.reviewsCount || 0;
  
  // Format WhatsApp Link
  const phoneStr = artisan.phoneUnformatted || artisan.phone || '+2340000000000';
  const cleanPhone = phoneStr.replace(/\s+/g, '');
  const message = `Hi ${artisan.title}, I found you on Nno Utom and I'd like to hire you!`;
  const whatsappLink = `https://wa.me/${cleanPhone.replace('+', '')}?text=${encodeURIComponent(message)}`;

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
          <p className="text-[10px] font-bold text-utom-slate bg-gray-100 px-2 py-0.5 rounded-full inline-block mt-1 uppercase tracking-wider">
            {artisan.categoryName || artisan.category}
          </p>
        </div>
      </div>
      
      {/* Trust Signals */}
      <div className="flex items-center gap-2 mt-2">
        <div className="flex items-center gap-1 bg-green-50 px-2 py-1 rounded-md border border-green-100">
          <Star className="w-3.5 h-3.5 text-utom-green fill-utom-green" />
          <span className="text-xs font-bold text-utom-green">{rating}</span>
        </div>
        <span className="text-xs text-gray-500 font-medium">({reviewCount} Reviews)</span>
        
        {artisan.isOpenNow && (
          <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 ml-auto">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            OPEN NOW
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 text-gray-500 text-sm mt-3 mb-4 line-clamp-1">
        <MapPin className="w-4 h-4 shrink-0" />
        <span className="truncate text-xs">{displayLocation}</span>
      </div>
      
      <div className="flex items-center justify-between mt-2 pt-3 border-t border-gray-100">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <UserCheck className={`w-3.5 h-3.5 ${artisan.claimThisBusiness === false ? 'text-utom-green' : 'text-gray-400'}`} />
          <span className={artisan.claimThisBusiness === false ? 'text-utom-green font-bold' : ''}>{artisan.claimThisBusiness === false ? 'Verified Utom' : 'Unverified'}</span>
        </div>
        
        <button 
          onClick={() => onHire && onHire(artisan)}
          className="bg-utom-orange hover:bg-orange-600 text-white text-xs font-bold py-2 px-3 rounded-lg shadow-sm transition-transform active:scale-95 flex items-center gap-1.5"
        >
          <MessageCircle className="w-4 h-4" />
          Contact Artisan
        </button>
      </div>
    </div>
  );
}
