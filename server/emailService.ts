import {
  CurrencyCode,
  PaymentPlanType,
} from '../src/types/index.js';
import {
  ElectronicReceiptData,
  escapeHtml,
  formatCurrencySimple,
  generateElectronicReceiptHtml,
  getInstalmentCount,
  getPaymentPlanLabel,
} from '../src/lib/instalments.js';

const OFFICIAL_REPLY_TO = 'gemuzupersonalelectrolysis@gmail.com';
const BUSINESS_NAME = 'GEMUZU BEAUTYCARE CONCEPTS';
const DEFAULT_FROM = `${BUSINESS_NAME} <onboarding@resend.dev>`;

export interface EmailSendResult {
  sent: boolean;
  configured: boolean;
  providerMessageId?: string;
  error?: string;
  emailType: string;
  recipient: string;
  subject: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim());
}

export function getEmailConfigSummary() {
  return {
    configured: isEmailConfigured(),
    provider: 'Resend',
    fromAddress: process.env.EMAIL_FROM?.trim() || DEFAULT_FROM,
    replyTo: OFFICIAL_REPLY_TO,
    usingDefaultSender: !process.env.EMAIL_FROM?.trim(),
  };
}

function getSupabaseRestConfig() {
  const supabaseUrl = (
    process.env.VITE_SUPABASE_URL || 'https://mvkgynhfvumhvwrafavv.supabase.co'
  ).replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return { supabaseUrl, serviceKey };
}

async function logEmailNotification(params: {
  orderNumber?: string;
  recipientEmail: string;
  emailType: string;
  subject: string;
  status: 'Sent' | 'Failed' | 'Skipped_Unconfigured';
  providerMessageId?: string;
  errorMessage?: string;
}) {
  const { supabaseUrl, serviceKey } = getSupabaseRestConfig();
  if (!serviceKey) return;

  try {
    await fetch(`${supabaseUrl}/rest/v1/email_notifications_log`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        order_number: params.orderNumber || null,
        recipient_email: params.recipientEmail,
        email_type: params.emailType,
        subject: params.subject,
        status: params.status,
        provider_message_id: params.providerMessageId || null,
        error_message: params.errorMessage || null,
        created_at: new Date().toISOString(),
      }),
    });
  } catch (err) {
    console.warn('[EmailService] Unable to log email notification:', err);
  }
}

export async function sendEmailAndLog(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  emailType: string;
  orderNumber?: string;
}): Promise<EmailSendResult> {
  const recipient = String(params.to || '').trim().toLowerCase();
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromAddress = process.env.EMAIL_FROM?.trim() || DEFAULT_FROM;

  if (!apiKey) {
    const error = 'Transactional email service (RESEND_API_KEY) is not configured on the server.';
    await logEmailNotification({
      orderNumber: params.orderNumber,
      recipientEmail: recipient,
      emailType: params.emailType,
      subject: params.subject,
      status: 'Skipped_Unconfigured',
      errorMessage: error,
    });
    return {
      sent: false,
      configured: false,
      error,
      emailType: params.emailType,
      recipient,
      subject: params.subject,
    };
  }

  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    const error = 'Invalid recipient email address.';
    await logEmailNotification({
      orderNumber: params.orderNumber,
      recipientEmail: recipient,
      emailType: params.emailType,
      subject: params.subject,
      status: 'Failed',
      errorMessage: error,
    });
    return {
      sent: false,
      configured: true,
      error,
      emailType: params.emailType,
      recipient,
      subject: params.subject,
    };
  }

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [recipient],
        reply_to: OFFICIAL_REPLY_TO,
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    const json: any = await resp.json().catch(() => ({}));
    if (resp.ok && json?.id) {
      await logEmailNotification({
        orderNumber: params.orderNumber,
        recipientEmail: recipient,
        emailType: params.emailType,
        subject: params.subject,
        status: 'Sent',
        providerMessageId: json.id,
      });
      return {
        sent: true,
        configured: true,
        providerMessageId: json.id,
        emailType: params.emailType,
        recipient,
        subject: params.subject,
      };
    }

    const errorMsg = json?.message || json?.error?.message || `Email provider returned HTTP ${resp.status}.`;
    await logEmailNotification({
      orderNumber: params.orderNumber,
      recipientEmail: recipient,
      emailType: params.emailType,
      subject: params.subject,
      status: 'Failed',
      errorMessage: errorMsg,
    });
    return {
      sent: false,
      configured: true,
      error: errorMsg,
      emailType: params.emailType,
      recipient,
      subject: params.subject,
    };
  } catch (err: any) {
    const errorMsg = err?.message || 'Network error calling email provider.';
    await logEmailNotification({
      orderNumber: params.orderNumber,
      recipientEmail: recipient,
      emailType: params.emailType,
      subject: params.subject,
      status: 'Failed',
      errorMessage: errorMsg,
    });
    return {
      sent: false,
      configured: true,
      error: errorMsg,
      emailType: params.emailType,
      recipient,
      subject: params.subject,
    };
  }
}

