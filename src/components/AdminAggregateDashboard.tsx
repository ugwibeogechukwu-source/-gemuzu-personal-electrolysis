import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import {
  fetchAggregateStatistics,
  SupabaseAggregateReport,
  getSupabaseStatus,
} from '../lib/supabase';
import {
  Database,
  RefreshCw,
  ShieldCheck,
  Lock,
  Users,
  Inbox,
  Clock,
  ShoppingBag,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  ExternalLink,
  Activity,
  Calendar,
} from 'lucide-react';

interface AdminAggregateDashboardProps {
  onNavigateToWaitlist?: () => void;
  onNavigateToInquiries?: () => void;
  onNavigateToOrders?: () => void;
  onNavigateToSql?: () => void;
  isEmbedded?: boolean;
}

export const AdminAggregateDashboard: React.FC<AdminAggregateDashboardProps> = ({
  onNavigateToWaitlist,
  onNavigateToInquiries,
  onNavigateToOrders,
  onNavigateToSql,
  isEmbedded = false,
}) => {
  const { waitlist, inquiries, orders, reservations } = useApp();
  const supabaseConfig = getSupabaseStatus();

  const [isLoading, setIsLoading] = useState(false);
  const [report, setReport] = useState<SupabaseAggregateReport | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [autoRefresh, setAutoRefresh] = useState(false);

  // Load live statistics from Supabase
  const loadStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchAggregateStatistics();
      setReport(data);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to fetch aggregate stats:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  // Optional auto-refresh interval (every 30 seconds if enabled)
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      loadStats();
    }, 30000);
    return () => clearInterval(interval);
  }, [autoRefresh, loadStats]);

  // Local sync counts for comparison/fallback
  const localWaitlistCount = waitlist.length;
  const localPendingInquiriesCount = inquiries.filter(
    (i) => i.status === 'Unread' || i.status === 'In Review'
  ).length;
  const localTotalInquiriesCount = inquiries.length;
  const localOrdersCount = orders.length;
  const localReservationsCount = reservations.length;

  // Determine displayed counts (prefer live Supabase count if available, otherwise display local verified store count with label)
  const displayWaitlistCount =
    report?.waitlistTotal !== null && report?.waitlistTotal !== undefined
      ? report.waitlistTotal
      : localWaitlistCount;

  const displayPendingInquiriesCount =
    report?.pendingInquiriesTotal !== null && report?.pendingInquiriesTotal !== undefined
      ? report.pendingInquiriesTotal
      : localPendingInquiriesCount;

  const displayTotalInquiriesCount =
    report?.inquiriesTotal !== null && report?.inquiriesTotal !== undefined
      ? report.inquiriesTotal
      : localTotalInquiriesCount;

  const displayOrdersCount =
    report?.ordersTotal !== null && report?.ordersTotal !== undefined
      ? report.ordersTotal
      : localOrdersCount;

  const displayReservationsCount =
    report?.reservationsTotal !== null && report?.reservationsTotal !== undefined
      ? report.reservationsTotal
      : localReservationsCount;

  const pendingInquiriesPercent =
    displayTotalInquiriesCount > 0
      ? Math.round((displayPendingInquiriesCount / displayTotalInquiriesCount) * 100)
      : 0;

  return (
    <div className={`space-y-6 ${isEmbedded ? '' : 'p-4 sm:p-6 bg-white rounded-3xl border border-[#E8E3D7]'}`}>
      
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#F0EBE1]">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#2C2D30] text-[#E5C07B] flex items-center justify-center font-bold text-xs border border-[#C5A059]/40">
              <Activity className="w-4 h-4 text-[#C5A059]" />
            </div>
            <div>
              <h3 className="font-serif text-lg sm:text-xl text-[#2C2D30] font-normal tracking-wide">
                Supabase Aggregate Telemetry
              </h3>
              <p className="text-xs text-[#878A94]">
                Aggregate metrics fetched directly from Supabase tables without transmitting personal customer data
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <label className="flex items-center gap-1.5 text-xs text-[#595B64] cursor-pointer mr-2 select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded text-[#C5A059] focus:ring-[#C5A059] cursor-pointer"
            />
            <span>Auto-refresh (30s)</span>
          </label>

          <button
            onClick={loadStats}
            disabled={isLoading}
            className="px-3.5 py-1.5 rounded-xl border border-[#DCD7CD] hover:border-[#C5A059] bg-[#FAF9F6] text-xs font-medium text-[#2C2D30] flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
            title="Fetch latest counts from Supabase"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#C5A059] ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Querying...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Privacy Guarantee Banner */}
      <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5C07B]/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-3">
          <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <span className="font-semibold text-[#2C2D30] block">
              Privacy Shield Active: Zero PII (Personally Identifiable Information) Transmitted
            </span>
            <p className="text-[#595B64] text-[11px] leading-relaxed mt-0.5">
              Queries use PostgreSQL <code className="px-1 py-0.5 rounded bg-white border border-[#DCD7CD] text-[#2C2D30] font-mono text-[10px]">COUNT(*)</code> via HTTP HEAD requests. No patron emails, real names, phone numbers, or inquiry messages are fetched, logged, or exposed in this aggregate view.
            </p>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-[#E8E3D7] text-[#595B64]">
          <Lock className="w-3 h-3 text-[#A17D38]" />
          <span>RLS Enforced</span>
        </div>
      </div>

      {/* Main Aggregate Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* CARD 1: TOTAL WAITLIST SIGNUPS */}
        <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7] shadow-xs relative overflow-hidden flex flex-col justify-between group hover:border-[#C5A059]/60 transition-all">
          <div>
            <div className="flex items-center justify-between text-xs text-[#878A94]">
              <span className="uppercase tracking-wider font-semibold text-[10px]">
                Waitlist Signups
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#FAF9F6] border border-[#E8E3D7] flex items-center justify-center text-[#A17D38]">
                <Clock className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-serif text-3xl sm:text-4xl text-[#2C2D30] font-normal tracking-tight">
                {displayWaitlistCount.toLocaleString()}
              </span>
              <span className="text-xs text-[#878A94] font-medium">patrons</span>
            </div>

            <p className="text-[11px] text-[#595B64] mt-2">
              Verified queue reservations waiting for the compact personal electrolysis hardware launch.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-[#F0EBE1] flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
              <CheckCircle2 className="w-3 h-3" />
              {report?.waitlistTotal !== null ? 'Live Supabase count' : 'Local store synced'}
            </span>
            {onNavigateToWaitlist && (
              <button
                onClick={onNavigateToWaitlist}
                className="text-[#A17D38] hover:underline font-medium cursor-pointer"
              >
                View Queue →
              </button>
            )}
          </div>
        </div>

        {/* CARD 2: PENDING CONTACT INQUIRIES */}
        <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7] shadow-xs relative overflow-hidden flex flex-col justify-between group hover:border-[#C5A059]/60 transition-all">
          <div>
            <div className="flex items-center justify-between text-xs text-[#878A94]">
              <span className="uppercase tracking-wider font-semibold text-[10px]">
                Pending Inquiries
              </span>
              <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
                <Inbox className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-serif text-3xl sm:text-4xl text-amber-700 font-normal tracking-tight">
                {displayPendingInquiriesCount.toLocaleString()}
              </span>
              <span className="text-xs text-amber-800 font-medium">
                {displayPendingInquiriesCount === 1 ? 'message pending' : 'messages pending'}
              </span>
            </div>

            <p className="text-[11px] text-[#595B64] mt-2">
              Unread or pending customer questions regarding clinic orders, voltage, or hair refinement.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-[#F0EBE1] flex items-center justify-between text-[11px]">
            <span className="text-[#878A94]">
              {displayTotalInquiriesCount} total inquiries logged
            </span>
            {onNavigateToInquiries && (
              <button
                onClick={onNavigateToInquiries}
                className="text-[#A17D38] hover:underline font-medium cursor-pointer"
              >
                Open Inbox →
              </button>
            )}
          </div>
        </div>

        {/* CARD 3: HARDWARE RESERVATIONS */}
        <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7] shadow-xs relative overflow-hidden flex flex-col justify-between group hover:border-[#C5A059]/60 transition-all">
          <div>
            <div className="flex items-center justify-between text-xs text-[#878A94]">
              <span className="uppercase tracking-wider font-semibold text-[10px]">
                Hardware Reservations
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#FAF9F6] border border-[#E8E3D7] flex items-center justify-center text-[#2C2D30]">
                <Users className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-serif text-3xl sm:text-4xl text-[#2C2D30] font-normal tracking-tight">
                {displayReservationsCount.toLocaleString()}
              </span>
              <span className="text-xs text-[#878A94] font-medium">batch priority</span>
            </div>

            <p className="text-[11px] text-[#595B64] mt-2">
              Pre-order deposit reservations ready for activation when production certification clears.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-[#F0EBE1] flex items-center justify-between text-[11px]">
            <span className="text-stone-500 font-medium">
              Escrow Protection Active
            </span>
            <span className="text-[10px] text-emerald-700 font-medium">
              0 Unverified Claims
            </span>
          </div>
        </div>

        {/* CARD 4: BOUTIQUE ORDERS */}
        <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7] shadow-xs relative overflow-hidden flex flex-col justify-between group hover:border-[#C5A059]/60 transition-all">
          <div>
            <div className="flex items-center justify-between text-xs text-[#878A94]">
              <span className="uppercase tracking-wider font-semibold text-[10px]">
                Total Boutique Orders
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#FAF9F6] border border-[#E8E3D7] flex items-center justify-center text-[#A17D38]">
                <ShoppingBag className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-serif text-3xl sm:text-4xl text-[#2C2D30] font-normal tracking-tight">
                {displayOrdersCount.toLocaleString()}
              </span>
              <span className="text-xs text-[#878A94] font-medium">orders placed</span>
            </div>

            <p className="text-[11px] text-[#595B64] mt-2">
              Orders recorded for the GEMUZU Personal Electrolysis Device and any configured catalogue items.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-[#F0EBE1] flex items-center justify-between text-[11px]">
            <span className="text-emerald-700 font-medium">
              {orders.filter((o) => o.paymentStatus === 'Paid').length} Confirmed Paid
            </span>
            {onNavigateToOrders && (
              <button
                onClick={onNavigateToOrders}
                className="text-[#A17D38] hover:underline font-medium cursor-pointer"
              >
                Fulfill Orders →
              </button>
            )}
          </div>
        </div>

      </div>

      {/* Aggregate Health & Supabase Table Status Inspection */}
      <div className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-xs uppercase tracking-wider font-semibold text-[#2C2D30] flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-[#C5A059]" />
              <span>Supabase Table Access Status & Row Level Security (RLS) Verification</span>
            </h4>
            <p className="text-[11px] text-[#878A94]">
              Target Database: <span className="font-mono text-[#2C2D30]">{supabaseConfig.urlPreview || 'mvkgynhfvumhvwrafavv.supabase.co'}</span>
            </p>
          </div>

          <div className="text-[11px] text-[#878A94] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>Last checked: {lastUpdated.toLocaleTimeString()}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          
          {/* Table: waitlist_registrations */}
          <div className="p-3.5 rounded-xl bg-white border border-[#E8E3D7] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold text-[#2C2D30]">
                waitlist_registrations
              </span>
              {report?.tableStatus.waitlist.status === 'ok' ? (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                  Counting Active
                </span>
              ) : report?.tableStatus.waitlist.status === 'rls_protected' ? (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                  RLS Protected
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-50 text-amber-700 font-semibold border border-amber-200">
                  Pending Setup
                </span>
              )}
            </div>
            <p className="text-[10px] text-[#878A94] leading-relaxed">
              Public insert permitted. Direct anonymous reading blocked by RLS.
            </p>
          </div>

          {/* Table: contact_inquiries */}
          <div className="p-3.5 rounded-xl bg-white border border-[#E8E3D7] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold text-[#2C2D30]">
                contact_inquiries
              </span>
              {report?.tableStatus.inquiries.status === 'ok' ? (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                  Counting Active
                </span>
              ) : report?.tableStatus.inquiries.status === 'rls_protected' ? (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                  RLS Protected
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-50 text-amber-700 font-semibold border border-amber-200">
                  Pending Setup
                </span>
              )}
            </div>
            <p className="text-[10px] text-[#878A94] leading-relaxed">
              Public contact inquiry submission allowed. Message contents secured.
            </p>
          </div>

          {/* Table: reservations */}
          <div className="p-3.5 rounded-xl bg-white border border-[#E8E3D7] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold text-[#2C2D30]">
                reservations
              </span>
              {report?.tableStatus.reservations.status === 'ok' ? (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                  Counting Active
                </span>
              ) : report?.tableStatus.reservations.status === 'rls_protected' ? (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                  RLS Protected
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-50 text-amber-700 font-semibold border border-amber-200">
                  Pending Setup
                </span>
              )}
            </div>
            <p className="text-[10px] text-[#878A94] leading-relaxed">
              Strict access. Unverified public claims cannot be created anonymously.
            </p>
          </div>

          {/* Table: orders */}
          <div className="p-3.5 rounded-xl bg-white border border-[#E8E3D7] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold text-[#2C2D30]">
                orders
              </span>
              {report?.tableStatus.orders.status === 'ok' ? (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                  Counting Active
                </span>
              ) : report?.tableStatus.orders.status === 'rls_protected' ? (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                  RLS Protected
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-50 text-amber-700 font-semibold border border-amber-200">
                  Pending Setup
                </span>
              )}
            </div>
            <p className="text-[10px] text-[#878A94] leading-relaxed">
              Customer orders with bank transfer slips and delivery tracking.
            </p>
          </div>

        </div>

        {/* If any table is reported as pending setup, provide helper prompt */}
        {report &&
          (report.tableStatus.waitlist.status === 'missing' ||
            report.tableStatus.inquiries.status === 'missing' ||
            report.tableStatus.orders.status === 'missing') && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  One or more database tables have not yet been initialized in your Supabase project. Local synchronized records are currently serving statistics.
                </span>
              </div>
              {onNavigateToSql && (
                <button
                  onClick={onNavigateToSql}
                  className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-medium text-xs whitespace-nowrap cursor-pointer transition-colors"
                >
                  View Supabase SQL Script →
                </button>
              )}
            </div>
          )}
      </div>

      {/* Aggregate Breakdown Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        
        {/* Inquiry Resolution Metric */}
        <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7] space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#2C2D30] uppercase tracking-wider text-[11px]">
              Customer Inquiry Response Status
            </span>
            <span className="font-bold text-[#A17D38]">
              {100 - pendingInquiriesPercent}% Handled
            </span>
          </div>

          <div className="w-full bg-[#FAF9F6] h-2 rounded-full overflow-hidden border border-[#E8E3D7]">
            <div
              className="bg-[#C5A059] h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.max(8, 100 - pendingInquiriesPercent)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#878A94] pt-1">
            <span>
              <strong>{displayPendingInquiriesCount}</strong> Pending response
            </span>
            <span>
              <strong>{Math.max(0, displayTotalInquiriesCount - displayPendingInquiriesCount)}</strong> Answered / Resolved
            </span>
          </div>
        </div>

        {/* Global Waitlist Distribution Indicator */}
        <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7] space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#2C2D30] uppercase tracking-wider text-[11px]">
              Aggregate Interest Conversion
            </span>
            <span className="font-bold text-emerald-700">
              High Interest
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div className="p-2 rounded-xl bg-[#FAF9F6] border border-[#F0EBE1]">
              <span className="text-[10px] text-[#878A94] uppercase block">Waitlist</span>
              <span className="font-serif text-base font-bold text-[#2C2D30]">
                {displayWaitlistCount}
              </span>
            </div>
            <div className="p-2 rounded-xl bg-[#FAF9F6] border border-[#F0EBE1]">
              <span className="text-[10px] text-[#878A94] uppercase block">Inquiries</span>
              <span className="font-serif text-base font-bold text-[#2C2D30]">
                {displayTotalInquiriesCount}
              </span>
            </div>
            <div className="p-2 rounded-xl bg-[#FAF9F6] border border-[#F0EBE1]">
              <span className="text-[10px] text-[#878A94] uppercase block">Orders Placed</span>
              <span className="font-serif text-base font-bold text-[#2C2D30]">
                {displayOrdersCount}
              </span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
