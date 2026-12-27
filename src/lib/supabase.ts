import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  ShippingRegionZone,
  ShippingMethodConfig,
  Product,
  ProductReview,
  OrderRecord,
  ContactMessage,
  NewsletterSubscriber,
  SupportChatMessage,
  StoreSettings,
  WaitlistEntry,
  CustomerProfile,
  WholesaleApplication,
  WholesaleApplicationStatus,
  OrderInstalmentPayment,
  PaymentPlanType,
} from '../types';

// Read configuration from Vite environment variables (with fallback for testing)
const metaEnv = typeof import.meta !== 'undefined' && (import.meta as any).env ? (import.meta as any).env : {};
const procEnv = typeof process !== 'undefined' && process.env ? process.env : {};

const rawUrl = (metaEnv.VITE_SUPABASE_URL || procEnv.VITE_SUPABASE_URL || '').trim();
export const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '') || 'https://mvkgynhfvumhvwrafavv.supabase.co';
export const supabaseAnonKey = (metaEnv.VITE_SUPABASE_ANON_KEY || procEnv.VITE_SUPABASE_ANON_KEY || '').trim() || 'sb_publishable_kbLzEQQJH4SWIRJyq9tguA_ptEh1L7D';

export interface SupabaseConfigStatus {
  isConfigured: boolean;
  hasUrl: boolean;
  hasAnonKey: boolean;
  urlPreview?: string;
}

export function getSupabaseStatus(): SupabaseConfigStatus {
  const hasUrl = Boolean(rawUrl && rawUrl.startsWith('http'));
  const hasAnonKey = Boolean(supabaseAnonKey && supabaseAnonKey.length > 20);
  return {
    isConfigured: hasUrl && hasAnonKey,
    hasUrl,
    hasAnonKey,
    urlPreview: hasUrl ? supabaseUrl.replace(/^https?:\/\//, '').split('.')[0] + '.supabase.co' : 'mvkgynhfvumhvwrafavv.supabase.co',
  };
}

export const isSupabaseConfigured = (): boolean => {
  return getSupabaseStatus().isConfigured;
};

/**
 * Initialized Supabase Client exported for use throughout the application
 */
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export default supabase;

// Database Types Matching Supabase Schema
export interface WaitlistRegistrationPayload {
  full_name: string;
  email: string;
  country: string;
  interest_reason?: string;
  consent_updates: boolean;
  queue_number?: number;
}

export interface ContactInquiryPayload {
  full_name: string;
  email: string;
  country: string;
  subject: string;
  message: string;
}

export interface ReservationPayload {
  reservation_number: string;
  full_name: string;
  email: string;
  country: string;
  amount: number;
  payment_status: 'Pending' | 'Confirmed' | 'Failed';
  payment_method: string;
  refund_status: 'None' | 'Requested' | 'Completed';
  refund_request_date?: string;
  refund_completion_date?: string;
  notes?: string;
}

/**
 * Inserts a new waitlist registration into Supabase.
 * Strictly adheres to Row Level Security (RLS) - public anon key can insert.
 */
export async function saveWaitlistToSupabase(payload: WaitlistRegistrationPayload) {
  try {
    const { data, error } = await supabase
      .from('waitlist_registrations')
      .insert([
        {
          full_name: payload.full_name,
          email: payload.email,
          country: payload.country,
          interest_reason: payload.interest_reason || null,
          consent_updates: payload.consent_updates,
          queue_number: payload.queue_number,
        },
      ])
      .select('id, queue_number, created_at')
      .single();

    if (error) {
      console.warn('[Supabase] Waitlist insert notice:', error.message);
      return { success: false, error: error.message, data: null };
    }

    return { success: true, error: null, data };
  } catch (err: any) {
    console.error('[Supabase] Unexpected error saving waitlist:', err);
    return { success: false, error: err?.message || 'Network error', data: null };
  }
}

/**
 * Inserts a customer contact inquiry into Supabase.
 * RLS allows public insertion but forbids unauthorized reading.
 */
export async function saveInquiryToSupabase(payload: ContactInquiryPayload) {
  try {
    const { data, error } = await supabase
      .from('contact_inquiries')
      .insert([
        {
          full_name: payload.full_name,
          email: payload.email,
          country: payload.country,
          subject: payload.subject,
          message: payload.message,
        },
      ])
      .select('id, created_at')
      .single();

    if (error) {
      console.warn('[Supabase] Contact inquiry insert notice:', error.message);
      return { success: false, error: error.message, data: null };
    }

    return { success: true, error: null, data };
  } catch (err: any) {
    console.error('[Supabase] Unexpected error saving inquiry:', err);
    return { success: false, error: err?.message || 'Network error', data: null };
  }
}

/**
 * Future-ready reservation storage helper for pre-orders/reservations.
 */
export async function saveReservationToSupabase(payload: ReservationPayload) {
  try {
    const { data, error } = await supabase
      .from('reservations')
      .insert([payload])
      .select('id, reservation_number, created_at')
      .single();

    if (error) {
      return { success: false, error: error.message, data: null };
    }

    return { success: true, error: null, data };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error', data: null };
  }
}

/**
 * Customer Refund Request logger.
 * Marks a reservation refund as 'Requested' pending backend financial settlement.
 */
export async function requestRefundInSupabase(reservationNumber: string, email: string, notes?: string) {
  try {
    const { data, error } = await supabase
      .from('reservations')
      .update({
        refund_status: 'Requested',
        refund_request_date: new Date().toISOString(),
        notes: notes || 'Customer requested refund via website portal',
      })
      .eq('reservation_number', reservationNumber.trim())
      .eq('email', email.trim().toLowerCase())
      .select('id, reservation_number, refund_status, refund_request_date')
      .single();

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}


/**
 * Diagnostic test to verify if Supabase endpoint is reachable.
 */
export async function verifySupabaseConnection() {
  try {
    const { error } = await supabase.from('waitlist_registrations').select('id').limit(1);

    if (error) {
      if (error.code === '42P01' || error.code === 'PGRST205') {
        return {
          connected: true,
          tablesReady: false,
          message: 'Connected to your Supabase project (mvkgynhfvumhvwrafavv)! The tables (waitlist_registrations, contact_inquiries, reservations) now need to be created in your Supabase SQL editor.',
        };
      }

      if (error.code === '42501') {
        return {
          connected: true,
          tablesReady: true,
          message: 'Connected to Supabase with active Row Level Security (RLS) protection.',
        };
      }

      return {
        connected: false,
        tablesReady: false,
        message: `Supabase returned: ${error.message}`,
      };
    }

    return {
      connected: true,
      tablesReady: true,
      message: 'Successfully connected to Supabase.',
    };
  } catch (err: any) {
    return {
      connected: false,
      message: `Connection failed: ${err.message || 'Unknown network error'}`,
    };
  }
}

/**
 * Strictly Authorized Owner Administrator Email
 * Used together with Supabase Auth (confirmed email), authoritative `profiles.role = 'admin'`,
 * AND backend Express verification (`/api/admin/auth/verify`).
 */
export const PRIMARY_ADMIN_EMAIL = 'ugwibeogechukwu@gmail.com';

export function isAuthorizedOwnerEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase();
}

export async function verifyOwnerBackendAuthorization(
  accessToken?: string | null
): Promise<{ authorized: boolean; message?: string }> {
  if (!accessToken) {
    return { authorized: false, message: 'No active authentication token.' };
  }
  try {
    const resp = await fetch('/api/admin/auth/verify', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.ok && data?.authorized === true) {
      return { authorized: true };
    }
    return {
      authorized: false,
      message: data?.message || 'Access Denied: Authorized owner verification failed.',
    };
  } catch {
    return {
      authorized: false,
      message: 'Unable to verify administrator authorization with the server.',
    };
  }
}

export interface UserProfileRecord {
  id: string;
  email: string;
  full_name?: string;
  phone?: string;
  country?: string;
  role: 'user' | 'admin';
  created_at?: string;
  updated_at?: string;
}

export interface AdminAuthCheckResult {
  isAuthorized: boolean;
  role: 'admin' | 'customer' | 'unauthorized';
  reason?: string;
  profile?: UserProfileRecord | null;
}

/**
 * Fetches user profile record from the Supabase `profiles` table.
 */
export async function getUserProfile(userId: string): Promise<UserProfileRecord | null> {
  if (!userId) return null;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, phone, country, role, created_at, updated_at')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      // Table might not be created yet in user's Supabase project
      return null;
    }
    return data as UserProfileRecord | null;
  } catch (err) {
    console.warn('[Supabase] Error fetching profile:', err);
    return null;
  }
}

