import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  computeOrderPaymentSummary,
  getInstalmentCount,
  roundCurrency,
} from './src/lib/instalments.js';
import {
  EmailSendResult,
  getEmailConfigSummary,
  isEmailConfigured,
  sendFullPaymentCompletedEmail,
  sendInitialPaymentConfirmedEmail,
  sendInstalmentReceivedEmail,
  sendInstalmentReminderEmail,
  sendOrderStatusUpdateEmail,
  sendPaymentReceiptEmail,
  sendTestEmail,
} from './server/emailService.js';
import type { OrderInstalmentPayment, PaymentPlanType } from './src/types/index.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_CURRENCIES = new Set(['USD', 'GBP', 'EUR', 'CAD', 'NGN']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SAFE_ID_REGEX = /^[A-Za-z0-9_-]{3,160}$/;
const STRIPE_TOLERANCE_SECONDS = 300;

const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  GBP: 0.78,
  EUR: 0.94,
  CAD: 1.38,
  NGN: 1550,
};

function safeTimingEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length === 0 || bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

function isAllowedRedirectUrl(candidate: unknown, req: Request): candidate is string {
  if (typeof candidate !== 'string' || !candidate.trim()) return false;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const reqHost = req.get('x-forwarded-host') || req.get('host');
    if (reqHost) {
      const normalizedHost = reqHost.split(',')[0].trim().toLowerCase();
      if (parsed.host.toLowerCase() !== normalizedHost) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function validateAmountAndCurrency(amount: unknown, currency: unknown, defaultCurrency: string) {
  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount <= 0 || numAmount > 100_000_000) {
    return { valid: false as const, message: 'A valid positive order amount is required.' };
  }
  const normalizedCurrency = String(currency || defaultCurrency).trim().toUpperCase();
  if (!ALLOWED_CURRENCIES.has(normalizedCurrency)) {
    return { valid: false as const, message: 'Unsupported currency. Allowed: NGN, USD, GBP, EUR, CAD.' };
  }
  return { valid: true as const, amount: numAmount, currency: normalizedCurrency };
}

let cachedRates: {
  rates: Record<string, number>;
  lastUpdated: string;
  fetchedAtMs: number;
  source: 'live' | 'fallback';
} | null = null;

async function getExchangeRates() {
  const ONE_HOUR = 60 * 60 * 1000;
  if (cachedRates && Date.now() - cachedRates.fetchedAtMs < ONE_HOUR) {
    return cachedRates;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (resp.ok) {
      const json: any = await resp.json();
      if (json?.result === 'success' && json?.rates) {
        cachedRates = {
          rates: {
            USD: 1,
            GBP: Number(json.rates.GBP) || FALLBACK_RATES.GBP,
            EUR: Number(json.rates.EUR) || FALLBACK_RATES.EUR,
            CAD: Number(json.rates.CAD) || FALLBACK_RATES.CAD,
            NGN: Number(json.rates.NGN) || FALLBACK_RATES.NGN,
          },
          lastUpdated: new Date().toISOString(),
          fetchedAtMs: Date.now(),
          source: 'live',
        };
        return cachedRates;
      }
    }
  } catch {
    console.warn('[Rates] Live FX fetch failed, using fallback rates.');
  }

  cachedRates = {
    rates: FALLBACK_RATES,
    lastUpdated: new Date().toISOString(),
    fetchedAtMs: Date.now(),
    source: 'fallback',
  };
  return cachedRates;
}

function getSupabaseServerConfig() {
  const supabaseUrl = (
    process.env.VITE_SUPABASE_URL || 'https://mvkgynhfvumhvwrafavv.supabase.co'
  ).replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY || '';
  return { supabaseUrl, serviceKey, anonKey };
}

function normalizePaymentPlan(raw: unknown): PaymentPlanType {
  if (raw === '2_instalments') return '2_instalments';
  if (raw === '3_instalments') return '3_instalments';
  return 'full';
}

function generateReceiptNumber(orderNumber: string): string {
  const suffix = String(orderNumber || 'ORD')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(-6)
    .toUpperCase();
  return `GMZ-RCP-${suffix}-${crypto.randomInt(1000, 9999)}`;
}

async function fetchSupabaseOrderByNumber(orderNumber: string): Promise<any | null> {
  const { supabaseUrl, serviceKey } = getSupabaseServerConfig();
  if (!serviceKey || !orderNumber) return null;
  try {
    const resp = await fetch(
      `${supabaseUrl}/rest/v1/orders?order_number=eq.${encodeURIComponent(orderNumber)}&select=*&limit=1`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );
    if (!resp.ok) return null;
    const rows: any = await resp.json();
    return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
  } catch {
    return null;
  }
}

function mapOrderPaymentDbRow(row: any): OrderInstalmentPayment {
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    customerEmail: String(row.customer_email || ''),
    customerName: String(row.customer_name || ''),
    instalmentNumber: Number(row.instalment_number) || 1,
    totalInstalments: Number(row.total_instalments) || 1,
    paymentPlan: normalizePaymentPlan(row.payment_plan),
    amount: Number(row.amount) || 0,
    currency: (row.currency || 'USD') as any,
    paymentMethod: String(row.payment_method || ''),
    providerReference: String(row.provider_reference || ''),
    receiptNumber: String(row.receipt_number || ''),
    status: row.status === 'Paid' ? 'Paid' : row.status === 'Failed' ? 'Failed' : 'Pending',
    outstandingBalanceAfter: Number(row.outstanding_balance_after) || 0,
    verifiedBy: row.verified_by || undefined,
    paidAt: row.paid_at || undefined,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

async function fetchSupabaseOrderPayments(orderNumber: string): Promise<OrderInstalmentPayment[]> {
  const { supabaseUrl, serviceKey } = getSupabaseServerConfig();
  if (!serviceKey || !orderNumber) return [];
  try {
    const resp = await fetch(
      `${supabaseUrl}/rest/v1/order_payments?order_number=eq.${encodeURIComponent(orderNumber)}&select=*&order=instalment_number.asc,created_at.asc`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );
    if (!resp.ok) return [];
    const rows: any = await resp.json();
    return Array.isArray(rows) ? rows.map(mapOrderPaymentDbRow) : [];
  } catch {
    return [];
  }
}

async function findSupabasePaymentByReference(reference: string): Promise<OrderInstalmentPayment | null> {
  const { supabaseUrl, serviceKey } = getSupabaseServerConfig();
  if (!serviceKey || !reference) return null;
  try {
    const resp = await fetch(
      `${supabaseUrl}/rest/v1/order_payments?provider_reference=eq.${encodeURIComponent(reference)}&select=*&limit=1`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );
    if (!resp.ok) return null;
    const rows: any = await resp.json();
    return Array.isArray(rows) && rows.length > 0 ? mapOrderPaymentDbRow(rows[0]) : null;
  } catch {
    return null;
  }
}

async function insertSupabaseOrderPayment(record: {
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  instalmentNumber: number;
  totalInstalments: number;
  paymentPlan: PaymentPlanType;
  amount: number;
  currency: string;
  paymentMethod: string;
  providerReference: string;
  receiptNumber: string;
  outstandingBalanceAfter: number;
  verifiedBy: string;
  paidAt: string;
}): Promise<{ ok: boolean; duplicate?: boolean; error?: string; row?: OrderInstalmentPayment }> {
  const { supabaseUrl, serviceKey } = getSupabaseServerConfig();
  if (!serviceKey) return { ok: false, error: 'SUPABASE_SERVICE_ROLE_KEY not configured.' };

  try {
    const resp = await fetch(`${supabaseUrl}/rest/v1/order_payments`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        order_number: record.orderNumber,
        customer_email: record.customerEmail,
        customer_name: record.customerName,
        instalment_number: record.instalmentNumber,
        total_instalments: record.totalInstalments,
        payment_plan: record.paymentPlan,
        amount: record.amount,
        currency: record.currency,
        payment_method: record.paymentMethod,
        provider_reference: record.providerReference,
        receipt_number: record.receiptNumber,
        outstanding_balance_after: Math.max(0, record.outstandingBalanceAfter),
        status: 'Paid',
        verified_by: record.verifiedBy,
        paid_at: record.paidAt,
      }),
    });

    if (resp.status === 409) {
      return { ok: false, duplicate: true, error: 'Duplicate payment reference.' };
    }
    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      return { ok: false, error: errText || `HTTP ${resp.status}` };
    }
    const rows: any = await resp.json().catch(() => []);
    return { ok: true, row: Array.isArray(rows) && rows[0] ? mapOrderPaymentDbRow(rows[0]) : undefined };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Failed to insert order payment.' };
  }
}

