import { CurrencyCode, InstalmentScheduleItem, OrderInstalmentPayment, PaymentPlanType } from '../types';

export function roundCurrency(amount: number, currency: CurrencyCode | string = 'USD'): number {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (String(currency).toUpperCase() === 'NGN') {
    return Math.round(safe);
  }
  return Math.round((safe + Number.EPSILON) * 100) / 100;
}

export function getInstalmentCount(plan?: PaymentPlanType): number {
  if (plan === '2_instalments') return 2;
  if (plan === '3_instalments') return 3;
  return 1;
}

export function getPaymentPlanLabel(plan?: PaymentPlanType): string {
  switch (plan) {
    case '2_instalments':
      return 'Pay in 2 Instalments (50% / 50%)';
    case '3_instalments':
      return 'Pay in 3 Instalments (~33.33% / ~33.33% / Balance)';
    default:
      return 'Pay in Full (100%)';
  }
}

export function buildInstalmentSchedule(
  totalAmount: number,
  plan: PaymentPlanType,
  currency: CurrencyCode | string = 'USD',
  baseDateIso?: string
): InstalmentScheduleItem[] {
  const total = Math.max(0, roundCurrency(totalAmount, currency));
  const baseDate = baseDateIso ? new Date(baseDateIso) : new Date();

  const addDays = (days: number) => {
    const d = new Date(baseDate.getTime());
    d.setDate(d.getDate() + days);
    return d.toISOString();
  };

  if (plan === '2_instalments') {
    const first = roundCurrency(total * 0.5, currency);
    const second = roundCurrency(total - first, currency);
    return [
      {
        instalmentNumber: 1,
        label: 'Instalment 1 of 2 (50%)',
        percentage: 50,
        amount: first,
        dueDate: addDays(0),
        status: 'Pending',
      },
      {
        instalmentNumber: 2,
        label: 'Instalment 2 of 2 (50% Balance)',
        percentage: 50,
        amount: second,
        dueDate: addDays(30),
        status: 'Pending',
      },
    ];
  }

  if (plan === '3_instalments') {
    const first = roundCurrency(total / 3, currency);
    const second = roundCurrency(total / 3, currency);
    const third = roundCurrency(total - first - second, currency);
    return [
      {
        instalmentNumber: 1,
        label: 'Instalment 1 of 3 (~33.33%)',
        percentage: 33.33,
        amount: first,
        dueDate: addDays(0),
        status: 'Pending',
      },
      {
        instalmentNumber: 2,
        label: 'Instalment 2 of 3 (~33.33%)',
        percentage: 33.33,
        amount: second,
        dueDate: addDays(30),
        status: 'Pending',
      },
      {
        instalmentNumber: 3,
        label: 'Instalment 3 of 3 (Remaining Balance)',
        percentage: 33.34,
        amount: third,
        dueDate: addDays(60),
        status: 'Pending',
      },
    ];
  }

  return [
    {
      instalmentNumber: 1,
      label: 'Full Payment (100%)',
      percentage: 100,
      amount: total,
      dueDate: addDays(0),
      status: 'Pending',
    },
  ];
}