function wrapGemuzuEmail(heading: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:24px 12px;background:#FAF9F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2C2D30;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #E8E3D7;border-radius:18px;overflow:hidden;">
    <tr>
      <td style="background:#2C2D30;padding:26px 28px;">
        <div style="font-family:Georgia,serif;font-size:24px;letter-spacing:0.2em;color:#FAF9F6;">GEMUZU</div>
        <div style="font-size:10px;letter-spacing:0.24em;text-transform:uppercase;color:#E5C07B;margin-top:4px;">${BUSINESS_NAME}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;font-size:14px;line-height:1.65;color:#2C2D30;">
        <h1 style="font-family:Georgia,serif;font-size:22px;font-weight:normal;margin:0 0 16px;color:#2C2D30;">${escapeHtml(heading)}</h1>
        ${bodyHtml}
        <div style="margin-top:24px;padding:14px 16px;background:#FAF8F3;border:1px solid #E5C07B;border-radius:10px;font-size:12px;color:#595B64;">
          <strong>Need assistance?</strong> Reply directly to this email or contact our team at
          <a href="mailto:${OFFICIAL_REPLY_TO}" style="color:#A17D38;text-decoration:none;font-weight:600;">${OFFICIAL_REPLY_TO}</a>.
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:18px 28px;background:#FAF9F6;border-top:1px solid #F0EBE1;font-size:11px;color:#878A94;text-align:center;">
        ${BUSINESS_NAME} • GEMUZU Personal Electrolysis<br/>
        Order-based international fulfilment (30–60 days estimated timeframe).
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// EMAIL 1: AFTER INITIAL SUCCESSFUL PAYMENT
export async function sendInitialPaymentConfirmedEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  amountPaid: number;
  remainingBalance: number;
  currency: CurrencyCode | string;
  paymentPlan: PaymentPlanType;
  paymentReference: string;
}): Promise<EmailSendResult> {
  const subject = 'Your GEMUZU Payment Has Been Confirmed';
  const amountStr = formatCurrencySimple(params.amountPaid, params.currency);
  const balanceStr = formatCurrencySimple(params.remainingBalance, params.currency);
  const planLabel = getPaymentPlanLabel(params.paymentPlan);

  const bodyHtml = `
    <p>Dear ${escapeHtml(params.customerName)},</p>
    <p>Thank you for your payment with <strong>${BUSINESS_NAME}</strong>. We are pleased to confirm that your payment for order <strong>${escapeHtml(params.orderNumber)}</strong> has been received and verified.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:18px 0;background:#FAF9F6;border:1px solid #E8E3D7;border-radius:10px;font-size:13px;">
      <tr><td style="padding:10px 14px;color:#878A94;">Order Number</td><td style="padding:10px 14px;text-align:right;font-weight:600;">${escapeHtml(params.orderNumber)}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Payment Reference</td><td style="padding:10px 14px;text-align:right;font-weight:600;border-top:1px solid #F0EBE1;">${escapeHtml(params.paymentReference)}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Selected Payment Plan</td><td style="padding:10px 14px;text-align:right;font-weight:600;border-top:1px solid #F0EBE1;">${escapeHtml(planLabel)}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Amount Confirmed</td><td style="padding:10px 14px;text-align:right;font-weight:700;color:#A17D38;border-top:1px solid #F0EBE1;">${escapeHtml(amountStr)}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Remaining Balance</td><td style="padding:10px 14px;text-align:right;font-weight:600;border-top:1px solid #F0EBE1;">${escapeHtml(balanceStr)}</td></tr>
    </table>
    <p>Please note that GEMUZU operates an order-based international fulfilment process. Your estimated fulfilment and delivery timeframe is <strong>30–60 days</strong> following the applicable payment and order processing requirements.</p>
    <p>You can view your payment history, electronic receipt, and order status at any time in your GEMUZU customer account.</p>
    <p>Warm regards,<br/><strong>${BUSINESS_NAME}</strong></p>
  `;

  const text = [
    `Dear ${params.customerName},`,
    '',
    `Thank you for your payment with ${BUSINESS_NAME}. Your payment for order ${params.orderNumber} has been received and verified.`,
    `Payment Reference: ${params.paymentReference}`,
    `Selected Payment Plan: ${planLabel}`,
    `Amount Confirmed: ${amountStr}`,
    `Remaining Balance: ${balanceStr}`,
    '',
    'Please note that GEMUZU operates an order-based international fulfilment process. Your estimated fulfilment and delivery timeframe is 30–60 days following the applicable payment and order processing requirements.',
    '',
    `Warm regards,`,
    BUSINESS_NAME,
    OFFICIAL_REPLY_TO,
  ].join('\n');

  return sendEmailAndLog({
    to: params.to,
    subject,
    html: wrapGemuzuEmail(subject, bodyHtml),
    text,
    emailType: 'initial_payment_confirmed',
    orderNumber: params.orderNumber,
  });
}