/**
 * Ensures a profile row exists in the `profiles` table.
 * Ordinary customers default strictly to role 'user'.
 */
export async function ensureUserProfile(
  user: any,
  additionalData?: { full_name?: string; phone?: string; country?: string; role?: 'user' | 'admin' }
): Promise<UserProfileRecord> {
  const userId = user?.id;
  const userEmail = (user?.email || '').trim().toLowerCase();
  const defaultFullName = additionalData?.full_name || user?.user_metadata?.full_name || userEmail.split('@')[0] || 'Patron';
  // Never trust client-editable user_metadata.role for admin privilege assignment
  const roleToSet: 'user' | 'admin' = additionalData?.role === 'admin' && isAuthorizedOwnerEmail(userEmail)
    ? 'admin'
    : 'user';

  const fallbackProfile: UserProfileRecord = {
    id: userId,
    email: userEmail,
    full_name: defaultFullName,
    phone: additionalData?.phone || user?.user_metadata?.phone || '',
    country: additionalData?.country || user?.user_metadata?.country || '',
    role: roleToSet,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (!userId) return fallbackProfile;

  try {
    // 1. Check if already exists
    const existing = await getUserProfile(userId);
    if (existing) {
      return existing;
    }

    // 2. Insert new profile
    const { data, error } = await supabase
      .from('profiles')
      .upsert([fallbackProfile], { onConflict: 'id' })
      .select('id, email, full_name, phone, country, role, created_at, updated_at')
      .maybeSingle();

    if (error) {
      console.warn('[Supabase] Profile creation notice (table may need creation):', error.message);
      return fallbackProfile;
    }

    return (data as UserProfileRecord) || fallbackProfile;
  } catch (err) {
    console.warn('[Supabase] Error in ensureUserProfile:', err);
    return fallbackProfile;
  }
}

/**
 * Queries the user's role from the Supabase `profiles` table.
 * Strictly verifies role: 'admin' vs 'user'.
 */
export async function getUserRole(user: any): Promise<'admin' | 'user'> {
  if (!user || !user.id) return 'user';

  // 1. Query the authoritative `profiles` table
  const profile = await getUserProfile(user.id);
  if (profile && profile.role) {
    return profile.role === 'admin' ? 'admin' : 'user';
  }

  // 2. Check server-managed Supabase Auth app_metadata claims only (never user_metadata)
  if (
    user.app_metadata?.role === 'admin' ||
    user.app_metadata?.roles?.includes('admin')
  ) {
    return 'admin';
  }

  // Default for all non-admin accounts is 'user'
  return 'user';
}

/**
 * Verifies whether a Supabase Auth user is the strictly authorized owner administrator.
 * Checks: exact owner email + confirmed email + authoritative `profiles.role === 'admin'`
 * + Express backend `/api/admin/auth/verify` check when accessToken is provided.
 */
export async function verifyAdminAuthorization(
  user: any,
  accessToken?: string | null
): Promise<AdminAuthCheckResult> {
  if (!user || !user.id || !user.email) {
    return {
      isAuthorized: false,
      role: 'unauthorized',
      reason: 'No active session or user profile found.',
    };
  }

  const cleanEmail = String(user.email).trim().toLowerCase();
  if (!isAuthorizedOwnerEmail(cleanEmail)) {
    return {
      isAuthorized: false,
      role: 'unauthorized',
      reason: 'Access Denied: This dashboard is strictly private and restricted to the authorized owner account.',
    };
  }

  const emailConfirmed = Boolean(user.email_confirmed_at || user.confirmed_at);
  if (!emailConfirmed) {
    return {
      isAuthorized: false,
      role: 'unauthorized',
      reason: 'Access Denied: Administrator email must be verified before signing in.',
    };
  }

  const role = await getUserRole(user);
  const profile = await getUserProfile(user.id);

  if (role !== 'admin') {
    return {
      isAuthorized: false,
      role: 'customer',
      reason: 'Access Denied: This account does not have administrator privileges.',
      profile,
    };
  }

  if (accessToken) {
    const backendCheck = await verifyOwnerBackendAuthorization(accessToken);
    if (!backendCheck.authorized) {
      return {
        isAuthorized: false,
        role: 'unauthorized',
        reason: backendCheck.message || 'Access Denied: Backend authorization rejected.',
        profile,
      };
    }
  }

  return {
    isAuthorized: true,
    role: 'admin',
    profile,
  };
}

/**
 * Supabase Owner Administrator Authentication (No hardcoded passwords)
 * Rejects every email address except the authorized owner email BEFORE and AFTER Supabase Auth,
 * and enforces backend authorization verification.
 */
export async function signInAdmin(email: string, password: string) {
  try {
    const cleanEmail = email.trim().toLowerCase();

    if (!isAuthorizedOwnerEmail(cleanEmail)) {
      return {
        success: false,
        error: 'Access Denied: This email address is not authorized to access the private dashboard.',
        user: null,
        role: 'unauthorized' as const,
      };
    }

    // Authenticate with Supabase Auth backend
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error) {
      let friendlyError = error.message;
      if (error.message.includes('Invalid login credentials')) {
        friendlyError = 'Invalid credentials. Please verify your email and password or click "Reset password?".';
      } else if (error.message.includes('Email not confirmed')) {
        friendlyError = 'Email address not yet confirmed in Supabase. Check your email or confirm your user in Supabase Authentication.';
      } else if (error.message.includes('Too many requests') || error.message.includes('rate limit')) {
        friendlyError = 'Too many sign-in attempts. Please wait a few moments and try again.';
      }
      return { success: false, error: friendlyError, user: null, role: null };
    }

    if (!data.user || !data.session?.access_token) {
      return { success: false, error: 'Authentication failed: No valid session returned.', user: null, role: null };
    }

    // Verify owner email + confirmed email + profiles.role + Express backend authorization
    const authCheck = await verifyAdminAuthorization(data.user, data.session.access_token);
    if (!authCheck.isAuthorized) {
      await supabase.auth.signOut();
      return {
        success: false,
        error: authCheck.reason || 'Access Denied: Authorized administrator credentials required.',
        user: null,
        role: authCheck.role,
      };
    }

    return {
      success: true,
      error: null,
      user: data.user,
      session: data.session,
      profile: authCheck.profile,
      role: 'admin' as const,
    };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Authentication error', user: null, role: null };
  }
}

export async function signOutAdmin() {
  try {
    await supabase.auth.signOut();
    return { success: true };
  } catch (err) {
    return { success: false, error: err };
  }
}

/**
 * Retrieves the current admin session, strictly verifying owner email, role, and backend authorization.
 */
export async function getAdminSession() {
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session?.user || !data.session?.access_token) {
      return null;
    }

    const authCheck = await verifyAdminAuthorization(data.session.user, data.session.access_token);
    if (!authCheck.isAuthorized) {
      await supabase.auth.signOut();
      return null;
    }

    return data.session;
  } catch {
    return null;
  }
}

/**
 * Sends a password reset email via Supabase Auth
 */
export async function resetAdminPassword(email: string) {
  try {
    const cleanEmail = email.trim().toLowerCase();
    if (!isAuthorizedOwnerEmail(cleanEmail)) {
      return {
        success: false,
        error: 'Access Denied: Password reset is restricted to the authorized owner account.',
      };
    }
    const redirectUrl = typeof window !== 'undefined' ? `${window.location.origin}/admin-dashboard` : undefined;

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: redirectUrl,
    });

    if (error) {
      if (error.message.includes('security purposes') || error.message.includes('seconds')) {
        return {
          success: true,
          error: null,
          notice: 'A password reset link was recently generated for this address. Please check your inbox (including Spam folder) or wait a few moments before requesting a new link.',
        };
      }
      return { success: false, error: error.message };
    }

    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Password reset request failed' };
  }
}

/**
 * Updates the user's password once authenticated (e.g., following a password recovery link)
 */