export function formatCurrencySimple(amount: number, currency: CurrencyCode | string = 'USD'): string {
  const code = String(currency || 'USD').toUpperCase();
  const symbols: Record<string, string> = {
    NGN: '₦',
    USD: '$',
    GBP: '£',
    EUR: '€',
    CAD: 'CA$',
  };
  const sym = symbols[code] || `${code} `;
  const formatted =
    code === 'NGN'
      ? Math.round(amount).toLocaleString('en-US')
      : Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${sym}${formatted}`;
}

export function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface ComputedOrderPaymentSummary {
  totalAmount: number;
  paymentPlan: PaymentPlanType;
  totalInstalments: number;
  totalPaid: number;
  remainingBalance: number;
  completedInstalments: number;
  nextInstalmentNumber: number | null;
  nextPaymentAmount: number;
  nextPaymentDueDate: string | null;
  schedule: InstalmentScheduleItem[];
  isFullyPaid: boolean;
}

export function computeOrderPaymentSummary(
  totalAmount: number,
  paymentPlan: PaymentPlanType | undefined,
  currency: CurrencyCode | string,
  payments: OrderInstalmentPayment[],
  createdAt?: string,
  existingSchedule?: InstalmentScheduleItem[]
): ComputedOrderPaymentSummary {
  const plan: PaymentPlanType = paymentPlan || 'full';
  const total = Math.max(0, roundCurrency(totalAmount, currency));
  const verifiedPayments = (payments || []).filter((p) => p.status === 'Paid');

  const rawPaid = verifiedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const totalPaid = Math.min(total, roundCurrency(rawPaid, currency));
  const remainingBalance = Math.max(0, roundCurrency(total - totalPaid, currency));
  const isFullyPaid = total > 0 && remainingBalance <= 0.01;

  const baseSchedule =
    existingSchedule && existingSchedule.length > 0
      ? existingSchedule.map((item) => ({ ...item }))
      : buildInstalmentSchedule(total, plan, currency, createdAt);

  const paidByNumber = new Map<number, OrderInstalmentPayment>();
  verifiedPayments.forEach((p) => {
    paidByNumber.set(p.instalmentNumber, p);
  });

  const schedule: InstalmentScheduleItem[] = baseSchedule.map((item) => {
    const matched = paidByNumber.get(item.instalmentNumber);
    if (matched) {
      return {
        ...item,
        status: 'Paid',
        paidAt: matched.paidAt || matched.createdAt,
        reference: matched.providerReference,
        receiptNumber: matched.receiptNumber,
      };
    }
    return {
      ...item,
      status: isFullyPaid ? 'Paid' : 'Pending',
    };
  });

  const completedInstalments = verifiedPayments.length;
  const nextPending = isFullyPaid ? null : schedule.find((s) => s.status !== 'Paid') || null;
  const nextPaymentAmount = nextPending
    ? Math.min(remainingBalance, roundCurrency(nextPending.amount, currency))
    : isFullyPaid
    ? 0
    : remainingBalance;

  return {
    totalAmount: total,
    paymentPlan: plan,
    totalInstalments: getInstalmentCount(plan),
    totalPaid,
    remainingBalance,
    completedInstalments,
    nextInstalmentNumber: nextPending ? nextPending.instalmentNumber : isFullyPaid ? null : completedInstalments + 1,
    nextPaymentAmount: roundCurrency(nextPaymentAmount, currency),
    nextPaymentDueDate: nextPending ? nextPending.dueDate : null,
    schedule,
    isFullyPaid,
  };
}

export interface ElectronicReceiptData {
  receiptNumber: string;
  customerName: string;
  orderNumber: string;
  transactionReference: string;
  paymentDate: string;
  amountPaid: number;
  currency: CurrencyCode | string;
  paymentMethod: string;
  paymentPlan: PaymentPlanType;
  instalmentNumber?: number;
  totalInstalments?: number;
  outstandingBalance: number;
}

export function generateElectronicReceiptHtml(data: ElectronicReceiptData): string {
  const formattedDate = new Date(data.paymentDate).toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const planLabel = getPaymentPlanLabel(data.paymentPlan);
  const instalmentText =
    data.paymentPlan === 'full' || !data.instalmentNumber
      ? 'Full Payment (1 of 1)'
      : `Instalment ${data.instalmentNumber} of ${data.totalInstalments || getInstalmentCount(data.paymentPlan)}`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>GEMUZU Receipt ${escapeHtml(data.receiptNumber)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #FAF9F6; color: #2C2D30; margin: 0; padding: 32px 16px; }
  .card { max-width: 640px; margin: 0 auto; background: #ffffff; border: 1px solid #E8E3D7; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 30px rgba(44,45,48,0.06); }
  .header { background: #2C2D30; color: #FAF9F6; padding: 28px 32px; }
  .brand { font-family: Georgia, serif; font-size: 26px; letter-spacing: 0.2em; margin: 0; }
  .sub { color: #E5C07B; font-size: 10px; letter-spacing: 0.26em; text-transform: uppercase; margin-top: 4px; }
  .badge { display: inline-block; margin-top: 16px; background: rgba(197,160,89,0.2); border: 1px solid #C5A059; color: #E5C07B; padding: 5px 12px; border-radius: 999px; font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; }
  .body { padding: 28px 32px; }
  .row { display: flex; justify-content: space-between; gap: 16px; padding: 11px 0; border-bottom: 1px solid #F0EBE1; font-size: 13px; }
  .label { color: #878A94; }
  .value { font-weight: 600; text-align: right; color: #2C2D30; }
  .amount { font-family: Georgia, serif; font-size: 24px; color: #A17D38; }
  .note { margin-top: 22px; background: #FAF8F3; border: 1px solid #E5C07B; border-radius: 12px; padding: 14px 16px; font-size: 12px; color: #595B64; line-height: 1.5; }
  .footer { text-align: center; padding: 18px 32px; background: #FAF9F6; border-top: 1px solid #F0EBE1; font-size: 11px; color: #878A94; }
  @media print { body { background: #fff; padding: 0; } .card { box-shadow: none; border: 1px solid #ccc; } }
</style>
</head>
<body>
  <div class="card">
    <div class="header">
      <p class="brand">GEMUZU</p>
      <p class="sub">GEMUZU BEAUTYCARE CONCEPTS • Electronic Payment Receipt</p>
      <span class="badge">Verified Payment Receipt</span>
    </div>
    <div class="body">
      <div class="row">
        <span class="label">Receipt Number</span>
        <span class="value">${escapeHtml(data.receiptNumber)}</span>
      </div>
      <div class="row">
        <span class="label">Business Name</span>
        <span class="value">GEMUZU BEAUTYCARE CONCEPTS</span>
      </div>
      <div class="row">
        <span class="label">Customer Full Name</span>
        <span class="value">${escapeHtml(data.customerName)}</span>
      </div>
      <div class="row">
        <span class="label">Order Number</span>
        <span class="value">${escapeHtml(data.orderNumber)}</span>
      </div>
      <div class="row">
        <span class="label">Transaction Reference</span>
        <span class="value">${escapeHtml(data.transactionReference)}</span>
      </div>
      <div class="row">
        <span class="label">Payment Date</span>
        <span class="value">${escapeHtml(formattedDate)}</span>
      </div>
      <div class="row">
        <span class="label">Payment Method</span>
        <span class="value">${escapeHtml(data.paymentMethod)}</span>
      </div>
      <div class="row">
        <span class="label">Selected Payment Plan</span>
        <span class="value">${escapeHtml(planLabel)}</span>
      </div>
      <div class="row">
        <span class="label">Instalment</span>
        <span class="value">${escapeHtml(instalmentText)}</span>
      </div>
      <div class="row" style="align-items:center;">
        <span class="label">Amount Paid</span>
        <span class="amount">${escapeHtml(formatCurrencySimple(data.amountPaid, data.currency))}</span>
      </div>
      <div class="row" style="border-bottom:none;">
        <span class="label">Outstanding Balance</span>
        <span class="value">${escapeHtml(formatCurrencySimple(data.outstandingBalance, data.currency))}</span>
      </div>
      <div class="note">
        <strong>Order Fulfilment Notice:</strong> GEMUZU operates an order-based international fulfilment system. Your estimated fulfilment and delivery timeframe is <strong>30–60 days</strong> following the applicable payment and order processing requirements. Thank you for choosing GEMUZU Personal Electrolysis.
      </div>
    </div>
    <div class="footer">
      GEMUZU BEAUTYCARE CONCEPTS • Official Support: gemuzupersonalelectrolysis@gmail.com
    </div>
  </div>
</body>
</html>`;
}

export function downloadElectronicReceipt(data: ElectronicReceiptData): void {
  const html = generateElectronicReceiptHtml(data);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `GEMUZU-Receipt-${data.receiptNumber}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
