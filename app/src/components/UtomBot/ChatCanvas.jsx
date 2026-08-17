import React, { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import ArtisanList from './ArtisanList';
import SourcingLoader from './SourcingLoader';

export default function ChatCanvas({ messages, isSourcing, onHire }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSourcing]);

  return (
    <div 
      className="flex-1 overflow-y-auto px-4 py-6 flex flex-col gap-6 bg-[#f0f2f5]"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='2' cy='2' r='2' fill='%23000000' fill-opacity='0.05'/%3E%3C/svg%3E")`
      }}
    >
      {messages.map((msg) => {
        if (msg.type === 'bot' || msg.type === 'user') {
          return <MessageBubble key={msg.id} type={msg.type} text={msg.text} />;
        }
        if (msg.type === 'bot_results') {
          return <ArtisanList key={msg.id} results={msg.results} onHire={onHire} />;
        }
        return null;
      })}
      
      {isSourcing && <SourcingLoader />}
      
      <div ref={bottomRef} />
    </div>
  );
}
