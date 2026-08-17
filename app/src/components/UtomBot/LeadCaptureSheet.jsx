import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MessageCircle, Phone } from 'lucide-react';

export default function LeadCaptureSheet({ artisan, onClose }) {
  const [step, setStep] = useState(1); // 1: Method Selection, 2: WhatsApp Number
  const [phoneNumber, setPhoneNumber] = useState('');

  // Format phone number for Direct Call and WhatsApp
  const phoneStr = artisan.phoneUnformatted || artisan.phone || '+2340000000000';
  const cleanPhone = phoneStr.replace(/\s+/g, '');
  
  const handleCall = () => {
    window.location.href = `tel:${cleanPhone}`;
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (phoneNumber.trim().length > 8) {
      const message = `Hi ${artisan.name || artisan.title}, I found you on Nno Utom and I'd like to hire you!`;
      const whatsappUrl = `https://wa.me/${cleanPhone.replace('+', '')}?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, '_blank');
      onClose();
    }
  };

  // Shared Ad Component Logic
  const getAutoRepAd = () => {
    const ads = [
      { title: "AutoRep AI Sales", desc: "It replies to every Facebook comment in under 5 seconds." },
      { title: "Get Your First Reply in 10 Min", desc: "Setup is faster than you think. No coding required." },
      { title: "Turn comments into money", desc: "9× higher conversion with instant WhatsApp response." }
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
                  <div className="w-full bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6 flex items-center justify-between shadow-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 bg-blue-200 text-blue-700 text-[8px] font-bold px-1.5 py-0.5 rounded-bl-lg uppercase tracking-wider">
                      Sponsored
                    </div>
                    <div className="pr-4 mt-1">
                      <h4 className="text-sm font-bold text-blue-900 leading-tight">{getAutoRepAd().title}</h4>
                      <p className="text-[11px] text-blue-700 mt-1 leading-snug">{getAutoRepAd().desc}</p>
                    </div>
                    <a 
                      href="https://autorep.biz/?ref=AR-6058D635" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-lg shrink-0 shadow-sm transition-colors"
                    >
                      Learn More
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
                    href="https://autorep.biz/?ref=AR-6058D635"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-lg p-3 mb-6 relative overflow-hidden hover:shadow-md transition-shadow"
                  >
                    <div className="absolute top-0 right-0 bg-blue-200 text-blue-700 text-[8px] font-bold px-1.5 py-0.5 rounded-bl-lg uppercase tracking-wider">
                      Ad
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="bg-white p-1 rounded shadow-sm flex items-center justify-center shrink-0 w-8 h-8 overflow-hidden">
                        <img src="/autorep-logo.png" alt="AutoRep Logo" className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-blue-900">Automate your own Facebook Leads</h4>
                        <p className="text-[10px] text-blue-700 font-medium">Click here to try AutoRep Free</p>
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
                      className="w-full bg-gray-900 hover:bg-black text-white font-bold py-4 rounded-xl shadow-lg shadow-gray-900/20 mt-2 transition-transform active:scale-[0.98]"
                    >
                      Connect via WhatsApp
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
