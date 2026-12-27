import React from 'react';
import { useApp } from '../context/AppContext';
import { Shield, ArrowUp, Truck, MessageSquare } from 'lucide-react';
import { NewsletterSignup } from './NewsletterSignup';

export const Footer: React.FC = () => {
  const { openModal, storeSettings, setIsChatOpen } = useApp();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cleanWhatsapp = (storeSettings?.whatsappPhone || '').replace(/\D/g, '');
  const hasWhatsapp = cleanWhatsapp.length >= 7;
  const supportEmail = storeSettings?.supportEmail || 'gemuzupersonalelectrolysis@gmail.com';
  const whatsappUrl = hasWhatsapp
    ? `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
        'Hello GEMUZU Support, I am inquiring about my order, shipping, or personal electrolysis device.'
      )}`
    : '';

  return (
    <footer className="bg-[#242528] text-[#FAF9F6] pt-16 pb-12 border-t border-[#36383E]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Newsletter & Private Patron Registry Header Banner */}
        <div className="pb-10 border-b border-[#36383E]">
          <NewsletterSignup variant="footer" />
        </div>

        {/* Top Tier: Brand, Markets & Navigation */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 pb-12 border-b border-[#36383E]">
          
          {/* Brand Intro */}
          <div className="lg:col-span-4 space-y-4">
            <a href="#" className="inline-block">
              <span className="font-serif text-2xl tracking-[0.2em] font-normal text-white">
                GEMUZU
              </span>
              <span className="block text-[9px] tracking-[0.26em] uppercase text-[#C5A059] font-medium">
                PERSONAL ELECTROLYSIS
              </span>
            </a>

            <p className="text-xs text-[#A2A4AE] max-w-sm leading-relaxed font-light">
              A product brand by <strong className="text-white font-medium">GEMUZU BEAUTYCARE CONCEPTS</strong>, developing the GEMUZU Personal Electrolysis Device—designed with a focus on precision, usability, safety, and direct plug-in power.
            </p>

            <div className="text-[11px] text-[#787B85] space-y-1">
              <p>Target Markets: Nigeria · United Kingdom · United States · Canada · Europe</p>
              <p className="break-all">Official Email: <a href={`mailto:${supportEmail}`} className="text-[#E5C07B] hover:underline">{supportEmail}</a></p>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs uppercase tracking-[0.2em] font-semibold text-[#E5C07B]">
              Explore
            </h4>
            <ul className="space-y-2 text-xs text-[#A2A4AE]">
              <li><a href="#vision" className="hover:text-white transition-colors text-[#FAF9F6] font-medium">How It Works &amp; Modes</a></li>
              <li><a href="#shop" className="hover:text-white transition-colors">Shop Preview</a></li>
              <li><a href="#waitlist" className="hover:text-white transition-colors">Join Waiting List</a></li>
              <li><a href="#about" className="hover:text-white transition-colors">About Us</a></li>
              <li><a href="#wholesale" className="hover:text-white transition-colors text-[#E5C07B]">Wholesale Partnership</a></li>
              <li><a href="#faq" className="hover:text-white transition-colors">Frequently Asked Questions</a></li>
              <li><a href="#contact" className="hover:text-white transition-colors">Contact Us</a></li>
            </ul>
          </div>

          {/* Customer Service & Fulfillment */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs uppercase tracking-[0.2em] font-semibold text-[#E5C07B]">
              Patron Care & Orders
            </h4>
            <ul className="space-y-2 text-xs text-[#A2A4AE]">
              <li>
                <button
                  onClick={() => openModal('shipping')}
                  className="hover:text-white transition-colors text-left flex items-center gap-1 cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5 text-[#C5A059]" />
                  <span>Shipping & Delivery Guide</span>
                </button>
              </li>
              <li>
                {hasWhatsapp ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#25D366] transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
                    <span>WhatsApp Support Desk</span>
                  </a>
                ) : (
                  <button
                    onClick={() => setIsChatOpen(true)}
                    className="hover:text-[#E5C07B] transition-colors flex items-center gap-1 cursor-pointer text-left"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#C5A059]" />
                    <span>Live Concierge Chat</span>
                  </button>
                )}
              </li>
              <li>
                <button
                  onClick={() => openModal('refund-policy')}
                  className="hover:text-white transition-colors text-left cursor-pointer"
                >
                  Refund & Cancellation Policy
                </button>
              </li>
            </ul>
          </div>

          {/* Legal Governance & Admin */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs uppercase tracking-[0.2em] font-semibold text-[#E5C07B]">
              Governance & Management
            </h4>
            <ul className="space-y-2 text-xs text-[#A2A4AE]">
              <li>
                <button
                  onClick={() => openModal('privacy')}
                  className="hover:text-white transition-colors text-left cursor-pointer"
                >
                  Privacy Policy (GDPR / NDPR)
                </button>
              </li>
              <li>
                <button
                  onClick={() => openModal('terms')}
                  className="hover:text-white transition-colors text-left cursor-pointer"
                >
                  Terms and Conditions
                </button>
              </li>
              <li>
                <button
                  onClick={() => openModal('disclaimer')}
                  className="hover:text-white transition-colors text-left cursor-pointer text-[#E5C07B]"
                >
                  Regulatory Disclaimer
                </button>
              </li>
            </ul>
          </div>

        </div>

        {/* Product Development & Pre-Launch Notice */}
        <div className="p-6 rounded-2xl bg-[#1D1E20] border border-[#3E4047] space-y-2.5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-semibold text-[#E5C07B]">
            <Shield className="w-4 h-4" />
            <span>Development Status &amp; Power Design Notice</span>
          </div>
          <p className="text-xs text-[#8E919C] leading-relaxed font-light">
            The GEMUZU Personal Electrolysis Device is currently IN DEVELOPMENT — COMING SOON. It is designed as a direct plug-in-powered system (not rechargeable), featuring planned Electrolysis, Thermolysis, and Blend modes. Final electrical specifications, regional shipping timelines, and commercial return/refund policies will be confirmed upon official release; storefront checkout gateways currently operate in pre-launch preview / test mode.
          </p>
        </div>

        {/* Bottom Credits & Copyright */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#70737C]">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} GEMUZU BEAUTYCARE CONCEPTS • GEMUZU PERSONAL ELECTROLYSIS. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <span className="text-[11px]">Crafted with champagne elegance & transparent engineering</span>
            <button
              onClick={scrollToTop}
              className="p-2 rounded-full bg-[#2C2D30] hover:bg-[#C5A059] text-white transition-all inline-flex items-center justify-center cursor-pointer"
              aria-label="Scroll back to top"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
};
