import React from 'react';
import { useApp } from '../context/AppContext';
import {
  CheckCircle2,
  Printer,
  X,
} from 'lucide-react';

export const OrderConfirmationModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    selectedOrder,
    formatPrice,
  } = useApp();

  if (activeModal !== 'order-confirmation' || !selectedOrder) return null;

  const handlePrint = () => {
    window.print();
  };

  const isBank = selectedOrder.paymentMethod === 'bank_transfer';
  const isPaid = selectedOrder.paymentStatus === 'Paid';
  const isUnderReview = selectedOrder.paymentStatus === 'Payment Under Review';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-10 border border-[#E8E3D7] shadow-2xl relative my-auto max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#F0EBE1] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif text-xl text-[#2C2D30] font-normal">
                Pre-Launch Order Recorded
              </h3>
              <span className="text-[10px] uppercase tracking-wider text-[#878A94]">
                GEMUZU Pre-Launch Preview Reference
              </span>
            </div>
          </div>

          <button
            onClick={closeModal}
            className="p-1 text-stone-400 hover:text-stone-700"
            aria-label="Close confirmation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Receipt Body */}
        <div className="flex-1 min-h-0 overflow-y-auto py-5 space-y-5 text-xs">
          
          {/* Status Plaque */}
          <div className="text-center p-6 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-2">
            <span className="text-[10px] uppercase tracking-widest font-semibold text-[#A17D38]">
              Order Reference Number
            </span>
            <div className="font-serif text-3xl text-[#2C2D30] tracking-wider">
              {selectedOrder.orderNumber}
            </div>

            <div className="flex items-center justify-center gap-2 pt-1">
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                  isPaid
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                }`}
              >
                {isPaid
                  ? '✓ Payment Verified'
                  : isUnderReview
                  ? '⏳ Bank Payment Under Review'
                  : '⏳ Awaiting Payment Verification'}
              </span>
            </div>

            <p className="text-xs text-[#595B64] max-w-md mx-auto pt-1 font-light leading-relaxed">
              {isPaid
                ? 'A verified payment confirmation has been registered under your account. Your package is entering our international fulfillment queue.'
                : isBank
                ? 'Your transfer evidence has been received and is pending manual verification by our team. Your order will update to "Paid" once confirmed.'
                : 'Your order has been recorded and is awaiting online gateway confirmation or settlement instructions from our desk.'}
            </p>
          </div>

          {/* Customer & Delivery Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-white border border-[#E8E3D7]">
            <div>
              <span className="text-[10px] uppercase font-bold text-[#878A94] block">Patron & Destination</span>
              <p className="font-semibold text-[#2C2D30] mt-0.5">{selectedOrder.customer.fullName}</p>
              <p className="text-[#595B64]">{selectedOrder.customer.email}</p>
              <p className="text-[#595B64]">{selectedOrder.customer.phone}</p>
              <p className="text-[#595B64] mt-1">{selectedOrder.customer.addressLine1}, {selectedOrder.customer.city}, {selectedOrder.customer.country}</p>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-[#878A94] block">Planned Fulfillment Details</span>
              <p className="font-semibold text-[#2C2D30] mt-0.5">{selectedOrder.courierName || 'Courier pending launch confirmation'}</p>
              <p className="text-[#595B64]">Reference: <span className="font-mono text-xs">{selectedOrder.trackingNumber}</span></p>
              <p className="text-[#878A94] text-[11px] mt-1">Status: {selectedOrder.estimatedDelivery || 'Pending commercial launch'}</p>
            </div>
          </div>

          {/* Purchased Items List */}
          <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-2">
            <span className="text-[10px] uppercase font-bold text-[#878A94] block">Preview Summary</span>
            
            <div className="divide-y divide-[#EAE6DD]">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img src={item.image} alt={item.title} className="w-10 h-10 rounded-lg object-contain p-1 bg-white border border-[#EAE6DD]" />
                    <div>
                      <span className="font-medium text-[#2C2D30] block">{item.title}</span>
                      <span className="text-[11px] text-[#878A94]">Qty: {item.quantity}</span>
                    </div>
                  </div>
                  <span className="font-semibold text-[#2C2D30]">
                    {formatPrice(item.unitPrice * item.quantity, selectedOrder.currency)}
                  </span>
                </div>
              ))}

              <div className="pt-2 flex justify-between font-serif text-base font-medium text-[#2C2D30]">
                <span>Total Amount</span>
                <span>{formatPrice(selectedOrder.totalAmount, selectedOrder.currency)}</span>
              </div>
            </div>
          </div>

        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-[#F0EBE1] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            onClick={handlePrint}
            className="px-4 py-2.5 rounded-xl border border-[#DCD7CD] bg-white hover:border-[#2C2D30] text-xs text-[#2C2D30] flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#C5A059]" />
            <span>Print Official Receipt</span>
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <a
              href="mailto:gemuzupersonalelectrolysis@gmail.com"
              className="text-[11px] text-[#595B64] hover:text-[#A17D38] transition-colors"
            >
              Updates sent via email · Support
            </a>
            <button
              onClick={closeModal}
              className="px-6 py-2.5 rounded-full text-xs uppercase tracking-wider font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <span>Return to Store</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
