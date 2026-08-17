import { useState, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, QrCode, Link as LinkIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toPng } from 'html-to-image';

const CATEGORIES = [
  'Beauty salon', 'Fashion designer', 'Barber shop', 'Hair salon',
  'Event planner', 'Gas station', 'Tailor', 'Car wash', 'Auto repair shop',
  'Make-up artist', 'Logistics service', 'Caterer', 'Painter',
  'Delivery service', 'Mechanic', 'Plumber', 'Photographer', 'Photography studio',
  'Electrician', 'Electrical installation service', 'Carpenter', 'Welder',
  'Generator repair', 'DJ service', 'Bakery', 'Laundry service', 'Dry cleaner',
  'Restaurant', 'Cleaning service', 'Waste disposal', 'House agent', 'Private tutor'
].sort();

export default function QRGenerator() {
  const [selectedType, setSelectedType] = useState('category'); // 'category' | 'custom' | 'review'
  const [inputValue, setInputValue] = useState(CATEGORIES[0]);
  const stickerRef = useRef<HTMLDivElement>(null);

  const getUrl = () => {
    const baseUrl = 'https://nnoutom.pages.dev';
    if (!inputValue) return baseUrl;
    
    if (selectedType === 'review') {
      return `${baseUrl}/review/${encodeURIComponent(inputValue)}`;
    }
    // Default: query parameter (category or custom)
    return `${baseUrl}/?q=${encodeURIComponent(inputValue)}`;
  };

  const getDisplayText = () => {
    if (selectedType === 'review') return `Review ID: ${inputValue}`;
    return `Hire a ${inputValue} on Nno Utom`;
  };

  const downloadQR = async () => {
    if (!stickerRef.current) return;
    
    try {
      const dataUrl = await toPng(stickerRef.current, {
        pixelRatio: 3, // High resolution
        skipFonts: true, // Prevents CORS error on Google Fonts
      });
      
      const link = document.createElement('a');
      link.download = `nnoutom-sticker-${inputValue.replace(/\s+/g, '-').toLowerCase()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to generate sticker image:', err);
    }
  };

  const currentUrl = getUrl();

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 font-sans max-w-4xl mx-auto shadow-2xl pb-10">
      <header className="bg-white px-6 py-5 flex items-center justify-between shadow-sm z-10 sticky top-0 border-b border-gray-100">
        <h1 className="font-bold text-gray-900 text-xl flex items-center gap-2">
          <QrCode className="text-[#FF7A00]" /> 
          QR Code Generator (Internal)
        </h1>
        <Link to="/" className="text-[#FF7A00] font-semibold text-sm">Back to Chat</Link>
      </header>

      <div className="p-6 md:p-10 flex flex-col md:flex-row gap-8">
        
        {/* Controls */}
        <div className="flex-1 bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit">
          <h2 className="font-bold text-lg mb-4">Configure QR Code</h2>
          
          <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
            <button 
              onClick={() => { setSelectedType('category'); setInputValue(CATEGORIES[0]); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors ${selectedType === 'category' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}
            >
              Category
            </button>
            <button 
              onClick={() => { setSelectedType('custom'); setInputValue(''); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors ${selectedType === 'custom' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}
            >
              Custom Search
            </button>
            <button 
              onClick={() => { setSelectedType('review'); setInputValue(''); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-md transition-colors ${selectedType === 'review' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}
            >
              Review Page
            </button>
          </div>

          <div className="mb-6">
            <label className="text-xs font-semibold text-gray-500 mb-1 block">
              {selectedType === 'category' ? 'Select Artisan Category' : selectedType === 'review' ? 'Enter Artisan ID' : 'Enter Search Query'}
            </label>
            
            {selectedType === 'category' ? (
              <select 
                value={inputValue} 
                onChange={(e) => setInputValue(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A00]"
              >
                {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            ) : (
              <input 
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={selectedType === 'review' ? 'e.g. artisan-uuid-123' : 'e.g. Mobile mechanic in Uyo'}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7A00]"
              />
            )}
          </div>

          <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 mb-6">
            <p className="text-xs font-semibold text-orange-800 uppercase tracking-wider mb-1 flex items-center gap-1">
              <LinkIcon size={12} /> Target URL
            </p>
            <p className="text-sm font-mono text-orange-900 break-all">{currentUrl}</p>
          </div>

          <button 
            onClick={downloadQR}
            disabled={!inputValue}
            className="w-full bg-[#1e293b] text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:bg-gray-800 transition-colors disabled:opacity-50"
          >
            <Download size={18} /> Download Sticker (PNG)
          </button>
        </div>

        <div className="flex-[0.8] flex flex-col items-center justify-center bg-gray-100 rounded-2xl border-2 border-dashed border-gray-300 p-8 min-h-[400px]">
          <div ref={stickerRef} className="bg-white p-8 rounded-3xl shadow-xl flex flex-col items-center max-w-[300px] w-full relative overflow-hidden">
            
            {/* Keke Sticker Design preview */}
            <div className="absolute top-0 left-0 right-0 bg-[#FF7A00] text-white text-center py-2 text-xs font-black uppercase tracking-wider">
              Scan to Hire
            </div>
            
            <div className="mt-8 mb-6 bg-white p-2 border border-gray-100 rounded-2xl shadow-sm">
              <QRCodeSVG 
                value={currentUrl} 
                size={200} 
                level="H" 
                includeMargin={true}
                imageSettings={{
                  src: "/nno-utom-logo.png",
                  height: 48,
                  width: 48,
                  excavate: true,
                }}
              />
            </div>
            
            <h3 className="font-black text-gray-900 text-lg text-center leading-tight mb-1">
              Need a <br/><span className="text-[#FF7A00]">{inputValue || 'Professional'}</span>?
            </h3>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-3">nnoutom.online</p>
          </div>
          <p className="text-xs text-gray-400 font-semibold mt-6 text-center">
            This preview represents exactly what will be downloaded.<br/>It saves as a high-resolution PNG ready for print.
          </p>
        </div>

      </div>
    </div>
  );
}
