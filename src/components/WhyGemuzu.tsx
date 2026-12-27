import React from 'react';
import { Lightbulb, Layers, Plug, Coins, ShieldAlert } from 'lucide-react';

export const WhyGemuzu: React.FC = () => {
  const pillars = [
    {
      icon: Lightbulb,
      title: 'Thoughtful Architecture',
      tagline: 'Compact desk-ready personal format',
      description:
        'Traditional salon electrolysis equipment is typically bulky and built solely for clinical spaces. GEMUZU is exploring a more approachable, compact device designed for private personal care.',
    },
    {
      icon: Layers,
      title: 'Refined Usability',
      tagline: 'Clear controls & tactile balance',
      description:
        'With a front digital display, intuitive button controls, dedicated handpiece, and foot pedal switch, the design prioritizes steady handling and clear control.',
    },
    {
      icon: Plug,
      title: 'Plug-In Reliability',
      tagline: 'Direct powered consistency',
      description:
        'Designed as a plug-in-powered system rather than a battery-powered unit, focusing on steady operation without rechargeable battery wear.',
    },
    {
      icon: Coins,
      title: 'Accessible Vision',
      tagline: 'Built for everyday practicality',
      description:
        'Our goal as an emerging beauty-technology brand is to make personal electrolysis technology more understandable and accessible for personal care routines.',
    },
  ];

  return (
    <section id="why-gemuzu" className="py-20 sm:py-28 bg-[#FAF9F6] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A17D38]">
            Brand Philosophy
          </div>
          
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#2C2D30] font-normal tracking-tight text-balance">
            Beauty Technology <span className="italic text-[#A17D38]">With You in Mind.</span>
          </h2>
          
          <p className="text-base sm:text-lg text-[#595B64] font-light leading-relaxed">
            Managing unwanted facial or body hair is deeply personal. We are developing GEMUZU to explore a calmer, more accessible personal electrolysis experience.
          </p>
        </div>

        {/* 4 Core Pillars Grid */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl p-6 sm:p-7 border border-[#E8E3D7] hover:border-[#C5A059]/70 hover:shadow-pearl transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#FAF9F6] border border-[#EAE6DD] flex items-center justify-center text-[#C5A059] group-hover:bg-[#C5A059] group-hover:text-white transition-all duration-300 mb-5">
                    <Icon className="w-6 h-6" />
                  </div>
                  
                  <h3 className="text-base font-semibold text-[#2C2D30] mb-1 group-hover:text-[#A17D38] transition-colors">
                    {pillar.title}
                  </h3>
                  
                  <p className="text-xs uppercase tracking-wider text-[#A17D38] font-medium mb-3">
                    {pillar.tagline}
                  </p>
                  
                  <p className="text-xs sm:text-sm text-[#595B64] leading-relaxed font-light">
                    {pillar.description}
                  </p>
                </div>

                <div className="pt-4 mt-4 border-t border-[#F2EEE6] flex items-center justify-between text-[11px] text-[#878A94]">
                  <span>0{idx + 1}. Principle</span>
                  <span className="text-[#C5A059]">✦</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Honest Development Commitment Notice */}
        <div className="mt-12 bg-white rounded-2xl p-6 sm:p-8 border border-[#E2DDD2] shadow-xs">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#FAF9F6] text-[#C5A059] border border-[#E5C07B]/40 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldAlert className="w-5 h-5" />
            </div>
            
            <div className="space-y-2">
              <h4 className="text-sm uppercase tracking-wider font-semibold text-[#2C2D30]">
                Transparent Development &amp; Safety Commitment
              </h4>
              <p className="text-xs sm:text-sm text-[#595B64] leading-relaxed font-light">
                GEMUZU is currently in product development, testing, and manufacturing preparation. Full electrical specifications, regulatory guidance, regional shipping availability, and commercial warranty/return policies will be formally published upon launch approval.
              </p>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
