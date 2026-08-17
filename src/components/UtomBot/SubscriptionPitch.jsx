import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Bot, Check, Zap, Shield, ArrowRight, XCircle, CheckCircle2, MessageCircle, ShoppingCart, CreditCard, Truck, Star } from 'lucide-react';

const PACKAGES = [
  {
    id: 'starter',
    name: 'Starter: Digital Storefront',
    duration: 'Monthly',
    price: '₦5,000',
    pitch: "Test drive your 24/7 AI catalog and start capturing orders automatically.",
    features: [
      '24/7 WhatsApp AI Assistant', 
      'Automated Catalog Browsing', 
      'Direct Checkout Links',
      'Standard 1.5% Platform Fee'
    ],
    icon: <Bot className="text-gray-500" size={20} />
  },
  {
    id: 'growth',
    name: 'Growth: Autonomous Sales Rep',
    duration: '3 Months',
    price: '₦12,500',
    original: '₦15,000',
    savings: 'Save ₦2,500',
    pitch: 'Hire an AI agent that adopts your brand tone and splits payments instantly.',
    features: [
      'Everything in Starter', 
      'Multi-Tenant RAG (Custom Brand Tone)', 
      'Automated Split Payments (Flutterwave)',
      'Zero-Friction Checkout Flow'
    ],
    icon: <Zap className="text-[#FF7A00]" size={20} />,
    recommended: true
  },
  {
    id: 'pro',
    name: 'Pro: Revenue Engine',
    duration: 'Monthly',
    price: '₦45,000',
    pitch: 'The ultimate autonomous engine: we chase your abandoned carts so you don\'t have to.',
    features: [
      'Everything in Growth', 
      'Revenue Recovery CRON (Abandoned Carts)', 
      'Autonomous Lead Follow-up',
      'Priority Dispatch Rider Routing'
    ],
    icon: <Shield className="text-amber-500" size={20} />
  }
];

