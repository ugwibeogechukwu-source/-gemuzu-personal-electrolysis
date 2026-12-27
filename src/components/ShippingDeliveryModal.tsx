import React from 'react';
import { useApp } from '../context/AppContext';
import { Truck, X, Clock } from 'lucide-react';

export const ShippingDeliveryModal: React.FC = () => {
  const { activeModal, closeModal } = useApp();

  if (activeModal !== 'shipping') return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
    >
      <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 border border-[#E8E3D7] shadow-2xl relative my-auto max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#F0EBE1] shrink-0 gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#FAF9F6] border border-[#C5A059] flex items-center justify-center text-[#C5A059] shrink-0">
              <Truck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg sm:text-xl text-[#2C2D30] font-normal">
                Planned Shipping &amp; Delivery Policy
              </h3>
              <span className="text-[10px] uppercase tracking-wider text-[#878A94] block">
                Pre-Launch Policy Notice · Pending Commercial Release
              </span>
            </div>
          </div>

          <button
            onClick={closeModal}
            className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 cursor-pointer shrink-0"
            aria-label="Close shipping guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto py-5 space-y-6 text-xs sm:text-sm text-[#595B64] font-light leading-relaxed">
          
          <div className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#E5C07B]/50 space-y-2 flex items-start gap-3">
            <Clock className="w-5 h-5 text-[#C5A059] shrink-0 mt-0.5" />
            <div>
              <strong className="text-xs uppercase tracking-wider font-semibold text-[#2C2D30] block">
                Product Currently In Development
              </strong>
              <p className="text-xs text-[#595B64] mt-1">
                The GEMUZU Personal Electrolysis Device is currently undergoing engineering testing, validation, and manufacturing preparation. Commercial fulfillment and courier dispatch have not yet commenced. The information below outlines our planned delivery framework ahead of official launch.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-serif text-base text-[#2C2D30] font-medium">
              Intended Target Regions (Pending Launch Confirmation)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-white border border-[#E8E3D7] space-y-1">
                <span className="font-semibold text-[#2C2D30] block">🇳🇬 Nigeria</span>
                <p className="text-[#595B64]">
                  Domestic courier partners and delivery timeframes will be confirmed and published prior to commercial release.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E8E3D7] space-y-1">
                <span className="font-semibold text-[#2C2D30] block">🇬🇧 United Kingdom &amp; Europe</span>
                <p className="text-[#595B64]">
                  Tracked regional fulfillment options and compliance clearances will be finalized prior to launch.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E8E3D7] space-y-1">
                <span className="font-semibold text-[#2C2D30] block">🇺🇸 United States &amp; Canada</span>
                <p className="text-[#595B64]">
                  International courier logistics and customs documentation procedures will be confirmed ahead of availability.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#E8E3D7] space-y-1">
                <span className="font-semibold text-[#2C2D30] block">🌐 Other International Destinations</span>
                <p className="text-[#595B64]">
                  Additional international routes, shipping rates, and transit estimates will be announced based on regional regulatory readiness.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-serif text-base text-[#2C2D30] font-medium">
              Customs, Duties &amp; Pre-Launch Notifications
            </h4>
            <p className="text-xs text-[#595B64]">
              Once manufacturing and regional regulatory approvals are completed, exact shipping charges, courier carriers, and applicable import tax terms will be displayed transparently at checkout before payment. Registered waiting list members will receive priority notification when commercial shipping opens.
            </p>
          </div>

        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-[#F0EBE1] flex items-center justify-between text-xs shrink-0">
          <span className="text-[#878A94]">GEMUZU Pre-Launch Logistics Notice</span>
          <button
            onClick={closeModal}
            className="px-5 py-2 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-colors cursor-pointer"
          >
            Close Guide
          </button>
        </div>

      </div>
    </div>
  );
};
