import React, { useState, useEffect, useMemo } from 'react';
import {
  Briefcase,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Mail,
  Phone,
  ExternalLink,
  Trash2,
  Download,
  AlertCircle,
  Save,
  X,
  Building2,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import { WholesaleApplication, WholesaleApplicationStatus } from '../types';
import {
  fetchWholesaleApplicationsAdminFromSupabase,
  updateWholesaleApplicationAdminInSupabase,
  deleteWholesaleApplicationAdminFromSupabase,
} from '../lib/supabase';

interface WholesaleAdminPanelProps {
  adminEmail: string;
  showNotification: (msg: string) => void;
  onNavigateToSql?: () => void;
  onCountChange?: (counts: { total: number; pending: number }) => void;
}

const STATUS_STYLES: Record<WholesaleApplicationStatus, string> = {
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  'Under Review': 'bg-sky-50 text-sky-800 border-sky-200',
  Approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-800 border-rose-200',
};

function sanitizeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : trimmed.includes('.') ? `https://${trimmed}` : '';
  if (!withScheme) return null;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function csvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const WholesaleAdminPanel: React.FC<WholesaleAdminPanelProps> = ({
  adminEmail,
  showNotification,
  onNavigateToSql,
  onCountChange,
}) => {
  const [applications, setApplications] = useState<WholesaleApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | WholesaleApplicationStatus>('All');
  const [selectedApp, setSelectedApp] = useState<WholesaleApplication | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [statusDraft, setStatusDraft] = useState<WholesaleApplicationStatus>('Pending');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadApplications = async () => {
    setLoading(true);
    setLoadError(null);
    const res = await fetchWholesaleApplicationsAdminFromSupabase();
    if (res.error) {
      setLoadError(res.error);
      setApplications([]);
      onCountChange?.({ total: 0, pending: 0 });
    } else {
      const list = res.data || [];
      setApplications(list);
      onCountChange?.({
        total: list.length,
        pending: list.filter((a) => a.status === 'Pending').length,
      });
      if (selectedApp) {
        const refreshed = list.find((a) => a.id === selectedApp.id) || null;
        setSelectedApp(refreshed);
        if (refreshed) {
          setNotesDraft(refreshed.adminNotes || '');
          setStatusDraft(refreshed.status);
        }
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== 'All' && app.status !== statusFilter) return false;
      if (!q) return true;
      return (
        app.fullName.toLowerCase().includes(q) ||
        app.businessName.toLowerCase().includes(q) ||
        app.businessEmail.toLowerCase().includes(q) ||
        app.country.toLowerCase().includes(q) ||
        app.city.toLowerCase().includes(q) ||
        app.referenceCode.toLowerCase().includes(q) ||
        app.intendedSellingMarket.toLowerCase().includes(q)
      );
    });
  }, [applications, searchQuery, statusFilter]);

  const openApplication = (app: WholesaleApplication) => {
    setSelectedApp(app);
    setNotesDraft(app.adminNotes || '');
    setStatusDraft(app.status);
    setConfirmDeleteId(null);
  };

  const applyUpdate = async (
    id: string,
    updates: { status?: WholesaleApplicationStatus; adminNotes?: string },
    successMessage: string
  ) => {
    setSaving(true);
    const res = await updateWholesaleApplicationAdminInSupabase(id, {
      ...updates,
      reviewedBy: adminEmail || 'Admin',
    });
    setSaving(false);

    if (!res.success || !res.data) {
      showNotification(`Update failed: ${res.error || 'Could not update application in Supabase.'}`);
      return;
    }

    const updated = res.data;
    setApplications((prev) => {
      const next = prev.map((a) => (a.id === updated.id ? updated : a));
      onCountChange?.({
        total: next.length,
        pending: next.filter((a) => a.status === 'Pending').length,
      });
      return next;
    });
    setSelectedApp(updated);
    setNotesDraft(updated.adminNotes || '');
    setStatusDraft(updated.status);
    showNotification(successMessage);
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    const res = await deleteWholesaleApplicationAdminFromSupabase(id);
    setSaving(false);
    if (!res.success) {
      showNotification(`Delete failed: ${res.error || 'Could not delete record.'}`);
      return;
    }

    setApplications((prev) => {
      const next = prev.filter((a) => a.id !== id);
      onCountChange?.({
        total: next.length,
        pending: next.filter((a) => a.status === 'Pending').length,
      });
      return next;
    });
    if (selectedApp?.id === id) setSelectedApp(null);
    setConfirmDeleteId(null);
    showNotification('Partnership application removed.');
  };

  const exportCsv = () => {
    const headers = [
      'Reference',
      'Status',
      'Full Name',
      'Business Name',
      'Country',
      'City',
      'Business Email',
      'WhatsApp Number',
      'Website / Social',
      'Business Type',
      'Intended Order Quantity',
      'Intended Selling Market',
      'Private Brand',
      'Additional Info',
      'Private Admin Notes',
      'Reviewed By',
      'Submitted At',
    ];
    const rows = applications.map((a) =>
      [
        a.referenceCode,
        a.status,
        a.fullName,
        a.businessName,
        a.country,
        a.city,
        a.businessEmail,
        a.whatsappNumber,
        a.websiteOrSocial || '',
        a.businessType,
        a.intendedOrderQuantity,
        a.intendedSellingMarket,
        a.privateBrand ? 'Yes' : 'No',
        a.additionalInfo || '',
        a.adminNotes || '',
        a.reviewedBy || '',
        a.createdAt,
      ]
        .map(csvCell)
        .join(',')
    );
    const blob = new Blob([`${headers.map(csvCell).join(',')}\n${rows.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gemuzu-wholesale-applications-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const counts = {
    All: applications.length,
    Pending: applications.filter((a) => a.status === 'Pending').length,
    'Under Review': applications.filter((a) => a.status === 'Under Review').length,
    Approved: applications.filter((a) => a.status === 'Approved').length,
    Rejected: applications.filter((a) => a.status === 'Rejected').length,
  };

  const isTableMissing =
    Boolean(loadError) &&
    loadError!.includes('wholesale_applications') &&
    (loadError!.includes('does not exist') || loadError!.includes('schema cache'));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0EBE1]">
        <div>
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-[#C5A059]" />
            <h4 className="font-serif text-xl text-[#2C2D30]">
              Wholesale &amp; Reseller Partnership Applications ({applications.length})
            </h4>
          </div>
          <p className="text-xs text-[#878A94] mt-0.5">
            Protected by Supabase RLS (administrators only). Decisions are strictly manual — no automatic approvals or emails are sent.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadApplications}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs font-semibold text-[#2C2D30] hover:border-[#C5A059] flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={exportCsv}
            disabled={applications.length === 0}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs font-semibold text-[#2C2D30] hover:border-[#C5A059] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Missing Table / Error Notice */}
      {loadError && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-semibold">
                {isTableMissing
                  ? 'Database Table Setup Required (wholesale_applications)'
                  : 'Unable to Load Partnership Applications'}
              </strong>
              <p className="mt-0.5 text-amber-800 leading-relaxed">
                {isTableMissing
                  ? 'Run section 17 of the SQL schema inside the Supabase SQL tab to create public.wholesale_applications and its strict Row Level Security policies.'
                  : loadError}
              </p>
            </div>
          </div>
          {isTableMissing && onNavigateToSql && (
            <button
              type="button"
              onClick={onNavigateToSql}
              className="px-4 py-2 rounded-xl bg-[#2C2D30] text-white text-xs font-semibold whitespace-nowrap cursor-pointer hover:bg-[#C5A059]"
            >
              Open Supabase SQL
            </button>
          )}
        </div>
      )}

      {/* Status Filter Pills & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['All', 'Pending', 'Under Review', 'Approved', 'Rejected'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#2C2D30] text-white border-[#2C2D30]'
                  : 'bg-white text-[#595B64] border-[#DCD7CD] hover:border-[#C5A059]'
              }`}
            >
              {st} ({counts[st]})
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, company, country, ref..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30] focus:outline-none focus:border-[#C5A059]"
          />
        </div>
      </div>

      {/* Main Split View: Applications Table + Individual Review Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className={`${selectedApp ? 'xl:col-span-7' : 'xl:col-span-12'} bg-white rounded-3xl border border-[#E8E3D7] overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[#2C2D30]">
              <thead className="bg-[#FAF9F6] border-b border-[#F0EBE1] text-[10px] uppercase font-bold text-[#878A94] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Applicant &amp; Company</th>
                  <th className="py-3 px-4">Location / Market</th>
                  <th className="py-3 px-4">Private Brand</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EBE1]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-stone-400">
                      <RefreshCw className="w-4 h-4 animate-spin inline mr-2" />
                      Loading applications from Supabase...
                    </td>
                  </tr>
                ) : filteredApplications.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-stone-400">
                      No partnership applications match your current view.
                    </td>
                  </tr>
                ) : (
                  filteredApplications.map((app) => (
                    <tr
                      key={app.id}
                      onClick={() => openApplication(app)}
                      className={`hover:bg-[#FAF9F6] transition-colors cursor-pointer ${
                        selectedApp?.id === app.id ? 'bg-[#FAF8F3]' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#2C2D30]">{app.businessName}</div>
                        <div className="text-[11px] text-[#595B64]">{app.fullName}</div>
                        <div className="text-[10px] font-mono text-[#878A94] mt-0.5">{app.referenceCode}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-[#2C2D30]">{app.city}, {app.country}</div>
                        <div className="text-[11px] text-[#878A94]">Market: {app.intendedSellingMarket}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          app.privateBrand
                            ? 'bg-[#FAF8F3] text-[#A17D38] border-[#E5C07B]'
                            : 'bg-stone-50 text-stone-600 border-stone-200'
                        }`}>
                          {app.privateBrand ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${STATUS_STYLES[app.status]}`}>
                          {app.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openApplication(app);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF9F6] border border-[#DCD7CD] hover:border-[#C5A059] text-[11px] font-semibold text-[#2C2D30] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#C5A059]" />
                          <span>Review</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Application Detail Review Panel */}
        {selectedApp && (
          <div className="xl:col-span-5 bg-white rounded-3xl border border-[#E8E3D7] p-5 sm:p-6 space-y-5 shadow-sm">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#F0EBE1]">
              <div className="min-w-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#A17D38] block">
                  {selectedApp.referenceCode}
                </span>
                <h5 className="font-serif text-xl text-[#2C2D30] break-words">
                  {selectedApp.businessName}
                </h5>
                <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${STATUS_STYLES[selectedApp.status]}`}>
                  {selectedApp.status}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-stone-500 cursor-pointer shrink-0"
                aria-label="Close application details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Direct Follow-Up Contact Links */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={`mailto:${selectedApp.businessEmail}?subject=${encodeURIComponent(
                  `GEMUZU Wholesale Partnership Application (${selectedApp.referenceCode})`
                )}`}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#2C2D30] text-white hover:bg-[#C5A059] text-xs font-semibold transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email Applicant</span>
              </a>

              <a
                href={`https://wa.me/${selectedApp.whatsappNumber.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#25D366] text-white hover:brightness-95 text-xs font-semibold transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>WhatsApp Follow-Up</span>
              </a>
            </div>

            {/* Submitted Details */}
            <div className="space-y-3 text-xs bg-[#FAF9F6] p-4 rounded-2xl border border-[#EAE6DD]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">Full Name</span>
                  <span className="text-[#2C2D30] font-medium">{selectedApp.fullName}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">Business Type</span>
                  <span className="text-[#2C2D30] font-medium">{selectedApp.businessType}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">Business Email</span>
                  <span className="text-[#2C2D30] break-all">{selectedApp.businessEmail}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">WhatsApp</span>
                  <span className="text-[#2C2D30] font-mono">{selectedApp.whatsappNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">Location</span>
                  <span className="text-[#2C2D30]">{selectedApp.city}, {selectedApp.country}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">Selling Market</span>
                  <span className="text-[#2C2D30]">{selectedApp.intendedSellingMarket}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">Intended Order Qty</span>
                  <span className="text-[#2C2D30] font-medium">{selectedApp.intendedOrderQuantity}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">Sell Under Own Brand?</span>
                  <span className="text-[#2C2D30] font-semibold">{selectedApp.privateBrand ? 'Yes' : 'No'}</span>
                </div>
              </div>

              {selectedApp.websiteOrSocial && (
                <div className="pt-2 border-t border-[#EAE6DD]">
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">Website / Social Page</span>
                  {(() => {
                    const safeUrl = sanitizeExternalUrl(selectedApp.websiteOrSocial);
                    return safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#A17D38] hover:underline inline-flex items-center gap-1 break-all"
                      >
                        <span>{selectedApp.websiteOrSocial}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-[#2C2D30] break-all">{selectedApp.websiteOrSocial}</span>
                    );
                  })()}
                </div>
              )}

              {selectedApp.additionalInfo && (
                <div className="pt-2 border-t border-[#EAE6DD]">
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">Additional Information</span>
                  <p className="text-[#595B64] whitespace-pre-wrap leading-relaxed mt-0.5">
                    {selectedApp.additionalInfo}
                  </p>
                </div>
              )}

              <div className="pt-2 border-t border-[#EAE6DD] text-[11px] text-[#878A94] flex flex-wrap justify-between gap-2">
                <span>Submitted: {new Date(selectedApp.createdAt).toLocaleString()}</span>
                {selectedApp.reviewedBy && (
                  <span>Last reviewed by: {selectedApp.reviewedBy}</span>
                )}
              </div>
            </div>

            {/* Quick Approve / Reject Actions */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  applyUpdate(
                    selectedApp.id,
                    { status: 'Approved', adminNotes: notesDraft },
                    `Application ${selectedApp.referenceCode} marked Approved.`
                  )
                }
                className="py-2.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  applyUpdate(
                    selectedApp.id,
                    { status: 'Rejected', adminNotes: notesDraft },
                    `Application ${selectedApp.referenceCode} marked Rejected.`
                  )
                }
                className="py-2.5 px-3 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                <span>Reject</span>
              </button>
            </div>

            {/* Status Selector & Private Administrative Notes */}
            <div className="space-y-3 pt-2 border-t border-[#F0EBE1]">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-[#878A94] block">
                  Change Application Status
                </label>
                <select
                  value={statusDraft}
                  onChange={(e) => setStatusDraft(e.target.value as WholesaleApplicationStatus)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30]"
                >
                  <option value="Pending">Pending</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-[#878A94] flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-[#C5A059]" />
                  <span>Private Administrative Notes (Admin Only)</span>
                </label>
                <textarea
                  rows={3}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Add confidential review notes, private follow-up details, or commercial terms discussed..."
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30] focus:outline-none focus:bg-white focus:border-[#C5A059]"
                />
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  applyUpdate(
                    selectedApp.id,
                    { status: statusDraft, adminNotes: notesDraft },
                    `Saved review updates for ${selectedApp.referenceCode}.`
                  )
                }
                className="w-full py-2.5 rounded-full bg-[#2C2D30] hover:bg-[#C5A059] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Status & Private Notes'}</span>
              </button>
            </div>

            {/* Delete Record with Inline Confirm */}
            <div className="pt-3 border-t border-[#F0EBE1] flex items-center justify-between text-xs">
              {confirmDeleteId === selectedApp.id ? (
                <div className="flex items-center gap-2 w-full justify-between">
                  <span className="text-rose-700 font-medium">Permanently delete this application?</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-1 rounded-lg border border-stone-300 text-stone-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDelete(selectedApp.id)}
                      className="px-2.5 py-1 rounded-lg bg-rose-700 text-white font-semibold cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selectedApp.id)}
                  className="text-stone-400 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete application</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
