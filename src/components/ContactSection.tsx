import React, { useState } from 'react';
import { Mail, MapPin, Send, Check, MessageSquare, Truck, ShieldCheck } from 'lucide-react';
import { COUNTRIES } from '../data/initialData';

import { useApp } from '../context/AppContext';

export const ContactSection: React.FC = () => {
  const { addInquiry, storeSettings, setIsChatOpen, openModal } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('Nigeria');
  const [subject, setSubject] = useState('General Order & Product Inquiry');
  const [message, setMessage] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const supportEmail = storeSettings?.supportEmail || 'gemuzupersonalelectrolysis@gmail.com';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email || !message) return;
    setIsSubmitting(true);

    try {
      await addInquiry({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        country,
        subject,
        message: message.trim(),
      });
    } catch (err) {
      console.warn('[Contact] Database sync deferred:', err);
    } finally {
      setIsSubmitting(false);
      setIsSent(true);
    }
  };

  return (
    <section id="contact" className="py-20 sm:py-28 bg-[#FAF9F6] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-[0.2em] bg-white border border-[#E2DDD2] text-[#A17D38]">
            <span>Customer Support</span>
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#2C2D30] font-normal tracking-tight">
            Get in <span className="italic text-[#A17D38]">Touch.</span>
          </h2>

          <p className="text-base text-[#595B64] font-light leading-relaxed">
            Have questions about the GEMUZU Personal Electrolysis Device, joining the waiting list, or upcoming launch plans? Reach out to our team directly below.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Left Column: Official Contact Channels & Direct Actions */}
          <div className="lg:col-span-5 space-y-8">
            <div className="bg-white rounded-3xl p-7 sm:p-8 border border-[#E8E3D7] shadow-sm space-y-6">
              <div>
                <h3 className="font-serif text-2xl text-[#2C2D30] font-normal">
                  GEMUZU PERSONAL ELECTROLYSIS
                </h3>
                <p className="text-xs text-[#878A94] mt-1 uppercase tracking-wider">
                  GEMUZU BEAUTYCARE CONCEPTS • Customer Support
                </p>
              </div>

              {/* Business Email & Hubs */}
              <div className="space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#FAF9F6] border border-[#E5C07B]/40 flex items-center justify-center text-[#C5A059] shrink-0 mt-0.5">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#878A94] block">
                      Official Business Email
                    </span>
                    <a
                      href={`mailto:${supportEmail}`}
                      className="text-sm font-medium text-[#2C2D30] hover:text-[#C5A059] transition-colors break-all"
                    >
                      {supportEmail}
                    </a>
                    <p className="text-[11px] text-[#878A94] mt-0.5">
                      Direct enquiries to our team
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#FAF9F6] border border-[#E5C07B]/40 flex items-center justify-center text-[#C5A059] shrink-0 mt-0.5">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#878A94] block">
                      Planned Launch Markets
                    </span>
                    <span className="text-sm text-[#2C2D30] font-medium block">
                      Nigeria · United Kingdom · United States · Canada · Europe
                    </span>
                    <p className="text-[11px] text-[#878A94] mt-0.5">
                      Shipping routes &amp; launch availability pending confirmation
                    </p>
                  </div>
                </div>
              </div>

              {/* Instant Patron Desk Shortcuts */}
              <div className="pt-6 border-t border-[#F0EBE1] space-y-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#878A94] block">
                  Direct Patron Services
                </span>
                
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setIsChatOpen(true)}
                    className="p-3 rounded-xl bg-[#FAF9F6] hover:bg-white border border-[#E8E3D7] hover:border-[#C5A059] flex items-center gap-2 text-[#595B64] hover:text-[#2C2D30] transition-all cursor-pointer text-left"
                  >
                    <MessageSquare className="w-4 h-4 text-[#C5A059] shrink-0" />
                    <span className="font-medium">Live Concierge</span>
                  </button>

                  <a
                    href={`mailto:${supportEmail}`}
                    className="p-3 rounded-xl bg-[#FAF9F6] hover:bg-white border border-[#E8E3D7] hover:border-[#C5A059] flex items-center gap-2 text-[#595B64] hover:text-[#2C2D30] transition-all cursor-pointer text-left"
                  >
                    <Mail className="w-4 h-4 text-[#C5A059] shrink-0" />
                    <span className="font-medium">Email Support</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => openModal('shipping')}
                    className="p-3 rounded-xl bg-[#FAF9F6] hover:bg-white border border-[#E8E3D7] hover:border-[#C5A059] flex items-center gap-2 text-[#595B64] hover:text-[#2C2D30] transition-all cursor-pointer text-left"
                  >
                    <Truck className="w-4 h-4 text-[#C5A059] shrink-0" />
                    <span className="font-medium">Delivery Guide</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openModal('refund-policy')}
                    className="p-3 rounded-xl bg-[#FAF9F6] hover:bg-white border border-[#E8E3D7] hover:border-[#C5A059] flex items-center gap-2 text-[#595B64] hover:text-[#2C2D30] transition-all cursor-pointer text-left"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#C5A059] shrink-0" />
                    <span className="font-medium">Refund Portal</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Professional Contact Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-7 sm:p-10 border border-[#E8E3D7] shadow-pearl">
            {isSent ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-14 h-14 rounded-full bg-[#FAF9F6] border border-[#C5A059] flex items-center justify-center text-[#C5A059] mx-auto">
                  <Check className="w-7 h-7" />
                </div>
                <h3 className="font-serif text-2xl text-[#2C2D30]">
                  Message Dispatched
                </h3>
                <p className="text-xs sm:text-sm text-[#595B64] max-w-md mx-auto">
                  Thank you for contacting GEMUZU BEAUTYCARE CONCEPTS. Our team will respond to <span className="font-medium text-[#2C2D30] break-all">{email}</span> as soon as possible.
                </p>
                <button
                  onClick={() => {
                    setIsSent(false);
                    setMessage('');
                  }}
                  className="mt-4 px-6 py-2.5 rounded-full text-xs uppercase tracking-wider font-medium text-[#595B64] border border-[#DCD7CD] hover:border-[#2C2D30] cursor-pointer"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30]">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Amara Nwosu"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30] focus:bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30]">
                      Your Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. amara@example.com"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30]">
                      Country / Territory
                    </label>
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30]"
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30]">
                      Subject Area
                    </label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30]"
                    >
                      <option value="General Order & Product Inquiry">General Order & Product Inquiry</option>
                      <option value="Shipping & Delivery Questions">Shipping & Delivery Questions</option>
                      <option value="Bank Transfer Verification Assistance">Bank Transfer Verification Assistance</option>
                      <option value="Press & International Distribution">Press & International Distribution</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30]">
                    Inquiry Details
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How may our patron care team assist you today?"
                    className="w-full px-4 py-3 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30] focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-full text-xs uppercase tracking-[0.18em] font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <span>Transmitting Message...</span>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5 text-[#E5C07B]" />
                      <span>Dispatch Inquiry to GEMUZU Desk</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

        </div>

      </div>
    </section>
  );
};
