import React from 'react';

// In-Feed Native Ad (Between Artisan Cards)
export function InFeedAdSlot() {
  return (
    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 shadow-sm relative overflow-hidden group">
      <div className="absolute top-2 right-2 bg-gray-200 text-gray-500 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">
        Ad
      </div>
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center shrink-0 border border-gray-100 overflow-hidden">
          <img src="/autorep-logo.png" alt="AutoRep Logo" className="w-full h-full object-cover" />
        </div>
        <div>
          <h3 className="font-bold text-gray-900 text-sm leading-tight">AutoRep AI Sales</h3>
          <p className="text-xs text-gray-600 mt-1 line-clamp-2">Never miss a lead. Instantly reply to Facebook comments and move buyers to WhatsApp.</p>
          <a href="https://autorep.biz" target="_blank" rel="noopener noreferrer" className="text-blue-600 text-xs font-bold mt-2 inline-block hover:underline">
            Visit Website &rarr;
          </a>
        </div>
      </div>
    </div>
  );
}

// Search Ad (Programmable Search Engine placement placeholder)
export function SearchAdSlot() {
  return (
    <div className="w-full bg-blue-50 border-b border-blue-100 p-2 text-center mb-3 rounded-xl">
      <span className="text-[10px] text-gray-400 block mb-1">Sponsored Search</span>
      <div className="flex items-center justify-between px-2">
        <span className="font-bold text-sm text-blue-900">Need immediate help? Join our WhatsApp</span>
        <a href="https://whatsapp.com/channel/0029Vb8gdF4E50UlC4j8Sj1S" target="_blank" rel="noopener noreferrer" className="bg-blue-600 text-white text-xs px-3 py-1 rounded shadow-sm font-bold">
          Join
        </a>
      </div>
    </div>
  );
}

// Anchor Ad (Sticky Bottom Banner)
export function AnchorAdSlot() {
  return (
    <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] p-2 z-50 flex items-center justify-center">
      <div className="w-full max-w-md bg-gray-100 h-14 rounded flex items-center justify-center relative">
        <span className="absolute top-1 right-1 text-[8px] text-gray-400">Ad</span>
        <span className="text-gray-500 font-medium text-sm">Google AdSense Anchor Banner</span>
      </div>
    </div>
  );
}
