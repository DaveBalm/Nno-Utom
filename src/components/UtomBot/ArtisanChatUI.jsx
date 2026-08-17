import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MessageCircle, Info, Clock, HelpCircle, CheckCircle2, Sparkles } from 'lucide-react';

export default function ArtisanChatUI({ artisan, onClose }) {
  const [activeSection, setActiveSection] = useState('welcome'); // welcome, services, hours, faqs
  const [selectedFaq, setSelectedFaq] = useState(null);

  const { ragData } = artisan;
  if (!ragData) return null;

  // Format WhatsApp Link for handoff
  const phoneStr = artisan.phoneUnformatted || artisan.phone || '+2340000000000';
  const cleanPhone = phoneStr.replace(/\s+/g, '');
  const message = `Hi ${artisan.title}, I am ready to book a service/inspection. I saw your profile on Nno Utom.`;
  const whatsappLink = `https://wa.me/${cleanPhone.replace('+', '')}?text=${encodeURIComponent(message)}`;

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm" onClick={onClose}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#F9F9F9] w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        {/* Header matching Acemint Brand Colors (or dynamic) */}
        <div className="bg-[#00A859] px-4 py-4 flex items-center justify-between shadow-md relative z-10 text-white">
          <div className="flex items-center gap-3">
            {artisan.imageUrl ? (
              <img src={artisan.imageUrl} alt="logo" className="w-10 h-10 rounded-full bg-white object-contain border-2 border-white/50" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-white text-[#00A859] flex items-center justify-center font-bold text-lg">
                {artisan.title?.charAt(0)}
              </div>
            )}
            <div>
              <h3 className="font-bold text-lg leading-tight">{artisan.title}</h3>
              <p className="text-xs text-white/90 flex items-center gap-1 font-medium mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-300 animate-pulse" /> AI Assistant
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-black/10 rounded-full transition-colors text-white">
            <X size={20} />
          </button>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 flex flex-col">
          
          {/* Welcome Message */}
          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex gap-2">
            <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm p-3 shadow-sm text-sm text-[#333333] max-w-[90%]">
              <p>Hi! I am the {artisan.title} AI assistant. <Sparkles size={14} className="inline text-yellow-500 mb-0.5" /></p>
              <p className="mt-1 text-gray-600">I can help you learn more about our services or schedule a booking instantly.</p>
              <p className="mt-2 font-semibold">What would you like to know?</p>
            </div>
          </motion.div>

          {/* Interactive Chips */}
          <div className="flex flex-wrap gap-2 mt-2">
            <button onClick={() => setActiveSection('services')} className={`px-3 py-1.5 text-xs font-bold rounded-full border transition-colors ${activeSection === 'services' ? 'bg-[#00A859] text-white border-[#00A859]' : 'bg-white text-gray-700 border-gray-200 hover:border-[#00A859]'}`}>
              <Info size={12} className="inline mr-1" /> Our Services
            </button>
            <button onClick={() => setActiveSection('hours')} className={`px-3 py-1.5 text-xs font-bold rounded-full border transition-colors ${activeSection === 'hours' ? 'bg-[#00A859] text-white border-[#00A859]' : 'bg-white text-gray-700 border-gray-200 hover:border-[#00A859]'}`}>
              <Clock size={12} className="inline mr-1" /> Working Hours
            </button>
            <button onClick={() => setActiveSection('faqs')} className={`px-3 py-1.5 text-xs font-bold rounded-full border transition-colors ${activeSection === 'faqs' ? 'bg-[#00A859] text-white border-[#00A859]' : 'bg-white text-gray-700 border-gray-200 hover:border-[#00A859]'}`}>
              <HelpCircle size={12} className="inline mr-1" /> FAQs
            </button>
          </div>

          {/* Dynamic Content Area based on selection */}
          <AnimatePresence mode="wait">
            {activeSection === 'services' && (
              <motion.div key="services" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex gap-2 mt-2">
                 <div className="bg-[#E8F5E9] border border-green-100 rounded-2xl rounded-tl-sm p-3 shadow-sm text-sm text-[#333333] max-w-[90%]">
                   <p className="font-bold mb-2">Here are our core services:</p>
                   <ul className="space-y-1.5">
                     {ragData.coreServices?.map((srv, i) => (
                       <li key={i} className="flex items-start gap-1.5 text-sm">
                         <CheckCircle2 size={14} className="text-[#00A859] mt-0.5 shrink-0" />
                         <span className="leading-tight">{srv}</span>
                       </li>
                     ))}
                   </ul>
                 </div>
              </motion.div>
            )}

            {activeSection === 'hours' && (
              <motion.div key="hours" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex gap-2 mt-2">
                 <div className="bg-[#E8F5E9] border border-green-100 rounded-2xl rounded-tl-sm p-3 shadow-sm text-sm text-[#333333] max-w-[90%]">
                   <p className="font-bold flex items-center gap-1.5 mb-1"><Clock size={14} className="text-[#00A859]"/> Operating Hours:</p>
                   <p>{ragData.businessHours}</p>
                 </div>
              </motion.div>
            )}

            {activeSection === 'faqs' && (
              <motion.div key="faqs" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex gap-2 mt-2">
                 <div className="bg-[#E8F5E9] border border-green-100 rounded-2xl rounded-tl-sm p-3 shadow-sm text-sm text-[#333333] max-w-[90%]">
                   <p className="font-bold mb-2">Frequently Asked Questions:</p>
                   <div className="space-y-3 mt-2">
                     {ragData.faqs?.map((faq, i) => (
                       <div key={i}>
                         <button 
                           onClick={() => setSelectedFaq(selectedFaq === i ? null : i)}
                           className="text-left w-full text-[13px] font-bold text-[#00A859] hover:underline"
                         >
                           {faq.q}
                         </button>
                         {selectedFaq === i && (
                           <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="text-[13px] text-gray-700 mt-1 pl-2 border-l-2 border-[#00A859]/30 leading-snug overflow-hidden">
                             {faq.a}
                           </motion.p>
                         )}
                       </div>
                     ))}
                   </div>
                 </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <div className="mt-auto pt-4" />
        </div>

        {/* Action Handoff Area */}
        <div className="bg-white p-4 border-t border-gray-100 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
           <p className="text-xs text-center text-gray-500 mb-3 font-medium">Ready to schedule or need a custom quote?</p>
           <a 
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-[#00A859] hover:bg-green-700 text-white font-bold py-3 px-4 rounded-xl shadow-md flex items-center justify-center gap-2 transition-all active:scale-95"
           >
             <MessageCircle size={18} />
             Book on WhatsApp
           </a>
        </div>
      </motion.div>
    </div>
  );
}
