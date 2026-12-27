import React from 'react';
import { ArrowRight, Compass, Zap, Sparkles } from 'lucide-react';
import { GEMUZU_DEVICE_IMAGE } from '../data/products';

export const Hero: React.FC = () => {
  return (
    <section className="relative overflow-hidden pt-10 pb-16 sm:pt-16 sm:pb-24 bg-[#FAF9F6]">
      {/* Subtle ambient light accent */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-gradient-to-tr from-[#E5C07B]/15 to-[#FAF9F6] rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
          
          {/* Left Column: Headline, Brand Quote & Dual CTAs */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            {/* Clean unboxed editorial kicker */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 text-xs uppercase tracking-[0.2em] font-semibold text-[#A17D38]">
              <span>GEMUZU Personal Electrolysis Device</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#595B64]">In Development — Coming Soon</span>
            </div>

            {/* Hero Headline */}
            <div className="space-y-2">
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-[#2C2D30] font-normal leading-[1.12] tracking-tight text-balance">
                A New Approach to{' '}
                <span className="italic font-light text-[#A17D38]">Personal Electrolysis.</span>
              </h1>
            </div>

            {/* Exact Required Quote */}
            <p className="text-base sm:text-lg text-[#595B64] font-light leading-relaxed max-w-xl mx-auto lg:mx-0">
              GEMUZU is developing a thoughtfully designed personal electrolysis device with a focus on precision, usability and safety. Our vision is to make personal electrolysis technology more accessible.
            </p>

            {/* Planned Key Capabilities (Clean unboxed metadata line) */}
            <div className="pt-1 flex flex-wrap items-center justify-center lg:justify-start gap-2.5 text-xs text-[#595B64]">
              <span>Electrolysis</span>
              <span aria-hidden="true">·</span>
              <span>Thermolysis</span>
              <span aria-hidden="true">·</span>
              <span>Blend Mode</span>
              <span aria-hidden="true">·</span>
              <span>Plug-In Powered</span>
            </div>

            {/* Primary & Secondary CTAs */}
            <div className="pt-3 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
              <a
                href="#vision"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-xs uppercase tracking-[0.16em] font-semibold bg-[#2C2D30] text-[#FAF9F6] hover:bg-[#C5A059] hover:text-white transition-all duration-300 shadow-sm group cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5 text-[#E5C07B] group-hover:text-white transition-colors" />
                <span>Explore the Device</span>
              </a>

              <a
                href="#waitlist"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full text-xs uppercase tracking-[0.16em] font-semibold bg-white text-[#2C2D30] border border-[#DCD7CD] hover:border-[#C5A059] hover:text-[#A17D38] transition-all duration-300 shadow-xs cursor-pointer group whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
                <span>Join the Waiting List</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </a>
            </div>

            {/* Honest Pre-Launch Notice */}
            <div className="pt-3 border-t border-[#EAE6DD] flex items-center justify-center lg:justify-start gap-2 text-[11px] text-[#878A94]">
              <Zap className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
              <span>
                Plug-in-powered system (non-rechargeable) · Undergoing testing &amp; manufacturing preparation.
              </span>
            </div>
          </div>

          {/* Right Column: Complete Uncropped Device Showcase */}
          <div className="lg:col-span-6 relative">
            <div className="relative mx-auto max-w-xl lg:max-w-none">
              <div className="relative rounded-3xl overflow-hidden bg-white p-3 sm:p-4 border border-[#E8E3D7] shadow-pearl">
                <div className="relative rounded-2xl overflow-hidden aspect-square max-h-[500px] w-full mx-auto bg-white flex items-center justify-center">
                  <img
                    src={GEMUZU_DEVICE_IMAGE}
                    alt="GEMUZU Personal Electrolysis Device featuring pearl-white console, front display, control buttons, dedicated handpiece, foot pedal switch, and connecting cables"
                    className="w-full h-full object-contain object-center p-2 sm:p-3"
                    loading="eager"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {/* Clean Sub-bar */}
                <div className="p-3 bg-[#FAF9F6] rounded-xl flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#878A94] border border-[#F0EBE1] mt-3">
                  <span className="font-medium text-[#2C2D30]">
                    GEMUZU Personal Electrolysis Device
                  </span>
                  <span className="text-[11px] font-medium text-[#A17D38]">
                    IN DEVELOPMENT — COMING SOON
                  </span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
