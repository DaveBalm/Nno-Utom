import React, { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import StreamingBubble from './StreamingBubble';
import ArtisanList from './ArtisanList';
import SourcingLoader from './SourcingLoader';
import ArtisanOnboardingForm from './ArtisanOnboardingForm';
import SubscriptionPitch from './SubscriptionPitch';
import { AnimatePresence } from 'framer-motion';

/**
 * ChatCanvas — fluid ChatGPT-style message feed.
 * DEVSTATE 2026-07-17:
 *   - scrollbar-hide on the container
 *   - smooth scroll on new messages
 *   - supports bot_streaming message type (typewriter)
 */
export default function ChatCanvas({ messages, isSourcing, isOffline, streamTextRef, onHire, onLoadMore, onOnboardSuccess }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    // Only auto-scroll when the sourcing loader appears, 
    // so we don't aggressively yank the user past long lists of results!
    if (isSourcing && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isSourcing]);

  return (
    <div
      className="flex-1 overflow-y-auto scrollbar-hide px-4 py-5 flex flex-col gap-3"
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='2' cy='2' r='1.5' fill='%23000000' fill-opacity='0.03'/%3E%3C/svg%3E")`,
        backgroundColor: '#f0ebe3',
        overscrollBehavior: 'contain',
      }}
    >
      {messages.map((msg) => {
        if (msg.type === 'user') {
          return <MessageBubble key={msg.id} type="user" text={msg.text} />;
        }
        if (msg.type === 'bot') {
          return <MessageBubble key={msg.id} type="bot" text={msg.text} />;
        }
        if (msg.type === 'bot_streaming') {
          return <StreamingBubble key={msg.id} textRef={streamTextRef} />;
        }
        if (msg.type === 'bot_results') {
          return (
            <ArtisanList
              key={msg.id}
              msgId={msg.id}
              results={msg.results}
              category={msg.category}
              offset={msg.offset}
              hasMore={msg.hasMore}
              isOffline={isOffline}
              onHire={onHire}
              onLoadMore={onLoadMore}
            />
          );
        }
        if (msg.type === 'bot_onboarding') {
          return <ArtisanOnboardingForm key={msg.id} onSuccess={onOnboardSuccess} />;
        }
        if (msg.type === 'bot_subscription') {
          return <SubscriptionPitch key={msg.id} />;
        }
        return null;
      })}

      <AnimatePresence>
        {isSourcing && <SourcingLoader key="sourcing" />}
      </AnimatePresence>

      <div ref={bottomRef} className="h-1 shrink-0" />
    </div>
  );
}
