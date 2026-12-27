import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  SlidersHorizontal,
  X,
  TrendingUp,
  Users,
  CreditCard,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Download,
  Calendar,
  Lock,
  Edit3,
  DollarSign,
  Search,
  Database,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Mail,
  LogOut,
  KeyRound,
  MessageSquare,
  Filter,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Trash2,
  Clock,
  Globe,
  ArrowUpRight,
  AlertCircle,
  ShieldAlert,
  Inbox,
  Send,
  Package,
  Building2,
  Plus,
  Truck,
  RotateCcw,
  Tag,
  CheckCheck,
  ArrowLeft,
  Briefcase,
} from 'lucide-react';
import {
  DevelopmentStage,
  ContactMessage,
  InquiryStatus,
  CurrencyCode,
  Product,
  OrderRecord,
  OrderDeliveryStatus,
  OrderPaymentStatus,
  OrderRefundStatus,
  ProductCategory,
  ProductAvailability,
  StoreSettings,
} from '../types';
import {
  verifySupabaseConnection,
  signInAdmin,
  signOutAdmin,
  getAdminSession,
  resetAdminPassword,
  updateAdminPassword,
  verifyAdminAuthorization,
  getUserRole,
  getUserProfile,
  GEMUZU_SUPABASE_SQL,
  supabase,
  getSupabaseAccessToken,
} from '../lib/supabase';
import { formatCurrencySimple, getPaymentPlanLabel } from '../lib/instalments';
import { OrderPaymentPanel } from './OrderPaymentPanel';
import { COUNTRIES, CURRENCIES } from '../data/initialData';
import { AdminAggregateDashboard } from './AdminAggregateDashboard';
import { AdminDashboard } from './AdminDashboard';
import { ShippingConfiguration } from './ShippingConfiguration';
import { WholesaleAdminPanel } from './WholesaleAdminPanel';

type AdminTab =
  | 'dashboard'
  | 'orders'
  | 'bank_proofs'
  | 'products'
  | 'shipping'
  | 'customers'
  | 'refunds'
  | 'inquiries'
  | 'wholesale'
  | 'support_chat'
  | 'newsletter'
  | 'settings'
  | 'waitlist'
  | 'stages'
  | 'database';