export async function updateAdminPassword(newPassword: string) {
  try {
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, user: data.user, error: null };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Password update failed' };
  }
}

/**
 * Public patron registration is permanently disabled.
 * Only the authorized owner administrator may access the private dashboard.
 */
export async function signUpCustomer(
  _email: string,
  _password: string,
  _fullName: string,
  _phone?: string,
  _country?: string
) {
  return {
    success: false,
    error: 'Public registration is disabled. This dashboard is strictly restricted to the authorized owner.',
    user: null,
    session: null,
    profile: null,
    role: null,
    needsEmailConfirmation: false,
  };
}

/**
 * Disabled alongside public patron registration.
 */
export async function resendCustomerConfirmation(_email: string) {
  return {
    success: false,
    error: 'Public patron registration and email confirmation are disabled.',
  };
}

/**
 * Restricted Sign In: delegates strictly to signInAdmin so every non-owner email is rejected.
 */
export async function signInCustomer(email: string, password: string) {
  const res = await signInAdmin(email, password);
  return {
    success: res.success,
    error: res.error,
    needsEmailConfirmation: false,
    user: res.user,
    session: (res as any).session || null,
    profile: (res as any).profile || null,
    role: res.role,
  };
}

/**
 * Save new order to Supabase orders table (Protected with RLS)
 */
export async function saveOrderToSupabase(order: any) {
  const basePayload = {
    order_number: order.orderNumber,
    customer_name: order.customer.fullName,
    customer_email: order.customer.email,
    customer_phone: order.customer.phone,
    shipping_address: order.customer,
    items: order.items,
    currency: order.currency,
    subtotal: order.subtotal,
    discount: order.discount || 0,
    shipping_fee: order.shippingFee || 0,
    total_amount: order.totalAmount,
    payment_method: order.paymentMethod,
    payment_method_title: order.paymentMethodTitle,
    payment_status: order.paymentStatus,
    payment_reference: order.paymentReference || null,
    proof_of_payment_url: order.proofOfPaymentUrl || null,
    proof_uploaded_at: order.proofUploadedAt || null,
    order_status: order.orderStatus,
    courier_name: order.courierName || null,
    tracking_number: order.trackingNumber || null,
    estimated_delivery: order.estimatedDelivery || null,
    refund_status: order.refundStatus || 'None',
    notes: order.notes || null,
  };

  const extendedPayload = {
    ...basePayload,
    payment_plan: order.paymentPlan || 'full',
    total_paid: Number(order.totalPaid) || 0,
    outstanding_balance:
      order.outstandingBalance !== undefined ? Number(order.outstandingBalance) : Number(order.totalAmount) || 0,
    completed_instalments: Number(order.completedInstalments) || 0,
    total_instalments: Number(order.totalInstalments) || 1,
    next_payment_amount:
      order.nextPaymentAmount !== undefined ? Number(order.nextPaymentAmount) : Number(order.totalAmount) || 0,
    next_payment_due_date: order.nextPaymentDueDate || null,
    instalment_schedule: Array.isArray(order.instalmentSchedule) ? order.instalmentSchedule : null,
  };

  try {
    const { data, error } = await supabase
      .from('orders')
      .insert([extendedPayload])
      .select('id, order_number, created_at')
      .single();

    if (!error) {
      return { success: true, error: null, data };
    }

    // Fallback for existing Supabase databases before SQL Section 18 is executed
    const fallback = await supabase
      .from('orders')
      .insert([basePayload])
      .select('id, order_number, created_at')
      .single();

    if (fallback.error) {
      console.warn('[Supabase] Order insert notice:', fallback.error.message);
      return { success: false, error: fallback.error.message, data: null };
    }
    return { success: true, error: null, data: fallback.data };
  } catch (err: any) {
    console.error('[Supabase] Unexpected error saving order:', err);
    return { success: false, error: err?.message || 'Network error', data: null };
  }
}

/**
 * Update an order in Supabase (Payment verification, tracking, refund status)
 */
