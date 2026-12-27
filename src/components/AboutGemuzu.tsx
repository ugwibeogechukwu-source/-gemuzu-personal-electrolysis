import React from 'react';
import { Globe, Heart, ShieldCheck } from 'lucide-react';

export const AboutGemuzu: React.FC = () => {
  return (
    <section id="about" className="py-20 sm:py-28 bg-[#FAF9F6] relative">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A17D38]">
            Brand Story
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#2C2D30] font-normal tracking-tight text-balance">
            Our Vision Is <span className="italic text-[#A17D38]">Personal.</span>
          </h2>
          
          <p className="text-base sm:text-lg text-[#595B64] font-light leading-relaxed">
            <strong>GEMUZU PERSONAL ELECTROLYSIS</strong>, developed by <strong>GEMUZU BEAUTYCARE CONCEPTS</strong>, is an emerging beauty-technology brand focused on developing thoughtfully designed personal-care devices. Our first innovation, the GEMUZU Personal Electrolysis Device, represents our commitment to exploring more accessible personal-care technology.
          </p>
        </div>

        {/* Narrative Card */}
        <div className="mt-12 bg-white rounded-3xl p-8 sm:p-12 border border-[#E8E3D7] shadow-pearl space-y-8">
          <div className="prose prose-stone max-w-none text-sm sm:text-base text-[#595B64] leading-relaxed space-y-5 font-light">
            <p>
              For many individuals managing persistent unwanted facial or body hair, existing routines can feel repetitive, costly, or inconvenient. While electrolysis is a well-recognized technique in professional aesthetics, accessing salon appointments consistently can be difficult across many communities and schedules.
            </p>
            <p>
              We founded GEMUZU with a clear focus: to design a practical, thoughtful personal electrolysis system featuring a clear digital interface, dedicated handpiece, foot pedal control, and direct plug-in power architecture.
            </p>
            <p>
              As an emerging brand, we are actively working through prototype refinement, testing, and manufacturing preparation—committed to transparent communication at every stage before commercial release.
            </p>
          </div>

          {/* Core Values Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-[#F0EBE1]">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-[#E5C07B]/40 flex items-center justify-center text-[#C5A059] shrink-0">
                <Heart className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs uppercase tracking-wider font-semibold text-[#2C2D30]">
                  Dignity &amp; Privacy
                </h4>
                <p className="text-xs text-[#878A94] mt-1 leading-normal">
                  Designing with empathy for people seeking calmer, private personal-care solutions.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-[#E5C07B]/40 flex items-center justify-center text-[#C5A059] shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs uppercase tracking-wider font-semibold text-[#2C2D30]">
                  Accessible Perspective
                </h4>
                <p className="text-xs text-[#878A94] mt-1 leading-normal">
                  Building with awareness of users across Nigeria, the UK, North America, Europe, and beyond.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-[#E5C07B]/40 flex items-center justify-center text-[#C5A059] shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs uppercase tracking-wider font-semibold text-[#2C2D30]">
                  Honest Engineering
                </h4>
                <p className="text-xs text-[#878A94] mt-1 leading-normal">
                  Clear pre-launch communication with no premature technical or commercial claims.
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
