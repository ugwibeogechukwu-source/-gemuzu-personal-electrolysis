import React, { useState } from 'react';
import { INITIAL_FAQS } from '../data/initialData';
import { ChevronDown, HelpCircle, ArrowRight } from 'lucide-react';

export const FaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="py-20 sm:py-28 bg-[#FFFFFF] border-b border-[#ECE8DF] relative">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A17D38]">
            Transparency &amp; Answers
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#2C2D30] font-normal tracking-tight">
            Frequently Asked <span className="italic text-[#A17D38]">Questions.</span>
          </h2>

          <p className="text-base text-[#595B64] font-light leading-relaxed">
            Clear information about our device in development, plug-in power architecture, planned operating modes, and waiting list registration.
          </p>
        </div>

        {/* FAQ Accordion List */}
        <div className="mt-14 space-y-4">
          {INITIAL_FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className={`rounded-2xl border transition-all duration-300 overflow-hidden ${
                  isOpen
                    ? 'bg-[#FAF9F6] border-[#C5A059]/60 shadow-xs'
                    : 'bg-white border-[#E8E3D7] hover:border-[#DCD7CD]'
                }`}
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full py-5 px-6 text-left flex items-center justify-between gap-4 cursor-pointer focus:outline-none"
                  aria-expanded={isOpen}
                >
                  <span className="font-serif text-lg text-[#2C2D30] font-normal">
                    {faq.question}
                  </span>
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform duration-300 ${
                      isOpen
                        ? 'bg-[#C5A059] text-white rotate-180'
                        : 'bg-[#F4F1EA] text-[#878A94]'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 pt-1 text-sm text-[#595B64] font-light leading-relaxed border-t border-[#F0EBE1]">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Extra Question Assistance */}
        <div className="mt-12 text-center p-6 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7]">
          <p className="text-xs sm:text-sm text-[#595B64]">
            Have a question not addressed above? Our patron care and technical specialists are ready to assist.
          </p>
          <a
            href="#contact"
            className="mt-3 inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold text-[#A17D38] hover:text-[#2C2D30] transition-colors"
          >
            <span>Send a message to our patron care desk</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

      </div>
    </section>
  );
};
