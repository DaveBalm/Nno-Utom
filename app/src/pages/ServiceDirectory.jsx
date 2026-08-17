import React, { useState, useEffect } from 'react';
import ChatCanvas from '../components/UtomBot/ChatCanvas';
import QuickActionsTray from '../components/UtomBot/QuickActionsTray';
import LeadCaptureSheet from '../components/UtomBot/LeadCaptureSheet';
import { AnchorAdSlot } from '../components/UtomBot/AdSlots';
import rawDataset from '../data/dataset.json';
import { agenticFilter } from '../utils/agentEngine';

export default function ServiceDirectory() {
  const [messages, setMessages] = useState([
    { id: 1, type: 'bot', text: 'Ufan Mmi, what do you need sorted today?' }
  ]);
  const [isSourcing, setIsSourcing] = useState(false);
  const [selectedArtisan, setSelectedArtisan] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  
  // Agentic Boot: Request Location on Mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
          setUserLocation(loc);
          // Agentic Contextual Update
          setMessages([
            { id: 1, type: 'bot', text: "Ufan Mmi, I've got your location in Akwa Ibom. What do you need sorted right now?" }
          ]);
          
          // Request Firebase Push Notification Token
          if ('Notification' in window) {
            import('../firebase').then(({ requestForToken }) => {
              requestForToken();
            }).catch(err => console.error("Firebase load error", err));
          }
        },
        (error) => {
          console.warn("Location access denied or failed", error);
        }
      );
    }
  }, []);

  const handleUserSearch = async (query) => {
    // Add user message
    const newMsgId = Date.now();
    setMessages(prev => [...prev, { id: newMsgId, type: 'user', text: query }]);
    
    // Trigger sourcing animation
    setIsSourcing(true);
    
    try {
      // 1. Send natural language to Gemini Agent
      const { processUserQueryWithGemini } = await import('../utils/geminiEngine');
      const aiResponse = await processUserQueryWithGemini(query);
      
      // 2. Filter dataset using the Gemini-extracted category
      const results = agenticFilter(rawDataset, aiResponse.extractedCategory || query, userLocation);
      
      const responseMsgId = Date.now() + 1;
      
      setIsSourcing(false);
      
      if(results.length > 0) {
        // First send the conversational empathetic reply
        setMessages(prev => [...prev, { id: responseMsgId, type: 'bot', text: aiResponse.botReply }]);
        
        // Then append the cards below it
        setTimeout(() => {
          setMessages(prev => [...prev, { id: responseMsgId + 1, type: 'bot_results', results }]);
        }, 400);
      } else {
        setMessages(prev => [...prev, { id: responseMsgId, type: 'bot', text: aiResponse.botReply + `\n\nUnfortunately, I couldn't find any exact matches for "${aiResponse.extractedCategory || query}" right now.` }]);
      }
    } catch (error) {
      console.error(error);
      setIsSourcing(false);
      setMessages(prev => [...prev, { id: Date.now(), type: 'bot', text: 'I hit a snag trying to process that. Could you try phrasing it differently?' }]);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50 text-gray-900 overflow-hidden relative font-sans pb-14">
      {/* Header */}
      <header className="bg-white shadow-sm px-6 py-4 flex items-center justify-between z-10 relative">
        <div className="flex items-center gap-2">
          {/* Logo */}
          <img src="/logo.png" alt="Nno Utom Logo" className="w-10 h-10 object-cover rounded-full shadow-sm border border-gray-100" onError={(e) => { e.target.style.display = 'none' }} />
          <h1 className="text-xl font-bold text-utom-slate tracking-tight ml-1">
            Nno <span className="text-utom-orange">Utom</span>
          </h1>
        </div>
        <div className="text-sm font-medium text-gray-500">
          {userLocation ? '📍 Location Active' : 'Akwa Ibom'}
        </div>
      </header>

      {/* Main Chat Area */}
      <ChatCanvas messages={messages} isSourcing={isSourcing} onHire={(artisan) => setSelectedArtisan(artisan)} />

      {/* Bottom Input Area */}
      <div className="bg-white border-t border-gray-200 px-4 py-3 flex flex-col gap-2 z-10">
        <QuickActionsTray onActionSelect={handleUserSearch} />
        
        <form 
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const val = e.target.elements.query.value.trim();
            if(val) {
              handleUserSearch(val);
              e.target.reset();
            }
          }}
        >
          <input 
            name="query"
            type="text" 
            placeholder="Type your request here..." 
            className="flex-1 bg-gray-100 border-transparent focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-full px-5 py-3 outline-none transition-all shadow-inner text-sm"
            autoComplete="off"
          />
          <button 
            type="submit" 
            className="bg-utom-orange hover:bg-orange-600 text-white rounded-full p-3 flex items-center justify-center transition-colors shadow-md"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
          </button>
        </form>
      </div>

      {/* Lead Capture Sheet Modal (with Vignette Interstitial inside) */}
      {selectedArtisan && (
        <LeadCaptureSheet artisan={selectedArtisan} onClose={() => setSelectedArtisan(null)} />
      )}

      {/* Persistent Anchor Ad */}
      <AnchorAdSlot />
    </div>
  );
}
