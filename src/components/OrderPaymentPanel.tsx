import React, { useEffect, useMemo, useState } from 'react';
import { OrderInstalmentPayment, OrderRecord } from '../types';
import {
  computeOrderPaymentSummary,
  downloadElectronicReceipt,
  ElectronicReceiptData,
  formatCurrencySimple,
  getPaymentPlanLabel,
} from '../lib/instalments';
import { fetchOrderPaymentsFromSupabase } from '../lib/supabase';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';

interface OrderPaymentPanelProps {
  order: OrderRecord;
  mode?: 'customer' | 'admin';
  refreshKey?: number;
  onPaymentsLoaded?: (payments: OrderInstalmentPayment[]) => void;
}

export const OrderPaymentPanel: React.FC<OrderPaymentPanelProps> = ({
  order,
  mode = 'customer',
  refreshKey = 0,
  onPaymentsLoaded,
}) => {
  const [payments, setPayments] = useState<OrderInstalmentPayment[]>([]);
  const [loading, setLoading] = useState(false);
  const [gatewayConfig, setGatewayConfig] = useState<{
    paystackConfigured: boolean;
    stripeConfigured: boolean;
  }>({ paystackConfigured: false, stripeConfigured: false });
  const [payLoading, setPayLoading] = useState<'paystack' | 'stripe' | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<ElectronicReceiptData | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchOrderPaymentsFromSupabase(order.orderNumber)
      .then((rows) => {
        if (cancelled) return;
        const list = Array.isArray(rows) ? rows : [];
        setPayments(list);
        onPaymentsLoaded?.(list);
      })
      .catch(() => {
        if (!cancelled) setPayments([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    if (mode === 'customer') {
      fetch('/api/payments/config')
        .then((r) => (r.ok ? r.json() : null))
        .then((cfg) => {
          if (!cancelled && cfg) {
            setGatewayConfig({
              paystackConfigured: Boolean(cfg.paystackConfigured),
              stripeConfigured: Boolean(cfg.stripeConfigured),
            });
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [order.orderNumber, mode, refreshKey]);

  const summary = useMemo(() => {
    const computed = computeOrderPaymentSummary(
      order.totalAmount,
      order.paymentPlan || 'full',
      order.currency,
      payments,
      order.createdAt,
      order.instalmentSchedule
    );

    // If order_payments rows haven't synced yet but server columns exist on order, reflect accurately
    if (payments.length === 0 && typeof order.totalPaid === 'number' && order.totalPaid > 0) {
      const totalPaid = Math.min(order.totalAmount, order.totalPaid);
      const remainingBalance =
        typeof order.outstandingBalance === 'number'
          ? Math.max(0, order.outstandingBalance)
          : Math.max(0, order.totalAmount - totalPaid);
      return {
        ...computed,
        totalPaid,
        remainingBalance,
        completedInstalments: order.completedInstalments ?? computed.completedInstalments,
        isFullyPaid: remainingBalance <= 0.01,
        nextPaymentAmount:
          order.nextPaymentAmount !== undefined ? order.nextPaymentAmount : remainingBalance,
        nextPaymentDueDate: order.nextPaymentDueDate ?? computed.nextPaymentDueDate,
      };
    }

    return computed;
  }, [order, payments]);

  const progressPct =
    summary.totalAmount > 0
      ? Math.min(100, Math.round((summary.totalPaid / summary.totalAmount) * 100))
      : 0;

  const verifiedPayments = payments.filter((p) => p.status === 'Paid');

  const buildReceiptForPayment = (payment: OrderInstalmentPayment): ElectronicReceiptData => {
    // Running balance as of this payment
    const paidUpTo = verifiedPayments
      .filter((p) => p.instalmentNumber <= payment.instalmentNumber)
      .reduce((acc, p) => acc + (Number(p.amount) || 0), 0);
    const balanceAfter = Math.max(0, summary.totalAmount - paidUpTo);

    return {
      receiptNumber: payment.receiptNumber || `GMZ-RCP-${payment.instalmentNumber}`,
      customerName: payment.customerName || order.customer.fullName,
      orderNumber: order.orderNumber,
      transactionReference: payment.providerReference,
      paymentDate: payment.paidAt || payment.createdAt,
      amountPaid: payment.amount,
      currency: payment.currency || order.currency,
      paymentMethod: payment.paymentMethod,
      paymentPlan: payment.paymentPlan || summary.paymentPlan,
      instalmentNumber: payment.instalmentNumber,
      totalInstalments: payment.totalInstalments || summary.totalInstalments,
      outstandingBalance: balanceAfter,
    };
  };

  const handlePayNextInstalment = async (gateway: 'paystack' | 'stripe') => {
    setPayError(null);
    if (summary.isFullyPaid || summary.nextPaymentAmount <= 0) return;

    setPayLoading(gateway);
    try {
      const nextNum = summary.nextInstalmentNumber || summary.completedInstalments + 1;

      if (gateway === 'paystack') {
        const callbackUrl = `${window.location.origin}/?payment_verify=paystack&order=${encodeURIComponent(order.orderNumber)}`;
        const res = await fetch('/api/payments/paystack/initialize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: order.customer.email,
            amount: summary.nextPaymentAmount,
            currency: order.currency,
            orderNumber: order.orderNumber,
            paymentPlan: summary.paymentPlan,
            instalmentNumber: nextNum,
            totalInstalments: summary.totalInstalments,
            callbackUrl,
          }),
        });
        const data = await res.json();
        if (data.success && data.authorizationUrl) {
          window.location.href = data.authorizationUrl;
          return;
        }
        setPayError(data.message || 'Unable to start Paystack payment right now.');
      } else {
        const successUrl = `${window.location.origin}/?payment_verify=stripe&session_id={CHECKOUT_SESSION_ID}&order=${encodeURIComponent(order.orderNumber)}`;
        const cancelUrl = `${window.location.origin}/?payment_cancelled=${encodeURIComponent(order.orderNumber)}`;
        const res = await fetch('/api/payments/stripe/create-checkout-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: order.customer.email,
            amount: summary.nextPaymentAmount,
            currency: order.currency,
            orderNumber: order.orderNumber,
            paymentPlan: summary.paymentPlan,
            instalmentNumber: nextNum,
            totalInstalments: summary.totalInstalments,
            items: order.items,
            successUrl,
            cancelUrl,
          }),
        });
        const data = await res.json();
        if (data.success && data.url) {
          window.location.href = data.url;
          return;
        }
        setPayError(data.message || 'Unable to start Stripe checkout right now.');
      }
    } catch {
      setPayError('Network error connecting to payment server.');
    } finally {
      setPayLoading(null);
    }
  };

  return (
    <div className="p-4 rounded-2xl bg-white border border-[#E8E3D7] space-y-4 text-xs">
      {/* Top Header & Plan */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#F0EBE1]">
        <div>
          <span className="text-[10px] uppercase tracking-wider font-bold text-[#A17D38] block">
            Payment Plan &amp; Balance
          </span>
          <span className="font-semibold text-[#2C2D30]">
            {getPaymentPlanLabel(summary.paymentPlan)}
          </span>
        </div>
        <span
          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
            summary.isFullyPaid
              ? 'bg-emerald-100 text-emerald-800'
              : summary.totalPaid > 0
              ? 'bg-amber-100 text-amber-800'
              : 'bg-stone-100 text-stone-700'
          }`}
        >
          {summary.isFullyPaid
            ? 'Fully Paid'
            : summary.totalPaid > 0
            ? `Partially Paid (${summary.completedInstalments}/${summary.totalInstalments})`
            : order.paymentStatus}
        </span>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#E8E3D7]">
          <span className="text-[10px] text-[#878A94] block">Total Price</span>
          <strong className="text-sm text-[#2C2D30] tabular-nums">
            {formatCurrencySimple(summary.totalAmount, order.currency)}
          </strong>
        </div>
        <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
          <span className="text-[10px] text-emerald-800 block">Total Paid</span>
          <strong className="text-sm text-emerald-900 tabular-nums">
            {formatCurrencySimple(summary.totalPaid, order.currency)}
          </strong>
        </div>
        <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/80">
          <span className="text-[10px] text-amber-800 block">Remaining Balance</span>
          <strong className="text-sm text-amber-900 tabular-nums">
            {formatCurrencySimple(summary.remainingBalance, order.currency)}
          </strong>
        </div>
        <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#E8E3D7]">
          <span className="text-[10px] text-[#878A94] block">Instalments Completed</span>
          <strong className="text-sm text-[#2C2D30] tabular-nums">
            {summary.completedInstalments} / {summary.totalInstalments}
          </strong>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-[10px] text-[#878A94]">
          <span>Payment Progress</span>
          <span className="font-semibold text-[#2C2D30]">{progressPct}%</span>
        </div>
        <div className="h-2 rounded-full bg-[#F0EBE1] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              summary.isFullyPaid ? 'bg-emerald-600' : 'bg-[#C5A059]'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Next Payment Due & Customer Action */}
      {!summary.isFullyPaid && summary.remainingBalance > 0 && order.orderStatus !== 'Cancelled' && (
        <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E5C07B]/70 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#C5A059] shrink-0" />
              <div>
                <span className="font-semibold text-[#2C2D30] block">
                  Next Due: {formatCurrencySimple(summary.nextPaymentAmount, order.currency)}
                  {summary.totalInstalments > 1 && summary.nextInstalmentNumber
                    ? ` (Instalment ${summary.nextInstalmentNumber} of ${summary.totalInstalments})`
                    : ''}
                </span>
                <span className="text-[10px] text-[#878A94]">
                  {summary.nextPaymentDueDate
                    ? `Scheduled due date: ${new Date(summary.nextPaymentDueDate).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}`
                    : 'Payment awaiting gateway or admin verification'}
                </span>
              </div>
            </div>

            {mode === 'customer' && (
              <div className="flex flex-wrap items-center gap-2">
                {gatewayConfig.paystackConfigured && (
                  <button
                    type="button"
                    disabled={payLoading !== null}
                    onClick={() => handlePayNextInstalment('paystack')}
                    className="px-3.5 py-2 rounded-full bg-[#0AA5FF] text-white font-semibold text-[11px] hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {payLoading === 'paystack' ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <CreditCard className="w-3 h-3" />
                    )}
                    <span>Pay via Paystack</span>
                  </button>
                )}
                {gatewayConfig.stripeConfigured && (
                  <button
                    type="button"
                    disabled={payLoading !== null}
                    onClick={() => handlePayNextInstalment('stripe')}
                    className="px-3.5 py-2 rounded-full bg-[#635BFF] text-white font-semibold text-[11px] hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {payLoading === 'stripe' ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <CreditCard className="w-3 h-3" />
                    )}
                    <span>Pay via Stripe</span>
                  </button>
                )}
                {!gatewayConfig.paystackConfigured && !gatewayConfig.stripeConfigured && (
                  <span className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                    Contact gemuzupersonalelectrolysis@gmail.com to complete payment
                  </span>
                )}
              </div>
            )}
          </div>
          {payError && (
            <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-lg">
              {payError}
            </p>
          )}
        </div>
      )}

      {/* Instalment Schedule Overview */}
      {summary.schedule.length > 1 && (
        <div className="space-y-1.5">
          <span className="text-[10px] uppercase tracking-wider font-bold text-[#878A94] block">
            Instalment Schedule
          </span>
          <div className="divide-y divide-[#F0EBE1] border border-[#F0EBE1] rounded-xl overflow-hidden">
            {summary.schedule.map((item) => (
              <div
                key={item.instalmentNumber}
                className="px-3 py-2 flex items-center justify-between gap-2 bg-[#FAF9F6]/60"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {item.status === 'Paid' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <span className="font-medium text-[#2C2D30] block truncate">{item.label}</span>
                    <span className="text-[10px] text-[#878A94]">
                      {item.status === 'Paid' && item.paidAt
                        ? `Paid ${new Date(item.paidAt).toLocaleDateString('en-US')}`
                        : `Due ${new Date(item.dueDate).toLocaleDateString('en-US')}`}
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-semibold text-[#2C2D30] tabular-nums block">
                    {formatCurrencySimple(item.amount, order.currency)}
                  </span>
                  <span
                    className={`text-[9px] uppercase font-bold ${
                      item.status === 'Paid' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Verified Payment History & Receipts */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider font-bold text-[#878A94] flex items-center gap-1">
            <FileText className="w-3 h-3 text-[#C5A059]" />
            Verified Payment History &amp; Electronic Receipts
          </span>
          {loading && <RefreshCw className="w-3 h-3 animate-spin text-stone-400" />}
        </div>

        {verifiedPayments.length === 0 ? (
          <p className="text-[11px] text-[#878A94] bg-[#FAF9F6] border border-[#F0EBE1] rounded-xl px-3 py-2.5">
            No verified payments recorded yet. Electronic receipts are generated automatically once a payment is confirmed by the payment gateway or authorized administrator.
          </p>
        ) : (
          <div className="space-y-2">
            {verifiedPayments.map((payment) => {
              const receiptData = buildReceiptForPayment(payment);
              return (
                <div
                  key={payment.id}
                  className="p-3 rounded-xl bg-[#FAF9F6] border border-[#E8E3D7] flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <strong className="text-[#2C2D30]">
                        {formatCurrencySimple(payment.amount, payment.currency)}
                      </strong>
                      <span className="text-[10px] text-[#878A94]">
                        {payment.paymentPlan === 'full'
                          ? 'Full Payment'
                          : `Instalment ${payment.instalmentNumber}/${payment.totalInstalments}`}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#878A94] truncate">
                      {new Date(payment.paidAt || payment.createdAt).toLocaleString('en-US')} •{' '}
                      {payment.paymentMethod} • Ref: {payment.providerReference}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveReceipt(receiptData)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DCD7CD] hover:border-[#C5A059] text-[#2C2D30] font-medium text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>View Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadElectronicReceipt(receiptData)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#2C2D30] hover:bg-[#C5A059] text-white font-medium text-[10px] flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Electronic Receipt Modal */}
      {activeReceipt && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-xs p-3"
          onClick={() => setActiveReceipt(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full border border-[#E8E3D7] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#2C2D30] text-[#FAF9F6] px-6 py-5 flex items-start justify-between gap-3">
              <div>
                <h4 className="font-serif text-xl tracking-[0.2em]">GEMUZU</h4>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#E5C07B] mt-0.5">
                  GEMUZU BEAUTYCARE CONCEPTS • Official Receipt
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="p-1 text-stone-300 hover:text-white cursor-pointer"
                aria-label="Close receipt"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-2 text-xs">
              {[
                ['Receipt Number', activeReceipt.receiptNumber],
                ['Business Name', 'GEMUZU BEAUTYCARE CONCEPTS'],
                ['Customer Full Name', activeReceipt.customerName],
                ['Order Number', activeReceipt.orderNumber],
                ['Transaction Reference', activeReceipt.transactionReference],
                ['Payment Date', new Date(activeReceipt.paymentDate).toLocaleString('en-US')],
                ['Payment Method', activeReceipt.paymentMethod],
                ['Selected Payment Plan', getPaymentPlanLabel(activeReceipt.paymentPlan)],
                [
                  'Instalment',
                  activeReceipt.paymentPlan === 'full' || !activeReceipt.instalmentNumber
                    ? 'Full Payment (1 of 1)'
                    : `Instalment ${activeReceipt.instalmentNumber} of ${activeReceipt.totalInstalments}`,
                ],
                ['Amount Paid', formatCurrencySimple(activeReceipt.amountPaid, activeReceipt.currency)],
                [
                  'Outstanding Balance',
                  formatCurrencySimple(activeReceipt.outstandingBalance, activeReceipt.currency),
                ],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-3 py-1.5 border-b border-[#F0EBE1] last:border-b-0"
                >
                  <span className="text-[#878A94]">{label}</span>
                  <span className="font-semibold text-[#2C2D30] text-right">{val}</span>
                </div>
              ))}
              <div className="mt-3 p-3 rounded-xl bg-[#FAF8F3] border border-[#E5C07B]/60 text-[11px] text-[#595B64]">
                Estimated order-based international fulfilment and delivery timeframe:{' '}
                <strong>30–60 days</strong> following applicable payment and processing requirements.
              </div>
              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => downloadElectronicReceipt(activeReceipt)}
                  className="px-4 py-2 rounded-full bg-[#2C2D30] hover:bg-[#C5A059] text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Receipt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