async function updateSupabaseOrderFromServer(orderNumber: string, updates: Record<string, any>) {
  const { supabaseUrl, serviceKey } = getSupabaseServerConfig();
  if (!serviceKey || !orderNumber) return false;

  try {
    const resp = await fetch(
      `${supabaseUrl}/rest/v1/orders?order_number=eq.${encodeURIComponent(orderNumber)}`,
      {
        method: 'PATCH',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          ...updates,
          updated_at: new Date().toISOString(),
        }),
      }
    );
    if (resp.ok) return true;

    // Fallback for databases where SQL Section 18 columns have not been applied yet
    const legacyUpdates: Record<string, any> = {};
    if ('payment_status' in updates) legacyUpdates.payment_status = updates.payment_status;
    if ('order_status' in updates) legacyUpdates.order_status = updates.order_status;
    if ('payment_reference' in updates) legacyUpdates.payment_reference = updates.payment_reference;
    if ('tracking_number' in updates) legacyUpdates.tracking_number = updates.tracking_number;
    if ('payment_proof_verified' in updates) legacyUpdates.payment_proof_verified = updates.payment_proof_verified;
    if (Object.keys(legacyUpdates).length === 0) return false;

    const fallbackResp = await fetch(
      `${supabaseUrl}/rest/v1/orders?order_number=eq.${encodeURIComponent(orderNumber)}`,
      {
        method: 'PATCH',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          ...legacyUpdates,
          updated_at: new Date().toISOString(),
        }),
      }
    );
    return fallbackResp.ok;
  } catch (err) {
    console.error('[Server] Failed to update Supabase order:', err);
    return false;
  }
}

function getAuthorizedOwnerEmail(): string {
  return String(process.env.AUTHORIZED_ADMIN_EMAIL || 'ugwibeogechukwu@gmail.com')
    .trim()
    .toLowerCase();
}

function isAuthorizedOwnerEmail(candidate: string): boolean {
  const cleanCandidate = String(candidate || '').trim().toLowerCase();
  const ownerEmail = getAuthorizedOwnerEmail();
  if (!cleanCandidate || !ownerEmail || cleanCandidate.length !== ownerEmail.length) {
    return false;
  }
  try {
    return crypto.timingSafeEqual(
      Buffer.from(cleanCandidate, 'utf8'),
      Buffer.from(ownerEmail, 'utf8')
    );
  } catch {
    return false;
  }
}

async function getAuthenticatedSupabaseUser(
  req: Request
): Promise<{ id: string; email: string; emailConfirmed: boolean } | null> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const { supabaseUrl, anonKey, serviceKey } = getSupabaseServerConfig();
  const apiKey = anonKey || serviceKey;
  if (!apiKey) return null;

  try {
    const resp = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!resp.ok) return null;
    const user: any = await resp.json();
    if (!user?.id || !user?.email) return null;
    return {
      id: String(user.id),
      email: String(user.email).trim().toLowerCase(),
      emailConfirmed: Boolean(user.email_confirmed_at || user.confirmed_at),
    };
  } catch {
    return null;
  }
}

async function isUserAdmin(userId: string): Promise<boolean> {
  const { supabaseUrl, serviceKey } = getSupabaseServerConfig();
  if (!serviceKey || !userId) return false;
  try {
    const resp = await fetch(
      `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=role&limit=1`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );
    if (!resp.ok) return false;
    const rows: any = await resp.json();
    return Array.isArray(rows) && rows[0]?.role === 'admin';
  } catch {
    return false;
  }
}

async function requireAdminAuth(req: Request, res: Response): Promise<{ id: string; email: string } | null> {
  const user = await getAuthenticatedSupabaseUser(req);
  if (!user) {
    res.status(401).json({ success: false, authorized: false, message: 'Authentication required.' });
    return null;
  }
  if (!isAuthorizedOwnerEmail(user.email)) {
    res.status(403).json({
      success: false,
      authorized: false,
      message: 'Access denied. This dashboard is strictly restricted to the authorized owner account.',
    });
    return null;
  }
  if (!user.emailConfirmed) {
    res.status(403).json({
      success: false,
      authorized: false,
      message: 'Email verification is required before accessing the dashboard.',
    });
    return null;
  }
  const admin = await isUserAdmin(user.id);
  if (!admin) {
    res.status(403).json({
      success: false,
      authorized: false,
      message: 'Administrator privileges required.',
    });
    return null;
  }
  return { id: user.id, email: user.email };
}

interface RecordVerifiedPaymentParams {
  orderNumber: string;
  providerReference: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  verifiedBy: string;
  paidAt?: string;
  fallbackPlan?: PaymentPlanType;
  fallbackInstalmentNumber?: number;
  fallbackCustomerEmail?: string;
  fallbackCustomerName?: string;
}

