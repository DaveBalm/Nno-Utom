import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MessageCircle, Phone, Loader2, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const CUSTOM_ADS = [
  '/custom-ads/IMG-20260321-WA0011.jpg',
  '/custom-ads/898034577_1784565786583416.jpg',
  '/custom-ads/Flyer 1.png'
];

export default function LeadCaptureSheet({ artisan, onClose }) {
  const [step, setStep] = useState(1); // 1: Method Selection, 2: WhatsApp Number
  const [phoneNumber, setPhoneNumber] = useState('');
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentAdIndex((prev) => (prev + 1) % CUSTOM_ADS.length);
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // Format phone number for Direct Call and WhatsApp
  const phoneStr = artisan.phoneUnformatted || artisan.phone || '+2340000000000';
  const cleanPhone = phoneStr.replace(/\s+/g, '');
  
  const handleCall = async () => {
    // Log call lead to Supabase before dialling
    try {
      await supabase.from('leads').insert([{
        user_phone: null,
        artisan_id: artisan.placeId || artisan.id || null,
        artisan_name: artisan.title || artisan.name,
        category: artisan.categoryName || 'Unknown',
        contact_method: 'call'
      }]);
    } catch (err) {
      console.error('Failed to log call lead', err);
    }
    window.location.href = `tel:${cleanPhone}`;
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = phoneNumber.trim();
    if (trimmed.length > 8) {
      setIsSubmitting(true);

      // Build full international number
      const fullPhone = trimmed.startsWith('+') ? trimmed : `+234${trimmed.replace(/^0/, '')}`;

      // 1. Persist WhatsApp lead to Supabase
      try {
        const { error } = await supabase.from('leads').insert([{
          user_phone: fullPhone,
          artisan_id: artisan.placeId || artisan.id || null,
          artisan_name: artisan.title || artisan.name,
          category: artisan.categoryName || 'Unknown',
          contact_method: 'whatsapp'
        }]);
        if (error) console.error('Supabase lead error:', error);
      } catch (err) {
        console.error('Failed to log WhatsApp lead', err);
      }

      setIsSubmitting(false);
      setShowSuccess(true);

      // 2. Brief success flash then open WhatsApp
      setTimeout(() => {
        const message = `Hi ${artisan.title || artisan.name}, I discovered your business on Nno Utom (a local business discovery app) and I'd like to use your services.`;
        const whatsappUrl = `https://wa.me/${cleanPhone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
        onClose();
      }, 800);
    }
  };

  // Shared Ad Component Logic
  const getCustomAd = () => {
    const ads = [
      { title: "Exclusive Product Deals", desc: "View our latest catalog and shop directly on WhatsApp." },
      { title: "Special Offers Inside", desc: "Don't miss out on our limited-time discounts." },
      { title: "Shop Our Collection", desc: "Browse high-quality products available right now." }
    ];
    // Stable random pick based on artisan name to prevent flash
    return ads[((artisan.name || artisan.title) || 'a').length % ads.length];
  };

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
          className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        >
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-500 transition-colors z-10"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="p-6 pb-10 sm:pb-6 relative overflow-hidden min-h-[360px]">
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div 
                  key="step1"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="flex flex-col h-full"
                >
                  <div className="mb-6 mt-2 text-center">
                    <h2 className="text-2xl font-black text-gray-900 mb-1">Reach Out</h2>
                    <p className="text-gray-500 text-sm">
                      How would you like to contact <span className="font-bold text-gray-900">{artisan.title || artisan.name}</span>?
                    </p>
                  </div>

                  {/* Ad 1: Pre-Input Ad */}
                  <div className="w-full bg-orange-50 border border-orange-100 rounded-xl p-4 mb-6 flex items-center justify-between shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 bg-orange-200 text-orange-700 text-[8px] font-bold px-1.5 py-0.5 rounded-bl-lg uppercase tracking-wider">
                      Sponsored
                    </div>
                    <div className="pr-4 mt-1">
                      <h4 className="text-sm font-bold text-orange-900 leading-tight">{getCustomAd().title}</h4>
                      <p className="text-[11px] text-orange-700 mt-1 leading-snug">{getCustomAd().desc}</p>
                    </div>
                    <a 
                      href="https://wa.me/p/5980774082031170/2348135417227" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold px-3 py-2 rounded-lg shrink-0 shadow-sm transition-colors"
                    >
                      Shop Now
                    </a>
                  </div>

                  {/* Contact Options */}
                  <div className="flex flex-col gap-3 mt-auto">
                    <button 
                      onClick={() => setStep(2)}
                      className="w-full bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold py-4 rounded-xl shadow-lg shadow-[#25D366]/20 transition-transform active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-5 h-5" />
                      Chat on WhatsApp
                    </button>
                    
                    <button 
                      onClick={handleCall}
                      className="w-full bg-gray-100 hover:bg-gray-200 text-gray-900 font-bold py-4 rounded-xl transition-transform active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <Phone className="w-5 h-5" />
                      Call Directly
                    </button>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div 
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="flex flex-col h-full"
                >
                  <div className="mb-6 mt-2 text-center">
                    <h2 className="text-2xl font-black text-gray-900 mb-1">Almost there!</h2>
                    <p className="text-gray-500 text-sm">
                      Enter your WhatsApp number to securely connect with <span className="font-bold text-gray-900">{artisan.title || artisan.name}</span>.
                    </p>
                  </div>

                  {/* Ad 2: In-Input Ad */}
                  <a 
                    href="https://wa.me/p/5980774082031170/2348135417227"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-100 rounded-lg p-3 mb-6 relative overflow-hidden hover:shadow-md transition-shadow"
                  >
                    <div className="absolute top-0 right-0 bg-orange-200 text-orange-700 text-[8px] font-bold px-1.5 py-0.5 rounded-bl-lg uppercase tracking-wider">
                      Ad
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="bg-white p-1 rounded shadow-sm flex items-center justify-center shrink-0 w-8 h-8 overflow-hidden relative">
                        <AnimatePresence mode="wait">
                          <motion.img 
                            key={currentAdIndex}
                            src={CUSTOM_ADS[currentAdIndex]} 
                            alt="Catalog Ad" 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.8 }}
                            className="absolute inset-0 w-full h-full object-cover" 
                          />
                        </AnimatePresence>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-orange-900">Check out our Catalog</h4>
                        <p className="text-[10px] text-orange-700 font-medium">Click here to shop exclusive deals</p>
                      </div>
                    </div>
                  </a>

                  <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-auto">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1.5 ml-1">Your WhatsApp Number</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">+234</span>
                        <input 
                          type="tel" 
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="801 234 5678"
                          className="w-full pl-14 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:ring-1 focus:ring-gray-900 outline-none transition-all font-medium"
                          required
                          autoFocus
                        />
                      </div>
                    </div>
                    
                    <button 
                      type="submit"
                      disabled={isSubmitting || showSuccess}
                      className="w-full bg-gray-900 hover:bg-black text-white font-bold py-4 rounded-xl shadow-lg shadow-gray-900/20 mt-2 transition-transform active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      {showSuccess ? (
                        <><CheckCircle2 className="w-5 h-5 text-green-400" /> Connected!</>
                      ) : isSubmitting ? (
                        <><Loader2 className="w-5 h-5 animate-spin" /> Saving…</>
                      ) : (
                        'Connect via WhatsApp'
                      )}
                    </button>
                    
                    <button 
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-center text-xs text-gray-500 font-medium mt-2 hover:text-gray-900 underline underline-offset-2"
                    >
                      &larr; Go back
                    </button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