// EMAIL 2: AFTER EVERY SUCCESSFUL INSTALMENT
export async function sendInstalmentReceivedEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  instalmentNumber: number;
  totalInstalments: number;
  amountReceived: number;
  remainingBalance: number;
  currency: CurrencyCode | string;
  paymentReference: string;
  nextPaymentDueDate?: string | null;
}): Promise<EmailSendResult> {
  const subject = 'GEMUZU Instalment Payment Received';
  const amountStr = formatCurrencySimple(params.amountReceived, params.currency);
  const balanceStr = formatCurrencySimple(params.remainingBalance, params.currency);
  const dueStr = params.nextPaymentDueDate
    ? new Date(params.nextPaymentDueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : null;

  const bodyHtml = `
    <p>Dear ${escapeHtml(params.customerName)},</p>
    <p>We have successfully received and verified <strong>Instalment ${params.instalmentNumber} of ${params.totalInstalments}</strong> for your GEMUZU order <strong>${escapeHtml(params.orderNumber)}</strong>.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:18px 0;background:#FAF9F6;border:1px solid #E8E3D7;border-radius:10px;font-size:13px;">
      <tr><td style="padding:10px 14px;color:#878A94;">Order Number</td><td style="padding:10px 14px;text-align:right;font-weight:600;">${escapeHtml(params.orderNumber)}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Transaction Reference</td><td style="padding:10px 14px;text-align:right;font-weight:600;border-top:1px solid #F0EBE1;">${escapeHtml(params.paymentReference)}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Payment Received</td><td style="padding:10px 14px;text-align:right;font-weight:700;color:#A17D38;border-top:1px solid #F0EBE1;">${escapeHtml(amountStr)}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Remaining Balance</td><td style="padding:10px 14px;text-align:right;font-weight:700;border-top:1px solid #F0EBE1;">${escapeHtml(balanceStr)}</td></tr>
      ${dueStr && params.remainingBalance > 0 ? `<tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Next Scheduled Due Date</td><td style="padding:10px 14px;text-align:right;font-weight:600;border-top:1px solid #F0EBE1;">${escapeHtml(dueStr)}</td></tr>` : ''}
    </table>
    <p>${
      params.remainingBalance > 0
        ? 'You may return to your GEMUZU customer account at any time to review your schedule and complete your remaining instalment.'
        : 'All scheduled instalments for this order are now complete.'
    }</p>
    <p>Warm regards,<br/><strong>${BUSINESS_NAME}</strong></p>
  `;

  const text = [
    `Dear ${params.customerName},`,
    '',
    `We have successfully received and verified Instalment ${params.instalmentNumber} of ${params.totalInstalments} for your GEMUZU order ${params.orderNumber}.`,
    `Transaction Reference: ${params.paymentReference}`,
    `Payment Received: ${amountStr}`,
    `Remaining Balance: ${balanceStr}`,
    dueStr && params.remainingBalance > 0 ? `Next Scheduled Due Date: ${dueStr}` : '',
    '',
    `Warm regards,`,
    BUSINESS_NAME,
    OFFICIAL_REPLY_TO,
  ].filter(Boolean).join('\n');

  return sendEmailAndLog({
    to: params.to,
    subject,
    html: wrapGemuzuEmail(subject, bodyHtml),
    text,
    emailType: 'instalment_received',
    orderNumber: params.orderNumber,
  });
}

// EMAIL 3: AFTER FULL PAYMENT COMPLETED
export async function sendFullPaymentCompletedEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  totalAmountPaid: number;
  currency: CurrencyCode | string;
  paymentPlan: PaymentPlanType;
  paymentReference: string;
}): Promise<EmailSendResult> {
  const subject = 'Your GEMUZU Order Is Fully Paid';
  const totalStr = formatCurrencySimple(params.totalAmountPaid, params.currency);

  const bodyHtml = `
    <p>Dear ${escapeHtml(params.customerName)},</p>
    <p>Congratulations! Your GEMUZU order <strong>${escapeHtml(params.orderNumber)}</strong> is now <strong>fully paid</strong>, and no further balance remains.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:18px 0;background:#FAF9F6;border:1px solid #E8E3D7;border-radius:10px;font-size:13px;">
      <tr><td style="padding:10px 14px;color:#878A94;">Order Number</td><td style="padding:10px 14px;text-align:right;font-weight:600;">${escapeHtml(params.orderNumber)}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Final Reference</td><td style="padding:10px 14px;text-align:right;font-weight:600;border-top:1px solid #F0EBE1;">${escapeHtml(params.paymentReference)}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Payment Plan</td><td style="padding:10px 14px;text-align:right;font-weight:600;border-top:1px solid #F0EBE1;">${escapeHtml(getPaymentPlanLabel(params.paymentPlan))}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Total Paid</td><td style="padding:10px 14px;text-align:right;font-weight:700;color:#2e6f40;border-top:1px solid #F0EBE1;">${escapeHtml(totalStr)}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Outstanding Balance</td><td style="padding:10px 14px;text-align:right;font-weight:600;border-top:1px solid #F0EBE1;">${escapeHtml(formatCurrencySimple(0, params.currency))}</td></tr>
    </table>
    <p>Your order now progresses through our order-based processing and procurement workflow. The estimated fulfilment and delivery timeframe is <strong>30–60 days</strong> from full order confirmation. We will notify you as your order status updates.</p>
    <p>Warm regards,<br/><strong>${BUSINESS_NAME}</strong></p>
  `;

  const text = [
    `Dear ${params.customerName},`,
    '',
    `Congratulations! Your GEMUZU order ${params.orderNumber} is now fully paid, and no further balance remains.`,
    `Total Paid: ${totalStr}`,
    `Final Reference: ${params.paymentReference}`,
    '',
    'Your order now progresses through our order-based processing and procurement workflow. The estimated fulfilment and delivery timeframe is 30–60 days from full order confirmation.',
    '',
    `Warm regards,`,
    BUSINESS_NAME,
    OFFICIAL_REPLY_TO,
  ].join('\n');

  return sendEmailAndLog({
    to: params.to,
    subject,
    html: wrapGemuzuEmail(subject, bodyHtml),
    text,
    emailType: 'order_fully_paid',
    orderNumber: params.orderNumber,
  });
}

