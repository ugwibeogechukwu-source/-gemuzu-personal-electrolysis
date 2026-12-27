import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { COUNTRIES, INTEREST_REASONS } from '../data/initialData';
import { WaitlistEntry } from '../types';
import { Check, ShieldCheck, Sparkles, Users, ArrowUpRight } from 'lucide-react';

export const ReserveInterest: React.FC = () => {
  const { addWaitlistEntry, waitlist } = useApp();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('Nigeria');
  const [interestReason, setInterestReason] = useState(INTEREST_REASONS[0]);
  const [customInterest, setCustomInterest] = useState('');
  const [consentUpdates, setConsentUpdates] = useState(true);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEntry, setSubmittedEntry] = useState<WaitlistEntry | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!consentUpdates) {
      setErrorMsg('Please confirm consent to receive email updates regarding product development.');
      return;
    }

    setIsSubmitting(true);
    try {
      const entry = await addWaitlistEntry({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        country,
        interestReason: interestReason === 'Other' ? (customInterest || 'Other') : interestReason,
        consentUpdates,
      });
      setSubmittedEntry(entry);
    } catch {
      setErrorMsg('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="waitlist" className="py-20 sm:py-28 bg-[#FAF9F6] relative">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A17D38]">
            Official Waiting List
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#2C2D30] font-normal tracking-tight text-balance">
            Join the <span className="italic text-[#A17D38]">Waiting List.</span>
          </h2>

          <p className="text-base text-[#595B64] font-light leading-relaxed">
            Register your interest in the GEMUZU Personal Electrolysis Device to receive testing milestones, manufacturing updates, and early launch announcements.
          </p>
        </div>

        {/* Form Container Card */}
        <div className="mt-12 bg-white rounded-3xl p-6 sm:p-10 lg:p-12 border border-[#E8E3D7] shadow-pearl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gold-gradient" />

          {submittedEntry ? (
            /* Successful Registration State */
            <div className="text-center py-8 space-y-6">
              <div className="w-16 h-16 rounded-full bg-[#FAF9F6] border border-[#C5A059] flex items-center justify-center text-[#C5A059] mx-auto shadow-xs">
                <Check className="w-8 h-8" />
              </div>

              <div className="space-y-2 max-w-md mx-auto">
                <span className="text-xs uppercase tracking-[0.2em] font-semibold text-[#A17D38]">
                  Waiting List Confirmed
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#2C2D30] font-normal">
                  Thank You, {submittedEntry.fullName.split(' ')[0]}
                </h3>
                <p className="text-xs sm:text-sm text-[#595B64] leading-relaxed">
                  Your interest in the GEMUZU Personal Electrolysis Device has been recorded.
                </p>
              </div>

              {/* Queue Position Plaque */}
              <div className="inline-flex flex-col items-center justify-center px-8 py-4 rounded-2xl bg-[#FAF9F6] border border-[#E5C07B]/40 shadow-xs">
                <span className="text-[11px] uppercase tracking-wider text-[#878A94] font-semibold">
                  Waiting List Reference
                </span>
                <span className="font-serif text-3xl sm:text-4xl text-[#2C2D30] font-medium tracking-tight tabular-nums">
                  #{submittedEntry.queueNumber}
                </span>
                <span className="text-[10px] text-[#A17D38] mt-1 font-medium">
                  Country: {submittedEntry.country}
                </span>
              </div>

              <p className="text-xs text-[#878A94] max-w-lg mx-auto leading-relaxed">
                We have registered <span className="text-[#2C2D30] font-medium">{submittedEntry.email}</span> for product development and launch updates.
              </p>

              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={() => {
                    setSubmittedEntry(null);
                    setFullName('');
                    setEmail('');
                  }}
                  className="px-6 py-2.5 rounded-full text-xs uppercase tracking-wider font-medium text-[#595B64] border border-[#DCD7CD] hover:border-[#2C2D30] transition-colors cursor-pointer"
                >
                  Register Another Email
                </button>
                <a
                  href="#vision"
                  className="px-6 py-2.5 rounded-full text-xs uppercase tracking-wider font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-colors inline-flex items-center gap-1.5"
                >
                  <span>Explore Device Details</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ) : (
            /* Active Registration Form */
            <form onSubmit={handleSubmit} className="space-y-6">
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wider text-[#2C2D30]">
                    Full Name <span className="text-[#C5A059]">*</span>
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Chinelo Obi or Sophia Evans"
                    className="w-full px-4 py-3 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:border-[#C5A059] text-sm text-[#2C2D30] transition-all placeholder:text-stone-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-[#2C2D30]">
                    Email Address <span className="text-[#C5A059]">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. yourname@domain.com"
                    className="w-full px-4 py-3 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:border-[#C5A059] text-sm text-[#2C2D30] transition-all placeholder:text-stone-400"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="country" className="block text-xs font-semibold uppercase tracking-wider text-[#2C2D30]">
                  Country of Residence <span className="text-[#C5A059]">*</span>
                </label>
                <select
                  id="country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:border-[#C5A059] text-sm text-[#2C2D30] transition-all cursor-pointer"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="interest" className="block text-xs font-semibold uppercase tracking-wider text-[#2C2D30]">
                  What interests you most about GEMUZU? <span className="text-[#878A94] font-normal">(Optional)</span>
                </label>
                <select
                  id="interest"
                  value={interestReason}
                  onChange={(e) => setInterestReason(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#C5A059] focus:border-[#C5A059] text-sm text-[#2C2D30] transition-all cursor-pointer"
                >
                  {INTEREST_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                  <option value="Other">Other (Please specify)</option>
                </select>

                {interestReason === 'Other' && (
                  <input
                    type="text"
                    value={customInterest}
                    onChange={(e) => setCustomInterest(e.target.value)}
                    placeholder="Share your interest or questions..."
                    className="mt-2 w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30]"
                  />
                )}
              </div>

              <div className="pt-2">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentUpdates}
                    onChange={(e) => setConsentUpdates(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-[#C5A059] focus:ring-[#C5A059] border-[#DCD7CD]"
                  />
                  <span className="text-xs text-[#595B64] leading-relaxed">
                    I consent to receive product-development updates, testing milestones, and launch announcements from GEMUZU via email. I may unsubscribe at any time.
                  </span>
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 rounded-full text-xs uppercase tracking-[0.2em] font-semibold bg-[#2C2D30] text-[#FAF9F6] hover:bg-[#C5A059] hover:text-white transition-all duration-300 shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Registering Your Interest...
                    </span>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-[#E5C07B]" />
                      <span>Join the Waiting List</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#EAE6DD] flex items-start gap-3 text-xs text-[#878A94]">
                <ShieldCheck className="w-4 h-4 text-[#C5A059] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong className="text-[#2C2D30] font-medium">Free &amp; Non-Binding:</strong> Joining the GEMUZU waiting list is free of charge and does not constitute a contract or commitment to purchase. Final pricing, specifications, and release dates will be confirmed after testing and regulatory preparation.
                </p>
              </div>
            </form>
          )}

        </div>

        {/* Honest Waiting List Footer Note */}
        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-[#878A94]">
          <Users className="w-4 h-4 text-[#C5A059]" />
          <span>
            {waitlist.length > 0
              ? `${waitlist.length} patron${waitlist.length === 1 ? '' : 's'} registered in the active waiting list.`
              : 'Be among the first patrons to receive product testing milestones and commercial launch updates.'}
          </span>
        </div>

      </div>
    </section>
  );
};
