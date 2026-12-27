import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { X, ShieldCheck, FileText, Mail, Printer, Clock } from 'lucide-react';

export const PolicyModals: React.FC = () => {
  const {
    activeModal,
    closeModal,
    lastReservation,
    requestRefund,
    submitOrderRefundRequest,
    storeSettings,
  } = useApp();
  const [viewingEmailPreview, setViewingEmailPreview] = useState(false);
  const [showRefundForm, setShowRefundForm] = useState(false);
  const [refundResNum, setRefundResNum] = useState('');
  const [refundEmail, setRefundEmail] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [refundResult, setRefundResult] = useState<string | null>(null);

  const POLICY_MODAL_KEYS = ['privacy', 'terms', 'refund-policy', 'disclaimer', 'receipt'];
  if (!activeModal || !POLICY_MODAL_KEYS.includes(activeModal)) return null;

  const supportEmail = storeSettings?.supportEmail || 'gemuzupersonalelectrolysis@gmail.com';

  const modalTitle =
    activeModal === 'privacy'
      ? 'Privacy Policy'
      : activeModal === 'terms'
      ? 'Terms & Conditions'
      : activeModal === 'refund-policy'
      ? 'Planned Returns & Refund Policy'
      : activeModal === 'disclaimer'
      ? 'Product Status & Safety Notice'
      : 'Payment Confirmation';

  const handleRefundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = refundResNum.trim();
    const mail = refundEmail.trim();
    if (!ref || !mail) return;
    setRefundSubmitting(true);
    setRefundResult(null);

    try {
      if (ref.toUpperCase().startsWith('GMZ-ORD-')) {
        const orderRes = await submitOrderRefundRequest(
          ref,
          refundReason.trim() || 'Requested via Official Refund Portal',
          `Billing Email: ${mail}`
        );
        setRefundResult(orderRes.message);
      } else {
        const res = await requestRefund(ref, mail, refundReason);
        setRefundResult(res.message);
      }
      setRefundResNum('');
      setRefundEmail('');
      setRefundReason('');
    } finally {
      setRefundSubmitting(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
    >
      <div className="bg-white rounded-3xl max-w-3xl w-full p-5 sm:p-10 border border-[#E8E3D7] shadow-2xl relative my-auto max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#F0EBE1] shrink-0 gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#FAF9F6] border border-[#C5A059] flex items-center justify-center text-[#C5A059] shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-lg sm:text-xl text-[#2C2D30] font-normal leading-snug">
                {modalTitle}
              </h3>
              <span className="text-[10px] uppercase tracking-wider text-[#878A94] block">
                GEMUZU BEAUTYCARE CONCEPTS • Governance &amp; Pre-Launch Notices
              </span>
            </div>
          </div>

          <button
            onClick={closeModal}
            className="w-8 h-8 rounded-full bg-[#FAF9F6] hover:bg-stone-200 text-stone-500 hover:text-stone-800 flex items-center justify-center text-sm transition-colors cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 min-h-0 overflow-y-auto py-5 text-xs sm:text-sm text-[#595B64] leading-relaxed space-y-4 font-light">
          
          {/* PRIVACY POLICY */}
          {activeModal === 'privacy' && (
            <div className="space-y-4">
              <p>
                <strong>Status:</strong> Effective for Waiting List, Customer Accounts &amp; Website Inquiries
              </p>
              <h4 className="font-serif text-base text-[#2C2D30] font-medium pt-2">
                1. Information We Collect
              </h4>
              <p>
                When you join the waiting list, subscribe to updates, create a customer account, or send an inquiry, we collect only the details you provide—such as your full name, email address, country of residence, and message content.
              </p>
              <h4 className="font-serif text-base text-[#2C2D30] font-medium pt-2">
                2. How We Use Your Information
              </h4>
              <p>
                Your information is used strictly to share development milestones, launch announcements, respond to inquiries, and manage your customer account. We never sell, rent, or trade your personal data.
              </p>
              <h4 className="font-serif text-base text-[#2C2D30] font-medium pt-2">
                3. Security &amp; Access Control
              </h4>
              <p>
                Customer records are protected using authenticated access controls and Row Level Security. Payment provider integrations operate in preview/test mode until commercial launch.
              </p>
              <h4 className="font-serif text-base text-[#2C2D30] font-medium pt-2">
                4. Your Data Rights
              </h4>
              <p>
                You may request access to, updates to, or deletion of your personal records at any time through your Customer Dashboard or by writing to{' '}
                <a href={`mailto:${supportEmail}`} className="text-[#A17D38] underline">
                  {supportEmail}
                </a>.
              </p>
            </div>
          )}

          {/* TERMS AND CONDITIONS */}
          {activeModal === 'terms' && (
            <div className="space-y-4">
              <p>
                <strong>Pre-Launch Terms Notice:</strong> By using the GEMUZU website, joining the waiting list, or exploring the storefront preview, you agree to these terms.
              </p>
              <h4 className="font-serif text-base text-[#2C2D30] font-medium pt-2">
                1. Product In Development
              </h4>
              <p>
                The GEMUZU Personal Electrolysis Device is currently in development (IN DEVELOPMENT — COMING SOON). Displayed product pricing, multi-currency conversions, technology descriptions, and storefront checkout flows are provided for informational preview and testing purposes prior to commercial launch.
              </p>
              <h4 className="font-serif text-base text-[#2C2D30] font-medium pt-2">
                2. Waiting List Registrations
              </h4>
              <p>
                Joining the GEMUZU waiting list is free and non-binding. It does not create a binding purchase contract, obligation, or guaranteed delivery date.
              </p>
              <h4 className="font-serif text-base text-[#2C2D30] font-medium pt-2">
                3. Commercial Policies &amp; Intellectual Property
              </h4>
              <p>
                Full commercial terms of sale, finalized electrical specifications, warranty terms, and consumer returns policies will be published prior to official commercial launch. All GEMUZU PERSONAL ELECTROLYSIS brand assets and documentation remain the intellectual property of GEMUZU BEAUTYCARE CONCEPTS.
              </p>
            </div>
          )}

          {/* REFUND & CANCELLATION POLICY */}
          {activeModal === 'refund-policy' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E5C07B]/50 flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#C5A059] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-xs uppercase tracking-wider text-[#2C2D30] block">
                    Future Commercial Launch Policy (Pending Product Release)
                  </strong>
                  <p className="text-xs text-[#595B64] mt-0.5">
                    Because the GEMUZU Personal Electrolysis Device is currently in development, commercial sales and fulfillment have not launched. Final returns, cancellation, and refund windows will be published once testing, regulatory preparation, and launch readiness are completed.
                  </p>
                </div>
              </div>

              <h4 className="font-serif text-base text-[#2C2D30] font-medium pt-2">
                1. Pre-Launch Status &amp; Waiting List
              </h4>
              <p>
                No payment is required to join the GEMUZU waiting list. Any storefront checkout flows visible on the website operate strictly in pre-launch preview / test mode prior to commercial release.
              </p>

              <h4 className="font-serif text-base text-[#2C2D30] font-medium pt-2">
                2. Refund Request Intake (For Logged Test or Inquiries)
              </h4>
              <p>
                For any recorded reference or pre-launch inquiry, you may contact{' '}
                <a href={`mailto:${supportEmail}`} className="text-[#A17D38] underline">
                  {supportEmail}
                </a>{' '}
                or submit a request below.
              </p>

              {/* Interactive Refund Request Form */}
              <div className="mt-4 p-5 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#C5A059]" />
                    <span className="font-serif font-medium text-sm text-[#2C2D30]">
                      Submit a Refund or Cancellation Request
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRefundForm(!showRefundForm)}
                    className="text-xs text-[#A17D38] hover:underline font-semibold cursor-pointer"
                  >
                    {showRefundForm ? 'Hide Form' : 'Open Request Form'}
                  </button>
                </div>

                {showRefundForm && (
                  <form
                    onSubmit={handleRefundSubmit}
                    className="space-y-3 pt-2 border-t border-[#EAE6DD]"
                  >
                    {refundResult && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs leading-relaxed">
                        {refundResult}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold uppercase tracking-wider text-[#2C2D30]">
                          Reference Number *
                        </label>
                        <input
                          type="text"
                          required
                          value={refundResNum}
                          onChange={(e) => setRefundResNum(e.target.value)}
                          placeholder="e.g. GMZ-ORD-10421"
                          className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold uppercase tracking-wider text-[#2C2D30]">
                          Email *
                        </label>
                        <input
                          type="email"
                          required
                          value={refundEmail}
                          onChange={(e) => setRefundEmail(e.target.value)}
                          placeholder="your-email@example.com"
                          className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold uppercase tracking-wider text-[#2C2D30]">
                        Reason / Notes (Optional)
                      </label>
                      <input
                        type="text"
                        value={refundReason}
                        onChange={(e) => setRefundReason(e.target.value)}
                        placeholder="Optional details..."
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30]"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-[#878A94]">
                        Requests are reviewed by the GEMUZU team.
                      </span>
                      <button
                        type="submit"
                        disabled={refundSubmitting}
                        className="px-4 py-2 rounded-xl bg-[#2C2D30] text-white hover:bg-[#C5A059] text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {refundSubmitting ? 'Submitting...' : 'Submit Request'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* PRODUCT STATUS & SAFETY NOTICE */}
          {activeModal === 'disclaimer' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E5C07B]/60 text-[#2C2D30] text-xs">
                <strong>Development &amp; Personal-Care Notice:</strong> The GEMUZU Personal Electrolysis Device is currently in development and is intended as a personal-care device, not a medical treatment device.
              </div>

              <p>
                Key pre-release technical and safety notices:
              </p>
              <ul className="list-disc list-inside space-y-2">
                <li>The device is being developed as a direct plug-in-powered system (not rechargeable). Final electrical ratings, adapter specifications, and regional certifications will be confirmed prior to commercial release.</li>
                <li>The three planned operating modes—Electrolysis (electrical energy), Thermolysis (heat-based energy), and Blend (combined)—remain subject to ongoing engineering testing and validation.</li>
                <li>Full user safety guidelines, contraindications, and hygienic probe instructions will be supplied with the finalized commercial device.</li>
              </ul>
            </div>
          )}

          {/* RECEIPT MODAL */}
          {activeModal === 'receipt' && (
            <div className="space-y-6">
              {viewingEmailPreview ? (
                <div className="p-6 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-4 font-sans text-xs">
                  <div className="border-b border-[#EAE6DD] pb-3 space-y-1">
                    <p className="text-[11px] text-[#878A94]">
                      <strong>From:</strong> GEMUZU &lt;{supportEmail}&gt;
                    </p>
                    <p className="text-[11px] text-[#878A94]">
                      <strong>To:</strong> {lastReservation?.fullName} &lt;{lastReservation?.email}&gt;
                    </p>
                    <p className="text-[11px] text-[#2C2D30] font-semibold">
                      <strong>Subject:</strong> Reference Recorded: #{lastReservation?.reservationNumber} • GEMUZU
                    </p>
                  </div>

                  <div className="space-y-3 text-[#2C2D30] leading-relaxed pt-2">
                    <p>Dear {lastReservation?.fullName},</p>
                    <p>
                      Your reference for <strong>{lastReservation?.formattedAmount}</strong> ({lastReservation?.paymentMethod}) has been recorded in pre-launch preview mode.
                    </p>
                    <div className="p-3 bg-white rounded-xl border border-[#E2DDD2] space-y-1">
                      <p><strong>Reference Number:</strong> {lastReservation?.reservationNumber}</p>
                      <p><strong>Country / Region:</strong> {lastReservation?.country}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EAE6DD] flex justify-end">
                    <button
                      onClick={() => setViewingEmailPreview(false)}
                      className="text-xs text-[#A17D38] underline font-medium cursor-pointer"
                    >
                      ← Back to Receipt
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="text-center pb-4 border-b border-[#F0EBE1] space-y-1">
                    <h4 className="font-serif text-2xl text-[#2C2D30] mt-2">
                      Reference #{lastReservation?.reservationNumber || 'Pending Reference'}
                    </h4>
                    <p className="text-xs text-[#878A94]">
                      Recorded on {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs bg-[#FAF9F6] p-4 rounded-2xl border border-[#E8E3D7]">
                    <div>
                      <span className="text-[#878A94] block text-[10px] uppercase">Name</span>
                      <strong className="text-[#2C2D30]">{lastReservation?.fullName || 'Not specified'}</strong>
                    </div>
                    <div>
                      <span className="text-[#878A94] block text-[10px] uppercase">Email</span>
                      <strong className="text-[#2C2D30]">{lastReservation?.email || 'Not specified'}</strong>
                    </div>
                    <div>
                      <span className="text-[#878A94] block text-[10px] uppercase">Amount</span>
                      <strong className="text-[#A17D38] text-sm">
                        {lastReservation?.formattedAmount || '—'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#878A94] block text-[10px] uppercase">Method</span>
                      <strong className="text-[#2C2D30]">
                        {lastReservation?.paymentMethod || '—'}
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      onClick={() => setViewingEmailPreview(true)}
                      className="text-xs text-[#A17D38] hover:text-[#2C2D30] font-medium flex items-center gap-1.5 underline cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>View Copy</span>
                    </button>

                    <button
                      onClick={() => window.print()}
                      className="px-4 py-2 rounded-xl border border-[#DCD7CD] hover:border-[#2C2D30] text-xs text-[#2C2D30] flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-[#F0EBE1] flex items-center justify-between text-xs shrink-0">
          <span className="text-[#878A94]">GEMUZU BEAUTYCARE CONCEPTS • Privacy, Terms &amp; Launch Disclosures</span>
          <button
            onClick={closeModal}
            className="px-5 py-2 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