async function recordVerifiedPaymentAndNotify(params: RecordVerifiedPaymentParams): Promise<{
  ok: boolean;
  alreadyRecorded?: boolean;
  overpaymentRejected?: boolean;
  message?: string;
  receiptNumber?: string;
  paymentStatus: 'Paid' | 'Partially Paid';
  orderStatus: string;
  totalAmount: number;
  totalPaid: number;
  remainingBalance: number;
  completedInstalments: number;
  totalInstalments: number;
  instalmentNumber: number;
  nextPaymentAmount: number;
  nextPaymentDueDate: string | null;
  paymentPlan: PaymentPlanType;
  emailsSent: EmailSendResult[];
}> {
  const paidAt = params.paidAt || new Date().toISOString();
  const emailsSent: EmailSendResult[] = [];

  // Idempotency check: prevent duplicate payment records on webhook retries / refresh
  const existingByRef = await findSupabasePaymentByReference(params.providerReference);
  const orderRow = await fetchSupabaseOrderByNumber(params.orderNumber);
  const existingPayments = await fetchSupabaseOrderPayments(params.orderNumber);

  const paymentPlan: PaymentPlanType = normalizePaymentPlan(
    orderRow?.payment_plan || params.fallbackPlan
  );
  const currency = String(orderRow?.currency || params.currency || 'USD').toUpperCase();
  const orderTotal = roundCurrency(Number(orderRow?.total_amount ?? params.amount), currency);
  const customerEmail = String(orderRow?.customer_email || params.fallbackCustomerEmail || '').trim().toLowerCase();
  const customerName = String(orderRow?.customer_name || params.fallbackCustomerName || 'Valued Customer').trim();
  const existingSchedule = Array.isArray(orderRow?.instalment_schedule) ? orderRow.instalment_schedule : undefined;

  if (existingByRef && existingByRef.status === 'Paid') {
    const summary = computeOrderPaymentSummary(
      orderTotal,
      paymentPlan,
      currency,
      existingPayments,
      orderRow?.created_at,
      existingSchedule
    );
    return {
      ok: true,
      alreadyRecorded: true,
      receiptNumber: existingByRef.receiptNumber,
      paymentStatus: summary.isFullyPaid ? 'Paid' : 'Partially Paid',
      orderStatus: summary.isFullyPaid ? 'Fully Paid' : 'Awaiting Further Instalment',
      totalAmount: summary.totalAmount,
      totalPaid: summary.totalPaid,
      remainingBalance: summary.remainingBalance,
      completedInstalments: summary.completedInstalments,
      totalInstalments: summary.totalInstalments,
      instalmentNumber: existingByRef.instalmentNumber,
      nextPaymentAmount: summary.nextPaymentAmount,
      nextPaymentDueDate: summary.nextPaymentDueDate,
      paymentPlan,
      emailsSent,
    };
  }

  // Prevent overpayment beyond outstanding balance
  const priorSummary = computeOrderPaymentSummary(
    orderTotal,
    paymentPlan,
    currency,
    existingPayments,
    orderRow?.created_at,
    existingSchedule
  );
  const cleanAmount = roundCurrency(Number(params.amount), currency);
  const tolerance = currency === 'NGN' ? 5 : 0.05;
  if (orderRow && cleanAmount > priorSummary.remainingBalance + tolerance) {
    return {
      ok: false,
      overpaymentRejected: true,
      message: `Payment amount (${cleanAmount} ${currency}) exceeds remaining balance (${priorSummary.remainingBalance} ${currency}).`,
      paymentStatus: priorSummary.isFullyPaid ? 'Paid' : 'Partially Paid',
      orderStatus: priorSummary.isFullyPaid ? 'Fully Paid' : 'Awaiting Further Instalment',
      totalAmount: priorSummary.totalAmount,
      totalPaid: priorSummary.totalPaid,
      remainingBalance: priorSummary.remainingBalance,
      completedInstalments: priorSummary.completedInstalments,
      totalInstalments: priorSummary.totalInstalments,
      instalmentNumber: priorSummary.nextInstalmentNumber || 1,
      nextPaymentAmount: priorSummary.nextPaymentAmount,
      nextPaymentDueDate: priorSummary.nextPaymentDueDate,
      paymentPlan,
      emailsSent,
    };
  }

  const instalmentNumber =
    params.fallbackInstalmentNumber && params.fallbackInstalmentNumber > 0
      ? Math.min(params.fallbackInstalmentNumber, getInstalmentCount(paymentPlan))
      : priorSummary.nextInstalmentNumber || priorSummary.completedInstalments + 1;
  const totalInstalments = getInstalmentCount(paymentPlan);
  const receiptNumber = generateReceiptNumber(params.orderNumber);

  const balanceAfterThis = Math.max(
    0,
    roundCurrency(priorSummary.remainingBalance - cleanAmount, currency)
  );

  const inserted = await insertSupabaseOrderPayment({
    orderNumber: params.orderNumber,
    customerEmail,
    customerName,
    instalmentNumber,
    totalInstalments,
    paymentPlan,
    amount: cleanAmount,
    currency,
    paymentMethod: params.paymentMethod,
    providerReference: params.providerReference,
    receiptNumber,
    outstandingBalanceAfter: balanceAfterThis,
    verifiedBy: params.verifiedBy,
    paidAt,
  });

  if (inserted.duplicate) {
    const refreshedPayments = await fetchSupabaseOrderPayments(params.orderNumber);
    const refreshedSummary = computeOrderPaymentSummary(
      orderTotal,
      paymentPlan,
      currency,
      refreshedPayments,
      orderRow?.created_at,
      existingSchedule
    );
    return {
      ok: true,
      alreadyRecorded: true,
      paymentStatus: refreshedSummary.isFullyPaid ? 'Paid' : 'Partially Paid',
      orderStatus: refreshedSummary.isFullyPaid ? 'Fully Paid' : 'Awaiting Further Instalment',
      totalAmount: refreshedSummary.totalAmount,
      totalPaid: refreshedSummary.totalPaid,
      remainingBalance: refreshedSummary.remainingBalance,
      completedInstalments: refreshedSummary.completedInstalments,
      totalInstalments: refreshedSummary.totalInstalments,
      instalmentNumber,
      nextPaymentAmount: refreshedSummary.nextPaymentAmount,
      nextPaymentDueDate: refreshedSummary.nextPaymentDueDate,
      paymentPlan,
      emailsSent,
    };
  }

  const allPayments: OrderInstalmentPayment[] = inserted.row
    ? [...existingPayments, inserted.row]
    : [
        ...existingPayments,
        {
          id: receiptNumber,
          orderNumber: params.orderNumber,
          customerEmail,
          customerName,
          instalmentNumber,
          totalInstalments,
          paymentPlan,
          amount: cleanAmount,
          currency: currency as any,
          paymentMethod: params.paymentMethod,
          providerReference: params.providerReference,
          receiptNumber,
          status: 'Paid',
          outstandingBalanceAfter: balanceAfterThis,
          verifiedBy: params.verifiedBy,
          paidAt,
          createdAt: paidAt,
        },
      ];

  const isFirstPayment = existingPayments.filter((p) => p.status === 'Paid').length === 0;
  const summary = computeOrderPaymentSummary(
    orderTotal,
    paymentPlan,
    currency,
    allPayments,
    orderRow?.created_at,
    existingSchedule
  );

  const paymentStatus: 'Paid' | 'Partially Paid' = summary.isFullyPaid ? 'Paid' : 'Partially Paid';
  const orderStatus = summary.isFullyPaid
    ? 'Fully Paid'
    : 'Awaiting Further Instalment';

  await updateSupabaseOrderFromServer(params.orderNumber, {
    payment_status: paymentStatus,
    order_status: orderStatus,
    payment_reference: params.providerReference,
    payment_proof_verified: true,
    payment_plan: paymentPlan,
    total_paid: summary.totalPaid,
    outstanding_balance: summary.remainingBalance,
    completed_instalments: summary.completedInstalments,
    total_instalments: summary.totalInstalments,
    next_payment_amount: summary.nextPaymentAmount,
    next_payment_due_date: summary.nextPaymentDueDate,
    instalment_schedule: summary.schedule,
  });

  // Trigger real transactional emails only for verified payments
  if (customerEmail && EMAIL_REGEX.test(customerEmail)) {
    if (isFirstPayment) {
      emailsSent.push(
        await sendInitialPaymentConfirmedEmail({
          to: customerEmail,
          customerName,
          orderNumber: params.orderNumber,
          amountPaid: cleanAmount,
          remainingBalance: summary.remainingBalance,
          currency,
          paymentPlan,
          paymentReference: params.providerReference,
        })
      );
    }

    if (paymentPlan !== 'full') {
      emailsSent.push(
        await sendInstalmentReceivedEmail({
          to: customerEmail,
          customerName,
          orderNumber: params.orderNumber,
          instalmentNumber,
          totalInstalments: summary.totalInstalments,
          amountReceived: cleanAmount,
          remainingBalance: summary.remainingBalance,
          currency,
          paymentReference: params.providerReference,
          nextPaymentDueDate: summary.nextPaymentDueDate,
        })
      );
    }

    if (summary.isFullyPaid) {
      emailsSent.push(
        await sendFullPaymentCompletedEmail({
          to: customerEmail,
          customerName,
          orderNumber: params.orderNumber,
          totalAmountPaid: summary.totalPaid,
          currency,
          paymentPlan,
          paymentReference: params.providerReference,
        })
      );
    }

    emailsSent.push(
      await sendPaymentReceiptEmail({
        to: customerEmail,
        receipt: {
          receiptNumber,
          customerName,
          orderNumber: params.orderNumber,
          transactionReference: params.providerReference,
          paymentDate: paidAt,
          amountPaid: cleanAmount,
          currency,
          paymentMethod: params.paymentMethod,
          paymentPlan,
          instalmentNumber,
          totalInstalments: summary.totalInstalments,
          outstandingBalance: summary.remainingBalance,
        },
      })
    );
  }

  return {
    ok: true,
    receiptNumber,
    paymentStatus,
    orderStatus,
    totalAmount: summary.totalAmount,
    totalPaid: summary.totalPaid,
    remainingBalance: summary.remainingBalance,
    completedInstalments: summary.completedInstalments,
    totalInstalments: summary.totalInstalments,
    instalmentNumber,
    nextPaymentAmount: summary.nextPaymentAmount,
    nextPaymentDueDate: summary.nextPaymentDueDate,
    paymentPlan,
    emailsSent,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  const PORT = Number(process.env.PORT) || 3000;

  // Raw body capture for webhook signature verification alongside JSON parsing
  app.use(
    express.json({
      limit: '10mb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );

  // API: Health & Status (never exposes secret keys)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'healthy',
      brand: 'GEMUZU PERSONAL ELECTROLYSIS',
      legalEntity: 'GEMUZU BEAUTYCARE CONCEPTS',
      email: 'gemuzupersonalelectrolysis@gmail.com',
      version: '2.2.0',
      timestamp: new Date().toISOString(),
      gateways: {
        paystack: Boolean(process.env.PAYSTACK_SECRET_KEY),
        stripe: Boolean(process.env.STRIPE_SECRET_KEY),
        stripeWebhook: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
        supabaseAdminSync: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
        emailConfigured: isEmailConfigured(),
        bankTransfer: true,
      },
      supportedCurrencies: Array.from(ALLOWED_CURRENCIES),
    });
  });

  // API: Payment Gateway Configuration Status (never exposes secret keys)
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    res.json({
      paystackConfigured: Boolean(process.env.PAYSTACK_SECRET_KEY),
      paystackPublicKey: process.env.VITE_PAYSTACK_PUBLIC_KEY || '',
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
      emailConfigured: isEmailConfigured(),
      bankTransferEnabled: true,
    });
  });

  // API: Safe Email Service Configuration Status (no secrets)
  app.get('/api/payments/email-config', (_req: Request, res: Response) => {
    res.json(getEmailConfigSummary());
  });

  // API: Strict Backend Owner Verification for Private Patron & Admin Dashboard
  app.post('/api/admin/auth/verify', async (req: Request, res: Response) => {
    const admin = await requireAdminAuth(req, res);
    if (!admin) return;
    res.json({
      success: true,
      authorized: true,
      email: admin.email,
      role: 'admin',
    });
  });

  // API: Explicitly block any direct public patron registration attempts
  app.post('/api/auth/register', (_req: Request, res: Response) => {
    res.status(403).json({
      success: false,
      message: 'Public account registration is disabled.',
    });
  });

  app.post('/api/patron/register', (_req: Request, res: Response) => {
    res.status(403).json({
      success: false,
      message: 'Public patron registration is disabled.',
    });
  });

  // API: Retrieve verified instalment payments for an order (strictly authorized owner only)
  app.get('/api/payments/order-payments', async (req: Request, res: Response) => {
    const admin = await requireAdminAuth(req, res);
    if (!admin) return;

    const orderNumber = String(req.query.orderNumber || '').trim();
    if (!orderNumber || !SAFE_ID_REGEX.test(orderNumber)) {
      res.status(400).json({ success: false, message: 'A valid orderNumber is required.' });
      return;
    }

    const orderRow = await fetchSupabaseOrderByNumber(orderNumber);
    if (!orderRow) {
      res.status(404).json({ success: false, message: 'Order not found.' });
      return;
    }

    const payments = await fetchSupabaseOrderPayments(orderNumber);
    const plan = normalizePaymentPlan(orderRow.payment_plan);
    const summary = computeOrderPaymentSummary(
      Number(orderRow.total_amount) || 0,
      plan,
      orderRow.currency || 'USD',
      payments,
      orderRow.created_at,
      Array.isArray(orderRow.instalment_schedule) ? orderRow.instalment_schedule : undefined
    );

    res.json({ success: true, payments, summary });
  });

  // API: Live Currency Exchange Rates
  app.get('/api/rates', async (_req: Request, res: Response) => {
    const data = await getExchangeRates();
    res.json({
      base: 'USD',
      rates: data.rates,
      source: data.source,
      lastUpdated: data.lastUpdated,
    });
  });

  // API: Initialize Real Paystack Transaction
  app.post('/api/payments/paystack/initialize', async (req: Request, res: Response) => {
    try {
      const { email, amount, currency, orderNumber, callbackUrl, paymentPlan, instalmentNumber, totalInstalments } = req.body || {};
      const paystackSecret = process.env.PAYSTACK_SECRET_KEY;

      if (!paystackSecret) {
        res.status(503).json({
          success: false,
          configured: false,
          message: 'Paystack merchant key (PAYSTACK_SECRET_KEY) is not configured on the server. Order remains Pending.',
        });
        return;
      }

      if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
        res.status(400).json({ success: false, message: 'A valid customer email address is required.' });
        return;
      }

      const check = validateAmountAndCurrency(amount, currency, 'NGN');
      if (!check.valid) {
        res.status(400).json({ success: false, message: check.message });
        return;
      }

      if (callbackUrl && !isAllowedRedirectUrl(callbackUrl, req)) {
        res.status(400).json({ success: false, message: 'Invalid callback URL origin.' });
        return;
      }

      const safeOrderNumber = typeof orderNumber === 'string' && SAFE_ID_REGEX.test(orderNumber)
        ? orderNumber
        : undefined;
      const cleanPlan = normalizePaymentPlan(paymentPlan);
      const cleanInstalmentNumber = Number.isInteger(Number(instalmentNumber)) && Number(instalmentNumber) > 0
        ? Math.min(Number(instalmentNumber), getInstalmentCount(cleanPlan))
        : 1;
      const cleanTotalInstalments = Number(totalInstalments) || getInstalmentCount(cleanPlan);

      if (safeOrderNumber) {
        const orderRow = await fetchSupabaseOrderByNumber(safeOrderNumber);
        if (orderRow) {
          const existingPayments = await fetchSupabaseOrderPayments(safeOrderNumber);
          const summary = computeOrderPaymentSummary(
            Number(orderRow.total_amount) || 0,
            normalizePaymentPlan(orderRow.payment_plan || cleanPlan),
            orderRow.currency || check.currency,
            existingPayments,
            orderRow.created_at,
            Array.isArray(orderRow.instalment_schedule) ? orderRow.instalment_schedule : undefined
          );
          const tolerance = check.currency === 'NGN' ? 5 : 0.05;
          if (summary.isFullyPaid) {
            res.status(400).json({ success: false, message: 'This order is already fully paid.' });
            return;
          }
          if (check.amount > summary.remainingBalance + tolerance) {
            res.status(400).json({
              success: false,
              message: `Requested amount exceeds remaining order balance (${summary.remainingBalance} ${orderRow.currency || check.currency}).`,
            });
            return;
          }
        }
      }

      const reference = `PSK-${safeOrderNumber || Date.now()}-I${cleanInstalmentNumber}-${crypto.randomInt(1000, 9999)}`;

      const resp = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          amount: Math.round(check.amount * 100),
          currency: check.currency,
          reference,
          callback_url: callbackUrl,
          metadata: {
            orderNumber: safeOrderNumber,
            paymentPlan: cleanPlan,
            instalmentNumber: cleanInstalmentNumber,
            totalInstalments: cleanTotalInstalments,
          },
        }),
      });

      const data: any = await resp.json();
      if (data.status && data.data?.authorization_url) {
        res.json({
          success: true,
          configured: true,
          authorizationUrl: data.data.authorization_url,
          accessCode: data.data.access_code,
          reference: data.data.reference,
        });
      } else {
        res.status(400).json({
          success: false,
          configured: true,
          message: data.message || 'Could not initialize Paystack transaction.',
        });
      }
    } catch (err) {
      console.error('[Server] Paystack initialize error:', err);
      res.status(500).json({ success: false, message: 'Error initializing Paystack payment.' });
    }
  });

  // API: Paystack Server-Side Payment Verification
  app.post('/api/payments/paystack/verify', async (req: Request, res: Response) => {
    try {
      const { reference } = req.body || {};

      if (typeof reference !== 'string' || !SAFE_ID_REGEX.test(reference.trim())) {
        res.status(400).json({ success: false, status: 'Pending', message: 'A valid payment reference is required.' });
        return;
      }

      const cleanRef = reference.trim();
      const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
      if (!paystackSecret) {
        res.status(503).json({
          success: false,
          configured: false,
          status: 'Pending',
          reference: cleanRef,
          message: 'Paystack verification requires PAYSTACK_SECRET_KEY on the server. Order remains Pending until verified.',
        });
        return;
      }

      const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(cleanRef)}`, {
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          'Content-Type': 'application/json',
        },
      });

      const data: any = await response.json();

      if (data.status && data.data?.status === 'success') {
        const orderNumber = data.data.metadata?.orderNumber;
        const paidAmount = Number(data.data.amount || 0) / 100;
        const paidCurrency = String(data.data.currency || 'NGN').toUpperCase();
        const plan = normalizePaymentPlan(data.data.metadata?.paymentPlan);
        const instNum = Number(data.data.metadata?.instalmentNumber) || undefined;

        let recordResult: any = null;
        if (orderNumber && typeof orderNumber === 'string') {
          recordResult = await recordVerifiedPaymentAndNotify({
            orderNumber,
            providerReference: data.data.reference,
            amount: paidAmount,
            currency: paidCurrency,
            paymentMethod: `Paystack (${data.data.channel || 'card/transfer'})`,
            verifiedBy: 'paystack_verify',
            paidAt: data.data.paid_at || new Date().toISOString(),
            fallbackPlan: plan,
            fallbackInstalmentNumber: instNum,
            fallbackCustomerEmail: data.data.customer?.email,
          });
        }

        res.json({
          success: true,
          configured: true,
          status: recordResult?.paymentStatus || 'Paid',
          orderStatus: recordResult?.orderStatus || 'Payment Received',
          reference: data.data.reference,
          receiptNumber: recordResult?.receiptNumber,
          amount: paidAmount,
          currency: paidCurrency,
          channel: data.data.channel,
          paidAt: data.data.paid_at,
          orderNumber,
          summary: recordResult,
          emailsSent: recordResult?.emailsSent || [],
          message: 'Payment verified successfully via Paystack server-side confirmation.',
        });
      } else {
        res.status(400).json({
          success: false,
          configured: true,
          status: 'Failed',
          message: data.message || 'Payment verification failed at Paystack gateway.',
        });
      }
    } catch (err) {
      console.error('[Server] Paystack verification error:', err);
      res.status(500).json({
        success: false,
        status: 'Pending',
        message: 'Internal server error verifying Paystack transaction.',
      });
    }
  });

  // API: Create Real Stripe Checkout Session
  app.post('/api/payments/stripe/create-checkout-session', async (req: Request, res: Response) => {
    try {
      const { email, amount, currency, orderNumber, items, successUrl, cancelUrl, paymentPlan, instalmentNumber, totalInstalments } = req.body || {};
      const stripeSecret = process.env.STRIPE_SECRET_KEY;

      if (!stripeSecret) {
        res.status(503).json({
          success: false,
          configured: false,
          message: 'Stripe merchant key (STRIPE_SECRET_KEY) is not configured on the server. Order remains Pending.',
        });
        return;
      }

      if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
        res.status(400).json({ success: false, message: 'A valid customer email address is required.' });
        return;
      }

      const check = validateAmountAndCurrency(amount, currency, 'USD');
      if (!check.valid) {
        res.status(400).json({ success: false, message: check.message });
        return;
      }

      if (!isAllowedRedirectUrl(successUrl, req) || !isAllowedRedirectUrl(cancelUrl, req)) {
        res.status(400).json({ success: false, message: 'Valid same-origin success and cancel URLs are required.' });
        return;
      }

      const safeOrderNumber = typeof orderNumber === 'string' && SAFE_ID_REGEX.test(orderNumber)
        ? orderNumber
        : undefined;
      const cleanPlan = normalizePaymentPlan(paymentPlan);
      const cleanInstalmentNumber = Number.isInteger(Number(instalmentNumber)) && Number(instalmentNumber) > 0
        ? Math.min(Number(instalmentNumber), getInstalmentCount(cleanPlan))
        : 1;
      const cleanTotalInstalments = Number(totalInstalments) || getInstalmentCount(cleanPlan);

      if (safeOrderNumber) {
        const orderRow = await fetchSupabaseOrderByNumber(safeOrderNumber);
        if (orderRow) {
          const existingPayments = await fetchSupabaseOrderPayments(safeOrderNumber);
          const summary = computeOrderPaymentSummary(
            Number(orderRow.total_amount) || 0,
            normalizePaymentPlan(orderRow.payment_plan || cleanPlan),
            orderRow.currency || check.currency,
            existingPayments,
            orderRow.created_at,
            Array.isArray(orderRow.instalment_schedule) ? orderRow.instalment_schedule : undefined
          );
          const tolerance = check.currency === 'NGN' ? 5 : 0.05;
          if (summary.isFullyPaid) {
            res.status(400).json({ success: false, message: 'This order is already fully paid.' });
            return;
          }
          if (check.amount > summary.remainingBalance + tolerance) {
            res.status(400).json({
              success: false,
              message: `Requested amount exceeds remaining order balance (${summary.remainingBalance} ${orderRow.currency || check.currency}).`,
            });
            return;
          }
        }
      }

      const params = new URLSearchParams();
      params.append('mode', 'payment');
      params.append('customer_email', email.trim().toLowerCase());
      params.append('success_url', successUrl);
      params.append('cancel_url', cancelUrl);
      if (safeOrderNumber) {
        params.append('client_reference_id', safeOrderNumber);
        params.append('metadata[orderNumber]', safeOrderNumber);
      }
      params.append('metadata[paymentPlan]', cleanPlan);
      params.append('metadata[instalmentNumber]', String(cleanInstalmentNumber));
      params.append('metadata[totalInstalments]', String(cleanTotalInstalments));

      const labelSuffix =
        cleanPlan === 'full'
          ? `Full Payment`
          : `Instalment ${cleanInstalmentNumber} of ${cleanTotalInstalments}`;
      params.append('line_items[0][price_data][currency]', check.currency.toLowerCase());
      params.append(
        'line_items[0][price_data][product_data][name]',
        `GEMUZU Order ${safeOrderNumber || ''} — ${labelSuffix} (${Array.isArray(items) ? items.length : 1} item(s))`.trim()
      );
      params.append('line_items[0][price_data][unit_amount]', String(Math.round(check.amount * 100)));
      params.append('line_items[0][quantity]', '1');

      const resp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeSecret}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      const data: any = await resp.json();
      if (resp.ok && data.url) {
        res.json({
          success: true,
          configured: true,
          url: data.url,
          sessionId: data.id,
        });
      } else {
        res.status(400).json({
          success: false,
          configured: true,
          message: data.error?.message || 'Unable to create Stripe Checkout Session.',
        });
      }
    } catch (err) {
      console.error('[Server] Stripe session error:', err);
      res.status(500).json({ success: false, message: 'Error creating Stripe payment session.' });
    }
  });

  // API: Stripe Server-Side Payment Verification (supports sessionId or paymentIntentId)
  app.post('/api/payments/stripe/verify', async (req: Request, res: Response) => {
    try {
      const { sessionId, paymentIntentId } = req.body || {};
      const stripeSecret = process.env.STRIPE_SECRET_KEY;

      if (!stripeSecret) {
        res.status(503).json({
          success: false,
          configured: false,
          status: 'Pending',
          message: 'Stripe verification requires STRIPE_SECRET_KEY on the server. Order remains Pending until verified.',
        });
        return;
      }

      if (sessionId) {
        if (typeof sessionId !== 'string' || !SAFE_ID_REGEX.test(sessionId.trim())) {
          res.status(400).json({ success: false, status: 'Pending', message: 'Invalid Stripe Session ID format.' });
          return;
        }
        const cleanSessionId = sessionId.trim();
        const resp = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(cleanSessionId)}`, {
          headers: { Authorization: `Bearer ${stripeSecret}` },
        });
        const data: any = await resp.json();
        if (resp.ok && data.payment_status === 'paid') {
          const orderNumber = data.client_reference_id || data.metadata?.orderNumber;
          const paymentRef = data.payment_intent || data.id;
          const paidAmount = Number(data.amount_total || 0) / 100;
          const paidCurrency = String(data.currency || 'USD').toUpperCase();
          const plan = normalizePaymentPlan(data.metadata?.paymentPlan);
          const instNum = Number(data.metadata?.instalmentNumber) || undefined;

          let recordResult: any = null;
          if (orderNumber && typeof orderNumber === 'string') {
            recordResult = await recordVerifiedPaymentAndNotify({
              orderNumber,
              providerReference: paymentRef,
              amount: paidAmount,
              currency: paidCurrency,
              paymentMethod: 'Stripe International Card',
              verifiedBy: 'stripe_verify',
              paidAt: new Date().toISOString(),
              fallbackPlan: plan,
              fallbackInstalmentNumber: instNum,
              fallbackCustomerEmail: data.customer_email || data.customer_details?.email,
              fallbackCustomerName: data.customer_details?.name,
            });
          }

          res.json({
            success: true,
            configured: true,
            status: recordResult?.paymentStatus || 'Paid',
            orderStatus: recordResult?.orderStatus || 'Payment Received',
            paymentIntentId: paymentRef,
            receiptNumber: recordResult?.receiptNumber,
            orderNumber,
            amount: paidAmount,
            currency: paidCurrency,
            paidAt: new Date().toISOString(),
            summary: recordResult,
            emailsSent: recordResult?.emailsSent || [],
            message: 'Payment verified successfully via Stripe Checkout Session.',
          });
          return;
        }
        res.status(400).json({
          success: false,
          configured: true,
          status: 'Pending',
          message: `Stripe payment status: ${data.payment_status || 'unpaid'}`,
        });
        return;
      }

      if (typeof paymentIntentId !== 'string' || !SAFE_ID_REGEX.test(paymentIntentId.trim())) {
        res.status(400).json({ success: false, status: 'Pending', message: 'A valid Stripe Session ID or Payment Intent ID is required.' });
        return;
      }

      const cleanPi = paymentIntentId.trim();
      const response = await fetch(`https://api.stripe.com/v1/payment_intents/${encodeURIComponent(cleanPi)}`, {
        headers: {
          Authorization: `Bearer ${stripeSecret}`,
        },
      });

      const data: any = await response.json();

      if (data.status === 'succeeded') {
        const orderNumber = data.metadata?.orderNumber;
        const paidAmount = Number(data.amount || 0) / 100;
        const paidCurrency = String(data.currency || 'USD').toUpperCase();
        const plan = normalizePaymentPlan(data.metadata?.paymentPlan);
        const instNum = Number(data.metadata?.instalmentNumber) || undefined;

        let recordResult: any = null;
        if (orderNumber && typeof orderNumber === 'string') {
          recordResult = await recordVerifiedPaymentAndNotify({
            orderNumber,
            providerReference: data.id,
            amount: paidAmount,
            currency: paidCurrency,
            paymentMethod: 'Stripe International Card',
            verifiedBy: 'stripe_verify_pi',
            paidAt: new Date().toISOString(),
            fallbackPlan: plan,
            fallbackInstalmentNumber: instNum,
          });
        }

        res.json({
          success: true,
          configured: true,
          status: recordResult?.paymentStatus || 'Paid',
          orderStatus: recordResult?.orderStatus || 'Payment Received',
          paymentIntentId: data.id,
          receiptNumber: recordResult?.receiptNumber,
          orderNumber,
          amount: paidAmount,
          currency: paidCurrency,
          paidAt: new Date().toISOString(),
          summary: recordResult,
          emailsSent: recordResult?.emailsSent || [],
          message: 'Payment verified successfully via Stripe server.',
        });
      } else {
        res.status(400).json({
          success: false,
          configured: true,
          status: data.status || 'Failed',
          message: `Stripe payment not completed. Status: ${data.status}`,
        });
      }
    } catch (err) {
      console.error('[Server] Stripe verification error:', err);
      res.status(500).json({
        success: false,
        status: 'Pending',
        message: 'Internal server error verifying Stripe payment.',
      });
    }
  });

  // Webhook: Paystack Verified Event Receiver
  app.post('/api/webhooks/paystack', async (req: Request, res: Response) => {
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      res.status(503).send('Paystack webhook secret not configured.');
      return;
    }

    const signature = req.headers['x-paystack-signature'];
    if (typeof signature !== 'string' || !signature) {
      res.status(401).send('Missing Paystack signature.');
      return;
    }

    const rawBody = (req as any).rawBody as Buffer;
    const expectedHash = crypto.createHmac('sha512', paystackSecret).update(rawBody || '').digest('hex');

    if (!safeTimingEqualHex(expectedHash, signature.trim())) {
      res.status(401).send('Invalid Paystack signature.');
      return;
    }

    const event = req.body;
    if (event?.event === 'charge.success' && event?.data?.status === 'success') {
      const orderNumber = event.data.metadata?.orderNumber;
      if (orderNumber && typeof orderNumber === 'string') {
        await recordVerifiedPaymentAndNotify({
          orderNumber,
          providerReference: event.data.reference,
          amount: Number(event.data.amount || 0) / 100,
          currency: String(event.data.currency || 'NGN').toUpperCase(),
          paymentMethod: `Paystack (${event.data.channel || 'card/transfer'})`,
          verifiedBy: 'paystack_webhook',
          paidAt: event.data.paid_at || new Date().toISOString(),
          fallbackPlan: normalizePaymentPlan(event.data.metadata?.paymentPlan),
          fallbackInstalmentNumber: Number(event.data.metadata?.instalmentNumber) || undefined,
          fallbackCustomerEmail: event.data.customer?.email,
        });
      }
    }

    res.status(200).json({ received: true });
  });

  // Webhook: Stripe Verified Event Receiver (fail-closed signature verification)
  app.post('/api/webhooks/stripe', async (req: Request, res: Response) => {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      res.status(503).send('Stripe webhook secret not configured.');
      return;
    }

    const sigHeader = req.headers['stripe-signature'];
    if (typeof sigHeader !== 'string' || !sigHeader) {
      res.status(401).send('Missing Stripe signature header.');
      return;
    }

    try {
      let timestamp = '';
      const v1Signatures: string[] = [];

      for (const item of sigHeader.split(',')) {
        const eqIdx = item.indexOf('=');
        if (eqIdx <= 0) continue;
        const key = item.slice(0, eqIdx).trim();
        const val = item.slice(eqIdx + 1).trim();
        if (key === 't') timestamp = val;
        if (key === 'v1' && val) v1Signatures.push(val);
      }

      const tsNum = Number(timestamp);
      if (!timestamp || !Number.isFinite(tsNum) || v1Signatures.length === 0) {
        res.status(401).send('Malformed Stripe signature header.');
        return;
      }

      const nowSeconds = Math.floor(Date.now() / 1000);
      if (Math.abs(nowSeconds - tsNum) > STRIPE_TOLERANCE_SECONDS) {
        res.status(401).send('Stripe webhook signature timestamp expired.');
        return;
      }

      const rawBody = ((req as any).rawBody as Buffer)?.toString('utf8') || '';
      const expected = crypto
        .createHmac('sha256', webhookSecret)
        .update(`${timestamp}.${rawBody}`)
        .digest('hex');

      const signatureMatched = v1Signatures.some((sig) => safeTimingEqualHex(expected, sig));
      if (!signatureMatched) {
        res.status(401).send('Invalid Stripe webhook signature.');
        return;
      }
    } catch {
      res.status(401).send('Invalid Stripe signature header.');
      return;
    }

    const event = req.body;
    if (event?.type === 'checkout.session.completed' && event?.data?.object?.payment_status === 'paid') {
      const obj = event.data.object;
      const orderNumber = obj.client_reference_id || obj.metadata?.orderNumber;
      if (orderNumber && typeof orderNumber === 'string') {
        await recordVerifiedPaymentAndNotify({
          orderNumber,
          providerReference: obj.payment_intent || obj.id,
          amount: Number(obj.amount_total || 0) / 100,
          currency: String(obj.currency || 'USD').toUpperCase(),
          paymentMethod: 'Stripe International Card',
          verifiedBy: 'stripe_webhook',
          paidAt: new Date().toISOString(),
          fallbackPlan: normalizePaymentPlan(obj.metadata?.paymentPlan),
          fallbackInstalmentNumber: Number(obj.metadata?.instalmentNumber) || undefined,
          fallbackCustomerEmail: obj.customer_email || obj.customer_details?.email,
          fallbackCustomerName: obj.customer_details?.name,
        });
      }
    }

    res.status(200).json({ received: true });
  });

  // ADMIN ENDPOINT: Verify a bank transfer / manual instalment payment & send real emails + receipt
  app.post('/api/admin/orders/verify-payment', async (req: Request, res: Response) => {
    const admin = await requireAdminAuth(req, res);
    if (!admin) return;

    const { orderNumber, amount, currency, paymentMethod, reference, instalmentNumber } = req.body || {};
    if (!orderNumber || typeof orderNumber !== 'string' || !SAFE_ID_REGEX.test(orderNumber.trim())) {
      res.status(400).json({ success: false, message: 'A valid orderNumber is required.' });
      return;
    }

    const orderRow = await fetchSupabaseOrderByNumber(orderNumber.trim());
    if (!orderRow) {
      res.status(404).json({ success: false, message: 'Order not found in Supabase.' });
      return;
    }

    const existingPayments = await fetchSupabaseOrderPayments(orderNumber.trim());
    const plan = normalizePaymentPlan(orderRow.payment_plan);
    const ordCurrency = String(currency || orderRow.currency || 'USD').toUpperCase();
    const summaryBefore = computeOrderPaymentSummary(
      Number(orderRow.total_amount) || 0,
      plan,
      ordCurrency,
      existingPayments,
      orderRow.created_at,
      Array.isArray(orderRow.instalment_schedule) ? orderRow.instalment_schedule : undefined
    );

    const amt = Number(amount) > 0 ? Number(amount) : summaryBefore.nextPaymentAmount || summaryBefore.remainingBalance;
    if (!Number.isFinite(amt) || amt <= 0) {
      res.status(400).json({ success: false, message: 'Order has no positive remaining balance to verify.' });
      return;
    }

    const safeRef =
      typeof reference === 'string' && reference.trim()
        ? reference.trim()
        : `BNK-${orderNumber.trim()}-I${instalmentNumber || summaryBefore.nextInstalmentNumber || 1}-${crypto.randomInt(1000, 9999)}`;

    const result = await recordVerifiedPaymentAndNotify({
      orderNumber: orderNumber.trim(),
      providerReference: safeRef,
      amount: amt,
      currency: ordCurrency,
      paymentMethod: String(paymentMethod || orderRow.payment_method || 'Bank Transfer'),
      verifiedBy: `admin:${admin.email}`,
      paidAt: new Date().toISOString(),
      fallbackPlan: plan,
      fallbackInstalmentNumber: Number(instalmentNumber) || undefined,
      fallbackCustomerEmail: orderRow.customer_email,
      fallbackCustomerName: orderRow.customer_name,
    });

    if (!result.ok) {
      res.status(400).json({ success: false, message: result.message || 'Unable to verify payment.' });
      return;
    }

    res.json({ success: true, ...result });
  });

  // ADMIN ENDPOINT: Update order status / tracking and send customer notification email
  app.post('/api/admin/orders/status-notify', async (req: Request, res: Response) => {
    const admin = await requireAdminAuth(req, res);
    if (!admin) return;

    const { orderNumber, orderStatus, trackingNumber, note, sendEmail } = req.body || {};
    if (!orderNumber || typeof orderNumber !== 'string' || !SAFE_ID_REGEX.test(orderNumber.trim())) {
      res.status(400).json({ success: false, message: 'A valid orderNumber is required.' });
      return;
    }
    if (!orderStatus || typeof orderStatus !== 'string') {
      res.status(400).json({ success: false, message: 'A valid orderStatus is required.' });
      return;
    }

    const orderRow = await fetchSupabaseOrderByNumber(orderNumber.trim());
    const cleanTracking = typeof trackingNumber === 'string' ? trackingNumber.trim() : undefined;

    await updateSupabaseOrderFromServer(orderNumber.trim(), {
      order_status: orderStatus.trim(),
      ...(cleanTracking !== undefined ? { tracking_number: cleanTracking } : {}),
    });

    let emailResult: EmailSendResult | null = null;
    if (sendEmail !== false && orderRow?.customer_email && EMAIL_REGEX.test(orderRow.customer_email)) {
      emailResult = await sendOrderStatusUpdateEmail({
        to: orderRow.customer_email,
        customerName: orderRow.customer_name || 'Valued Customer',
        orderNumber: orderNumber.trim(),
        newStatus: orderStatus.trim(),
        trackingNumber: cleanTracking,
        note: typeof note === 'string' && note.trim() ? note.trim() : undefined,
      });
    }

    res.json({
      success: true,
      orderNumber: orderNumber.trim(),
      orderStatus: orderStatus.trim(),
      trackingNumber: cleanTracking,
      emailResult,
    });
  });

  // ADMIN ENDPOINT: Send instalment reminder email for an order with outstanding balance
  app.post('/api/admin/reminders/send', async (req: Request, res: Response) => {
    const admin = await requireAdminAuth(req, res);
    if (!admin) return;

    const { orderNumber } = req.body || {};
    if (!orderNumber || typeof orderNumber !== 'string' || !SAFE_ID_REGEX.test(orderNumber.trim())) {
      res.status(400).json({ success: false, message: 'A valid orderNumber is required.' });
      return;
    }

    const orderRow = await fetchSupabaseOrderByNumber(orderNumber.trim());
    if (!orderRow) {
      res.status(404).json({ success: false, message: 'Order not found in Supabase.' });
      return;
    }

    const payments = await fetchSupabaseOrderPayments(orderNumber.trim());
    const plan = normalizePaymentPlan(orderRow.payment_plan);
    const summary = computeOrderPaymentSummary(
      Number(orderRow.total_amount) || 0,
      plan,
      orderRow.currency || 'USD',
      payments,
      orderRow.created_at,
      Array.isArray(orderRow.instalment_schedule) ? orderRow.instalment_schedule : undefined
    );

    if (summary.isFullyPaid || summary.remainingBalance <= 0) {
      res.status(400).json({ success: false, message: 'This order is already fully paid. No reminder needed.' });
      return;
    }

    const emailResult = await sendInstalmentReminderEmail({
      to: orderRow.customer_email,
      customerName: orderRow.customer_name || 'Valued Customer',
      orderNumber: orderNumber.trim(),
      nextInstalmentNumber: summary.nextInstalmentNumber || summary.completedInstalments + 1,
      totalInstalments: summary.totalInstalments,
      nextPaymentAmount: summary.nextPaymentAmount,
      remainingBalance: summary.remainingBalance,
      dueDate: summary.nextPaymentDueDate,
      currency: orderRow.currency || 'USD',
    });

    res.json({ success: emailResult.sent, emailResult });
  });

  // ADMIN ENDPOINT: Send live transactional email test
  app.post('/api/admin/email/test', async (req: Request, res: Response) => {
    const admin = await requireAdminAuth(req, res);
    if (!admin) return;

    const recipient = String(req.body?.to || admin.email || '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(recipient)) {
      res.status(400).json({ success: false, message: 'A valid recipient email address is required.' });
      return;
    }

    const emailResult = await sendTestEmail(recipient);
    res.status(emailResult.sent ? 200 : emailResult.configured ? 502 : 503).json({
      success: emailResult.sent,
      emailResult,
      config: getEmailConfigSummary(),
    });
  });

  // Mount Vite middleware in development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production static serving
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[GEMUZU Server] Listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