export const AdminPortal: React.FC = () => {
  const {
    analytics,
    stages,
    updateStage,
    waitlist,
    inquiries,
    updateInquiryStatus,
    deleteInquiry,
    supabaseStatus,
    showNotification,
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    orders,
    updateOrderStatus,
    verifyBankTransferPayment,
    processAdminRefund,
    formatPrice,
    chatMessages,
    sendChatMessage,
    navigateTo,
    customerUser,
    storeSettings,
    updateStoreSettings,
    exchangeRates,
    adminCustomers,
    newsletterSubscribers,
    refreshAdminDataFromSupabase,
  } = useApp();

  // Authentication State
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'reset' | 'recovery'>('login');
  const [newPassword, setNewPassword] = useState('');
  const [wholesaleCounts, setWholesaleCounts] = useState({ total: 0, pending: 0 });
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Active Admin Section
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  // Supabase Connection Diagnostic State
  const [testingConnection, setTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<{ connected: boolean; tablesReady?: boolean; message: string } | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  // Orders Management Filters & Selection
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [selectedOrderForInspect, setSelectedOrderForInspect] = useState<OrderRecord | null>(null);
  const [orderCourierInput, setOrderCourierInput] = useState('');
  const [orderTrackingInput, setOrderTrackingInput] = useState('');
  const [orderStatusDraft, setOrderStatusDraft] = useState<OrderDeliveryStatus>('Order Placed');
  const [orderNotifyNote, setOrderNotifyNote] = useState('');
  const [sendingOrderUpdate, setSendingOrderUpdate] = useState(false);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [paymentRefreshKey, setPaymentRefreshKey] = useState(0);
  const [adminActionFeedback, setAdminActionFeedback] = useState<string | null>(null);

  // Bank Transfer Proof Inspection
  const [selectedProofOrder, setSelectedProofOrder] = useState<OrderRecord | null>(null);
  const [bankVerificationNotesInput, setBankVerificationNotesInput] = useState('');
  const [verifyingBankOrder, setVerifyingBankOrder] = useState<string | null>(null);
  const [bankVerifyAmountMap, setBankVerifyAmountMap] = useState<Record<string, string>>({});

  // Transactional Email Status & Test
  const [emailConfigStatus, setEmailConfigStatus] = useState<{
    configured: boolean;
    provider?: string;
    fromAddress?: string;
    replyTo?: string;
    usingDefaultSender?: boolean;
  } | null>(null);
  const [testEmailAddress, setTestEmailAddress] = useState('gemuzupersonalelectrolysis@gmail.com');
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    fetch('/api/payments/email-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg) setEmailConfigStatus(cfg);
      })
      .catch(() => {});
  }, []);

  // Products Management
  const [showNewProductForm, setShowNewProductForm] = useState(false);
  const [newProdTitle, setNewProdTitle] = useState('');
  const [newProdSubtitle, setNewProdSubtitle] = useState('');
  const [newProdCategory, setNewProdCategory] = useState<ProductCategory>('Accessories');
  const [newProdPriceUSD, setNewProdPriceUSD] = useState(49);
  const [newProdPriceNGN, setNewProdPriceNGN] = useState(65000);
  const [newProdPriceGBP, setNewProdPriceGBP] = useState(38);
  const [newProdStock, setNewProdStock] = useState(100);
  const [newProdAvailability, setNewProdAvailability] = useState<ProductAvailability>('In Stock');
  const [newProdDesc, setNewProdDesc] = useState('');

  // Waitlist Filtering & Pagination State
  const [waitlistSearch, setWaitlistSearch] = useState('');
  const [waitlistCountryFilter, setWaitlistCountryFilter] = useState('All');
  const [waitlistPage, setWaitlistPage] = useState(1);
  const waitlistPageSize = 10;

  // Contact Messages Inbox State
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState<InquiryStatus | 'All'>('All');
  const [inquirySearch, setInquirySearch] = useState('');
  const [selectedInquiry, setSelectedInquiry] = useState<ContactMessage | null>(null);
  const [adminReplyNotes, setAdminReplyNotes] = useState('');

  // Development Stage Editing
  const [editingStageId, setEditingStageId] = useState<number | null>(null);
  const [editStatus, setEditStatus] = useState<'Active' | 'Upcoming' | 'Completed'>('Active');
  const [editHeadline, setEditHeadline] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Cloud Sync, Concierge Chat Reply, Store Settings & Payment Gateway Status
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [adminChatReply, setAdminChatReply] = useState('');
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(storeSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [previewProofUrl, setPreviewProofUrl] = useState<string | null>(null);
  const [paymentGatewayStatus, setPaymentGatewayStatus] = useState<{
    paystackEnabled: boolean;
    stripeEnabled: boolean;
  } | null>(null);

  // Check Supabase session on mount
  useEffect(() => {
    let isMounted = true;

    const checkSession = async () => {
      setIsCheckingAuth(true);
      try {
        const { data } = await supabase.auth.getSession();
        if (!isMounted) return;

        if (data.session?.user) {
          const authCheck = await verifyAdminAuthorization(data.session.user, data.session.access_token);
          if (authCheck.isAuthorized && authCheck.role === 'admin') {
            setIsAuthenticated(true);
            setAdminEmail(data.session.user.email || 'Admin');
          } else {
            // Strictly deny access for any unauthorized email and sign out
            setIsAuthenticated(false);
            await signOutAdmin();
            showNotification(authCheck.reason || 'Access Denied: Only the authorized owner account is permitted.');
            navigateTo('/');
          }
        } else {
          setIsAuthenticated(false);
        }
      } catch (err) {
        if (isMounted) setIsAuthenticated(false);
      } finally {
        if (isMounted) setIsCheckingAuth(false);
      }
    };

    checkSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('recovery');
        setAuthNotice('Password recovery link verified. Please set your new administrator password below.');
      } else if (event === 'SIGNED_IN' && session?.user) {
        const sessionUser = session.user;
        const accessToken = session.access_token;
        setTimeout(async () => {
          if (!isMounted) return;
          const check = await verifyAdminAuthorization(sessionUser, accessToken);
          if (!isMounted) return;
          if (check.isAuthorized && check.role === 'admin') {
            setIsAuthenticated(true);
            setAdminEmail(sessionUser.email || 'Admin');
          } else {
            setIsAuthenticated(false);
            await signOutAdmin();
            showNotification(check.reason || 'Access Denied: Only the authorized owner account is permitted.');
            navigateTo('/');
          }
        }, 0);
      } else if (event === 'SIGNED_OUT') {
        setIsAuthenticated(false);
        setAdminEmail('');
      }
    });

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Keep store settings form synchronized with AppContext
  useEffect(() => {
    setSettingsForm(storeSettings);
  }, [storeSettings]);

  // Automatically load full Supabase admin records & gateway status upon admin authentication
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;

    const loadAdminData = async () => {
      setIsSyncingCloud(true);
      try {
        await refreshAdminDataFromSupabase();
        const cfgRes = await fetch('/api/payments/config');
        if (cfgRes.ok && active) {
          const cfg = await cfgRes.json();
          setPaymentGatewayStatus({
            paystackEnabled: Boolean(cfg.paystackConfigured ?? cfg.paystackEnabled),
            stripeEnabled: Boolean(cfg.stripeConfigured ?? cfg.stripeEnabled),
          });
        }
      } catch {
        // Non-fatal
      } finally {
        if (active) setIsSyncingCloud(false);
      }
    };

    loadAdminData();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      const matchSearch =
        ord.orderNumber.toLowerCase().includes(orderSearch.toLowerCase()) ||
        ord.customer.fullName.toLowerCase().includes(orderSearch.toLowerCase()) ||
        ord.customer.email.toLowerCase().includes(orderSearch.toLowerCase());
      const matchStatus =
        orderStatusFilter === 'All' ||
        ord.orderStatus === orderStatusFilter ||
        ord.paymentStatus === orderStatusFilter;
      return matchSearch && matchStatus;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  // Bank Transfer Orders Awaiting Verification
  const pendingBankOrders = useMemo(() => {
    return orders.filter(
      (o) => o.paymentMethod === 'bank_transfer' && o.paymentStatus === 'Payment Under Review'
    );
  }, [orders]);

  // Orders with Refund Requests
  const refundOrders = useMemo(() => {
    return orders.filter((o) => o.refundStatus !== 'None');
  }, [orders]);

  // Customers merged from Supabase Profiles + Order Records
  const customerList = useMemo(() => {
    const map = new Map<
      string,
      { email: string; name: string; country: string; role: string; ordersCount: number; totalSpentUSD: number }
    >();

    // 1. Seed with registered customer profiles from Supabase (`profiles` table)
    adminCustomers.forEach((profile) => {
      const key = (profile.email || '').toLowerCase();
      if (!key) return;
      map.set(key, {
        email: profile.email,
        name: profile.full_name || 'Registered Patron',
        country: profile.country || 'International',
        role: profile.role || 'user',
        ordersCount: 0,
        totalSpentUSD: 0,
      });
    });

    // 2. Merge live order metrics (including guest orders)
    orders.forEach((ord) => {
      const key = ord.customer.email.toLowerCase();
      const existing = map.get(key);
      const ngnRate = exchangeRates?.rates?.NGN || 1550;
      const gbpRate = exchangeRates?.rates?.GBP || 0.79;
      const eurRate = exchangeRates?.rates?.EUR || 0.92;
      const cadRate = exchangeRates?.rates?.CAD || 1.38;
      const spentUSD =
        ord.currency === 'USD'
          ? ord.totalAmount
          : ord.currency === 'GBP'
          ? ord.totalAmount / gbpRate
          : ord.currency === 'EUR'
          ? ord.totalAmount / eurRate
          : ord.currency === 'CAD'
          ? ord.totalAmount / cadRate
          : ord.currency === 'NGN'
          ? ord.totalAmount / ngnRate
          : ord.totalAmount;

      if (existing) {
        existing.ordersCount += 1;
        existing.totalSpentUSD += spentUSD;
        if (ord.customer.fullName && existing.name === 'Registered Patron') {
          existing.name = ord.customer.fullName;
        }
        if (ord.customer.country && existing.country === 'International') {
          existing.country = ord.customer.country;
        }
      } else {
        map.set(key, {
          email: ord.customer.email,
          name: ord.customer.fullName,
          country: ord.customer.country,
          role: 'guest/user',
          ordersCount: 1,
          totalSpentUSD: spentUSD,
        });
      }
    });
    return Array.from(map.values());
  }, [orders, adminCustomers, exchangeRates]);

  // Filtered Waitlist
  const filteredWaitlist = useMemo(() => {
    return waitlist.filter((item) => {
      const matchesSearch =
        item.fullName.toLowerCase().includes(waitlistSearch.toLowerCase()) ||
        item.email.toLowerCase().includes(waitlistSearch.toLowerCase()) ||
        item.country.toLowerCase().includes(waitlistSearch.toLowerCase()) ||
        (item.interestReason && item.interestReason.toLowerCase().includes(waitlistSearch.toLowerCase()));

      const matchesCountry = waitlistCountryFilter === 'All' || item.country === waitlistCountryFilter;
      return matchesSearch && matchesCountry;
    });
  }, [waitlist, waitlistSearch, waitlistCountryFilter]);

  const totalWaitlistPages = Math.ceil(filteredWaitlist.length / waitlistPageSize) || 1;
  const paginatedWaitlist = useMemo(() => {
    const start = (waitlistPage - 1) * waitlistPageSize;
    return filteredWaitlist.slice(start, start + waitlistPageSize);
  }, [filteredWaitlist, waitlistPage]);

  // Filtered Inquiries
  const filteredInquiries = useMemo(() => {
    return inquiries.filter((inq) => {
      const matchesFilter = inquiryStatusFilter === 'All' || inq.status === inquiryStatusFilter;
      const matchesSearch =
        inq.fullName.toLowerCase().includes(inquirySearch.toLowerCase()) ||
        inq.email.toLowerCase().includes(inquirySearch.toLowerCase()) ||
        inq.subject.toLowerCase().includes(inquirySearch.toLowerCase()) ||
        inq.message.toLowerCase().includes(inquirySearch.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [inquiries, inquiryStatusFilter, inquirySearch]);

  // Sign In Handler with Supabase Auth
  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    if (!loginEmail || !loginPassword) {
      setAuthError('Please enter both email and password.');
      return;
    }

    setAuthLoading(true);
    const res = await signInAdmin(loginEmail, loginPassword);
    setAuthLoading(false);

    if (res.success && res.user) {
      setIsAuthenticated(true);
      setAdminEmail(res.user.email || loginEmail);
      showNotification('Administrator authenticated via Supabase Auth.');
    } else {
      if (res.role === 'customer') {
        setAuthError('Access Denied: This account is registered as an ordinary customer (role: user) and cannot access the Administrator Console.');
      } else {
        setAuthError(res.error || 'Authentication failed. Please verify your administrator credentials.');
      }
    }
  };

  // Password Reset Handler
  const handlePasswordReset = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    if (!loginEmail.trim()) {
      setAuthError('Please enter your administrator email first.');
      return;
    }

    setAuthLoading(true);
    const res = await resetAdminPassword(loginEmail);
    setAuthLoading(false);

    if (res.success) {
      setAuthNotice((res as any).notice || `Password reset link sent to ${loginEmail}. Please check your email inbox.`);
    } else {
      setAuthError(res.error || 'Failed to send password reset email.');
    }
  };

  // Update Password Handler (Recovery mode)
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    if (newPassword.length < 6) {
      setAuthError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setAuthError('Passwords do not match. Please re-type your new password.');
      return;
    }

    setAuthLoading(true);
    const res = await updateAdminPassword(newPassword);
    setAuthLoading(false);

    if (res.success) {
      setAuthNotice('Your administrator password has been updated successfully!');
      setIsAuthenticated(true);
      if (res.user?.email) setAdminEmail(res.user.email);
      setAuthMode('login');
      setNewPassword('');
      setConfirmNewPassword('');
      showNotification('Administrator password updated.');
    } else {
      setAuthError(res.error || 'Failed to update password.');
    }
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    setIsAuthenticated(false);
    setAdminEmail('');
    setAuthMode('login');
    showNotification('Administrator signed out.');
  };

  const copySqlScript = () => {
    navigator.clipboard.writeText(GEMUZU_SUPABASE_SQL);
    setCopiedSql(true);
    showNotification('SQL schema script copied to clipboard.');
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const handleTestConnection = async () => {
    setTestingConnection(true);
    setTestResult(null);
    const res = await verifySupabaseConnection();
    setTestResult(res);
    setTestingConnection(false);
  };

  const exportOrdersCSV = () => {
    const headers = 'Order Number,Customer Name,Email,Phone,Country,Total Amount,Currency,Payment Method,Payment Status,Order Status,Refund Status,Date\n';
    const rows = filteredOrders
      .map(
        (o) =>
          `"${o.orderNumber}","${o.customer.fullName}","${o.customer.email}","${o.customer.phone}","${o.customer.country}","${o.totalAmount}","${o.currency}","${o.paymentMethod}","${o.paymentStatus}","${o.orderStatus}","${o.refundStatus}","${o.createdAt}"`
      )
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gemuzu-orders-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCustomersCSV = () => {
    const headers = 'Customer Name,Email,Country,Role,Total Orders,Est Spent (USD)\n';
    const rows = customerList
      .map(
        (c) =>
          `"${c.name}","${c.email}","${c.country}","${c.role}","${c.ordersCount}","$${Math.round(c.totalSpentUSD)}"`
      )
      .join('\n');
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gemuzu-customers-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdTitle.trim()) return;

    addProduct({
      slug: newProdTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: newProdTitle.trim(),
      subtitle: newProdSubtitle.trim() || 'GEMUZU Precision Beauty Care',
      category: newProdCategory,
      badge: 'Boutique Release',
      availability: newProdAvailability,
      inventoryCount: Number(newProdStock) || 50,
      isActive: true,
      rating: 5.0,
      reviewCount: 0,
      image: products[0]?.image || '',
      gallery: [products[0]?.image || ''],
      prices: {
        USD: Number(newProdPriceUSD) || 49,
        GBP: Number(newProdPriceGBP) || 38,
        NGN: Number(newProdPriceNGN) || 65000,
        EUR: Math.round(Number(newProdPriceUSD) * 0.92) || 45,
        CAD: Math.round(Number(newProdPriceUSD) * 1.35) || 65,
      },
      description: newProdDesc.trim() || 'Engineered with clinical precision for delicate personal electrolysis hair refinement.',
      features: ['Compact ergonomic engineering', 'Universal compatibility', 'Dermatologically evaluated'],
      benefits: ['Fast, reliable, and convenient at-home precision', 'Minimal skin irritation'],
      specifications: {
        Category: newProdCategory,
        Material: 'Medical grade composite',
        Warranty: '12 Months International Guarantee',
      },
      instructions: ['Refer to the official user manual for setup and treatment protocol.'],
    });

    setShowNewProductForm(false);
    setNewProdTitle('');
    setNewProdSubtitle('');
    setNewProdDesc('');
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#242528] text-white flex items-center justify-center p-4">
        <div className="flex items-center gap-3 text-xs text-[#FAF9F6]">
          <RefreshCw className="w-5 h-5 text-[#C5A059] animate-spin" />
          <span>Verifying administrator authorization credentials...</span>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW: UNATUHENTICATED ADMINISTRATOR GATEWAY (NO CUSTOMER LINKS)
  // =========================================================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#1F2023] text-stone-200 flex flex-col justify-between p-4 sm:p-8 font-sans">
        
        {/* Top Header */}
        <div className="max-w-md w-full mx-auto flex items-center justify-between text-xs text-stone-400">
          <div className="flex items-center gap-2">
            <span className="font-serif text-lg tracking-[0.2em] font-normal text-white">GEMUZU</span>
            <span className="text-[9px] uppercase tracking-widest text-[#C5A059] font-medium">• Console</span>
          </div>

          <button
            onClick={() => navigateTo('/')}
            className="flex items-center gap-1.5 text-xs text-stone-400 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Storefront</span>
          </button>
        </div>

        {/* Center Login Box */}
        <div className="max-w-md w-full mx-auto my-8 bg-[#2A2B2F] rounded-3xl p-6 sm:p-8 border border-[#3E4047] shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#1F2023] border border-[#C5A059] flex items-center justify-center text-[#C5A059] mx-auto shadow-xs">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-2xl text-white font-normal">
              {authMode === 'recovery'
                ? 'Set Administrator Password'
                : authMode === 'reset'
                ? 'Reset Administrator Access'
                : 'Executive Console Sign In'}
            </h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              {authMode === 'recovery'
                ? 'Create a secure new password for your registered Supabase administrator account.'
                : authMode === 'reset'
                ? 'Submit your registered email to receive an official password reset link directly from Supabase Auth.'
                : 'Authorized personnel only. Verified administrator credentials (role: admin) are required to access management controls.'}
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span className="leading-relaxed">{authError}</span>
            </div>
          )}

          {authNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-200 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <span className="leading-relaxed">{authNotice}</span>
            </div>
          )}

          {authMode === 'recovery' ? (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-300">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#1F2023] border border-[#3E4047] text-xs text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-300">Confirm Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Re-type new password"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#1F2023] border border-[#3E4047] text-xs text-white"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 rounded-full text-xs uppercase tracking-wider font-semibold bg-[#C5A059] text-[#1F2023] hover:bg-[#E5C07B] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {authLoading ? 'Updating...' : 'Save Password & Enter Console'}
              </button>
            </form>
          ) : authMode === 'reset' ? (
            <form onSubmit={handlePasswordReset} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-300">
                  Registered Administrator Email
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="authorized@email.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#1F2023] border border-[#3E4047] text-xs text-white"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 rounded-full text-xs uppercase tracking-wider font-semibold bg-[#C5A059] text-[#1F2023] hover:bg-[#E5C07B] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {authLoading ? 'Sending...' : 'Send Password Reset Link'}
              </button>

              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className="w-full text-center text-xs text-[#E5C07B] hover:underline cursor-pointer pt-1"
              >
                Return to Administrator Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminSignIn} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-300">
                  Administrator Email
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="authorized@email.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#1F2023] border border-[#3E4047] text-xs text-white"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('reset');
                      setAuthError(null);
                      setAuthNotice(null);
                    }}
                    className="text-[10px] text-[#E5C07B] hover:underline cursor-pointer"
                  >
                    Reset password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#1F2023] border border-[#3E4047] text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 rounded-full text-xs uppercase tracking-wider font-semibold bg-[#C5A059] text-[#1F2023] hover:bg-[#E5C07B] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {authLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Verifying with Supabase...</span>
                  </>
                ) : (
                  <span>Sign In to Executive Console</span>
                )}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-[#3E4047] text-[11px] text-stone-400 space-y-1.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
              <span>Private Owner Access: Strictly restricted to the authorized email address.</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              <span>Public registration is disabled and all other emails are rejected.</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="max-w-md w-full mx-auto text-center text-[11px] text-stone-500">
          GEMUZU ELECTROLYSIS • Executive Management System
        </div>

      </div>
    );
  }

  // =========================================================================
  // VIEW: AUTHENTICATED ADMINISTRATOR INTERFACE
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#2C2D30] flex flex-col font-sans">
      
      {/* Top Luxury Admin Header */}
      <header className="sticky top-0 z-40 bg-[#242528] text-white border-b border-[#36383E] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#2C2D30] text-[#E5C07B] flex items-center justify-center font-serif font-bold text-base border border-[#C5A059]/40">
              G
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-lg tracking-wide text-white">
                  GEMUZU Executive Console
                </span>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-[#C5A059]/20 text-[#E5C07B] border border-[#C5A059]/40">
                  Role: Admin
                </span>
              </div>
              <span className="text-[11px] text-[#A2A4AE] hidden sm:block">
                Connected to Supabase ({supabaseStatus.urlPreview || 'mvkgynhfvumhvwrafavv.supabase.co'})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 text-xs">
            <div className="hidden md:flex items-center gap-2 bg-[#2E3035] px-3 py-1.5 rounded-xl border border-[#3E4047]">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-stone-300 font-mono">{adminEmail}</span>
            </div>

            <button
              onClick={async () => {
                setIsSyncingCloud(true);
                await refreshAdminDataFromSupabase();
                setIsSyncingCloud(false);
                showNotification('Synchronized orders, customers, inquiries, and settings from Supabase.');
              }}
              disabled={isSyncingCloud}
              className="px-3 py-1.5 rounded-xl bg-[#36383E] hover:bg-[#44464E] text-[#E5C07B] transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Refresh all live records from Supabase"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isSyncingCloud ? 'Syncing...' : 'Sync Cloud'}</span>
            </button>

            <button
              onClick={() => navigateTo('/customer-dashboard')}
              className="px-3.5 py-1.5 rounded-xl bg-[#36383E] hover:bg-[#44464E] text-[#E5C07B] transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Open Private Patron Dashboard View"
            >
              <Package className="w-3.5 h-3.5 text-[#C5A059]" />
              <span className="hidden sm:inline">Patron View</span>
            </button>

            <button
              onClick={() => navigateTo('/')}
              className="px-3.5 py-1.5 rounded-xl bg-[#36383E] hover:bg-[#44464E] text-stone-200 transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Return to Public Storefront"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#C5A059]" />
              <span className="hidden sm:inline">Storefront</span>
            </button>

            <button
              onClick={handleSignOut}
              className="px-3.5 py-1.5 rounded-xl bg-rose-950/60 border border-rose-800 hover:bg-rose-900 text-rose-200 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>

        </div>

        {/* Tab Navigation Bar */}
        <div className="border-t border-[#36383E] bg-[#1E1F22] overflow-x-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1.5 py-2 text-xs">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Dashboard & Sales</span>
            </button>

            <button
              onClick={() => setActiveTab('orders')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Orders ({orders.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('bank_proofs')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'bank_proofs'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Bank Proofs</span>
              {pendingBankOrders.length > 0 && (
                <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {pendingBankOrders.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('products')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'products'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Products ({products.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('shipping')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'shipping'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Shipping & Regions</span>
            </button>

            <button
              onClick={() => setActiveTab('customers')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'customers'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Customers ({customerList.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('refunds')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'refunds'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Refunds</span>
              {refundOrders.length > 0 && (
                <span className="w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {refundOrders.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('inquiries')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'inquiries'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Inquiries ({inquiries.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('wholesale')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'wholesale'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Wholesale Partners</span>
              {wholesaleCounts.pending > 0 && (
                <span className="w-4 h-4 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {wholesaleCounts.pending}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('support_chat')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'support_chat'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Concierge Chat ({chatMessages.filter((m) => m.sender === 'customer').length})</span>
            </button>

            <button
              onClick={() => setActiveTab('newsletter')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'newsletter'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Newsletter ({newsletterSubscribers.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Settings & Banking</span>
            </button>

            <button
              onClick={() => setActiveTab('waitlist')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'waitlist'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Waitlist ({waitlist.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('stages')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'stages'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-stone-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Roadmap</span>
            </button>

            <button
              onClick={() => setActiveTab('database')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'database'
                  ? 'bg-[#C5A059] text-white shadow-xs'
                  : 'text-[#E5C07B] hover:bg-white/5'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Supabase SQL</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Body Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* TAB 1: DASHBOARD & REVENUE ANALYTICS */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <AdminDashboard
              isAdminAuthenticated={true}
              adminEmail={adminEmail}
              onNavigateToInquiries={() => setActiveTab('inquiries')}
              onNavigateToCustomers={() => setActiveTab('customers')}
              onNavigateToDatabase={() => setActiveTab('database')}
            />

            <AdminAggregateDashboard
              isEmbedded={true}
              onNavigateToWaitlist={() => setActiveTab('waitlist')}
              onNavigateToInquiries={() => setActiveTab('inquiries')}
              onNavigateToOrders={() => setActiveTab('orders')}
              onNavigateToSql={() => setActiveTab('database')}
            />

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7]">
                <span className="text-[11px] uppercase tracking-wider text-[#878A94] font-semibold block">Total Orders</span>
                <div className="font-serif text-3xl text-[#2C2D30] mt-1">{orders.length}</div>
                <span className="text-[11px] text-emerald-700 font-medium mt-1 block">
                  {orders.filter((o) => o.paymentStatus === 'Paid').length} Confirmed Paid
                </span>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7]">
                <span className="text-[11px] uppercase tracking-wider text-[#878A94] font-semibold block">Pending Bank Proofs</span>
                <div className="font-serif text-3xl text-amber-700 mt-1">{pendingBankOrders.length}</div>
                <button
                  onClick={() => setActiveTab('bank_proofs')}
                  className="text-[11px] text-[#A17D38] underline font-medium mt-1 block cursor-pointer"
                >
                  Review verification slips →
                </button>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7]">
                <span className="text-[11px] uppercase tracking-wider text-[#878A94] font-semibold block">Customer Base</span>
                <div className="font-serif text-3xl text-[#2C2D30] mt-1">{customerList.length}</div>
                <span className="text-[11px] text-[#878A94] mt-1 block">{waitlist.length} on global waitlist</span>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7]">
                <span className="text-[11px] uppercase tracking-wider text-[#878A94] font-semibold block">Catalog Stock</span>
                <div className="font-serif text-3xl text-[#2C2D30] mt-1">{products.length}</div>
                <span className="text-[11px] text-emerald-700 mt-1 block">International multi-currency live</span>
              </div>
            </div>

            {/* Revenue Plaque */}
            <div className="p-6 rounded-3xl bg-white border border-[#E8E3D7] space-y-4">
              <h4 className="text-xs uppercase tracking-wider font-semibold text-[#2C2D30] flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-[#C5A059]" />
                <span>Verified Revenue Breakdown by Settlement Currency</span>
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#F0EBE1]">
                  <span className="font-medium text-[#2C2D30] block">🇳🇬 NGN (Naira)</span>
                  <span className="font-serif text-lg font-bold text-[#2C2D30]">
                    ₦{analytics.totalSalesByCurrency.NGN.toLocaleString()}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#F0EBE1]">
                  <span className="font-medium text-[#2C2D30] block">🇬🇧 GBP (£)</span>
                  <span className="font-serif text-lg font-bold text-[#2C2D30]">
                    £{analytics.totalSalesByCurrency.GBP.toLocaleString()}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#F0EBE1]">
                  <span className="font-medium text-[#2C2D30] block">🇺🇸 USD ($)</span>
                  <span className="font-serif text-lg font-bold text-[#2C2D30]">
                    ${analytics.totalSalesByCurrency.USD.toLocaleString()}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#F0EBE1]">
                  <span className="font-medium text-[#2C2D30] block">🇪🇺 EUR (€)</span>
                  <span className="font-serif text-lg font-bold text-[#2C2D30]">
                    €{analytics.totalSalesByCurrency.EUR.toLocaleString()}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#F0EBE1]">
                  <span className="font-medium text-[#2C2D30] block">🇨🇦 CAD (CA$)</span>
                  <span className="font-serif text-lg font-bold text-[#2C2D30]">
                    CA${analytics.totalSalesByCurrency.CAD.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS & FULFILLMENT */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0EBE1]">
              <div>
                <h4 className="font-serif text-xl text-[#2C2D30]">Orders & Express Fulfillment</h4>
                <p className="text-xs text-[#878A94]">
                  Manage delivery stages, assign international courier tracking codes, and issue official invoices
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={exportOrdersCSV}
                  className="px-3.5 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs font-semibold text-[#2C2D30] hover:border-[#C5A059] flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Orders CSV</span>
                </button>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="p-4 rounded-2xl bg-white border border-[#E8E3D7] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 flex-1 max-w-md">
                <Search className="w-4 h-4 text-stone-400" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search by Order #, Customer Name, or Email..."
                  className="w-full bg-transparent border-none text-xs text-[#2C2D30] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-stone-400 font-medium">Filter Status:</span>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                >
                  <option value="All">All Statuses</option>
                  <option value="Paid">Paid</option>
                  <option value="Partially Paid">Partially Paid</option>
                  <option value="Payment Under Review">Payment Under Review</option>
                  <option value="Order Placed">Order Placed</option>
                  <option value="Payment Received">Payment Received</option>
                  <option value="Awaiting Further Instalment">Awaiting Further Instalment</option>
                  <option value="Fully Paid">Fully Paid</option>
                  <option value="Processing">Processing</option>
                  <option value="Manufacturing/Procurement">Manufacturing/Procurement</option>
                  <option value="Ready for Dispatch">Ready for Dispatch</option>
                  <option value="Dispatched">Dispatched</option>
                  <option value="In Transit">In Transit</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {/* Orders Table */}
            <div className="bg-white rounded-3xl border border-[#E8E3D7] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-[#2C2D30]">
                  <thead className="bg-[#FAF9F6] border-b border-[#F0EBE1] text-[10px] uppercase font-bold text-[#878A94] tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Order #</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-4">Fulfillment Status</th>
                      <th className="py-3 px-4">Courier / Tracking</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EBE1]">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-stone-400">
                          No orders matching query.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-[#FAF9F6]/60 transition-colors">
                          <td className="py-3.5 px-4 font-serif font-medium">{ord.orderNumber}</td>
                          <td className="py-3.5 px-4">
                            <span className="font-medium block">{ord.customer.fullName}</span>
                            <span className="text-[11px] text-[#878A94]">{ord.customer.email}</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="line-clamp-1">{ord.items.map((i) => `${i.quantity}x ${i.title}`).join(', ')}</span>
                          </td>
                          <td className="py-3.5 px-4 font-serif font-bold">
                            <div>{formatPrice(ord.totalAmount, ord.currency)}</div>
                            <div className="font-sans text-[10px] font-normal text-[#878A94]">
                              {getPaymentPlanLabel(ord.paymentPlan)}
                            </div>
                            {typeof ord.totalPaid === 'number' && ord.totalPaid > 0 && (
                              <div className="font-sans text-[10px] font-medium text-emerald-700">
                                Paid: {formatCurrencySimple(ord.totalPaid, ord.currency)}
                                {typeof ord.outstandingBalance === 'number' && ord.outstandingBalance > 0
                                  ? ` · Bal: ${formatCurrencySimple(ord.outstandingBalance, ord.currency)}`
                                  : ''}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                ord.paymentStatus === 'Paid'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : ord.paymentStatus === 'Partially Paid'
                                  ? 'bg-sky-100 text-sky-800'
                                  : ord.paymentStatus === 'Payment Under Review'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-stone-100 text-stone-700'
                              }`}
                            >
                              {ord.paymentStatus}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              value={ord.orderStatus}
                              onChange={(e) => updateOrderStatus(ord.orderNumber, e.target.value as OrderDeliveryStatus)}
                              className="px-2 py-1 rounded-lg bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                            >
                              <option value="Order Placed">Order Placed</option>
                              <option value="Payment Received">Payment Received</option>
                              <option value="Awaiting Further Instalment">Awaiting Further Instalment</option>
                              <option value="Fully Paid">Fully Paid</option>
                              <option value="Payment Verified">Payment Verified (Legacy)</option>
                              <option value="Processing">Processing</option>
                              <option value="Manufacturing/Procurement">Manufacturing/Procurement</option>
                              <option value="Ready for Dispatch">Ready for Dispatch</option>
                              <option value="Dispatched">Dispatched</option>
                              <option value="In Transit">In Transit</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px]">
                            {ord.trackingNumber || 'Pending'}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => {
                                setSelectedOrderForInspect(ord);
                                setOrderCourierInput(ord.courierName || 'Order-Based International Fulfilment');
                                setOrderTrackingInput(ord.trackingNumber || '');
                                setOrderStatusDraft(ord.orderStatus);
                                setOrderNotifyNote('');
                                setAdminActionFeedback(null);
                              }}
                              className="text-[#A17D38] hover:underline font-semibold cursor-pointer"
                            >
                              Inspect / Manage →
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Order Inspection, Instalment Ledger, Receipts & Status Email Modal */}
            {selectedOrderForInspect && (
              <div className="p-6 rounded-3xl bg-white border border-[#C5A059] shadow-lg space-y-5">
                <div className="flex items-center justify-between pb-2 border-b border-[#F0EBE1]">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#878A94]">
                      Order Management, Instalments &amp; Notifications
                    </span>
                    <h5 className="font-serif text-lg text-[#2C2D30]">
                      {selectedOrderForInspect.orderNumber} — {selectedOrderForInspect.customer.fullName}
                    </h5>
                    <p className="text-[11px] text-[#878A94]">{selectedOrderForInspect.customer.email}</p>
                  </div>
                  <button
                    onClick={() => setSelectedOrderForInspect(null)}
                    className="text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Live Instalment Summary, Schedule & Electronic Receipts */}
                <OrderPaymentPanel
                  order={selectedOrderForInspect}
                  mode="admin"
                  refreshKey={paymentRefreshKey}
                />

                {adminActionFeedback && (
                  <div className="p-3 rounded-xl bg-[#FAF8F3] border border-[#E5C07B] text-xs text-[#2C2D30]">
                    {adminActionFeedback}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-bold text-[10px] uppercase text-[#2C2D30]">Fulfilment Status</label>
                    <select
                      value={orderStatusDraft}
                      onChange={(e) => setOrderStatusDraft(e.target.value as OrderDeliveryStatus)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD]"
                    >
                      <option value="Order Placed">Order Placed</option>
                      <option value="Payment Received">Payment Received</option>
                      <option value="Awaiting Further Instalment">Awaiting Further Instalment</option>
                      <option value="Fully Paid">Fully Paid</option>
                      <option value="Processing">Processing</option>
                      <option value="Manufacturing/Procurement">Manufacturing/Procurement</option>
                      <option value="Ready for Dispatch">Ready for Dispatch</option>
                      <option value="Dispatched">Dispatched</option>
                      <option value="In Transit">In Transit</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-[10px] uppercase text-[#2C2D30]">Courier Partner</label>
                    <input
                      type="text"
                      value={orderCourierInput}
                      onChange={(e) => setOrderCourierInput(e.target.value)}
                      placeholder="e.g. DHL Express or GIG Logistics"
                      className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-[10px] uppercase text-[#2C2D30]">Tracking Code</label>
                    <input
                      type="text"
                      value={orderTrackingInput}
                      onChange={(e) => setOrderTrackingInput(e.target.value)}
                      placeholder="e.g. GMZ-TRK-98124X"
                      className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD]"
                    />
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <label className="font-bold text-[10px] uppercase text-[#2C2D30]">
                    Optional Customer Note (included in status update email)
                  </label>
                  <input
                    type="text"
                    value={orderNotifyNote}
                    onChange={(e) => setOrderNotifyNote(e.target.value)}
                    placeholder="e.g. Your device assembly has progressed as scheduled (30–60 days timeframe)."
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    disabled={sendingReminder || selectedOrderForInspect.paymentStatus === 'Paid'}
                    onClick={async () => {
                      setSendingReminder(true);
                      setAdminActionFeedback(null);
                      try {
                        const token = await getSupabaseAccessToken();
                        const res = await fetch('/api/admin/reminders/send', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            Authorization: token ? `Bearer ${token}` : '',
                          },
                          body: JSON.stringify({ orderNumber: selectedOrderForInspect.orderNumber }),
                        });
                        const data = await res.json();
                        if (data.success) {
                          setAdminActionFeedback('Instalment reminder email sent successfully.');
                        } else {
                          setAdminActionFeedback(
                            data.emailResult?.error || data.message || 'Reminder email was not sent.'
                          );
                        }
                      } catch {
                        setAdminActionFeedback('Network error sending reminder email.');
                      } finally {
                        setSendingReminder(false);
                      }
                    }}
                    className="px-4 py-2 rounded-full border border-[#C5A059] text-[#A17D38] hover:bg-[#FAF8F3] text-xs font-semibold cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{sendingReminder ? 'Sending...' : 'Send Instalment Reminder'}</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setSelectedOrderForInspect(null)}
                      className="px-4 py-2 rounded-full border border-stone-300 text-stone-600 text-xs cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      disabled={sendingOrderUpdate}
                      onClick={async () => {
                        setSendingOrderUpdate(true);
                        setAdminActionFeedback(null);
                        updateOrderStatus(
                          selectedOrderForInspect.orderNumber,
                          orderStatusDraft,
                          orderCourierInput,
                          orderTrackingInput
                        );
                        try {
                          const token = await getSupabaseAccessToken();
                          const res = await fetch('/api/admin/orders/status-notify', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: token ? `Bearer ${token}` : '',
                            },
                            body: JSON.stringify({
                              orderNumber: selectedOrderForInspect.orderNumber,
                              orderStatus: orderStatusDraft,
                              trackingNumber: orderTrackingInput,
                              note: orderNotifyNote,
                              sendEmail: true,
                            }),
                          });
                          const data = await res.json();
                          if (data.emailResult?.sent) {
                            setAdminActionFeedback(`Order updated & status email sent to ${selectedOrderForInspect.customer.email}.`);
                          } else {
                            setAdminActionFeedback(
                              `Order updated. Email notification: ${data.emailResult?.error || 'Not configured (set RESEND_API_KEY).'}`
                            );
                          }
                        } catch {
                          setAdminActionFeedback('Order updated locally; email notification request failed.');
                        } finally {
                          setSendingOrderUpdate(false);
                        }
                      }}
                      className="px-6 py-2 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {sendingOrderUpdate ? 'Saving & Sending...' : 'Save Status & Send Update Email'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: BANK PROOF VERIFICATION */}
        {activeTab === 'bank_proofs' && (
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#F0EBE1]">
              <h4 className="font-serif text-xl text-[#2C2D30]">Bank Transfer Proof Verification</h4>
              <p className="text-xs text-[#878A94]">
                Audit customer payment slips for Naira bank transfers and UK Faster Payments before clearing orders for dispatch
              </p>
            </div>

            {pendingBankOrders.length === 0 ? (
              <div className="py-12 text-center text-stone-400 space-y-2 bg-white rounded-3xl border border-[#E8E3D7]">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-600" />
                <p className="font-medium text-[#2C2D30]">All Bank Transfers Verified</p>
                <p className="text-xs text-[#878A94]">No orders are currently waiting for payment slip clearance.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingBankOrders.map((ord) => (
                  <div key={ord.id} className="p-5 rounded-3xl bg-white border border-[#E8E3D7] space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-[#F0EBE1]">
                      <div>
                        <span className="font-serif font-bold text-base text-[#2C2D30]">{ord.orderNumber}</span>
                        <span className="text-[10px] text-[#878A94] block">Ref: {ord.paymentReference}</span>
                      </div>
                      <span className="font-serif text-lg font-bold text-[#2C2D30]">
                        {formatPrice(ord.totalAmount, ord.currency)}
                      </span>
                    </div>

                    <div className="text-xs text-[#595B64] space-y-1">
                      <p><strong>Customer:</strong> {ord.customer.fullName} ({ord.customer.email})</p>
                      <p><strong>Phone:</strong> {ord.customer.phone || 'N/A'}</p>
                      <p><strong>Uploaded:</strong> {ord.proofUploadedAt || ord.createdAt}</p>
                    </div>

                    {ord.proofOfPaymentUrl ? (
                      <div className="space-y-2">
                        <div className="rounded-2xl overflow-hidden border border-[#E8E3D7] bg-[#FAF9F6] max-h-56 flex items-center justify-center">
                          <img
                            src={ord.proofOfPaymentUrl}
                            alt={`Payment slip for ${ord.orderNumber}`}
                            className="w-full max-h-56 object-contain cursor-pointer"
                            onClick={() => setPreviewProofUrl(ord.proofOfPaymentUrl || null)}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewProofUrl(ord.proofOfPaymentUrl || null)}
                          className="text-[11px] font-semibold text-[#A17D38] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect Full-Size Receipt</span>
                        </button>
                      </div>
                    ) : (
                      <div className="p-3 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] text-[11px] text-[#878A94]">
                        No receipt image attached yet. Patron may submit proof via Customer Dashboard or email.
                      </div>
                    )}

                    <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                      {ord.bankVerificationNotes || 'Awaiting administrator verification.'}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#F0EBE1]">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <label className="text-[10px] uppercase font-bold text-[#878A94]">
                          Verified Amount ({ord.currency})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={
                            bankVerifyAmountMap[ord.orderNumber] ??
                            String(ord.nextPaymentAmount ?? ord.outstandingBalance ?? ord.totalAmount)
                          }
                          onChange={(e) =>
                            setBankVerifyAmountMap((prev) => ({
                              ...prev,
                              [ord.orderNumber]: e.target.value,
                            }))
                          }
                          className="w-36 px-2.5 py-1.5 rounded-lg bg-[#FAF9F6] border border-[#DCD7CD] text-right font-semibold"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => verifyBankTransferPayment(ord.orderNumber, false, 'Payment slip rejected by administrator.')}
                          className="px-4 py-2 rounded-full border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                        >
                          Reject Proof
                        </button>
                        <button
                          disabled={verifyingBankOrder === ord.orderNumber}
                          onClick={async () => {
                            setVerifyingBankOrder(ord.orderNumber);
                            const rawAmt = Number(
                              bankVerifyAmountMap[ord.orderNumber] ??
                                ord.nextPaymentAmount ??
                                ord.outstandingBalance ??
                                ord.totalAmount
                            );
                            try {
                              const token = await getSupabaseAccessToken();
                              const res = await fetch('/api/admin/orders/verify-payment', {
                                method: 'POST',
                                headers: {
                                  'Content-Type': 'application/json',
                                  Authorization: token ? `Bearer ${token}` : '',
                                },
                                body: JSON.stringify({
                                  orderNumber: ord.orderNumber,
                                  amount: rawAmt,
                                  currency: ord.currency,
                                  paymentMethod: ord.paymentMethodTitle || 'Direct Bank Transfer',
                                  reference: ord.paymentReference,
                                }),
                              });
                              const data = await res.json();
                              if (res.ok && data.success) {
                                verifyBankTransferPayment(
                                  ord.orderNumber,
                                  true,
                                  `Verified via server (${data.receiptNumber || 'receipt recorded'}).`,
                                  {
                                    paymentStatus: data.paymentStatus,
                                    orderStatus: data.orderStatus,
                                    totalPaid: data.totalPaid,
                                    outstandingBalance: data.remainingBalance,
                                    completedInstalments: data.completedInstalments,
                                    totalInstalments: data.totalInstalments,
                                    nextPaymentAmount: data.nextPaymentAmount,
                                    nextPaymentDueDate: data.nextPaymentDueDate,
                                  }
                                );
                                setPaymentRefreshKey((k) => k + 1);
                              } else {
                                showNotification(data.message || 'Could not verify payment on server.');
                              }
                            } catch {
                              showNotification('Network error verifying payment.');
                            } finally {
                              setVerifyingBankOrder(null);
                            }
                          }}
                          className="px-5 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                        >
                          {verifyingBankOrder === ord.orderNumber ? 'Verifying...' : 'Confirm Verified Payment'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {previewProofUrl && (
              <div
                onClick={() => setPreviewProofUrl(null)}
                className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
              >
                <div className="max-w-2xl w-full bg-white rounded-3xl p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-base text-[#2C2D30]">Uploaded Payment Receipt</span>
                    <button
                      onClick={() => setPreviewProofUrl(null)}
                      className="p-1.5 rounded-full bg-[#FAF9F6] hover:bg-stone-200 text-stone-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <img src={previewProofUrl} alt="Full payment receipt" className="w-full max-h-[75vh] object-contain rounded-2xl" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PRODUCTS & STOCK */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0EBE1]">
              <div>
                <h4 className="font-serif text-xl text-[#2C2D30]">Product Catalogue & Multi-Currency Pricing</h4>
                <p className="text-xs text-[#878A94]">
                  Manage the GEMUZU Personal Electrolysis Device, prices in NGN/USD/GBP/EUR/CAD, and launch availability
                </p>
              </div>

              <button
                onClick={() => setShowNewProductForm(!showNewProductForm)}
                className="px-4 py-2 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add New Product</span>
              </button>
            </div>

            {showNewProductForm && (
              <form onSubmit={handleCreateProduct} className="p-6 rounded-3xl bg-white border border-[#C5A059] space-y-4">
                <h5 className="font-serif text-base text-[#2C2D30]">Add New Product to Catalogue</h5>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-bold text-[10px] uppercase">Title *</label>
                    <input
                      type="text"
                      required
                      value={newProdTitle}
                      onChange={(e) => setNewProdTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-[10px] uppercase">Price (USD) *</label>
                    <input
                      type="number"
                      required
                      value={newProdPriceUSD}
                      onChange={(e) => setNewProdPriceUSD(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-[10px] uppercase">Price (NGN) *</label>
                    <input
                      type="number"
                      required
                      value={newProdPriceNGN}
                      onChange={(e) => setNewProdPriceNGN(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD]"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowNewProductForm(false)}
                    className="px-4 py-2 rounded-full border border-stone-300 text-stone-600 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] text-xs font-semibold cursor-pointer"
                  >
                    Publish to Store
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p) => (
                <div key={p.id} className="p-5 rounded-3xl bg-white border border-[#E8E3D7] flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between pb-2 border-b border-[#F0EBE1]">
                      <span className="font-serif font-semibold text-base text-[#2C2D30]">{p.title}</span>
                      <span className="text-[10px] uppercase font-bold text-[#A17D38] bg-[#FAF9F6] px-2 py-0.5 rounded-full border border-[#E8E3D7]">
                        {p.category}
                      </span>
                    </div>
                    <p className="text-xs text-[#595B64] mt-2 line-clamp-2">{p.description}</p>
                  </div>

                  <div className="pt-2 border-t border-[#F0EBE1] flex items-center justify-between text-xs">
                    <div className="space-y-0.5">
                      <span className="font-serif font-bold text-base block text-[#2C2D30]">
                        ${p.prices.USD} • ₦{p.prices.NGN?.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-[#878A94]">Inventory: {p.inventoryCount} units</span>
                    </div>

                    <button
                      onClick={() => deleteProduct(p.id)}
                      className="p-2 text-stone-400 hover:text-rose-600 transition-colors"
                      title="Remove product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4B: WORLDWIDE SHIPPING & REGIONAL COURIER CONFIGURATION */}
        {activeTab === 'shipping' && (
          <div className="space-y-4">
            <ShippingConfiguration />
          </div>
        )}

        {/* TAB 5: CUSTOMER ACCOUNTS */}
        {activeTab === 'customers' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0EBE1]">
              <div>
                <h4 className="font-serif text-xl text-[#2C2D30]">Patron Accounts & Customers</h4>
                <p className="text-xs text-[#878A94]">
                  Registered patrons (role: user) with order records, settlement amounts, and geographic locations
                </p>
              </div>

              <button
                onClick={exportCustomersCSV}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs font-semibold text-[#2C2D30] hover:border-[#C5A059] flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Customers CSV</span>
              </button>
            </div>

            <div className="bg-white rounded-3xl border border-[#E8E3D7] overflow-hidden">
              <table className="w-full text-left text-xs text-[#2C2D30]">
                <thead className="bg-[#FAF9F6] border-b border-[#F0EBE1] text-[10px] uppercase font-bold text-[#878A94] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Customer Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Country</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Orders</th>
                    <th className="py-3 px-4 text-right">Estimated Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EBE1]">
                  {customerList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-stone-400">
                        No registered customers or orders recorded yet.
                      </td>
                    </tr>
                  ) : (
                    customerList.map((c, idx) => (
                      <tr key={idx} className="hover:bg-[#FAF9F6]/60 transition-colors">
                        <td className="py-3.5 px-4 font-medium">{c.name}</td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-[#595B64]">{c.email}</td>
                        <td className="py-3.5 px-4">{c.country}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-100 text-stone-700">
                            {c.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">{c.ordersCount} order(s)</td>
                        <td className="py-3.5 px-4 text-right font-serif font-bold">
                          ${Math.round(c.totalSpentUSD).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: REFUND MANAGEMENT */}
        {activeTab === 'refunds' && (
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#F0EBE1]">
              <h4 className="font-serif text-xl text-[#2C2D30]">Refund Requests & Financial Settlement</h4>
              <p className="text-xs text-[#878A94]">
                Approve or complete refund and cancellation requests with verified banking receipts
              </p>
            </div>

            {refundOrders.length === 0 ? (
              <div className="py-12 text-center text-stone-400 space-y-2 bg-white rounded-3xl border border-[#E8E3D7]">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-600" />
                <p className="font-medium text-[#2C2D30]">Zero Active Refund Claims</p>
                <p className="text-xs text-[#878A94]">No patrons are currently requesting cancellation or returns.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {refundOrders.map((ord) => (
                  <div key={ord.id} className="p-5 rounded-3xl bg-white border border-[#E8E3D7] space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#F0EBE1]">
                      <div>
                        <span className="font-serif font-bold text-base text-[#2C2D30]">{ord.orderNumber}</span>
                        <span className="text-[10px] text-[#878A94] block">Patron: {ord.customer.fullName} ({ord.customer.email})</span>
                      </div>
                      <span className="font-serif text-lg font-bold text-[#2C2D30]">
                        {formatPrice(ord.totalAmount, ord.currency)}
                      </span>
                    </div>

                    <div className="text-xs text-[#595B64] space-y-1">
                      <p><strong>Reason:</strong> {ord.refundReason}</p>
                      <p><strong>Notes:</strong> {ord.refundNotes || 'Standard guarantee claim'}</p>
                      <p><strong>Status:</strong> {ord.refundStatus}</p>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        onClick={() => processAdminRefund(ord.orderNumber, 'Rejected', 'Refund claim rejected after audit.')}
                        className="px-4 py-2 rounded-full border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                      >
                        Reject Claim
                      </button>
                      <button
                        onClick={() => processAdminRefund(ord.orderNumber, 'Completed', 'Settled via banking reversal receipt.')}
                        className="px-5 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Mark Refund as Completed
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 7: INQUIRIES & CHATS */}
        {activeTab === 'inquiries' && (
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#F0EBE1]">
              <h4 className="font-serif text-xl text-[#2C2D30]">Customer Inquiries & Concierge Desk</h4>
              <p className="text-xs text-[#878A94]">
                Customer contact messages, clinic distribution queries, and live concierge support transcripts
              </p>
            </div>

            <div className="space-y-3">
              {inquiries.map((inq) => (
                <div key={inq.id} className="p-5 rounded-3xl bg-white border border-[#E8E3D7] space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#F0EBE1]">
                    <div>
                      <span className="font-serif font-bold text-base text-[#2C2D30]">{inq.subject}</span>
                      <span className="text-[10px] text-[#878A94] block">From: {inq.fullName} ({inq.email}) • {inq.country}</span>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                        inq.status === 'Responded'
                          ? 'bg-emerald-100 text-emerald-800'
                          : inq.status === 'In Review'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {inq.status}
                    </span>
                  </div>

                  <p className="text-xs text-[#595B64] leading-relaxed bg-[#FAF9F6] p-3.5 rounded-2xl border border-[#F0EBE1]">
                    {inq.message}
                  </p>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      onClick={() => updateInquiryStatus(inq.id, 'Responded', 'Administrator responded via direct email.')}
                      className="px-4 py-1.5 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] text-xs font-semibold cursor-pointer"
                    >
                      Mark as Responded
                    </button>
                    <button
                      onClick={() => deleteInquiry(inq.id)}
                      className="p-1.5 text-stone-400 hover:text-rose-600 transition-colors"
                      title="Delete inquiry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 8: WAITLIST */}
        {activeTab === 'waitlist' && (
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#F0EBE1] flex items-center justify-between">
              <div>
                <h4 className="font-serif text-xl text-[#2C2D30]">Waitlist Registrations ({waitlist.length})</h4>
                <p className="text-xs text-[#878A94]">Pre-launch interest records and hardware queue reservations</p>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-[#E8E3D7] overflow-hidden">
              <table className="w-full text-left text-xs text-[#2C2D30]">
                <thead className="bg-[#FAF9F6] border-b border-[#F0EBE1] text-[10px] uppercase font-bold text-[#878A94] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Queue #</th>
                    <th className="py-3 px-4">Full Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Country</th>
                    <th className="py-3 px-4">Reason for Interest</th>
                    <th className="py-3 px-4">Registered Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EBE1]">
                  {paginatedWaitlist.map((w) => (
                    <tr key={w.id} className="hover:bg-[#FAF9F6]/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#A17D38]">#{w.queueNumber}</td>
                      <td className="py-3.5 px-4 font-medium">{w.fullName}</td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-[#595B64]">{w.email}</td>
                      <td className="py-3.5 px-4">{w.country}</td>
                      <td className="py-3.5 px-4 line-clamp-1">{w.interestReason || 'General interest'}</td>
                      <td className="py-3.5 px-4 text-[#878A94]">{w.createdAt.split('T')[0]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 9: STAGES */}
        {activeTab === 'stages' && (
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#F0EBE1]">
              <h4 className="font-serif text-xl text-[#2C2D30]">Hardware Development Stages</h4>
              <p className="text-xs text-[#878A94]">
                Manage roadmap milestones and laboratory engineering updates displayed on the public store
              </p>
            </div>

            <div className="space-y-3">
              {stages.map((stg) => (
                <div key={stg.id} className="p-5 rounded-3xl bg-white border border-[#E8E3D7] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-serif font-bold text-base text-[#2C2D30]">{stg.title}</span>
                      <p className="text-xs text-[#878A94]">{stg.headline}</p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                        stg.status === 'Completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : stg.status === 'Active'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      {stg.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#595B64] leading-relaxed">{stg.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 10: SUPABASE SQL & RLS SCHEMA */}
        {activeTab === 'database' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0EBE1]">
              <div>
                <h4 className="font-serif text-xl text-[#2C2D30]">Supabase SQL Schema & Row Level Security</h4>
                <p className="text-xs text-[#878A94]">
                  Safe, idempotent database script provisioning the profiles table, role-based access control, and customer isolation policies
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleTestConnection}
                  disabled={testingConnection}
                  className="px-3.5 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs font-semibold text-[#2C2D30] hover:border-[#C5A059] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testingConnection ? 'animate-spin' : ''}`} />
                  <span>Test Connection</span>
                </button>

                <button
                  onClick={copySqlScript}
                  className="px-5 py-2 rounded-xl bg-[#2C2D30] text-white hover:bg-[#C5A059] text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                >
                  {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSql ? 'Copied SQL!' : 'Copy SQL Script'}</span>
                </button>
              </div>
            </div>

            {testResult && (
              <div
                className={`p-4 rounded-2xl border text-xs flex items-start gap-3 ${
                  testResult.connected
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {testResult.connected ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                )}
                <div>
                  <strong>{testResult.connected ? 'Connection Verified' : 'Connection Notice'}:</strong>
                  <p className="mt-0.5">{testResult.message}</p>
                </div>
              </div>
            )}

            {/* Step-by-step Instructions Card */}
            <div className="p-5 rounded-3xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-2 text-xs">
              <strong className="text-[#2C2D30] block font-serif text-sm">
                How to Execute in Supabase SQL Editor:
              </strong>
              <ol className="list-decimal list-inside space-y-1 text-[#595B64] leading-relaxed">
                <li>Log in to your Supabase project dashboard (<code className="font-mono text-[#A17D38]">mvkgynhfvumhvwrafavv</code>).</li>
                <li>Navigate to the <strong>SQL Editor</strong> tab on the left sidebar.</li>
                <li>Click <strong>+ New Query</strong>.</li>
                <li>Click the <strong>Copy SQL Script</strong> button above, paste it into the editor, and click <strong>Run</strong>.</li>
                <li>The script safely creates the <code className="font-mono">profiles</code> table, binds RLS policies, and grants <code className="font-mono">role = 'admin'</code> to your executive email.</li>
              </ol>
            </div>

            {/* Code Block */}
            <div className="relative rounded-3xl overflow-hidden border border-[#2C2D30] shadow-sm">
              <div className="bg-[#242528] px-4 py-2.5 flex items-center justify-between text-xs text-stone-300 border-b border-[#36383E]">
                <span className="font-mono text-[11px]">schema.sql (Safe & Idempotent)</span>
                <button
                  onClick={copySqlScript}
                  className="text-[#E5C07B] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </button>
              </div>
              <pre className="p-4 bg-[#1E1F22] text-[#FAF9F6] font-mono text-[11px] overflow-x-auto max-h-[450px] leading-relaxed">
                {GEMUZU_SUPABASE_SQL}
              </pre>
            </div>
          </div>
        )}

        {/* TAB 11: LIVE CONCIERGE CHAT REPLIES */}
        {activeTab === 'support_chat' && (
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#F0EBE1]">
              <h4 className="font-serif text-xl text-[#2C2D30]">Live Patron Concierge Chat</h4>
              <p className="text-xs text-[#878A94]">
                Review live storefront and patron dashboard chat messages synced with Supabase and reply directly
              </p>
            </div>

            <div className="bg-white rounded-3xl border border-[#E8E3D7] p-5 space-y-4">
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {chatMessages.length === 0 ? (
                  <p className="text-xs text-[#878A94] text-center py-8">No concierge messages recorded yet.</p>
                ) : (
                  chatMessages.map((msg) => {
                    const isSupport = msg.sender === 'support' || msg.sender === 'system';
                    return (
                      <div
                        key={msg.id}
                        className={`p-3.5 rounded-2xl text-xs border ${
                          isSupport
                            ? 'bg-[#FAF9F6] border-[#E5C07B]/40 ml-6'
                            : 'bg-white border-[#E8E3D7] mr-6'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-[#2C2D30]">
                            {msg.senderName}{' '}
                            {msg.senderEmail && (
                              <span className="font-mono font-normal text-[#878A94]">({msg.senderEmail})</span>
                            )}
                          </span>
                          <span className="text-[10px] text-[#878A94]">
                            {msg.orderNumberRef ? `Order ${msg.orderNumberRef} • ` : ''}
                            {msg.timestamp.replace('T', ' ').slice(0, 16)}
                          </span>
                        </div>
                        <p className="text-[#595B64] leading-relaxed">{msg.message}</p>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!adminChatReply.trim()) return;
                  sendChatMessage(adminChatReply.trim(), 'support');
                  setAdminChatReply('');
                }}
                className="pt-3 border-t border-[#F0EBE1] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={adminChatReply}
                  onChange={(e) => setAdminChatReply(e.target.value)}
                  placeholder="Write an official GEMUZU Concierge response..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30]"
                />
                <button
                  type="submit"
                  disabled={!adminChatReply.trim()}
                  className="px-5 py-2.5 rounded-xl bg-[#2C2D30] hover:bg-[#C5A059] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Reply</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 12: NEWSLETTER SUBSCRIBERS */}
        {activeTab === 'newsletter' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0EBE1]">
              <div>
                <h4 className="font-serif text-xl text-[#2C2D30]">Newsletter Subscribers ({newsletterSubscribers.length})</h4>
                <p className="text-xs text-[#878A94]">
                  Patrons subscribed via Footer and Boutique Newsletter signup forms
                </p>
              </div>

              <button
                onClick={() => {
                  const headers = 'Email,Country,Status,Source,Subscribed At\n';
                  const rows = newsletterSubscribers
                    .map((n) => `"${n.email}","${n.country || 'International'}","${n.status}","${n.source}","${n.createdAt}"`)
                    .join('\n');
                  const blob = new Blob([headers + rows], { type: 'text/csv' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `gemuzu-newsletter-${new Date().toISOString().split('T')[0]}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs font-semibold text-[#2C2D30] hover:border-[#C5A059] flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Subscribers CSV</span>
              </button>
            </div>

            <div className="bg-white rounded-3xl border border-[#E8E3D7] overflow-hidden">
              <table className="w-full text-left text-xs text-[#2C2D30]">
                <thead className="bg-[#FAF9F6] border-b border-[#F0EBE1] text-[10px] uppercase font-bold text-[#878A94] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Country / Region</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EBE1]">
                  {newsletterSubscribers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-stone-400">
                        No newsletter subscribers recorded yet.
                      </td>
                    </tr>
                  ) : (
                    newsletterSubscribers.map((sub) => (
                      <tr key={sub.id} className="hover:bg-[#FAF9F6]/60">
                        <td className="py-3.5 px-4 font-mono text-[11px]">{sub.email}</td>
                        <td className="py-3.5 px-4">{sub.country || 'International'}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                            {sub.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[#878A94]">{sub.source}</td>
                        <td className="py-3.5 px-4 text-[#878A94]">{sub.createdAt.split('T')[0]}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 13: STORE SETTINGS, BANKING ACCOUNTS & LIVE INTEGRATIONS */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="pb-3 border-b border-[#F0EBE1]">
              <h4 className="font-serif text-xl text-[#2C2D30]">Store Settings, Banking Coordinates & Live Integrations</h4>
              <p className="text-xs text-[#878A94]">
                Configure official WhatsApp & support channels, Nigeria & International settlement bank accounts, and monitor live FX & gateway health
              </p>
            </div>

            {/* Live FX & Gateway Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-5 rounded-3xl bg-white border border-[#E8E3D7] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold uppercase tracking-wider text-[11px] text-[#2C2D30] flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-[#C5A059]" />
                    <span>Live Exchange Rates (/api/rates)</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                    {exchangeRates ? 'Active' : 'Loading'}
                  </span>
                </div>
                {exchangeRates ? (
                  <div className="space-y-1 text-[#595B64]">
                    <p>
                      Source: <span className="font-medium text-[#2C2D30]">{exchangeRates.source}</span>
                    </p>
                    <p className="font-mono text-[11px]">
                      1 USD = £{exchangeRates.rates.GBP.toFixed(3)} • €{exchangeRates.rates.EUR.toFixed(3)} • CA${exchangeRates.rates.CAD.toFixed(3)} • ₦{Math.round(exchangeRates.rates.NGN).toLocaleString()}
                    </p>
                  </div>
                ) : (
                  <p className="text-[#878A94]">Fetching exchange rate feed...</p>
                )}
              </div>

              <div className="p-5 rounded-3xl bg-white border border-[#E8E3D7] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold uppercase tracking-wider text-[11px] text-[#2C2D30] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#C5A059]" />
                    <span>Payment Gateway Environment Readiness</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#E8E3D7] flex items-center justify-between">
                    <span className="font-medium">Paystack</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        paymentGatewayStatus?.paystackEnabled
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {paymentGatewayStatus?.paystackEnabled ? 'Live Key Set' : 'Key Required'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF9F6] border border-[#E8E3D7] flex items-center justify-between">
                    <span className="font-medium">Stripe</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        paymentGatewayStatus?.stripeEnabled
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {paymentGatewayStatus?.stripeEnabled ? 'Live Key Set' : 'Key Required'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Transactional Email Service Status & Live Test */}
            <div className="p-5 rounded-3xl bg-white border border-[#E8E3D7] space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold uppercase tracking-wider text-[11px] text-[#2C2D30] flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-[#C5A059]" />
                  <span>Transactional Email Service (Resend)</span>
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    emailConfigStatus?.configured
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {emailConfigStatus?.configured ? 'Configured' : 'RESEND_API_KEY Required'}
                </span>
              </div>
              <p className="text-[11px] text-[#595B64]">
                Official reply-to address: <strong>gemuzupersonalelectrolysis@gmail.com</strong>.
                {emailConfigStatus?.configured
                  ? ` Active sender: ${emailConfigStatus.fromAddress}`
                  : ' Add RESEND_API_KEY (and optional verified EMAIL_FROM) in server Secrets to enable automatic payment, instalment, receipt, reminder, and order status emails.'}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="email"
                  value={testEmailAddress}
                  onChange={(e) => setTestEmailAddress(e.target.value)}
                  placeholder="Recipient email for live test"
                  className="flex-1 min-w-[220px] px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                />
                <button
                  type="button"
                  disabled={sendingTestEmail}
                  onClick={async () => {
                    setSendingTestEmail(true);
                    setTestEmailResult(null);
                    try {
                      const token = await getSupabaseAccessToken();
                      const res = await fetch('/api/admin/email/test', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: token ? `Bearer ${token}` : '',
                        },
                        body: JSON.stringify({ to: testEmailAddress }),
                      });
                      const data = await res.json();
                      if (res.ok && data.success) {
                        setTestEmailResult({
                          ok: true,
                          message: `Test email sent to ${testEmailAddress} (ID: ${data.emailResult?.providerMessageId || 'ok'}).`,
                        });
                      } else {
                        setTestEmailResult({
                          ok: false,
                          message: data.emailResult?.error || data.message || 'Email test failed.',
                        });
                      }
                    } catch {
                      setTestEmailResult({ ok: false, message: 'Network error testing email service.' });
                    } finally {
                      setSendingTestEmail(false);
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-[#2C2D30] hover:bg-[#C5A059] text-white font-semibold text-xs cursor-pointer disabled:opacity-60"
                >
                  {sendingTestEmail ? 'Sending...' : 'Send Test Email'}
                </button>
              </div>
              {testEmailResult && (
                <p
                  className={`text-[11px] px-3 py-2 rounded-xl border ${
                    testEmailResult.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  {testEmailResult.message}
                </p>
              )}
            </div>

            {/* Editable Store & Bank Transfer Form */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingSettings(true);
                const res = await updateStoreSettings(settingsForm);
                setSavingSettings(false);
                if (res.success) {
                  showNotification('Store settings and banking coordinates saved to Supabase.');
                } else {
                  showNotification(res.error || 'Saved locally; check Supabase SQL setup.');
                }
              }}
              className="space-y-6 bg-white rounded-3xl border border-[#E8E3D7] p-6 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-[#F0EBE1]">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                    Official WhatsApp Business Number (Digits w/ Country Code)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.whatsappPhone}
                    onChange={(e) => setSettingsForm({ ...settingsForm, whatsappPhone: e.target.value })}
                    placeholder="e.g. 2348031234567 (leave blank to hide WhatsApp pill)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-[#2C2D30]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                    Official Patron Support Email
                  </label>
                  <input
                    type="email"
                    required
                    value={settingsForm.supportEmail}
                    onChange={(e) => setSettingsForm({ ...settingsForm, supportEmail: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-[#2C2D30]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Nigeria Bank Coordinates */}
                <div className="space-y-3 p-4 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7]">
                  <h5 className="font-serif text-base text-[#2C2D30]">🇳🇬 Nigeria Bank Transfer Account (NGN)</h5>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={settingsForm.nigeriaBank.bankName}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          nigeriaBank: { ...settingsForm.nigeriaBank, bankName: e.target.value },
                        })
                      }
                      placeholder="Bank Name"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD]"
                    />
                    <input
                      type="text"
                      value={settingsForm.nigeriaBank.accountName}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          nigeriaBank: { ...settingsForm.nigeriaBank, accountName: e.target.value },
                        })
                      }
                      placeholder="Account Name"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={settingsForm.nigeriaBank.accountNumber}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            nigeriaBank: { ...settingsForm.nigeriaBank, accountNumber: e.target.value },
                          })
                        }
                        placeholder="Account Number"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD]"
                      />
                      <input
                        type="text"
                        value={settingsForm.nigeriaBank.sortCode}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            nigeriaBank: { ...settingsForm.nigeriaBank, sortCode: e.target.value },
                          })
                        }
                        placeholder="Bank / Sort Code"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD]"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={settingsForm.nigeriaBank.instructions}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          nigeriaBank: { ...settingsForm.nigeriaBank, instructions: e.target.value },
                        })
                      }
                      placeholder="Transfer Instructions"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD]"
                    />
                  </div>
                </div>

                {/* International Bank Coordinates */}
                <div className="space-y-3 p-4 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7]">
                  <h5 className="font-serif text-base text-[#2C2D30]">🌐 UK & International Bank Account</h5>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={settingsForm.internationalBank.bankName}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          internationalBank: { ...settingsForm.internationalBank, bankName: e.target.value },
                        })
                      }
                      placeholder="Bank Name"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD]"
                    />
                    <input
                      type="text"
                      value={settingsForm.internationalBank.accountName}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          internationalBank: { ...settingsForm.internationalBank, accountName: e.target.value },
                        })
                      }
                      placeholder="Account Beneficiary Name"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={settingsForm.internationalBank.accountNumber}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            internationalBank: { ...settingsForm.internationalBank, accountNumber: e.target.value },
                          })
                        }
                        placeholder="Account Number"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD]"
                      />
                      <input
                        type="text"
                        value={settingsForm.internationalBank.sortCode}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            internationalBank: { ...settingsForm.internationalBank, sortCode: e.target.value },
                          })
                        }
                        placeholder="Sort Code / Routing"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={settingsForm.internationalBank.iban || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            internationalBank: { ...settingsForm.internationalBank, iban: e.target.value },
                          })
                        }
                        placeholder="IBAN"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD]"
                      />
                      <input
                        type="text"
                        value={settingsForm.internationalBank.swiftBic || ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            internationalBank: { ...settingsForm.internationalBank, swiftBic: e.target.value },
                          })
                        }
                        placeholder="SWIFT / BIC"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD]"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={settingsForm.internationalBank.instructions}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          internationalBank: { ...settingsForm.internationalBank, instructions: e.target.value },
                        })
                      }
                      placeholder="International Wire Instructions"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-2.5 rounded-full bg-[#2C2D30] hover:bg-[#C5A059] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 transition-colors"
                >
                  {savingSettings ? 'Saving Settings...' : 'Save Store & Banking Settings'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB: WHOLESALE & RESELLER PARTNERSHIP APPLICATIONS */}
        {activeTab === 'wholesale' && (
          <WholesaleAdminPanel
            adminEmail={adminEmail}
            showNotification={showNotification}
            onNavigateToSql={() => setActiveTab('database')}
            onCountChange={setWholesaleCounts}
          />
        )}

      </main>
    </div>
  );
};

export default AdminPortal;
