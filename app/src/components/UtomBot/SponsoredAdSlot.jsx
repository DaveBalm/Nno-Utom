import React from 'react';
import ArtisanCard from './ArtisanCard';

export default function SponsoredAdSlot({ artisan, onHire }) {
  return (
    <div className="relative">
      <div className="absolute -top-2.5 -right-2.5 bg-yellow-400 text-yellow-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm z-10 uppercase tracking-widest border border-yellow-200">
        Sponsored
      </div>
      <div className="ring-2 ring-yellow-400 rounded-xl relative">
        <ArtisanCard artisan={artisan} onHire={onHire} />
        {/* Subtle gradient overlay to make it look premium */}
        <div className="absolute inset-0 bg-gradient-to-tr from-yellow-50/30 to-transparent pointer-events-none rounded-xl" />
      </div>
    </div>
  );
}