export default function SubscriptionPitch() {
  const [selectedPkg, setSelectedPkg] = useState('growth');
  const [businessName, setBusinessName] = useState('');

  const handleSubscribe = () => {
    if (!businessName.trim()) {
      alert('Please enter your business name first.');
      return;
    }
    const pkg = PACKAGES.find(p => p.id === selectedPkg);
    const message = `Hello NWA, I am ready to subscribe my business ${businessName.trim()} to the ${pkg.name} plan.`;
    const url = `https://wa.me/2349065317021?text=${encodeURIComponent(message)}`;
    window.location.href = url;
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex justify-start w-full my-2"
    >
      <div className="flex w-full flex-row items-end gap-2">
        {/* BOT AVATAR */}
        <img
          src="/nno-utom-logo.png"
          alt="Utom Agent"
          className="w-8 h-8 rounded-full object-cover shrink-0 mb-1 shadow-sm border border-orange-100"
        />

        {/* PITCH CARD (Treated as the bubble tail) */}
        <div className="bg-white rounded-2xl border border-orange-100 shadow-xl overflow-hidden max-w-[85%] sm:max-w-md w-full flex flex-col text-gray-800 rounded-bl-none">
          
          {/* HEADER HERO */}
          <div className="bg-gradient-to-br from-[#FF7A00] to-orange-600 p-6 text-white relative overflow-hidden">
            <div className="absolute -top-4 -right-4 p-4 opacity-10">
              <Bot size={120} />
            </div>
            <h3 className="font-black text-2xl mb-3 relative z-10 leading-tight">
              🚀 Turn Your WhatsApp into a 24/7 Sales Machine
            </h3>
            <p className="text-sm font-medium text-orange-50 relative z-10 leading-relaxed">
              Meet NWA (Nnoutom WhatsApp Agent) – The autonomous AI digital employee that qualifies your leads, compiles shopping carts, and collects payments while you sleep.
            </p>
          </div>

          {/* BODY CONTENT */}
          <div className="p-5 flex flex-col gap-6 bg-gray-50/50">
            
            {/* THE PROBLEM */}
            <div className="space-y-3">
              <h4 className="flex items-center gap-2 font-bold text-red-600 text-lg">
                <XCircle size={20} /> The Problem: Losing Sales to "Late Replies"
              </h4>
              <p className="text-sm text-gray-600 leading-relaxed">
                If you run Facebook or Instagram ads, you know the drill: A hot lead messages you: <em>"How much is this?"</em> or <em>"Do you deliver to Lekki?"</em><br/><br/>
                You are busy, driving, or sleeping. You reply 3 hours later. The customer has already bought from your competitor. You are doing the job of a marketer, a customer service rep, an accountant, and a dispatch coordinator. It’s exhausting, and it’s costing you money.
              </p>
            </div>

            {/* THE SOLUTION */}
            <div className="space-y-3 bg-orange-50 border border-orange-100 p-4 rounded-xl">
              <h4 className="flex items-center gap-2 font-bold text-green-600 text-lg">
                <CheckCircle2 size={20} /> The Solution: Hire an AI Employee
              </h4>
              <p className="text-sm text-gray-700 leading-relaxed">
                Powered by Google's frontier Gemini AI, NWA is not a "dumb chatbot" that just sends auto-replies. It is a highly intelligent, fully autonomous digital store clerk built specifically for African businesses.
              </p>
              
              <ul className="text-sm text-gray-700 space-y-3 mt-3">
                <li className="flex items-start gap-2">
                  <MessageCircle size={16} className="text-[#FF7A00] mt-0.5 shrink-0" />
                  <span><strong>Human-Like Conversations:</strong> Chats naturally, answers FAQs, and qualifies leads instantly (understands local Nigerian context!).</span>
                </li>
                <li className="flex items-start gap-2">
                  <ShoppingCart size={16} className="text-[#FF7A00] mt-0.5 shrink-0" />
                  <span><strong>Smart Cart Compilation:</strong> Helps customers browse your catalog and adds items to their cart autonomously.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CreditCard size={16} className="text-[#FF7A00] mt-0.5 shrink-0" />
                  <span><strong>Automated Payments:</strong> No more "Send account details." Instantly generates a secure Paystack/Flutterwave link.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Truck size={16} className="text-[#FF7A00] mt-0.5 shrink-0" />
                  <span><strong>Instant Dispatch:</strong> Automatically sends an order ticket to your dispatch rider once paid.</span>
                </li>
              </ul>
            </div>

            {/* TESTIMONIAL */}
            <div className="bg-gray-900 text-gray-100 p-4 rounded-xl relative">
              <Star className="text-yellow-400 absolute top-4 right-4" size={20} fill="currentColor" />
              <p className="text-sm italic leading-relaxed pr-6">
                "Before NWA, I lost half my ad leads because I couldn't reply fast enough. Now, I wake up to Paystack receipts and my dispatch rider already has the delivery tickets. It's magic."
              </p>
              <p className="text-xs font-bold text-gray-400 mt-2">— Uyo FitTea Vendor</p>
            </div>

            {/* PRICING */}
            <div className="space-y-3">
              <h4 className="font-black text-lg text-gray-900 text-center mb-1">💰 Pricing Packages</h4>
              <p className="text-xs text-center text-gray-500 mb-3">Hire Your AI Rep for Less Than a Cup of Coffee.</p>
              
              {PACKAGES.map(pkg => (
                <label 
                  key={pkg.id}
                  className={`relative flex flex-col p-4 rounded-xl border-2 cursor-pointer transition-all ${selectedPkg === pkg.id ? 'border-[#FF7A00] bg-orange-50' : 'border-gray-200 bg-white hover:border-orange-200'}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <input 
                        type="radio" 
                        name="package" 
                        value={pkg.id} 
                        checked={selectedPkg === pkg.id} 
                        onChange={() => setSelectedPkg(pkg.id)}
                        className="hidden"
                      />
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${selectedPkg === pkg.id ? 'border-[#FF7A00] bg-[#FF7A00]' : 'border-gray-300 bg-white'}`}>
                        {selectedPkg === pkg.id && <Check size={10} className="text-white" />}
                      </div>
                      <span className="font-bold text-gray-900">{pkg.name} <span className="text-gray-500 font-normal text-xs">({pkg.duration})</span></span>
                    </div>
                    {pkg.recommended && (
                      <span className="text-[10px] font-black bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full uppercase tracking-wide">RECOMMENDED</span>
                    )}
                  </div>
                  
                  <div className="pl-6">
                    <div className="flex items-baseline gap-1.5 mb-1">
                      <span className="font-black text-xl text-gray-900">{pkg.price}</span>
                      {pkg.original && <span className="text-xs text-gray-400 line-through">{pkg.original}</span>}
                      {pkg.savings && <span className="text-[10px] font-bold text-green-600 bg-green-100 px-1.5 py-0.5 rounded">{pkg.savings}</span>}
                    </div>
                    <p className="text-xs text-gray-600 leading-snug mb-2">{pkg.pitch}</p>
                    <ul className="text-[11px] font-medium text-gray-500 space-y-1">
                      {pkg.features.map((feat, i) => (
                        <li key={i} className="flex items-center gap-1"><Check size={12} className="text-green-500"/> {feat}</li>
                      ))}
                    </ul>
                  </div>
                </label>
              ))}
            </div>

            {/* CTA FORM */}
            <div className="mt-2 flex flex-col gap-1.5 bg-white p-4 rounded-xl border border-gray-200">
              <label className="text-xs font-bold text-gray-700 ml-1">Business Name</label>
              <input 
                type="text" 
                placeholder="e.g. Uyo Woodworks" 
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-[#FF7A00] focus:border-[#FF7A00] outline-none transition-all"
              />
              <button 
                onClick={handleSubscribe}
                disabled={!businessName.trim()}
                className="mt-3 w-full bg-[#FF7A00] hover:bg-orange-600 text-white font-black py-4 rounded-xl transition-all shadow-lg shadow-orange-500/30 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group uppercase tracking-wide text-sm"
              >
                🤖 HIRE MY AI WHATSAPP REP NOW
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

          </div>
        </div>
      </div>
    </motion.div>
  );
}
