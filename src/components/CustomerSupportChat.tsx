import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  MessageSquare,
  X,
  Send,
  ExternalLink,
  Sparkles,
  PhoneCall,
  Clock,
  ShieldCheck,
} from 'lucide-react';

export const CustomerSupportChat: React.FC = () => {
  const {
    isChatOpen,
    setIsChatOpen,
    chatMessages,
    sendChatMessage,
    storeSettings,
  } = useApp();

  const [inputMsg, setInputMsg] = useState('');

  const cleanWhatsapp = (storeSettings?.whatsappPhone || '').replace(/\D/g, '');
  const hasWhatsapp = cleanWhatsapp.length >= 7;
  const supportEmail = storeSettings?.supportEmail || 'gemuzupersonalelectrolysis@gmail.com';
  const whatsappUrl = hasWhatsapp
    ? `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
        'Hello GEMUZU Support, I am inquiring about my order, shipping, or personal electrolysis device.'
      )}`
    : '';

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;
    sendChatMessage(inputMsg, 'customer');
    setInputMsg('');
  };

  return (
    <>
      {/* Floating Trigger Button in Bottom Right */}
      {!isChatOpen && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex items-center gap-2">
          {/* Direct WhatsApp Quick Pill (shown when configured by admin) */}
          {hasWhatsapp && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#25D366] text-white text-xs font-semibold shadow-lg hover:brightness-105 transition-all cursor-pointer"
              title="Chat directly on WhatsApp with GEMUZU Customer Care"
            >
              <span>WhatsApp Support</span>
            </a>
          )}

          {/* Concierge Chat Drawer Toggle */}
          <button
            onClick={() => setIsChatOpen(true)}
            className="w-13 h-13 rounded-full bg-[#2C2D30] text-[#E5C07B] border border-[#C5A059] shadow-2xl flex items-center justify-center hover:scale-105 hover:bg-[#C5A059] hover:text-white transition-all cursor-pointer relative"
            aria-label="Open Customer Service Chat"
          >
            <MessageSquare className="w-5 h-5" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 absolute top-2 right-2 border-2 border-[#2C2D30] animate-pulse" />
          </button>
        </div>
      )}

      {/* Floating Chat Box */}
      {isChatOpen && (
        <div className="fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-1.5rem)] max-w-sm sm:max-w-md bg-white rounded-3xl border border-[#E8E3D7] shadow-2xl overflow-hidden flex flex-col h-[min(520px,calc(100vh-2rem))] animate-in fade-in slide-in-from-bottom-6 duration-300">
          
          {/* Top Bar */}
          <div className="bg-[#2C2D30] text-white p-4 flex items-center justify-between border-b border-[#3E4046]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#C5A059]/20 border border-[#C5A059] text-[#E5C07B] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-serif text-sm font-medium">GEMUZU Concierge</h4>
                <div className="flex items-center gap-1.5 text-[10px] text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Online • Worldwide Patron Desk</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsChatOpen(false)}
              className="p-1 text-stone-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Direct Support Bar */}
          <div className="p-3 bg-[#FAF9F6] border-b border-[#F0EBE1] flex items-center justify-between text-xs">
            {hasWhatsapp ? (
              <>
                <span className="text-[#595B64] text-[11px]">Instant WhatsApp Patron Desk:</span>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-full bg-[#25D366] text-white font-semibold text-[11px] flex items-center gap-1 hover:brightness-105"
                >
                  <span>WhatsApp Chat</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </>
            ) : (
              <>
                <span className="text-[#595B64] text-[11px]">Direct Email Support:</span>
                <a
                  href={`mailto:${supportEmail}`}
                  className="px-3 py-1.5 rounded-full bg-[#2C2D30] text-white font-semibold text-[11px] flex items-center gap-1 hover:bg-[#C5A059] transition-colors"
                >
                  <span>{supportEmail}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </>
            )}
          </div>

          {/* Messages Feed */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 bg-[#FCFBF9] text-xs">
            {chatMessages.map((msg) => {
              const isUser = msg.sender === 'customer';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] text-[#878A94] mb-0.5 px-1">
                    {msg.senderName} • {msg.timestamp.substring(11, 16)}
                  </span>
                  <div
                    className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                      isUser
                        ? 'bg-[#2C2D30] text-white rounded-tr-none'
                        : 'bg-white border border-[#E8E3D7] text-[#2C2D30] rounded-tl-none shadow-xs'
                    }`}
                  >
                    {msg.message}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Input Box */}
          <form onSubmit={handleSend} className="p-3 bg-white border-t border-[#F0EBE1] flex items-center gap-2">
            <input
              type="text"
              value={inputMsg}
              onChange={(e) => setInputMsg(e.target.value)}
              placeholder="Type your question or order number..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30] focus:outline-none focus:border-[#C5A059]"
            />
            <button
              type="submit"
              disabled={!inputMsg.trim()}
              className="w-9 h-9 rounded-xl bg-[#2C2D30] hover:bg-[#C5A059] text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

        </div>
      )}
    </>
  );
};