export async function updateOrderInSupabase(orderNumber: string, updates: any) {
  try {
    const { data, error } = await supabase
      .from('orders')
      .update(updates)
      .eq('order_number', orderNumber.trim())
      .select('id, order_number')
      .single();

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

/**
 * Save Customer Review to Supabase
 */
export async function saveReviewToSupabase(review: any) {
  try {
    const { data, error } = await supabase
      .from('product_reviews')
      .insert([
        {
          product_id: review.productId,
          author_name: review.authorName,
          rating: review.rating,
          title: review.title,
          comment: review.comment,
          country: review.country,
          verified_purchase: review.verifiedPurchase,
        },
      ])
      .select('id, created_at')
      .single();

    if (error) return { success: false, error: error.message };
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

/**
 * Saves a newsletter subscriber to Supabase with RLS compliance.
 */
export async function saveNewsletterToSupabase(
  subscriberOrEmail: string | { email: string; country?: string; source?: string },
  country?: string,
  source: string = 'footer'
) {
  try {
    const email = typeof subscriberOrEmail === 'string' ? subscriberOrEmail : subscriberOrEmail.email;
    const finalCountry = typeof subscriberOrEmail === 'object' && subscriberOrEmail.country ? subscriberOrEmail.country : country;
    const finalSource = typeof subscriberOrEmail === 'object' && subscriberOrEmail.source ? subscriberOrEmail.source : source;
    const cleanEmail = email.trim().toLowerCase();

    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .upsert(
        [
          {
            email: cleanEmail,
            country: finalCountry || null,
            status: 'Subscribed',
            source: finalSource,
            created_at: new Date().toISOString(),
          },
        ],
        { onConflict: 'email' }
      )
      .select('id, email, status, created_at')
      .single();

    if (error) {
      console.warn('[Supabase] Newsletter subscription notice:', error.message);
      return { success: false, error: error.message };
    }
    return { success: true, data };
  } catch (err: any) {
    console.error('[Supabase] Error saving newsletter subscription:', err);
    return { success: false, error: err?.message || 'Network error' };
  }
}

/**
 * Fetches configured shipping zones and methods from Supabase
 */
export async function fetchShippingZonesFromSupabase(): Promise<ShippingRegionZone[] | null> {
  try {
    const { data: zonesData, error: zonesError } = await supabase
      .from('shipping_zones')
      .select('*, shipping_methods(*)')
      .order('created_at', { ascending: true });

    if (zonesError || !zonesData || zonesData.length === 0) {
      return null;
    }

    return zonesData.map((z: any) => ({
      id: z.id,
      name: z.name,
      description: z.description,
      countries: z.countries || [],
      isActive: z.is_active ?? true,
      methods: (z.shipping_methods || []).map((m: any) => ({
        id: m.id,
        name: m.name,
        code: m.code,
        courierName: m.courier_name,
        estimatedDays: m.estimated_days,
        rates: m.rates || { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
        freeThreshold: m.free_threshold,
        isActive: m.is_active ?? true,
      })),
      createdAt: z.created_at,
      updatedAt: z.updated_at,
    }));
  } catch (err) {
    console.warn('[Supabase] Deferred loading shipping zones from DB:', err);
    return null;
  }
}

/**
 * Saves/Updates a shipping zone in Supabase
 */
export async function saveShippingZoneToSupabase(zone: ShippingRegionZone) {
  try {
    const isTempId = zone.id.startsWith('zone-');
    const payload: any = {
      name: zone.name,
      description: zone.description || null,
      countries: zone.countries,
      is_active: zone.isActive,
      updated_at: new Date().toISOString(),
    };
    if (!isTempId) {
      payload.id = zone.id;
    }

    const { data, error } = await supabase
      .from('shipping_zones')
      .upsert(payload)
      .select()
      .single();

    if (error) return { success: false, error: error.message };
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

/**
 * Deletes a shipping zone in Supabase (Cascades to shipping_methods)
 */
export async function deleteShippingZoneFromSupabase(zoneId: string) {
  try {
    if (zoneId.startsWith('zone-')) return { success: true };
    const { error } = await supabase
      .from('shipping_zones')
      .delete()
      .eq('id', zoneId);

    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

/**
 * Saves/Updates a shipping method in Supabase
 */
export async function saveShippingMethodToSupabase(zoneId: string, method: ShippingMethodConfig) {
  try {
    const isTempMethodId = method.id.startsWith('method-');
    const isTempZoneId = zoneId.startsWith('zone-');

    if (isTempZoneId) {
      // Local zone ID, will sync when zone is created
      return { success: true };
    }

    const payload: any = {
      zone_id: zoneId,
      name: method.name,
      code: method.code,
      courier_name: method.courierName,
      estimated_days: method.estimatedDays,
      rates: method.rates,
      free_threshold: method.freeThreshold || null,
      is_active: method.isActive,
      updated_at: new Date().toISOString(),
    };
    if (!isTempMethodId) {
      payload.id = method.id;
    }

    const { data, error } = await supabase
      .from('shipping_methods')
      .upsert(payload)
      .select()
      .single();

    if (error) return { success: false, error: error.message };
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

/**
 * Deletes a shipping method in Supabase
 */
export async function deleteShippingMethodFromSupabase(methodId: string) {
  try {
    if (methodId.startsWith('method-')) return { success: true };
    const { error } = await supabase
      .from('shipping_methods')
      .delete()
      .eq('id', methodId);

    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

export interface SupabaseAggregateReport {
  waitlistTotal: number | null;
  pendingInquiriesTotal: number | null;
  inquiriesTotal: number | null;
  reservationsTotal: number | null;
  ordersTotal: number | null;
  timestamp: string;
  isLiveSupabase: boolean;
  privacyProtected: boolean;
  tableStatus: {
    waitlist: { status: 'ok' | 'rls_protected' | 'missing' | 'error'; message?: string };
    inquiries: { status: 'ok' | 'rls_protected' | 'missing' | 'error'; message?: string };
    reservations: { status: 'ok' | 'rls_protected' | 'missing' | 'error'; message?: string };
    orders: { status: 'ok' | 'rls_protected' | 'missing' | 'error'; message?: string };
  };
}

/**
 * Fetches privacy-safe aggregate statistics from Supabase tables without exposing any personal data.
 * Uses HTTP HEAD / count queries: NO customer names, emails, phone numbers, or messages are retrieved.
 */
export async function fetchAggregateStatistics(): Promise<SupabaseAggregateReport> {
  const report: SupabaseAggregateReport = {
    waitlistTotal: null,
    pendingInquiriesTotal: null,
    inquiriesTotal: null,
    reservationsTotal: null,
    ordersTotal: null,
    timestamp: new Date().toISOString(),
    isLiveSupabase: isSupabaseConfigured(),
    privacyProtected: true,
    tableStatus: {
      waitlist: { status: 'ok' },
      inquiries: { status: 'ok' },
      reservations: { status: 'ok' },
      orders: { status: 'ok' },
    },
  };

  try {
    // 1. Waitlist Total Count (head: true -> no rows/PII returned)
    const { count: waitlistCount, error: waitlistErr } = await supabase
      .from('waitlist_registrations')
      .select('*', { count: 'exact', head: true });

    if (waitlistErr) {
      if (waitlistErr.code === '42P01' || waitlistErr.code === 'PGRST205') {
        report.tableStatus.waitlist = { status: 'missing', message: 'Table not yet created in Supabase' };
      } else if (waitlistErr.code === '42501') {
        report.tableStatus.waitlist = { status: 'rls_protected', message: 'Row Level Security active (anonymous read restricted)' };
      } else {
        report.tableStatus.waitlist = { status: 'error', message: waitlistErr.message };
      }
    } else {
      report.waitlistTotal = waitlistCount ?? 0;
      report.tableStatus.waitlist = { status: 'ok' };
    }
  } catch (err: any) {
    report.tableStatus.waitlist = { status: 'error', message: err?.message };
  }

  try {
    // 2. Pending Inquiries Count (head: true, status = 'Unread' or 'Pending')
    const { count: totalInqCount, error: totalInqErr } = await supabase
      .from('contact_inquiries')
      .select('*', { count: 'exact', head: true });

    if (totalInqErr) {
      if (totalInqErr.code === '42P01' || totalInqErr.code === 'PGRST205') {
        report.tableStatus.inquiries = { status: 'missing', message: 'Table not yet created in Supabase' };
      } else if (totalInqErr.code === '42501') {
        report.tableStatus.inquiries = { status: 'rls_protected', message: 'Row Level Security active (anonymous read restricted)' };
      } else {
        report.tableStatus.inquiries = { status: 'error', message: totalInqErr.message };
      }
    } else {
      report.inquiriesTotal = totalInqCount ?? 0;

      // Try fetching unread/pending count
      try {
        const { count: pendingCount } = await supabase
          .from('contact_inquiries')
          .select('*', { count: 'exact', head: true })
          .or('status.eq.Unread,status.eq.Pending,status.eq.unread,status.eq.pending');
        report.pendingInquiriesTotal = pendingCount !== null ? pendingCount : totalInqCount;
      } catch {
        report.pendingInquiriesTotal = totalInqCount;
      }

      report.tableStatus.inquiries = { status: 'ok' };
    }
  } catch (err: any) {
    report.tableStatus.inquiries = { status: 'error', message: err?.message };
  }

  try {
    // 3. Reservations Total Count
    const { count: resCount, error: resErr } = await supabase
      .from('reservations')
      .select('*', { count: 'exact', head: true });

    if (resErr) {
      if (resErr.code === '42P01' || resErr.code === 'PGRST205') {
        report.tableStatus.reservations = { status: 'missing', message: 'Table not yet created' };
      } else if (resErr.code === '42501') {
        report.tableStatus.reservations = { status: 'rls_protected', message: 'Row Level Security active' };
      } else {
        report.tableStatus.reservations = { status: 'error', message: resErr.message };
      }
    } else {
      report.reservationsTotal = resCount ?? 0;
      report.tableStatus.reservations = { status: 'ok' };
    }
  } catch (err: any) {
    report.tableStatus.reservations = { status: 'error', message: err?.message };
  }

  try {
    // 4. Orders Total Count
    const { count: ordCount, error: ordErr } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true });

    if (ordErr) {
      if (ordErr.code === '42P01' || ordErr.code === 'PGRST205') {
        report.tableStatus.orders = { status: 'missing', message: 'Table not yet created' };
      } else if (ordErr.code === '42501') {
        report.tableStatus.orders = { status: 'rls_protected', message: 'Row Level Security active' };
      } else {
        report.tableStatus.orders = { status: 'error', message: ordErr.message };
      }
    } else {
      report.ordersTotal = ordCount ?? 0;
      report.tableStatus.orders = { status: 'ok' };
    }
  } catch (err: any) {
    report.tableStatus.orders = { status: 'error', message: err?.message };
  }

  return report;
}

// =========================================================================
// FULL E-COMMERCE & REALTIME PERSISTENCE HELPERS
// =========================================================================

function mapDbOrderRow(row: any): OrderRecord {
  const addr = row.shipping_address || {};
  return {
    id: row.id,
    orderNumber: row.order_number,
    customer: {
      fullName: addr.fullName || row.customer_name || '',
      email: (addr.email || row.customer_email || '').toLowerCase(),
      phone: addr.phone || row.customer_phone || '',
      addressLine1: addr.addressLine1 || '',
      addressLine2: addr.addressLine2,
      city: addr.city || '',
      stateOrProvince: addr.stateOrProvince || '',
      postalCode: addr.postalCode || '',
      country: addr.country || 'International',
      deliveryNotes: addr.deliveryNotes,
    },
    items: Array.isArray(row.items) ? row.items : [],
    currency: row.currency || 'USD',
    subtotal: Number(row.subtotal) || 0,
    discount: Number(row.discount) || 0,
    shippingFee: Number(row.shipping_fee) || 0,
    totalAmount: Number(row.total_amount) || 0,
    paymentMethod: row.payment_method || 'bank_transfer',
    paymentMethodTitle: row.payment_method_title || 'Payment Gateway',
    paymentStatus: row.payment_status || 'Pending',
    paymentReference: row.payment_reference || undefined,
    proofOfPaymentUrl: row.proof_of_payment_url || undefined,
    proofUploadedAt: row.proof_uploaded_at || undefined,
    bankVerificationNotes: row.bank_verification_notes || undefined,
    orderStatus: row.order_status || 'Order Placed',
    courierName: row.courier_name || undefined,
    trackingNumber: row.tracking_number || undefined,
    estimatedDelivery: row.estimated_delivery || undefined,
    notes: row.notes || undefined,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || row.created_at || new Date().toISOString(),
    refundStatus: row.refund_status || 'None',
    refundReason: row.refund_reason || undefined,
    refundRequestedAt: row.refund_requested_at || undefined,
    refundCompletedAt: row.refund_completed_at || undefined,
    refundNotes: row.refund_notes || undefined,
    paymentPlan: row.payment_plan || 'full',
    totalPaid: row.total_paid !== undefined && row.total_paid !== null ? Number(row.total_paid) : undefined,
    outstandingBalance:
      row.outstanding_balance !== undefined && row.outstanding_balance !== null
        ? Number(row.outstanding_balance)
        : undefined,
    completedInstalments:
      row.completed_instalments !== undefined && row.completed_instalments !== null
        ? Number(row.completed_instalments)
        : undefined,
    totalInstalments:
      row.total_instalments !== undefined && row.total_instalments !== null
        ? Number(row.total_instalments)
        : undefined,
    nextPaymentAmount:
      row.next_payment_amount !== undefined && row.next_payment_amount !== null
        ? Number(row.next_payment_amount)
        : undefined,
    nextPaymentDueDate: row.next_payment_due_date || undefined,
    instalmentSchedule: Array.isArray(row.instalment_schedule) ? row.instalment_schedule : undefined,
  };
}

export async function fetchProductsFromSupabase(): Promise<Product[] | null> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });

    if (error || !data || data.length === 0) return null;
    return data.map((p: any) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      subtitle: p.subtitle || '',
      category: p.category || 'System',
      prices: p.prices || { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
      compareAtPrices: p.compare_at_prices || undefined,
      inventoryCount: Number(p.inventory_count) ?? 0,
      availability: p.availability || 'In Stock',
      image: p.image || '',
      gallery: Array.isArray(p.gallery) ? p.gallery : [p.image || ''],
      description: p.description || '',
      features: Array.isArray(p.features) ? p.features : [],
      benefits: Array.isArray(p.benefits) ? p.benefits : [],
      specifications: p.specifications || {},
      instructions: Array.isArray(p.instructions) ? p.instructions : [],
      rating: Number(p.rating) || 5.0,
      reviewCount: Number(p.review_count) || 0,
      badge: p.badge || undefined,
      isActive: p.is_active ?? true,
    }));
  } catch {
    return null;
  }
}

export async function saveProductToSupabase(product: Product) {
  try {
    const { data, error } = await supabase
      .from('products')
      .upsert(
        {
          id: product.id,
          slug: product.slug,
          title: product.title,
          subtitle: product.subtitle,
          category: product.category,
          prices: product.prices,
          compare_at_prices: product.compareAtPrices || null,
          inventory_count: product.inventoryCount,
          availability: product.availability,
          image: product.image,
          gallery: product.gallery,
          description: product.description,
          features: product.features,
          benefits: product.benefits,
          specifications: product.specifications,
          instructions: product.instructions,
          rating: product.rating,
          review_count: product.reviewCount,
          badge: product.badge || null,
          is_active: product.isActive,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select('id')
      .maybeSingle();

    if (error) return { success: false, error: error.message };
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

export async function deleteProductFromSupabase(id: string) {
  try {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

export async function fetchReviewsFromSupabase(): Promise<ProductReview[] | null> {
  try {
    const { data, error } = await supabase
      .from('product_reviews')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return null;
    return data.map((r: any) => ({
      id: r.id,
      productId: r.product_id,
      authorName: r.author_name,
      rating: Number(r.rating) || 5,
      title: r.title,
      comment: r.comment,
      country: r.country || 'International',
      verifiedPurchase: Boolean(r.verified_purchase),
      createdAt: r.created_at,
    }));
  } catch {
    return null;
  }
}

export async function fetchCustomerOrdersFromSupabase(email: string): Promise<OrderRecord[] | null> {
  if (!email) return null;
  try {
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .ilike('customer_email', cleanEmail)
      .order('created_at', { ascending: false });

    if (error || !data) return null;
    return data.map(mapDbOrderRow);
  } catch {
    return null;
  }
}

export async function lookupOrderInSupabase(orderNumber: string, email: string): Promise<OrderRecord | null> {
  const cleanNum = orderNumber.trim().toUpperCase();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanNum || !cleanEmail) return null;

  try {
    const { data: rpcData, error: rpcError } = await supabase.rpc('lookup_order_by_number_and_email', {
      p_order_number: cleanNum,
      p_email: cleanEmail,
    });

    if (!rpcError && rpcData) {
      const row = Array.isArray(rpcData) ? rpcData[0] : rpcData;
      if (row) return mapDbOrderRow(row);
    }
  } catch {
    // Fallback to direct RLS-filtered query when signed in
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .ilike('order_number', cleanNum)
      .ilike('customer_email', cleanEmail)
      .maybeSingle();

    if (error || !data) return null;
    return mapDbOrderRow(data);
  } catch {
    return null;
  }
}

export async function fetchAllOrdersAdminFromSupabase(): Promise<OrderRecord[] | null> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return null;
    return data.map(mapDbOrderRow);
  } catch {
    return null;
  }
}

export async function fetchAllInquiriesAdminFromSupabase(): Promise<ContactMessage[] | null> {
  try {
    const { data, error } = await supabase
      .from('contact_inquiries')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return null;
    return data.map((inq: any) => ({
      id: inq.id,
      fullName: inq.full_name,
      email: inq.email,
      country: inq.country,
      subject: inq.subject,
      message: inq.message,
      status: inq.status || 'Unread',
      adminNotes: inq.admin_notes || undefined,
      respondedAt: inq.responded_at || undefined,
      createdAt: inq.created_at,
    }));
  } catch {
    return null;
  }
}

export async function updateInquiryInSupabase(id: string, updates: { status?: string; admin_notes?: string; responded_at?: string }) {
  try {
    const { error } = await supabase.from('contact_inquiries').update(updates).eq('id', id);
    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

export async function deleteInquiryFromSupabase(id: string) {
  try {
    const { error } = await supabase.from('contact_inquiries').delete().eq('id', id);
    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

export async function fetchAllCustomersAdminFromSupabase(): Promise<UserProfileRecord[] | null> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, phone, country, role, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (error || !data) return null;
    return data as UserProfileRecord[];
  } catch {
    return null;
  }
}

export async function updateCustomerProfileInSupabase(userId: string, updates: Partial<CustomerProfile>) {
  if (!userId || userId.startsWith('cust-')) return { success: false, error: 'Guest session' };
  try {
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: updates.fullName,
        phone: updates.phone,
        country: updates.country,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) return { success: false, error: error.message };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

export async function fetchWaitlistAdminFromSupabase(): Promise<WaitlistEntry[] | null> {
  try {
    const { data, error } = await supabase
      .from('waitlist_registrations')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return null;
    return data.map((w: any) => ({
      id: w.id,
      fullName: w.full_name,
      email: w.email,
      country: w.country,
      interestReason: w.interest_reason || undefined,
      consentUpdates: Boolean(w.consent_updates),
      queueNumber: Number(w.queue_number) || 0,
      createdAt: w.created_at,
    }));
  } catch {
    return null;
  }
}

export async function fetchNewsletterSubscribersAdminFromSupabase(): Promise<NewsletterSubscriber[] | null> {
  try {
    const { data, error } = await supabase
      .from('newsletter_subscribers')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return null;
    return data.map((s: any) => ({
      id: s.id,
      email: s.email,
      country: s.country || undefined,
      status: s.status || 'Subscribed',
      source: s.source || 'footer',
      createdAt: s.created_at,
    }));
  } catch {
    return null;
  }
}

export async function fetchSupportMessagesFromSupabase(email?: string): Promise<SupportChatMessage[] | null> {
  try {
    let query = supabase.from('support_messages').select('*').order('created_at', { ascending: true });
    if (email) {
      query = query.ilike('sender_email', email.trim().toLowerCase());
    }
    const { data, error } = await query;
    if (error || !data) return null;
    return data.map((m: any) => ({
      id: m.id,
      sender: m.sender || 'customer',
      senderName: m.sender_name || 'Patron',
      senderEmail: m.sender_email || undefined,
      message: m.message,
      timestamp: m.created_at || new Date().toISOString(),
      read: Boolean(m.is_read),
      orderNumberRef: m.order_number_ref || undefined,
    }));
  } catch {
    return null;
  }
}

export async function saveSupportMessageToSupabase(msg: SupportChatMessage) {
  try {
    const { data, error } = await supabase
      .from('support_messages')
      .insert([
        {
          sender: msg.sender,
          sender_name: msg.senderName,
          sender_email: msg.senderEmail || null,
          message: msg.message,
          order_number_ref: msg.orderNumberRef || null,
          is_read: msg.read,
        },
      ])
      .select('id, created_at')
      .single();

    if (error) return { success: false, error: error.message };
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

export async function fetchStoreSettingsFromSupabase(): Promise<StoreSettings | null> {
  try {
    const { data, error } = await supabase
      .from('store_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();

    if (error || !data) return null;
    return {
      whatsappPhone: data.whatsapp_phone || '',
      supportEmail: data.support_email || 'gemuzupersonalelectrolysis@gmail.com',
      nigeriaBank: data.nigeria_bank,
      internationalBank: data.international_bank,
      updatedAt: data.updated_at,
    };
  } catch {
    return null;
  }
}

export async function saveStoreSettingsToSupabase(settings: StoreSettings) {
  try {
    const { data, error } = await supabase
      .from('store_settings')
      .upsert(
        {
          id: 'default',
          whatsapp_phone: settings.whatsappPhone,
          support_email: settings.supportEmail,
          nigeria_bank: settings.nigeriaBank,
          international_bank: settings.internationalBank,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select('id, updated_at')
      .maybeSingle();

    if (error) return { success: false, error: error.message };
    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

/**
 * Complete, Safe and Idempotent Supabase SQL Schema Script
 * Sets up `profiles` table with `role` field ('user' vs 'admin'),
 * auth triggers, Row Level Security (RLS) policies, orders, contact inquiries, and waitlist tables.
 */
export const GEMUZU_SUPABASE_SQL = `-- =====================================================================
-- GEMUZU OFFICIAL STORE & EXECUTIVE BUSINESS CONSOLE SUPABASE SCHEMA
-- Project: https://mvkgynhfvumhvwrafavv.supabase.co
-- Features:
--   1. Profiles table with role field ('user' for customers, 'admin' for executives)
--   2. Auth triggers for automatic profile creation on customer signup
--   3. Row Level Security (RLS) policies preventing customers from seeing other records
--   4. Orders table with customer isolation and admin management
--   5. Contact Inquiries & Waitlist Registrations with protected admin access
--   6. Safe idempotent execution (can be run repeatedly without duplicate errors)
-- =====================================================================

-- 1. PROFILES TABLE (Role-Based Access Control)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  country TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for speedy role verification
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- 2. AUTOMATIC PROFILE CREATION TRIGGER (auth.users -> public.profiles)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    LOWER(NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'user')
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
      updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. ENABLE RLS ON PROFILES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Helper security definer function to test if current caller is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Profiles Policies
DO $$ BEGIN
  DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
  DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
  DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
  DROP POLICY IF EXISTS "profiles_admin_all" ON public.profiles;
END $$;

CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- 4. ORDERS TABLE (Customer Purchase & Fulfillment)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  shipping_address JSONB NOT NULL,
  items JSONB NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  subtotal NUMERIC NOT NULL,
  discount NUMERIC DEFAULT 0,
  shipping_fee NUMERIC DEFAULT 0,
  total_amount NUMERIC NOT NULL,
  payment_method TEXT NOT NULL,
  payment_method_title TEXT,
  payment_status TEXT NOT NULL DEFAULT 'Pending',
  payment_reference TEXT,
  proof_of_payment_url TEXT,
  proof_uploaded_at TIMESTAMPTZ,
  bank_verification_notes TEXT,
  order_status TEXT NOT NULL DEFAULT 'Order Placed',
  courier_name TEXT,
  tracking_number TEXT,
  estimated_delivery TEXT,
  refund_status TEXT NOT NULL DEFAULT 'None',
  refund_reason TEXT,
  refund_requested_at TIMESTAMPTZ,
  refund_completed_at TIMESTAMPTZ,
  refund_notes TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON public.orders(LOWER(customer_email));
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders(order_number);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "orders_insert_public" ON public.orders;
  DROP POLICY IF EXISTS "orders_select_own" ON public.orders;
  DROP POLICY IF EXISTS "orders_update_admin" ON public.orders;
END $$;

-- Anyone can submit an order during checkout
CREATE POLICY "orders_insert_public"
  ON public.orders FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Customers can ONLY view their own orders; admins can view all
CREATE POLICY "orders_select_own"
  ON public.orders FOR SELECT
  TO authenticated, anon
  USING (
    LOWER(customer_email) = LOWER(auth.jwt()->>'email')
    OR public.is_admin()
  );

-- Only admins can update order statuses, verify bank proofs, and settle refunds
CREATE POLICY "orders_update_admin"
  ON public.orders FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5. WAITLIST REGISTRATIONS TABLE
CREATE TABLE IF NOT EXISTS public.waitlist_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  country TEXT NOT NULL,
  interest_reason TEXT,
  consent_updates BOOLEAN DEFAULT TRUE,
  queue_number INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.waitlist_registrations ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "waitlist_insert_public" ON public.waitlist_registrations;
  DROP POLICY IF EXISTS "waitlist_select_admin" ON public.waitlist_registrations;
END $$;

CREATE POLICY "waitlist_insert_public"
  ON public.waitlist_registrations FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "waitlist_select_admin"
  ON public.waitlist_registrations FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 6. CONTACT INQUIRIES TABLE
CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  country TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'Unread',
  admin_notes TEXT,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "inquiries_insert_public" ON public.contact_inquiries;
  DROP POLICY IF EXISTS "inquiries_admin_manage" ON public.contact_inquiries;
END $$;

CREATE POLICY "inquiries_insert_public"
  ON public.contact_inquiries FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "inquiries_admin_manage"
  ON public.contact_inquiries FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 7. RESERVATIONS TABLE
CREATE TABLE IF NOT EXISTS public.reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_number TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  country TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'Pending',
  payment_method TEXT NOT NULL,
  refund_status TEXT NOT NULL DEFAULT 'None',
  refund_request_date TIMESTAMPTZ,
  refund_completion_date TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "reservations_admin_only" ON public.reservations;
END $$;

CREATE POLICY "reservations_admin_only"
  ON public.reservations FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 8. PRODUCT REVIEWS TABLE
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title TEXT NOT NULL,
  comment TEXT NOT NULL,
  country TEXT,
  verified_purchase BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "reviews_select_public" ON public.product_reviews;
  DROP POLICY IF EXISTS "reviews_insert_authenticated" ON public.product_reviews;
END $$;

CREATE POLICY "reviews_select_public"
  ON public.product_reviews FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "reviews_insert_authenticated"
  ON public.product_reviews FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

-- =====================================================================
-- 9. SHIPPING REGIONS & ZONES TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.shipping_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  countries TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.shipping_zones ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "shipping_zones_select_public" ON public.shipping_zones;
  DROP POLICY IF EXISTS "shipping_zones_admin_manage" ON public.shipping_zones;
END $$;

CREATE POLICY "shipping_zones_select_public"
  ON public.shipping_zones FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY "shipping_zones_admin_manage"
  ON public.shipping_zones FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =====================================================================
-- 10. SHIPPING COURIER METHODS & REGIONAL RATES
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.shipping_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID REFERENCES public.shipping_zones(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  courier_name TEXT NOT NULL,
  estimated_days TEXT NOT NULL,
  rates JSONB NOT NULL DEFAULT '{"USD": 15, "GBP": 12, "NGN": 12000, "EUR": 14, "CAD": 20}'::jsonb,
  free_threshold JSONB DEFAULT '{"USD": 200, "GBP": 150, "NGN": 250000, "EUR": 180, "CAD": 250}'::jsonb,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.shipping_methods ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "shipping_methods_select_public" ON public.shipping_methods;
  DROP POLICY IF EXISTS "shipping_methods_admin_manage" ON public.shipping_methods;
END $$;

CREATE POLICY "shipping_methods_select_public"
  ON public.shipping_methods FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY "shipping_methods_admin_manage"
  ON public.shipping_methods FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =====================================================================
-- 11. NEWSLETTER PATRON REGISTRY TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  country TEXT,
  status TEXT DEFAULT 'Subscribed',
  source TEXT DEFAULT 'footer',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "newsletter_insert_public" ON public.newsletter_subscribers;
  DROP POLICY IF EXISTS "newsletter_admin_manage" ON public.newsletter_subscribers;
END $$;

CREATE POLICY "newsletter_insert_public"
  ON public.newsletter_subscribers FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "newsletter_admin_manage"
  ON public.newsletter_subscribers FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =====================================================================
-- 12. PRODUCTS CATALOGUE TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  category TEXT NOT NULL DEFAULT 'System',
  prices JSONB NOT NULL,
  compare_at_prices JSONB,
  inventory_count INTEGER NOT NULL DEFAULT 50,
  availability TEXT NOT NULL DEFAULT 'In Stock',
  image TEXT,
  gallery JSONB DEFAULT '[]'::jsonb,
  description TEXT,
  features JSONB DEFAULT '[]'::jsonb,
  benefits JSONB DEFAULT '[]'::jsonb,
  specifications JSONB DEFAULT '{}'::jsonb,
  instructions JSONB DEFAULT '[]'::jsonb,
  rating NUMERIC DEFAULT 5.0,
  review_count INTEGER DEFAULT 0,
  badge TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "products_select_public" ON public.products;
  DROP POLICY IF EXISTS "products_admin_manage" ON public.products;
END $$;

CREATE POLICY "products_select_public"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY "products_admin_manage"
  ON public.products FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =====================================================================
-- 13. LIVE CONCIERGE SUPPORT MESSAGES TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender TEXT NOT NULL DEFAULT 'customer',
  sender_name TEXT NOT NULL,
  sender_email TEXT,
  message TEXT NOT NULL,
  order_number_ref TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "support_messages_insert_public" ON public.support_messages;
  DROP POLICY IF EXISTS "support_messages_select_own_or_admin" ON public.support_messages;
  DROP POLICY IF EXISTS "support_messages_admin_update" ON public.support_messages;
END $$;

CREATE POLICY "support_messages_insert_public"
  ON public.support_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "support_messages_select_own_or_admin"
  ON public.support_messages FOR SELECT
  TO authenticated
  USING (
    LOWER(sender_email) = LOWER(auth.jwt()->>'email')
    OR public.is_admin()
  );

CREATE POLICY "support_messages_admin_update"
  ON public.support_messages FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =====================================================================
-- 14. STORE SETTINGS & BANK COORDINATES TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.store_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  whatsapp_phone TEXT DEFAULT '',
  support_email TEXT DEFAULT 'gemuzupersonalelectrolysis@gmail.com',
  nigeria_bank JSONB NOT NULL,
  international_bank JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "store_settings_select_public" ON public.store_settings;
  DROP POLICY IF EXISTS "store_settings_admin_manage" ON public.store_settings;
END $$;

CREATE POLICY "store_settings_select_public"
  ON public.store_settings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "store_settings_admin_manage"
  ON public.store_settings FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- =====================================================================
-- 15. SECURE GUEST ORDER LOOKUP RPC (ORDER NUMBER + MATCHING EMAIL)
-- =====================================================================
CREATE OR REPLACE FUNCTION public.lookup_order_by_number_and_email(
  p_order_number TEXT,
  p_email TEXT
)
RETURNS SETOF public.orders
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT *
  FROM public.orders
  WHERE LOWER(order_number) = LOWER(TRIM(p_order_number))
    AND LOWER(customer_email) = LOWER(TRIM(p_email))
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.lookup_order_by_number_and_email(TEXT, TEXT) TO anon, authenticated;

-- =====================================================================
-- 16. INITIALIZE ADMINISTRATOR ACCOUNT
-- Authorizes the primary administrator account with role 'admin'
-- Replace email below with your administrator email if different.
-- =====================================================================
UPDATE public.profiles
SET role = 'admin', updated_at = NOW()
WHERE email = 'ugwibeogechukwu@gmail.com';

-- =====================================================================
-- 17. WHOLESALE & RESELLER PARTNERSHIP APPLICATIONS TABLE
-- Public users can submit applications strictly in 'Pending' state.
-- Only authorised administrators (public.is_admin()) can read, review,
-- update status, add private notes, or delete applications.
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.wholesale_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  business_name TEXT NOT NULL,
  country TEXT NOT NULL,
  city TEXT NOT NULL,
  business_email TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  website_or_social TEXT,
  business_type TEXT NOT NULL,
  intended_order_quantity TEXT NOT NULL,
  intended_selling_market TEXT NOT NULL,
  private_brand BOOLEAN NOT NULL DEFAULT FALSE,
  additional_info TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Under Review', 'Approved', 'Rejected')),
  admin_notes TEXT,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.wholesale_applications ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "wholesale_applications_insert_public" ON public.wholesale_applications;
  DROP POLICY IF EXISTS "wholesale_applications_admin_select" ON public.wholesale_applications;
  DROP POLICY IF EXISTS "wholesale_applications_admin_update" ON public.wholesale_applications;
  DROP POLICY IF EXISTS "wholesale_applications_admin_delete" ON public.wholesale_applications;
END $$;

-- Public applicants may ONLY insert a fresh Pending application with no admin fields forged
CREATE POLICY "wholesale_applications_insert_public"
  ON public.wholesale_applications FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'Pending'
    AND admin_notes IS NULL
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

-- Only authorised GEMUZU administrators may read applicant data
CREATE POLICY "wholesale_applications_admin_select"
  ON public.wholesale_applications FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Only authorised GEMUZU administrators may update status, approval, rejection, or private notes
CREATE POLICY "wholesale_applications_admin_update"
  ON public.wholesale_applications FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Only authorised GEMUZU administrators may delete records
CREATE POLICY "wholesale_applications_admin_delete"
  ON public.wholesale_applications FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- =====================================================================
-- 18. PAYMENT INSTALMENTS, RECEIPTS & EMAIL NOTIFICATION AUDIT LOG
-- Non-destructive upgrade for existing public.orders table plus strict
-- RLS tables for verified payment records and transactional email logs.
-- =====================================================================
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_plan TEXT DEFAULT 'full',
  ADD COLUMN IF NOT EXISTS total_paid NUMERIC(14,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS outstanding_balance NUMERIC(14,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completed_instalments INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_instalments INT DEFAULT 1,
  ADD COLUMN IF NOT EXISTS next_payment_amount NUMERIC(14,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS next_payment_due_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS instalment_schedule JSONB DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS public.order_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  payment_plan TEXT NOT NULL CHECK (payment_plan IN ('full', '2_instalments', '3_instalments')),
  instalment_number INT NOT NULL CHECK (instalment_number >= 1 AND instalment_number <= 3),
  total_instalments INT NOT NULL CHECK (total_instalments >= 1 AND total_instalments <= 3),
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  provider_reference TEXT NOT NULL UNIQUE,
  receipt_number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Payment Under Review', 'Paid', 'Failed')),
  outstanding_balance_after NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (outstanding_balance_after >= 0),
  paid_at TIMESTAMPTZ,
  verified_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_payments_order_number ON public.order_payments (order_number);
CREATE INDEX IF NOT EXISTS idx_order_payments_customer_email ON public.order_payments (LOWER(customer_email));

ALTER TABLE public.order_payments ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "order_payments_select_own" ON public.order_payments;
  DROP POLICY IF EXISTS "order_payments_admin_all" ON public.order_payments;
END $$;

-- Customers may only read their own payment records; server service_role or admin writes verified rows
CREATE POLICY "order_payments_select_own"
  ON public.order_payments FOR SELECT
  TO authenticated
  USING (LOWER(customer_email) = LOWER(auth.email()) OR public.is_admin());

CREATE POLICY "order_payments_admin_all"
  ON public.order_payments FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE TABLE IF NOT EXISTS public.email_notifications_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT,
  recipient_email TEXT NOT NULL,
  email_type TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'not_configured')),
  provider_message_id TEXT,
  error_message TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.email_notifications_log ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  DROP POLICY IF EXISTS "email_logs_admin_select" ON public.email_notifications_log;
END $$;

CREATE POLICY "email_logs_admin_select"
  ON public.email_notifications_log FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- SECTION 19: STRICT SINGLE-OWNER AUTHORIZATION LOCKDOWN (NON-DESTRUCTIVE)
-- Restricts administrative and Patron Dashboard access strictly to the
-- authorized owner email with role = 'admin', blocking self-promotion.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_authorized_owner()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
      AND LOWER(COALESCE(auth.jwt() ->> 'email', '')) = 'ugwibeogechukwu@gmail.com'
      AND LOWER(p.email) = 'ugwibeogechukwu@gmail.com'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT public.is_authorized_owner();
$$;

-- Prevent any non-owner user from setting or escalating role to 'admin'
CREATE OR REPLACE FUNCTION public.enforce_profile_role_lock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.role = 'admin' AND LOWER(COALESCE(NEW.email, '')) <> 'ugwibeogechukwu@gmail.com' THEN
    RAISE EXCEPTION 'Only the authorized owner email may hold the admin role.';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.role IS DISTINCT FROM NEW.role AND NOT public.is_authorized_owner() THEN
    RAISE EXCEPTION 'Unauthorized role change blocked.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_profile_role_lock ON public.profiles;
CREATE TRIGGER trg_enforce_profile_role_lock
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_profile_role_lock();

-- Lock down order_payments read policy strictly to authorized owner
DO $$ BEGIN
  DROP POLICY IF EXISTS "order_payments_owner_select" ON public.order_payments;
  DROP POLICY IF EXISTS "order_payments_admin_select" ON public.order_payments;
END $$;

CREATE POLICY "order_payments_admin_select"
  ON public.order_payments FOR SELECT
  TO authenticated
  USING (public.is_authorized_owner());
`;

export interface WholesaleApplicationPayload {
  fullName: string;
  businessName: string;
  country: string;
  city: string;
  businessEmail: string;
  whatsappNumber: string;
  websiteOrSocial?: string;
  businessType: string;
  intendedOrderQuantity: string;
  intendedSellingMarket: string;
  privateBrand: boolean;
  additionalInfo?: string;
}

function mapWholesaleRow(row: any): WholesaleApplication {
  return {
    id: row.id,
    referenceCode: row.reference_code,
    fullName: row.full_name,
    businessName: row.business_name,
    country: row.country,
    city: row.city,
    businessEmail: row.business_email,
    whatsappNumber: row.whatsapp_number,
    websiteOrSocial: row.website_or_social || undefined,
    businessType: row.business_type,
    intendedOrderQuantity: row.intended_order_quantity,
    intendedSellingMarket: row.intended_selling_market,
    privateBrand: Boolean(row.private_brand),
    additionalInfo: row.additional_info || undefined,
    status: (row.status as WholesaleApplicationStatus) || 'Pending',
    adminNotes: row.admin_notes || undefined,
    reviewedBy: row.reviewed_by || undefined,
    reviewedAt: row.reviewed_at || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at || undefined,
  };
}

/**
 * Inserts a new wholesale partnership application directly into Supabase.
 * Public RLS forbids reading back applicant rows, so we insert without SELECT
 * and return the generated reference code only when Supabase confirms the write.
 */
export async function saveWholesaleApplicationToSupabase(
  payload: WholesaleApplicationPayload
): Promise<{ success: boolean; referenceCode?: string; error?: string }> {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  const referenceCode = `GMZ-WP-${randomDigits}`;

  try {
    const { error } = await supabase.from('wholesale_applications').insert([
      {
        reference_code: referenceCode,
        full_name: payload.fullName.trim(),
        business_name: payload.businessName.trim(),
        country: payload.country.trim(),
        city: payload.city.trim(),
        business_email: payload.businessEmail.trim().toLowerCase(),
        whatsapp_number: payload.whatsappNumber.trim(),
        website_or_social: payload.websiteOrSocial?.trim() || null,
        business_type: payload.businessType.trim(),
        intended_order_quantity: payload.intendedOrderQuantity.trim(),
        intended_selling_market: payload.intendedSellingMarket.trim(),
        private_brand: Boolean(payload.privateBrand),
        additional_info: payload.additionalInfo?.trim() || null,
        status: 'Pending',
        admin_notes: null,
        reviewed_by: null,
        reviewed_at: null,
      },
    ]);

    if (error) {
      console.warn('[Supabase] Wholesale application insert failed:', error.message);
      return { success: false, error: error.message };
    }

    return { success: true, referenceCode };
  } catch (err: any) {
    console.error('[Supabase] Unexpected wholesale application error:', err);
    return { success: false, error: err?.message || 'Network error while submitting application.' };
  }
}

/**
 * Admin-only: fetches all wholesale partnership applications.
 * Enforced by Supabase RLS (`public.is_admin()`).
 */
export async function fetchWholesaleApplicationsAdminFromSupabase(): Promise<{
  data: WholesaleApplication[] | null;
  error?: string;
}> {
  try {
    const { data, error } = await supabase
      .from('wholesale_applications')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return { data: null, error: error.message };
    }
    return { data: (data || []).map(mapWholesaleRow) };
  } catch (err: any) {
    return { data: null, error: err?.message || 'Network error' };
  }
}

/**
 * Admin-only: updates status, approval/rejection metadata, or private admin notes.
 * Enforced by Supabase RLS (`public.is_admin()`).
 */
export async function updateWholesaleApplicationAdminInSupabase(
  id: string,
  updates: {
    status?: WholesaleApplicationStatus;
    adminNotes?: string;
    reviewedBy?: string;
  }
): Promise<{ success: boolean; data?: WholesaleApplication; error?: string }> {
  try {
    const rowUpdates: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };
    if (updates.status !== undefined) {
      rowUpdates.status = updates.status;
      rowUpdates.reviewed_at = new Date().toISOString();
      if (updates.reviewedBy) rowUpdates.reviewed_by = updates.reviewedBy;
    }
    if (updates.adminNotes !== undefined) {
      rowUpdates.admin_notes = updates.adminNotes;
    }

    const { data, error } = await supabase
      .from('wholesale_applications')
      .update(rowUpdates)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, data: mapWholesaleRow(data) };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

/**
 * Admin-only: deletes a wholesale partnership application.
 */
export async function deleteWholesaleApplicationAdminFromSupabase(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('wholesale_applications').delete().eq('id', id);
    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error' };
  }
}

function mapOrderPaymentRow(row: any): OrderInstalmentPayment {
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerEmail: row.customer_email,
    customerName: row.customer_name,
    paymentPlan: (row.payment_plan as PaymentPlanType) || 'full',
    instalmentNumber: Number(row.instalment_number) || 1,
    totalInstalments: Number(row.total_instalments) || 1,
    amount: Number(row.amount) || 0,
    currency: row.currency,
    paymentMethod: row.payment_method,
    providerReference: row.provider_reference,
    receiptNumber: row.receipt_number,
    status: row.status,
    outstandingBalanceAfter: Number(row.outstanding_balance_after) || 0,
    paidAt: row.paid_at || undefined,
    verifiedBy: row.verified_by || undefined,
    createdAt: row.created_at,
  };
}

/**
 * Fetches verified/recorded instalment payments for an order number (RLS enforced).
 */
export async function fetchOrderPaymentsFromSupabase(orderNumber: string): Promise<OrderInstalmentPayment[]> {
  try {
    const { data, error } = await supabase
      .from('order_payments')
      .select('*')
      .eq('order_number', orderNumber)
      .order('instalment_number', { ascending: true })
      .order('created_at', { ascending: true });

    if (error || !data) return [];
    return data.map(mapOrderPaymentRow);
  } catch {
    return [];
  }
}

/**
 * Admin-only: fetches all order payment & receipt rows across all orders (RLS enforced).
 */
export async function fetchAllOrderPaymentsAdminFromSupabase(): Promise<OrderInstalmentPayment[]> {
  try {
    const { data, error } = await supabase
      .from('order_payments')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map(mapOrderPaymentRow);
  } catch {
    return [];
  }
}

/**
 * Helper to fetch the current Supabase access token for authenticated server API requests.
 */
export async function getSupabaseAccessToken(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || null;
  } catch {
    return null;
  }
}



