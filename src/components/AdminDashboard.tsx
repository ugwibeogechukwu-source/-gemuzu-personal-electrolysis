import React, { useState, useEffect, useCallback } from 'react';
import { supabase, getSupabaseStatus, getAdminSession } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import {
  Users,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Lock,
  Database,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Server,
  KeyRound,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export interface AdminDashboardProps {
  /**
   * Explicit authentication override if passed from parent context.
   * If omitted or undefined, AdminDashboard will inspect Supabase session directly.
   */
  isAdminAuthenticated?: boolean;
  adminEmail?: string;
  onNavigateToInquiries?: () => void;
  onNavigateToCustomers?: () => void;
  onNavigateToDatabase?: () => void;
  className?: string;
}

interface TableCountState {
  count: number | null;
  status: 'loading' | 'success' | 'table_missing' | 'rls_restricted' | 'error';
  errorMessage?: string;
  resolvedTableName: string;
}

/**
 * AdminDashboard Component
 * 
 * Secure aggregate telemetry component that queries the Supabase database for:
 * 1. Total records in the `customer` table (with fallback check for `customers`)
 * 2. Total records in the `contact_inquiries` table
 * 
 * SECURITY GUARANTEES:
 * - STRICT AUTHENTICATION GUARD: Returns null if no administrator is authenticated.
 * - ZERO PII EXPOSURE: Uses Supabase `{ count: 'exact', head: true }` so no customer names,
 *   emails, or message contents are ever transferred across the wire or loaded into memory.
 */
export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  isAdminAuthenticated,
  adminEmail: propAdminEmail,
  onNavigateToInquiries,
  onNavigateToCustomers,
  onNavigateToDatabase,
  className = '',
}) => {
  const { inquiries, orders } = useApp();
  const supabaseConfig = getSupabaseStatus();

  // Authentication State
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    isAdminAuthenticated ?? false
  );
  const [currentAdminEmail, setCurrentAdminEmail] = useState<string>(
    propAdminEmail || ''
  );

  // Table Counts State
  const [customerState, setCustomerState] = useState<TableCountState>({
    count: null,
    status: 'loading',
    resolvedTableName: 'customer',
  });

  const [inquiriesState, setInquiriesState] = useState<TableCountState>({
    count: null,
    status: 'loading',
    resolvedTableName: 'contact_inquiries',
  });

  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  // 1. Verify Admin Authentication
  useEffect(() => {
    let isMounted = true;

    const verifyAdmin = async () => {
      // If parent explicitly confirmed admin authentication
      if (isAdminAuthenticated === true) {
        if (isMounted) {
          setIsAuthenticated(true);
          if (propAdminEmail) setCurrentAdminEmail(propAdminEmail);
          setCheckingAuth(false);
        }
        return;
      }

      // Check active Supabase authentication session
      try {
        const session = await getAdminSession();
        if (!isMounted) return;

        if (session && session.user) {
          setIsAuthenticated(true);
          setCurrentAdminEmail(session.user.email || 'Admin');
        } else {
          setIsAuthenticated(false);
        }
      } catch {
        if (isMounted) setIsAuthenticated(false);
      } finally {
        if (isMounted) setCheckingAuth(false);
      }
    };

    verifyAdmin();

    // Listen to Supabase auth state changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!isMounted) return;
        if (session && session.user) {
          const { verifyAdminAuthorization } = await import('../lib/supabase');
          const check = await verifyAdminAuthorization(session.user);
          if (check.isAuthorized) {
            setIsAuthenticated(true);
            setCurrentAdminEmail(session.user.email || 'Admin');
          } else {
            setIsAuthenticated(false);
          }
        } else if (isAdminAuthenticated === undefined) {
          setIsAuthenticated(false);
        }
      }
    );

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [isAdminAuthenticated, propAdminEmail]);

  // 2. Fetch Exact Counts from Supabase Tables using { count: 'exact', head: true }
  const fetchTableCounts = useCallback(async () => {
    setIsRefreshing(true);

    // --- Query 1: Total records in `customer` table ---
    let custCount: number | null = null;
    let custStatus: TableCountState['status'] = 'loading';
    let custError: string | undefined = undefined;
    let resolvedCustTable = 'customer';

    try {
      // Primary query targeting 'customer' table
      const { count, error } = await supabase
        .from('customer')
        .select('*', { count: 'exact', head: true });

      if (error) {
        // If 'customer' table doesn't exist, try plural 'customers'
        if (error.code === '42P01' || error.code === 'PGRST205') {
          try {
            const { count: altCount, error: altError } = await supabase
              .from('customers')
              .select('*', { count: 'exact', head: true });

            if (altError) {
              if (altError.code === '42P01' || altError.code === 'PGRST205') {
                custStatus = 'table_missing';
                custError = 'Table "customer" does not exist in Supabase yet. Run setup SQL script.';
              } else if (altError.code === '42501') {
                custStatus = 'rls_restricted';
                custError = 'Row Level Security active: admin read permission required.';
              } else {
                custStatus = 'error';
                custError = altError.message;
              }
            } else {
              custCount = altCount ?? 0;
              custStatus = 'success';
              resolvedCustTable = 'customers';
            }
          } catch (e: any) {
            custStatus = 'table_missing';
            custError = e?.message;
          }
        } else if (error.code === '42501') {
          custStatus = 'rls_restricted';
          custError = 'Row Level Security active: admin read permission required.';
        } else {
          custStatus = 'error';
          custError = error.message;
        }
      } else {
        custCount = count ?? 0;
        custStatus = 'success';
      }
    } catch (err: any) {
      custStatus = 'error';
      custError = err?.message || 'Failed to query customer table';
    }

    setCustomerState({
      count: custCount,
      status: custStatus,
      errorMessage: custError,
      resolvedTableName: resolvedCustTable,
    });

    // --- Query 2: Total records in `contact_inquiries` table ---
    let inqCount: number | null = null;
    let inqStatus: TableCountState['status'] = 'loading';
    let inqError: string | undefined = undefined;

    try {
      const { count, error } = await supabase
        .from('contact_inquiries')
        .select('*', { count: 'exact', head: true });

      if (error) {
        if (error.code === '42P01' || error.code === 'PGRST205') {
          inqStatus = 'table_missing';
          inqError = 'Table "contact_inquiries" does not exist in Supabase yet. Run setup SQL script.';
        } else if (error.code === '42501') {
          inqStatus = 'rls_restricted';
          inqError = 'Row Level Security active: anon read blocked.';
        } else {
          inqStatus = 'error';
          inqError = error.message;
        }
      } else {
        inqCount = count ?? 0;
        inqStatus = 'success';
      }
    } catch (err: any) {
      inqStatus = 'error';
      inqError = err?.message || 'Failed to query contact_inquiries table';
    }

    setInquiriesState({
      count: inqCount,
      status: inqStatus,
      errorMessage: inqError,
      resolvedTableName: 'contact_inquiries',
    });

    setLastRefreshed(new Date());
    setIsRefreshing(false);
  }, []);

  // Fetch when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchTableCounts();
    }
  }, [isAuthenticated, fetchTableCounts]);

  // MANDATORY SECURITY GUARD:
  // "ensuring the component only renders when an admin is authenticated."
  // If not authenticated (or still checking initial auth state without credentials), return null.
  if (checkingAuth) {
    return null;
  }

  if (!isAuthenticated) {
    return null;
  }

  // Fallbacks from in-memory app state for comparison/display if Supabase tables haven't been provisioned yet
  const localCustomerCount = new Set(
    orders.map((o) => (o.customer?.email || '').toLowerCase()).filter(Boolean)
  ).size;
  const localInquiriesCount = inquiries.length;

  return (
    <div
      className={`bg-white rounded-3xl border border-[#E8E3D7] p-5 sm:p-6 shadow-sm space-y-6 ${className}`}
      data-testid="admin-dashboard-container"
    >
      {/* Top Bar: Title, Admin Session Badge & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#F0EBE1]">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#2C2D30] text-[#E5C07B] flex items-center justify-center font-serif text-sm border border-[#C5A059]/40">
              <Database className="w-4 h-4" />
            </div>
            <h3 className="font-serif text-lg text-[#2C2D30] tracking-tight">
              Supabase Live Database Monitor
            </h3>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              Admin Verified
            </span>
          </div>
          <p className="text-xs text-[#878A94]">
            Direct row count telemetry for{' '}
            <code className="text-[#A17D38] font-mono font-medium">customer</code> and{' '}
            <code className="text-[#A17D38] font-mono font-medium">contact_inquiries</code> tables
          </p>
        </div>

        <div className="flex items-center gap-3">
          {lastRefreshed && (
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#878A94]">
              <Clock className="w-3.5 h-3.5 text-stone-400" />
              <span>Synced {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
            </div>
          )}

          <button
            onClick={fetchTableCounts}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FAF9F6] hover:bg-[#F2EDE4] text-[#2C2D30] text-xs font-medium border border-[#E8E3D7] transition-all cursor-pointer disabled:opacity-50"
            title="Refresh counts from Supabase"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#C5A059] ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Querying...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        
        {/* Metric 1: Total Customer Records */}
        <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] flex flex-col justify-between relative overflow-hidden group hover:border-[#C5A059]/50 transition-all">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#878A94]">
                  Table: {customerState.resolvedTableName}
                </span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase bg-stone-200/60 text-stone-700">
                  Exact Count
                </span>
              </div>
              <h4 className="text-sm font-medium text-[#2C2D30] mt-0.5">
                Total Customer Records
              </h4>
            </div>
            <div className="w-9 h-9 rounded-xl bg-white border border-[#E8E3D7] text-[#C5A059] flex items-center justify-center shrink-0 shadow-xs">
              <Users className="w-4 h-4" />
            </div>
          </div>

          <div className="my-4">
            {customerState.status === 'loading' ? (
              <div className="h-10 flex items-center gap-2 text-stone-400 text-xs animate-pulse">
                <RefreshCw className="w-4 h-4 animate-spin text-[#C5A059]" />
                <span>Counting customer rows...</span>
              </div>
            ) : customerState.status === 'success' ? (
              <div>
                <div className="font-serif text-3xl sm:text-4xl text-[#2C2D30] font-normal tracking-tight">
                  {customerState.count?.toLocaleString()}
                </div>
                <div className="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Live exact rows verified via Supabase head count</span>
                </div>
              </div>
            ) : customerState.status === 'table_missing' ? (
              <div>
                <div className="font-serif text-2xl text-stone-600">
                  {localCustomerCount} <span className="text-xs font-sans text-stone-400">(Local Session)</span>
                </div>
                <div className="flex items-center gap-1.5 mt-1 text-[11px] text-amber-700">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Table pending creation in Supabase</span>
                </div>
              </div>
            ) : (
              <div>
                <div className="font-serif text-2xl text-rose-700">
                  Unavailable
                </div>
                <div className="text-[11px] text-rose-600 mt-1 line-clamp-1">
                  {customerState.errorMessage || 'Unable to retrieve count'}
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#E8E3D7]/70 flex items-center justify-between text-xs">
            <span className="text-[#878A94] inline-flex items-center gap-1">
              <Lock className="w-3 h-3 text-emerald-600" />
              RLS Protected • Zero PII exposed
            </span>
            {onNavigateToCustomers && (
              <button
                onClick={onNavigateToCustomers}
                className="text-[#A17D38] hover:text-[#806328] font-medium transition-colors cursor-pointer"
              >
                View Customers →
              </button>
            )}
          </div>
        </div>

        {/* Metric 2: Total Contact Inquiries Records */}
        <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] flex flex-col justify-between relative overflow-hidden group hover:border-[#C5A059]/50 transition-all">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#878A94]">
                  Table: {inquiriesState.resolvedTableName}
                </span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono uppercase bg-stone-200/60 text-stone-700">
                  Exact Count
                </span>
              </div>
              <h4 className="text-sm font-medium text-[#2C2D30] mt-0.5">
                Total Contact Inquiries
              </h4>
            </div>
            <div className="w-9 h-9 rounded-xl bg-white border border-[#E8E3D7] text-[#C5A059] flex items-center justify-center shrink-0 shadow-xs">
              <MessageSquare className="w-4 h-4" />
            </div>
          </div>

          <div className="my-4">
            {inquiriesState.status === 'loading' ? (
              <div className="h-10 flex items-center gap-2 text-stone-400 text-xs animate-pulse">
                <RefreshCw className="w-4 h-4 animate-spin text-[#C5A059]" />
                <span>Counting inquiry rows...</span>
              </div>
            ) : inquiriesState.status === 'success' ? (
              <div>
                <div className="font-serif text-3xl sm:text-4xl text-[#2C2D30] font-normal tracking-tight">
                  {inquiriesState.count?.toLocaleString()}
                </div>
                <div className="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Live exact rows verified via Supabase head count</span>
                </div>
              </div>
            ) : inquiriesState.status === 'table_missing' ? (
              <div>
                <div className="font-serif text-2xl text-stone-600">
                  {localInquiriesCount} <span className="text-xs font-sans text-stone-400">(Local Session)</span>
                </div>
                <div className="flex items-center gap-1.5 mt-1 text-[11px] text-amber-700">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Table pending creation in Supabase</span>
                </div>
              </div>
            ) : (
              <div>
                <div className="font-serif text-2xl text-rose-700">
                  Unavailable
                </div>
                <div className="text-[11px] text-rose-600 mt-1 line-clamp-1">
                  {inquiriesState.errorMessage || 'Unable to retrieve count'}
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#E8E3D7]/70 flex items-center justify-between text-xs">
            <span className="text-[#878A94] inline-flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              Public Submit • Admin Read Only
            </span>
            {onNavigateToInquiries && (
              <button
                onClick={onNavigateToInquiries}
                className="text-[#A17D38] hover:text-[#806328] font-medium transition-colors cursor-pointer"
              >
                View Messages →
              </button>
            )}
          </div>
        </div>

      </div>

      {/* Security & Query Details Toggle Drawer */}
      <div className="bg-[#FAF9F6] rounded-2xl border border-[#E8E3D7] p-4 text-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#595B64]">
            <Server className="w-4 h-4 text-[#C5A059]" />
            <span className="font-medium">
              Connected Project: <span className="font-mono text-[#2C2D30]">{supabaseConfig.urlPreview || 'mvkgynhfvumhvwrafavv.supabase.co'}</span>
            </span>
          </div>

          <button
            onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
            className="flex items-center gap-1 text-[#A17D38] hover:text-[#806328] font-medium cursor-pointer"
          >
            <span>{showTechnicalDetails ? 'Hide Query Details' : 'View Query & RLS Details'}</span>
            {showTechnicalDetails ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {showTechnicalDetails && (
          <div className="pt-3 border-t border-[#E8E3D7] space-y-3 font-mono text-[11px]">
            <div className="bg-white p-3 rounded-xl border border-[#E8E3D7] text-stone-700 space-y-1">
              <div className="text-stone-400 font-sans uppercase text-[10px] tracking-wider">
                1. Customer Table Query
              </div>
              <div className="text-[#2C2D30]">
                supabase.from('{customerState.resolvedTableName}').select('*', &#123; count: 'exact', head: true &#125;)
              </div>
              <div className="text-stone-500 font-sans text-[11px] pt-1">
                Status: <span className="font-semibold text-[#2C2D30]">{customerState.status}</span>
                {customerState.errorMessage && (
                  <span className="text-rose-600 block mt-0.5">{customerState.errorMessage}</span>
                )}
              </div>
            </div>

            <div className="bg-white p-3 rounded-xl border border-[#E8E3D7] text-stone-700 space-y-1">
              <div className="text-stone-400 font-sans uppercase text-[10px] tracking-wider">
                2. Contact Inquiries Table Query
              </div>
              <div className="text-[#2C2D30]">
                supabase.from('contact_inquiries').select('*', &#123; count: 'exact', head: true &#125;)
              </div>
              <div className="text-stone-500 font-sans text-[11px] pt-1">
                Status: <span className="font-semibold text-[#2C2D30]">{inquiriesState.status}</span>
                {inquiriesState.errorMessage && (
                  <span className="text-rose-600 block mt-0.5">{inquiriesState.errorMessage}</span>
                )}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80 font-sans text-amber-900 text-xs flex items-start gap-2">
              <KeyRound className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Administrator Access Rules</p>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  This component authenticated as{' '}
                  <span className="font-mono font-semibold">{currentAdminEmail || 'Active Session'}</span>.
                  Unauthenticated visitors cannot access this telemetry. Head queries guarantee zero customer contact details are transmitted over HTTP.
                </p>
                {onNavigateToDatabase && (
                  <button
                    onClick={onNavigateToDatabase}
                    className="inline-flex items-center gap-1 text-[#A17D38] hover:text-[#806328] font-semibold mt-2 underline cursor-pointer"
                  >
                    Review SQL Table & Policy Definitions →
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