// EMAIL 4: ELECTRONIC PAYMENT RECEIPT
export async function sendPaymentReceiptEmail(params: {
  to: string;
  receipt: ElectronicReceiptData;
}): Promise<EmailSendResult> {
  const { receipt } = params;
  const subject = `GEMUZU Electronic Receipt — ${receipt.receiptNumber} (${receipt.orderNumber})`;
  const html = generateElectronicReceiptHtml(receipt);
  const instalmentText =
    receipt.paymentPlan === 'full' || !receipt.instalmentNumber
      ? 'Full Payment (1 of 1)'
      : `Instalment ${receipt.instalmentNumber} of ${receipt.totalInstalments || getInstalmentCount(receipt.paymentPlan)}`;

  const text = [
    `${BUSINESS_NAME} — Electronic Payment Receipt`,
    `Receipt Number: ${receipt.receiptNumber}`,
    `Customer Full Name: ${receipt.customerName}`,
    `Order Number: ${receipt.orderNumber}`,
    `Transaction Reference: ${receipt.transactionReference}`,
    `Payment Date: ${new Date(receipt.paymentDate).toLocaleString('en-US')}`,
    `Payment Method: ${receipt.paymentMethod}`,
    `Selected Payment Plan: ${getPaymentPlanLabel(receipt.paymentPlan)}`,
    `Instalment: ${instalmentText}`,
    `Amount Paid: ${formatCurrencySimple(receipt.amountPaid, receipt.currency)}`,
    `Outstanding Balance: ${formatCurrencySimple(receipt.outstandingBalance, receipt.currency)}`,
    '',
    'Note: Estimated order-based fulfilment and delivery timeframe is 30–60 days following applicable payment and processing requirements.',
    `Support: ${OFFICIAL_REPLY_TO}`,
  ].join('\n');

  return sendEmailAndLog({
    to: params.to,
    subject,
    html,
    text,
    emailType: 'electronic_receipt',
    orderNumber: receipt.orderNumber,
  });
}

