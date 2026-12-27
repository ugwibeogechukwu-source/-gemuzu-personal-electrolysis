import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { COUNTRIES } from '../data/initialData';
import { Mail, Sparkles, CheckCircle2, AlertCircle, ArrowRight, ShieldCheck, RefreshCw } from 'lucide-react';

interface NewsletterSignupProps {
  className?: string;
  variant?: 'footer' | 'card' | 'inline';
}

export const NewsletterSignup: React.FC<NewsletterSignupProps> = ({
  className = '',
  variant = 'footer',
}) => {
  const { subscribeNewsletter, selectedCurrency } = useApp();

  const [email, setEmail] = useState('');
  const [country, setCountry] = useState(
    selectedCurrency === 'NGN'
      ? 'Nigeria'
      : selectedCurrency === 'GBP'
      ? 'United Kingdom'
      : selectedCurrency === 'EUR'
      ? 'Germany'
      : selectedCurrency === 'CAD'
      ? 'Canada'
      : 'United States'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await subscribeNewsletter(cleanEmail, country);
      setIsSubmitting(false);

      if (res.success) {
        setIsSuccess(true);
      } else {
        setErrorMessage(res.message || 'Unable to complete subscription. Please try again.');
      }
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMessage(err?.message || 'Network error occurred. Please try again.');
    }
  };

  if (variant === 'footer') {
    return (
      <div className={`space-y-4 ${className}`}>
        <div>
          <div className="flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] font-semibold text-[#E5C07B]">
            <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
            <span>GEMUZU Dispatch</span>
          </div>
          <h4 className="font-serif text-lg text-white font-normal mt-1">
            Private Patron Registry
          </h4>
          <p className="text-xs text-[#A2A4AE] leading-relaxed font-light mt-1 max-w-md">
            Subscribe for product development updates, care notes, and official launch announcements.
          </p>
        </div>

        {isSuccess ? (
          <div className="p-4 rounded-2xl bg-emerald-950/60 border border-emerald-700/60 text-emerald-200 text-xs flex items-start gap-3 animate-in fade-in duration-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-medium text-emerald-300">
                Welcome to the GEMUZU Patron Registry
              </strong>
              <span className="text-emerald-200/90 text-[11px] leading-snug block mt-0.5">
                A confirmation has been recorded for <span className="font-mono text-white">{email}</span>. We look forward to sharing our latest engineering milestones.
              </span>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-2.5">
            {errorMessage && (
              <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your patron email..."
                  className="w-full pl-9 pr-3 py-2.5 rounded-full bg-[#1A1B1D] border border-[#3E4047] focus:border-[#C5A059] text-xs text-white placeholder:text-stone-500 focus:outline-none transition-colors"
                />
              </div>

              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="px-3 py-2.5 rounded-full bg-[#1A1B1D] border border-[#3E4047] text-xs text-stone-200 focus:outline-none focus:border-[#C5A059] cursor-pointer"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-full text-xs uppercase tracking-wider font-semibold bg-[#C5A059] hover:bg-[#E5C07B] text-[#1A1B1D] transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 shadow-sm"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    <span>Subscribing...</span>
                  </>
                ) : (
                  <>
                    <span>Join</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center gap-1.5 text-[10px] text-[#787B85]">
              <ShieldCheck className="w-3 h-3 text-[#C5A059]" />
              <span>Strictly confidential. No spam or marketing sharing. Unsubscribe anytime.</span>
            </div>
          </form>
        )}
      </div>
    );
  }

  // Standalone Card Variant (e.g. for store pages or dedicated section)
  return (
    <div className={`p-8 rounded-3xl bg-white border border-[#E8E3D7] shadow-pearl space-y-4 ${className}`}>
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-[0.2em] bg-[#F4F1EA] text-[#A17D38]">
          <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
          <span>The GEMUZU Journal</span>
        </div>
        <h3 className="font-serif text-2xl text-[#2C2D30] font-normal">
          Subscribe to Exclusive Releases & Care Guides
        </h3>
        <p className="text-xs text-[#595B64] font-light leading-relaxed">
          Stay informed on development progress, planned regional availability, and personal-care updates.
        </p>
      </div>

      {isSuccess ? (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>You have been added to the GEMUZU Patron Registry.</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {errorMessage && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30] focus:bg-white"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 rounded-xl text-xs uppercase tracking-wider font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-all"
            >
              {isSubmitting ? 'Subscribing...' : 'Subscribe'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
