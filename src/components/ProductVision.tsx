import React from 'react';
import {
  Zap,
  Flame,
  Layers,
  Target,
  Monitor,
  PenTool,
  Footprints,
  Plug,
  Clock,
  Info,
} from 'lucide-react';
import { GEMUZU_DEVICE_IMAGE } from '../data/products';

export const ProductVision: React.FC = () => {
  const technologyModes = [
    {
      icon: Zap,
      name: 'Electrolysis',
      description: 'Uses electrical energy.',
    },
    {
      icon: Flame,
      name: 'Thermolysis',
      description: 'Uses heat-based energy.',
    },
    {
      icon: Layers,
      name: 'Blend',
      description: 'Combines electrolysis and thermolysis technologies.',
    },
  ];

  const purposeFeatures = [
    {
      icon: Target,
      title: 'Precision-focused design',
      detail: 'Thoughtfully proportioned console and ergonomics built around focused personal care.',
    },
    {
      icon: Monitor,
      title: 'Digital display and controls',
      detail: 'Front display screen and tactile control buttons for clear setting visibility.',
    },
    {
      icon: PenTool,
      title: 'Dedicated handpiece',
      detail: 'Single connected needle pen / handpiece engineered for controlled handling.',
    },
    {
      icon: Footprints,
      title: 'Foot pedal control',
      detail: 'Wired foot pedal switch allowing deliberate, hands-free activation.',
    },
    {
      icon: Plug,
      title: 'Plug-in-powered system',
      detail: 'Direct plug-in power design (not rechargeable), supporting consistent electrical delivery.',
    },
  ];

  return (
    <section id="vision" className="py-20 sm:py-28 bg-[#FFFFFF] border-y border-[#ECE8DF] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A17D38]">
            GEMUZU — Personal Electrolysis Device
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#2C2D30] font-normal tracking-tight text-balance">
            A New Approach to <span className="italic text-[#A17D38]">Personal Electrolysis.</span>
          </h2>
          <p className="text-base sm:text-lg text-[#595B64] font-light leading-relaxed">
            Engineered as an integrated plug-in personal electrolysis unit with a pearl-white housing, front digital display, control buttons, dedicated handpiece, and foot pedal switch.
          </p>
        </div>

        {/* Product Showcase & Status Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left: Uncropped Complete Device Visual */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden bg-[#FAF9F6] p-4 border border-[#E8E3D7] shadow-pearl">
              <div className="relative rounded-2xl overflow-hidden aspect-square max-h-[480px] w-full mx-auto bg-white flex items-center justify-center border border-[#F0EBE1]">
                <img
                  src={GEMUZU_DEVICE_IMAGE}
                  alt="Complete GEMUZU Personal Electrolysis Device showing main pearl-white unit, display screen, control buttons, cables, foot pedal switch, and dedicated handpiece"
                  className="w-full h-full object-contain object-center p-2 sm:p-3"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="mt-3 px-2 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#595B64]">
                <span className="font-medium text-[#2C2D30]">
                  Complete System Architecture
                </span>
                <span className="text-[11px] text-[#878A94]">
                  Main Unit · Digital Controls · Handpiece · Foot Pedal · Plug-In Power
                </span>
              </div>
            </div>
          </div>

          {/* Right: Three Technology Modes & How It Works */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <h3 className="font-serif text-2xl text-[#2C2D30] font-normal mb-2">
                Three Technology Modes
              </h3>
              <p className="text-xs sm:text-sm text-[#595B64] font-light">
                Designed around established electrolysis principles with three planned operating modes:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {technologyModes.map((mode) => {
                const Icon = mode.icon;
                return (
                  <div
                    key={mode.name}
                    className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white border border-[#E2DDD2] flex items-center justify-center text-[#C5A059]">
                      <Icon className="w-4 h-4" />
                    </div>
                    <h4 className="text-sm font-semibold text-[#2C2D30]">{mode.name}</h4>
                    <p className="text-xs text-[#595B64] font-light leading-relaxed">
                      {mode.description}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* How It Works */}
            <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-2">
              <h3 className="font-serif text-xl text-[#2C2D30] font-normal">
                How It Works
              </h3>
              <p className="text-xs sm:text-sm text-[#595B64] font-light leading-relaxed">
                Personal electrolysis works by guiding a fine probe gently along the natural hair follicle opening and delivering controlled electrical energy (Electrolysis), heat-based energy (Thermolysis), or a combination of both (Blend) via foot pedal activation to target the follicle root. Final technical parameters, probe guidance protocols, and performance characteristics are currently undergoing development and testing.
              </p>
            </div>
          </div>
        </div>

        {/* Designed With Purpose */}
        <div className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h3 className="font-serif text-2xl sm:text-3xl text-[#2C2D30] font-normal">
              Designed With Purpose
            </h3>
            <p className="text-xs sm:text-sm text-[#595B64] font-light">
              Core architectural elements shaping the GEMUZU Personal Electrolysis Device
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {purposeFeatures.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#EAE6DD] hover:border-[#C5A059]/60 transition-colors space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#E2DDD2] flex items-center justify-center text-[#C5A059]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-semibold text-[#2C2D30] leading-snug">
                    {feat.title}
                  </h4>
                  <p className="text-xs text-[#595B64] font-light leading-relaxed">
                    {feat.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Product Status Box */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#FAF9F6] border border-[#E5C07B]/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#A17D38]">
              <Clock className="w-4 h-4 text-[#C5A059]" />
              <span>Product Status: IN DEVELOPMENT — COMING SOON</span>
            </div>
            <p className="text-xs sm:text-sm text-[#595B64] leading-relaxed font-light">
              The GEMUZU Personal Electrolysis Device is actively undergoing testing, validation, and manufacturing preparation. Electrical ratings, accessories, final mode calibration, and regional availability timelines remain subject to engineering confirmation prior to commercial release.
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-[#878A94] pt-1">
              <Info className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
              <span>Plug-in-powered system — not rechargeable; no internal battery specifications are claimed or implied.</span>
            </div>
          </div>

          <a
            href="#waitlist"
            className="px-6 py-3 rounded-full text-xs uppercase tracking-wider font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-colors whitespace-nowrap shrink-0"
          >
            Join the Waiting List
          </a>
        </div>

      </div>
    </section>
  );
};