// INSTALMENT REMINDER EMAIL
export async function sendInstalmentReminderEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  nextInstalmentNumber: number;
  totalInstalments: number;
  nextPaymentAmount: number;
  remainingBalance: number;
  dueDate?: string | null;
  currency: CurrencyCode | string;
}): Promise<EmailSendResult> {
  const subject = `Reminder: Upcoming GEMUZU Instalment for Order ${params.orderNumber}`;
  const dueStr = params.dueDate
    ? new Date(params.dueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : 'At your convenience';

  const bodyHtml = `
    <p>Dear ${escapeHtml(params.customerName)},</p>
    <p>This is a friendly reminder regarding your scheduled instalment for GEMUZU order <strong>${escapeHtml(params.orderNumber)}</strong>.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:18px 0;background:#FAF9F6;border:1px solid #E8E3D7;border-radius:10px;font-size:13px;">
      <tr><td style="padding:10px 14px;color:#878A94;">Order Number</td><td style="padding:10px 14px;text-align:right;font-weight:600;">${escapeHtml(params.orderNumber)}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Upcoming Instalment</td><td style="padding:10px 14px;text-align:right;font-weight:600;border-top:1px solid #F0EBE1;">Instalment ${params.nextInstalmentNumber} of ${params.totalInstalments}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Amount Due</td><td style="padding:10px 14px;text-align:right;font-weight:700;color:#A17D38;border-top:1px solid #F0EBE1;">${escapeHtml(formatCurrencySimple(params.nextPaymentAmount, params.currency))}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Total Remaining Balance</td><td style="padding:10px 14px;text-align:right;font-weight:600;border-top:1px solid #F0EBE1;">${escapeHtml(formatCurrencySimple(params.remainingBalance, params.currency))}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Scheduled Due Date</td><td style="padding:10px 14px;text-align:right;font-weight:600;border-top:1px solid #F0EBE1;">${escapeHtml(dueStr)}</td></tr>
    </table>
    <p>Please log in to your GEMUZU customer account to pay your next instalment securely via Paystack or Stripe.</p>
    <p>Warm regards,<br/><strong>${BUSINESS_NAME}</strong></p>
  `;

  const text = [
    `Dear ${params.customerName},`,
    '',
    `This is a reminder regarding your scheduled instalment for GEMUZU order ${params.orderNumber}.`,
    `Upcoming Instalment: ${params.nextInstalmentNumber} of ${params.totalInstalments}`,
    `Amount Due: ${formatCurrencySimple(params.nextPaymentAmount, params.currency)}`,
    `Total Remaining Balance: ${formatCurrencySimple(params.remainingBalance, params.currency)}`,
    `Scheduled Due Date: ${dueStr}`,
    '',
    'Log in to your GEMUZU customer account to complete your payment securely.',
    '',
    BUSINESS_NAME,
    OFFICIAL_REPLY_TO,
  ].join('\n');

  return sendEmailAndLog({
    to: params.to,
    subject,
    html: wrapGemuzuEmail(subject, bodyHtml),
    text,
    emailType: 'instalment_reminder',
    orderNumber: params.orderNumber,
  });
}

// ORDER STATUS UPDATE EMAIL
export async function sendOrderStatusUpdateEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  newStatus: string;
  trackingNumber?: string;
  note?: string;
}): Promise<EmailSendResult> {
  const subject = `GEMUZU Order Update — ${params.orderNumber}: ${params.newStatus}`;

  const bodyHtml = `
    <p>Dear ${escapeHtml(params.customerName)},</p>
    <p>There is an update regarding your GEMUZU order <strong>${escapeHtml(params.orderNumber)}</strong>.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:18px 0;background:#FAF9F6;border:1px solid #E8E3D7;border-radius:10px;font-size:13px;">
      <tr><td style="padding:10px 14px;color:#878A94;">Order Number</td><td style="padding:10px 14px;text-align:right;font-weight:600;">${escapeHtml(params.orderNumber)}</td></tr>
      <tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Current Status</td><td style="padding:10px 14px;text-align:right;font-weight:700;color:#A17D38;border-top:1px solid #F0EBE1;">${escapeHtml(params.newStatus)}</td></tr>
      ${params.trackingNumber ? `<tr><td style="padding:10px 14px;color:#878A94;border-top:1px solid #F0EBE1;">Tracking Number</td><td style="padding:10px 14px;text-align:right;font-weight:600;border-top:1px solid #F0EBE1;">${escapeHtml(params.trackingNumber)}</td></tr>` : ''}
    </table>
    ${params.note ? `<p>${escapeHtml(params.note)}</p>` : ''}
    <p>As a reminder, GEMUZU fulfils orders on an order-based international fulfilment schedule with an estimated <strong>30–60 days</strong> delivery timeframe.</p>
    <p>Warm regards,<br/><strong>${BUSINESS_NAME}</strong></p>
  `;

  const text = [
    `Dear ${params.customerName},`,
    '',
    `Your GEMUZU order ${params.orderNumber} status has been updated to: ${params.newStatus}.`,
    params.trackingNumber ? `Tracking Number: ${params.trackingNumber}` : '',
    params.note ? `Note: ${params.note}` : '',
    '',
    'As a reminder, GEMUZU operates an order-based international fulfilment schedule (30–60 days estimated timeframe).',
    '',
    BUSINESS_NAME,
    OFFICIAL_REPLY_TO,
  ].filter(Boolean).join('\n');

  return sendEmailAndLog({
    to: params.to,
    subject,
    html: wrapGemuzuEmail(`Order Status: ${params.newStatus}`, bodyHtml),
    text,
    emailType: 'order_status_update',
    orderNumber: params.orderNumber,
  });
}

// ADMIN TEST EMAIL
export async function sendTestEmail(to: string): Promise<EmailSendResult> {
  const subject = 'GEMUZU Transactional Email Configuration Test';
  const bodyHtml = `
    <p>This is a live test email from your <strong>${BUSINESS_NAME}</strong> server.</p>
    <p>Your transactional email integration is properly connected and able to deliver payment confirmations, instalment receipts, payment reminders, and order status updates.</p>
    <p>Reply-To Address: <strong>${OFFICIAL_REPLY_TO}</strong></p>
  `;
  const text = `This is a live test email from ${BUSINESS_NAME}. Your transactional email integration is properly connected. Reply-To: ${OFFICIAL_REPLY_TO}`;

  return sendEmailAndLog({
    to,
    subject,
    html: wrapGemuzuEmail(subject, bodyHtml),
    text,
    emailType: 'admin_test',
  });
}
