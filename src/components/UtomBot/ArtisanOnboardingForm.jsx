import React, { useState } from 'react';
import { submitArtisanLead } from '../../lib/supabase';
import { CheckCircle2, UserPlus, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ArtisanOnboardingForm({ onSuccess }) {
  const [formData, setFormData] = useState({
    business_name: '',
    category: '',
    phone: '',
    address: ''
  });
  
  const [status, setStatus] = useState('idle'); // 'idle' | 'submitting' | 'success' | 'error'

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.business_name || !formData.category || !formData.phone) return;
    
    setStatus('submitting');
    
    const { success } = await submitArtisanLead({
      ...formData,
      source: 'chat_onboarding'
    });
    
    if (success) {
      setStatus('success');
      if (onSuccess) onSuccess(formData);
    } else {
      setStatus('error');
    }
  };

  if (status === 'success') {
    return (
      <div className="flex w-full justify-start max-w-[78%] md:max-w-[85%]">
        <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm px-4 py-4 text-sm text-gray-700 shadow-sm shadow-black/5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-emerald-600 font-bold">
            <CheckCircle2 size={18} />
            Registration Received!
          </div>
          <p>
            Thank you, <b>{formData.business_name}</b>. We have received your registration as a <b>{formData.category}</b>. Our team will verify your details and add you to the Nno Utom directory shortly!
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full justify-start max-w-[90%] md:max-w-[85%]">
      <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm px-4 py-4 text-sm text-gray-700 shadow-sm shadow-black/5 flex flex-col gap-3 w-full">
        <div className="flex items-center gap-2 text-[#FF7A00] font-bold pb-2 border-b border-gray-100">
          <UserPlus size={18} />
          Join Nno Utom as an Artisan
        </div>
        
        {status === 'error' && (
          <div className="bg-red-50 text-red-600 p-2 text-xs rounded-md flex items-center gap-1">
            <XCircle size={14} /> Failed to submit. Please try again.
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 mt-1">
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Business/Artisan Name *</label>
            <input 
              required
              name="business_name"
              value={formData.business_name}
              onChange={handleChange}
              disabled={status === 'submitting'}
              className="w-full bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#FF7A00]"
              placeholder="e.g. John's Plumbing"
            />
          </div>
          
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Category/Service *</label>
            <input 
              required
              name="category"
              value={formData.category}
              onChange={handleChange}
              disabled={status === 'submitting'}
              className="w-full bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#FF7A00]"
              placeholder="e.g. Plumber, Carpenter, Cleaner"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Phone Number (WhatsApp) *</label>
            <input 
              required
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleChange}
              disabled={status === 'submitting'}
              className="w-full bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#FF7A00]"
              placeholder="e.g. 08012345678"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Business Address (Optional)</label>
            <input 
              name="address"
              value={formData.address}
              onChange={handleChange}
              disabled={status === 'submitting'}
              className="w-full bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#FF7A00]"
              placeholder="e.g. 15 Ikot Ekpene Rd, Uyo"
            />
          </div>

          <motion.button
            whileTap={{ scale: 0.98 }}
            disabled={status === 'submitting'}
            className="mt-2 bg-gray-900 text-white w-full py-2.5 rounded-md font-semibold disabled:opacity-50 flex justify-center items-center gap-2"
            type="submit"
          >
            {status === 'submitting' ? (
              <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              'Submit Registration'
            )}
          </motion.button>
        </form>
      </div>
    </div>
  );
}
