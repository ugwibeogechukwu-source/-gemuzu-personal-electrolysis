import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { OrderRecord, OrderDeliveryStatus } from '../types';
import {
  resetAdminPassword,
  verifyAdminAuthorization,
  isAuthorizedOwnerEmail,
  supabase,
} from '../lib/supabase';
import { OrderPaymentPanel } from './OrderPaymentPanel';
import {
  X,
  Package,
  Clock,
  CheckCircle2,
  Truck,
  RotateCcw,
  Printer,
  Search,
  ExternalLink,
  ShieldCheck,
  User,
  LogOut,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  Home,
  ShoppingBag,
  MessageSquare,
  Send,
  Mail,
  Phone,
  MapPin,
  Lock,
  Star,
  FileText,
  Upload,
} from 'lucide-react';

export const CustomerDashboardModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    orders,
    customerUser,
    customerLogout,
    updateCustomerProfile,
    formatPrice,
    submitOrderRefundRequest,
    showNotification,
    currentRoute,
    navigateTo,
    chatMessages,
    sendChatMessage,
    addReview,
    products,
    addInquiry,
    storeSettings,
  } = useApp();

  // Active view inside customer portal: matches the 8 requested navigation items
  const [activeTab, setActiveTab] = useState<'track_order' | 'account' | 'orders' | 'order_history' | 'support'>('orders');
  const [selectedOrderForDetail, setSelectedOrderForDetail] = useState<OrderRecord | null>(null);

  // Search orders for logged-in user
  const [searchQuery, setSearchQuery] = useState('');

  // Strict owner-only backend verification state (zero public access)
  const [ownerVerified, setOwnerVerified] = useState(false);

  // Refund Form State
  const [refundReason, setRefundReason] = useState('Change of delivery schedule / location');
  const [refundNotes, setRefundNotes] = useState('');
  const [isSubmittingRefund, setIsSubmittingRefund] = useState(false);
  const [refundStatusMessage, setRefundStatusMessage] = useState<string | null>(null);

  // Profile Edit State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileFullName, setProfileFullName] = useState(customerUser?.fullName || '');
  const [profilePhone, setProfilePhone] = useState(customerUser?.phone || '');
  const [profileCountry, setProfileCountry] = useState(customerUser?.country || 'Nigeria');
  const [profileAddress1, setProfileAddress1] = useState(customerUser?.addressLine1 || '');
  const [profileCity, setProfileCity] = useState(customerUser?.city || '');
  const [profileState, setProfileState] = useState(customerUser?.stateOrProvince || '');
  const [profilePostal, setProfilePostal] = useState(customerUser?.postalCode || '');

  // Live Chat input state inside Support tab
  const [supportMessageInput, setSupportMessageInput] = useState('');

  // Support Email Inquiry form
  const [inquirySubject, setInquirySubject] = useState('');
  const [inquiryText, setInquiryText] = useState('');
  const [inquirySending, setInquirySending] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);

  // Review Form State
  const [reviewOrderNum, setReviewOrderNum] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  const [copiedTracking, setCopiedTracking] = useState(false);

  // Strictly owner-only view: returns zero records unless verified authorized owner.
  const myOrders = useMemo(() => {
    if (!customerUser || customerUser.role !== 'admin' || !isAuthorizedOwnerEmail(customerUser.email)) {
      return [];
    }
    return orders;
  }, [orders, customerUser]);

  // Active orders (Ongoing, not yet delivered/cancelled)
  const activeOrders = useMemo(() => {
    return myOrders.filter(
      (o) => o.orderStatus !== 'Delivered' && o.orderStatus !== 'Cancelled'
    );
  }, [myOrders]);

  // Historical completed orders (Delivered, settled, or all past orders)
  const pastOrders = useMemo(() => {
    return myOrders.filter(
      (o) => o.orderStatus === 'Delivered' || o.orderStatus === 'Cancelled' || o.paymentStatus === 'Paid'
    );
  }, [myOrders]);

  // Filtered orders for My Orders tab based on search query
  const filteredActiveOrders = useMemo(() => {
    if (!searchQuery.trim()) return activeOrders;
    const q = searchQuery.toLowerCase().trim();
    return activeOrders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.items.some((i) => i.title.toLowerCase().includes(q))
    );
  }, [activeOrders, searchQuery]);

  const activeTrackingOrder =
    selectedOrderForDetail || activeOrders[0] || myOrders[0] || null;

  useEffect(() => {
    if (customerUser) {
      setProfileFullName(customerUser.fullName || '');
      setProfilePhone(customerUser.phone || '');
      setProfileCountry(customerUser.country || 'Nigeria');
      setProfileAddress1(customerUser.addressLine1 || '');
      setProfileCity(customerUser.city || '');
      setProfileState(customerUser.stateOrProvince || '');
      setProfilePostal(customerUser.postalCode || '');
    }
  }, [customerUser]);

  // Determine visibility: open via owner modal OR direct private route (/customer-dashboard or /account)
  const isDirectRoute = currentRoute === '/customer-dashboard' || currentRoute === '/account' || currentRoute === '/track-order';
  const isOpen = activeModal === 'customer-dashboard' || isDirectRoute;

  // Verify active Supabase session + backend owner authorization before ever rendering dashboard UI
  useEffect(() => {
    let active = true;
    if (!isOpen || !customerUser || customerUser.role !== 'admin' || !isAuthorizedOwnerEmail(customerUser.email)) {
      setOwnerVerified(false);
      return;
    }

    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        if (!data.session?.user) {
          setOwnerVerified(false);
          return;
        }
        const check = await verifyAdminAuthorization(data.session.user, data.session.access_token);
        if (!active) return;
        setOwnerVerified(check.isAuthorized && check.role === 'admin');
      } catch {
        if (active) setOwnerVerified(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isOpen, customerUser]);

  // Early return ONLY after all hooks: NEVER render login/registration/dashboard for non-owners
  if (!isOpen || !ownerVerified || !customerUser || customerUser.role !== 'admin' || !isAuthorizedOwnerEmail(customerUser.email)) {
    return null;
  }

  // Delivery Stepper Stages
  const deliveryStages: { title: OrderDeliveryStatus; desc: string }[] = [
    { title: 'Order Placed', desc: 'Order reference recorded' },
    { title: 'Payment Received', desc: 'Initial or partial payment verified' },
    { title: 'Fully Paid', desc: 'Full balance confirmed' },
    { title: 'Processing', desc: 'Order preparation stage' },
    { title: 'Manufacturing/Procurement', desc: 'Order-based build & sourcing' },
    { title: 'Ready for Dispatch', desc: 'Quality checked & packed' },
    { title: 'Dispatched', desc: 'Handed to international courier' },
    { title: 'In Transit', desc: 'En route to destination country' },
    { title: 'Delivered', desc: 'Delivered to destination address' },
  ];

  const getStageIndex = (status: OrderDeliveryStatus): number => {
    if (status === 'Awaiting Further Instalment') return 1;
    if (status === 'Payment Verified') return 2;
    const idx = deliveryStages.findIndex((s) => s.title === status);
    return idx >= 0 ? idx : 0;
  };

  // All public login, registration, password recovery, and unauthenticated guest lookup handlers
  // have been removed. Access is restricted strictly to the verified website owner via /admin-dashboard.

  // 3. Refund Request Submission
  const handleRefundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrackingOrder) return;

    setIsSubmittingRefund(true);
    const res = await submitOrderRefundRequest(activeTrackingOrder.orderNumber, refundReason, refundNotes);
    setIsSubmittingRefund(false);
    setRefundStatusMessage(res.message);
  };

  // 4. Save Customer Profile Updates
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateCustomerProfile({
      fullName: profileFullName,
      phone: profilePhone,
      country: profileCountry,
      addressLine1: profileAddress1,
      city: profileCity,
      stateOrProvince: profileState,
      postalCode: profilePostal,
    });
    setIsEditingProfile(false);
  };

  // 5. Send Live Support Message
  const handleSendSupportMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessageInput.trim()) return;
    sendChatMessage(supportMessageInput.trim(), 'customer', activeTrackingOrder?.orderNumber);
    setSupportMessageInput('');
  };

  // 6. Submit Support Email Inquiry
  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquirySubject.trim() || !inquiryText.trim()) return;

    setInquirySending(true);
    await addInquiry({
      fullName: customerUser.fullName || 'GEMUZU Owner',
      email: customerUser.email,
      country: customerUser?.country || 'International',
      subject: inquirySubject.trim(),
      message: inquiryText.trim(),
    });
    setInquirySending(false);
    setInquirySent(true);
    setInquirySubject('');
    setInquiryText('');
    showNotification('Inquiry dispatched directly to the GEMUZU Patron Support Desk.');
  };

  // 7. Submit Product Review
  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrderNum || !reviewTitle.trim() || !reviewComment.trim()) return;

    const prodId = products[0]?.id || 'prod-1';
    addReview({
      productId: prodId,
      authorName: customerUser?.fullName || 'Verified Patron',
      rating: reviewRating,
      title: reviewTitle.trim(),
      comment: reviewComment.trim(),
      country: customerUser?.country || 'International',
      verifiedPurchase: true,
    });

    setReviewOrderNum(null);
    setReviewTitle('');
    setReviewComment('');
  };

  const copyTrackingNumber = (trk: string) => {
    navigator.clipboard.writeText(trk);
    setCopiedTracking(true);
    setTimeout(() => setCopiedTracking(false), 2500);
  };

  const handlePrintReceipt = (ord: OrderRecord) => {
    window.print();
  };

  const handleClose = () => {
    closeModal();
    if (isDirectRoute) {
      navigateTo('/');
    }
  };

  const cleanWhatsappPhone = (storeSettings?.whatsappPhone || '').replace(/\D/g, '');
  const hasWhatsappConfigured = cleanWhatsappPhone.length >= 7;
  const whatsappUrl = hasWhatsappConfigured
    ? `https://wa.me/${cleanWhatsappPhone}?text=${encodeURIComponent(
        `Hello GEMUZU Patron Care, I am inquiring about my order${
          activeTrackingOrder ? ` (${activeTrackingOrder.orderNumber})` : ''
        }.`
      )}`
    : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-6xl w-full border border-[#E8E3D7] shadow-2xl relative my-auto max-h-[95vh] flex flex-col overflow-hidden">
        
        {/* =========================================================================
            HEADER BAR
            ========================================================================= */}
        <div className="flex flex-wrap items-center justify-between p-4 sm:p-6 pb-4 border-b border-[#F0EBE1] shrink-0 gap-3 bg-[#FAF9F6]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#2C2D30] text-[#E5C07B] flex items-center justify-center font-serif text-lg font-bold border border-[#C5A059]/40 shadow-xs">
              G
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-xl text-[#2C2D30] font-normal tracking-wide">
                  GEMUZU Patron Portal
                </h3>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-white text-[#A17D38] border border-[#E5C07B]/40">
                  Customer Dashboard
                </span>
              </div>
              <p className="text-xs text-[#878A94]">
                Personal orders, delivery tracking, account management & customer concierge
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-[#E8E3D7] text-xs">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-[#2C2D30] font-medium">{customerUser.fullName}</span>
              <span className="text-[10px] text-[#A17D38] font-mono bg-[#FAF9F6] px-1.5 py-0.5 rounded border border-[#E8E3D7]">
                Private Owner
              </span>
            </div>

            <button
              onClick={() => {
                closeModal();
                navigateTo('/admin-dashboard');
              }}
              className="px-3 py-1.5 rounded-xl bg-[#2C2D30] text-[#E5C07B] hover:bg-[#C5A059] hover:text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Executive Console
            </button>

            <button
              onClick={handleClose}
              className="w-8 h-8 rounded-full bg-white hover:bg-stone-200 text-stone-500 hover:text-stone-800 flex items-center justify-center text-sm transition-colors cursor-pointer border border-[#E8E3D7]"
              aria-label="Close Customer Portal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* =========================================================================
            MANDATORY CUSTOMER NAVIGATION (EXACT 8 ITEMS)
            1. Home
            2. Shop
            3. Track Order
            4. My Account
            5. My Orders
            6. Order History
            7. Customer Support
            8. Logout
            ========================================================================= */}
        <div className="bg-white border-b border-[#F0EBE1] px-4 sm:px-6 py-2.5 overflow-x-auto shrink-0 flex items-center gap-1.5 text-xs select-none">
          {/* 1. Home */}
          <button
            onClick={() => {
              closeModal();
              navigateTo('/');
            }}
            className="px-3 py-2 rounded-xl text-[#595B64] hover:text-[#2C2D30] hover:bg-[#FAF9F6] transition-all flex items-center gap-1.5 font-medium whitespace-nowrap cursor-pointer"
            title="Return to GEMUZU Home"
          >
            <Home className="w-3.5 h-3.5 text-[#C5A059]" />
            <span>Home</span>
          </button>

          {/* 2. Shop */}
          <button
            onClick={() => {
              closeModal();
              navigateTo('/shop');
              const el = document.getElementById('shop');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="px-3 py-2 rounded-xl text-[#595B64] hover:text-[#2C2D30] hover:bg-[#FAF9F6] transition-all flex items-center gap-1.5 font-medium whitespace-nowrap cursor-pointer"
            title="Explore Products Collection"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#C5A059]" />
            <span>Shop</span>
          </button>

          <div className="h-4 w-px bg-stone-200 mx-1 shrink-0" />

          {/* 3. Track Order */}
          <button
            onClick={() => setActiveTab('track_order')}
            className={`px-3 py-2 rounded-xl font-medium transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'track_order'
                ? 'bg-[#2C2D30] text-white shadow-xs'
                : 'text-[#595B64] hover:text-[#2C2D30] hover:bg-[#FAF9F6]'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Track Order</span>
          </button>

          {/* 4. My Account */}
          <button
            onClick={() => setActiveTab('account')}
            className={`px-3 py-2 rounded-xl font-medium transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'account'
                ? 'bg-[#2C2D30] text-white shadow-xs'
                : 'text-[#595B64] hover:text-[#2C2D30] hover:bg-[#FAF9F6]'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>My Account</span>
          </button>

          {/* 5. My Orders */}
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-3 py-2 rounded-xl font-medium transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-[#2C2D30] text-white shadow-xs'
                : 'text-[#595B64] hover:text-[#2C2D30] hover:bg-[#FAF9F6]'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>My Orders ({customerUser ? activeOrders.length : 0})</span>
          </button>

          {/* 6. Order History */}
          <button
            onClick={() => setActiveTab('order_history')}
            className={`px-3 py-2 rounded-xl font-medium transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'order_history'
                ? 'bg-[#2C2D30] text-white shadow-xs'
                : 'text-[#595B64] hover:text-[#2C2D30] hover:bg-[#FAF9F6]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Order History ({customerUser ? pastOrders.length : 0})</span>
          </button>

          {/* 7. Customer Support */}
          <button
            onClick={() => setActiveTab('support')}
            className={`px-3 py-2 rounded-xl font-medium transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'support'
                ? 'bg-[#2C2D30] text-white shadow-xs'
                : 'text-[#595B64] hover:text-[#2C2D30] hover:bg-[#FAF9F6]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Customer Support</span>
          </button>

          <div className="h-4 w-px bg-stone-200 mx-1 shrink-0" />

          {/* 8. Logout */}
          <button
            onClick={customerLogout}
            className="px-3 py-2 rounded-xl text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition-all flex items-center gap-1.5 font-medium whitespace-nowrap cursor-pointer ml-auto"
            title="Sign Out of Private Owner Session"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>

        {/* =========================================================================
            SCROLLABLE BODY CONTENT
            ========================================================================= */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6 text-xs">
          
          {/* =========================================================================
              TAB: MY ORDERS (Active / Ongoing Orders)
              ========================================================================= */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              {!customerUser ? (
                /* Guest View: Prompt to sign in to access orders */
                <div className="max-w-md mx-auto py-8 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-[#FAF9F6] border border-[#C5A059] flex items-center justify-center text-[#C5A059] mx-auto">
                    <Lock className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-serif text-xl text-[#2C2D30]">
                      Sign in to View Your Orders
                    </h4>
                    <p className="text-xs text-[#878A94] mt-1 max-w-sm mx-auto">
                      In accordance with our strict data privacy policies, customer purchase records are private and protected.
                    </p>
                  </div>
                  <div className="pt-2 flex justify-center gap-3">
                    <button
                      onClick={() => setActiveTab('account')}
                      className="px-6 py-2.5 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] font-medium transition-colors cursor-pointer"
                    >
                      Sign In to Account
                    </button>
                    <button
                      onClick={() => setActiveTab('track_order')}
                      className="px-6 py-2.5 rounded-full bg-white border border-[#DCD7CD] text-[#2C2D30] hover:border-[#C5A059] font-medium transition-colors cursor-pointer"
                    >
                      Guest Order Lookup
                    </button>
                  </div>
                </div>
              ) : (
                /* Authenticated Customer Orders */
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#F0EBE1]">
                    <div>
                      <h4 className="font-serif text-lg text-[#2C2D30]">
                        Active Orders for {customerUser.fullName}
                      </h4>
                      <p className="text-xs text-[#878A94]">
                        Orders recorded under your account, pending verification, or scheduled for dispatch
                      </p>
                    </div>

                    <div className="relative max-w-xs w-full">
                      <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search active orders..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#FAF9F6] border border-[#E8E3D7] text-xs text-[#2C2D30]"
                      />
                    </div>
                  </div>

                  {filteredActiveOrders.length === 0 ? (
                    <div className="py-12 text-center text-stone-400 space-y-3 bg-[#FAF9F6] rounded-3xl border border-[#E8E3D7]">
                      <Package className="w-10 h-10 mx-auto text-stone-300" />
                      <div>
                        <p className="text-sm font-medium text-[#2C2D30]">No Active Orders</p>
                        <p className="text-xs text-[#878A94] mt-0.5">
                          You have no ongoing packages. Check your Order History or visit our Boutique to place an order.
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          closeModal();
                          navigateTo('/shop');
                          const el = document.getElementById('shop');
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="px-5 py-2 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] text-xs font-medium cursor-pointer transition-colors"
                      >
                        Explore Boutique Collection
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredActiveOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="p-5 rounded-3xl bg-[#FAF9F6] border border-[#E8E3D7] hover:border-[#C5A059] transition-all space-y-4"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E8E3D7]/60">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-serif font-medium text-base text-[#2C2D30]">
                                  {ord.orderNumber}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                    ord.paymentStatus === 'Paid'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : ord.paymentStatus === 'Payment Under Review'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-stone-200 text-stone-700'
                                  }`}
                                >
                                  {ord.paymentStatus}
                                </span>
                                <span className="text-[10px] text-[#A17D38] font-semibold bg-white px-2 py-0.5 rounded-full border border-[#E8E3D7]">
                                  {ord.orderStatus}
                                </span>
                              </div>
                              <span className="text-[10px] text-[#878A94] mt-1 block">
                                Placed on {ord.createdAt.split('T')[0]} • {ord.paymentMethodTitle}
                              </span>
                            </div>

                            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center">
                              <span className="font-serif text-lg font-bold text-[#2C2D30]">
                                {formatPrice(ord.totalAmount, ord.currency)}
                              </span>
                              <span className="text-[10px] text-[#878A94]">
                                {ord.items.reduce((s, i) => s + i.quantity, 0)} item(s)
                              </span>
                            </div>
                          </div>

                          {/* Itemized List */}
                          <div className="space-y-2">
                            {ord.items.map((item, idx) => (
                              <div key={idx} className="flex items-center justify-between py-1 text-xs">
                                <div className="flex items-center gap-2.5">
                                  {item.image && (
                                    <img
                                      src={item.image}
                                      alt={item.title}
                                      className="w-9 h-9 rounded-lg object-contain p-0.5 bg-white border border-[#E8E3D7]"
                                    />
                                  )}
                                  <div>
                                    <span className="font-medium text-[#2C2D30] block">{item.title}</span>
                                    <span className="text-[10px] text-[#878A94]">Qty: {item.quantity}</span>
                                  </div>
                                </div>
                                <span className="font-medium text-[#2C2D30]">
                                  {formatPrice(item.unitPrice * item.quantity, ord.currency)}
                                </span>
                              </div>
                            ))}
                          </div>

                          {/* Instalment Plan, Balance, Next Payment & Electronic Receipts */}
                          <OrderPaymentPanel order={ord} mode="customer" />

                          {/* Bank Transfer Status notice if applicable */}
                          {ord.paymentMethod === 'bank_transfer' && ord.paymentStatus !== 'Paid' && (
                            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                              <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                              <div className="flex-1">
                                <strong>Bank Transfer Verification:</strong> {ord.bankVerificationNotes || 'Proof submitted and pending administrator verification.'}
                              </div>
                            </div>
                          )}

                          {/* Action Buttons */}
                          <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setSelectedOrderForDetail(ord);
                                  setActiveTab('track_order');
                                }}
                                className="px-4 py-2 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                              >
                                <Truck className="w-3.5 h-3.5" />
                                <span>Track Live Delivery</span>
                              </button>

                              <button
                                onClick={() => handlePrintReceipt(ord)}
                                className="px-3.5 py-2 rounded-full bg-white border border-[#DCD7CD] text-[#2C2D30] hover:border-[#C5A059] font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Receipt</span>
                              </button>
                            </div>

                            {/* Refund Request Button */}
                            {ord.refundStatus === 'None' ? (
                              <button
                                onClick={() => {
                                  setSelectedOrderForDetail(ord);
                                  setActiveTab('track_order');
                                }}
                                className="text-stone-500 hover:text-rose-600 underline font-medium cursor-pointer"
                              >
                                Request Refund / Cancellation
                              </button>
                            ) : (
                              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold text-[10px]">
                                Refund Status: {ord.refundStatus}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* =========================================================================
              TAB: ORDER HISTORY (Completed & Past Orders)
              ========================================================================= */}
          {activeTab === 'order_history' && (
            <div className="space-y-4">
              {!customerUser ? (
                <div className="max-w-md mx-auto py-8 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-[#FAF9F6] border border-[#C5A059] flex items-center justify-center text-[#C5A059] mx-auto">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-serif text-xl text-[#2C2D30]">
                      Sign In to Access Order History
                    </h4>
                    <p className="text-xs text-[#878A94] mt-1 max-w-sm mx-auto">
                      View past invoices, download official payment receipts, and submit verified reviews.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('account')}
                    className="px-6 py-2.5 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] font-medium transition-colors cursor-pointer"
                  >
                    Sign In to Account
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="pb-2 border-b border-[#F0EBE1]">
                    <h4 className="font-serif text-lg text-[#2C2D30]">
                      Order History & Receipts Archive
                    </h4>
                    <p className="text-xs text-[#878A94]">
                      Complete chronological record of your past purchases with downloadable receipts
                    </p>
                  </div>

                  {pastOrders.length === 0 ? (
                    <div className="py-12 text-center text-stone-400 space-y-2 bg-[#FAF9F6] rounded-3xl border border-[#E8E3D7]">
                      <Clock className="w-8 h-8 mx-auto text-stone-300" />
                      <p>No past completed orders found on this account.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {pastOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="p-5 rounded-3xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-3"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E8E3D7]/60">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-serif font-medium text-base text-[#2C2D30]">
                                  {ord.orderNumber}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                                  {ord.paymentStatus}
                                </span>
                                <span className="text-[10px] text-stone-600 bg-white px-2 py-0.5 rounded-full border border-[#E8E3D7]">
                                  {ord.orderStatus}
                                </span>
                              </div>
                              <span className="text-[10px] text-[#878A94]">
                                Purchased on {ord.createdAt.split('T')[0]} • Ref: {ord.paymentReference}
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="font-serif text-lg font-bold text-[#2C2D30]">
                                {formatPrice(ord.totalAmount, ord.currency)}
                              </span>
                              <button
                                onClick={() => handlePrintReceipt(ord)}
                                className="p-2 rounded-xl bg-white border border-[#DCD7CD] text-[#2C2D30] hover:border-[#C5A059]"
                                title="Print Invoice"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="text-xs text-[#595B64] space-y-1">
                            {ord.items.map((i, idx) => (
                              <div key={idx} className="flex justify-between">
                                <span>{i.quantity}x {i.title}</span>
                                <span className="font-medium text-[#2C2D30]">
                                  {formatPrice(i.unitPrice * i.quantity, ord.currency)}
                                </span>
                              </div>
                            ))}
                          </div>

                          <OrderPaymentPanel order={ord} mode="customer" />

                          {/* Leave verified review trigger */}
                          <div className="pt-2 border-t border-[#E8E3D7]/60 flex items-center justify-between">
                            <span className="text-[11px] text-[#878A94]">
                              Destination: {ord.customer.city}, {ord.customer.country}
                            </span>
                            <button
                              onClick={() => setReviewOrderNum(ord.orderNumber)}
                              className="text-[#A17D38] hover:underline font-medium text-xs flex items-center gap-1 cursor-pointer"
                            >
                              <Star className="w-3.5 h-3.5" />
                              <span>Submit Verified Review</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Review Submission Modal Modal Form */}
                  {reviewOrderNum && (
                    <div className="p-5 rounded-3xl bg-white border border-[#C5A059] shadow-lg space-y-4">
                      <div className="flex items-center justify-between">
                        <h5 className="font-serif text-base text-[#2C2D30]">
                          Verified Review for Order {reviewOrderNum}
                        </h5>
                        <button
                          onClick={() => setReviewOrderNum(null)}
                          className="text-stone-400 hover:text-stone-700"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <form onSubmit={handleReviewSubmit} className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                            Star Rating *
                          </label>
                          <div className="flex items-center gap-1.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setReviewRating(star)}
                                className={`p-1.5 rounded-lg border cursor-pointer ${
                                  reviewRating >= star
                                    ? 'bg-[#C5A059] text-white border-[#C5A059]'
                                    : 'bg-stone-50 text-stone-400 border-stone-200'
                                }`}
                              >
                                <Star className="w-4 h-4 fill-current" />
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                            Headline Review Title *
                          </label>
                          <input
                            type="text"
                            required
                            value={reviewTitle}
                            onChange={(e) => setReviewTitle(e.target.value)}
                            placeholder="e.g. Exceptional precision and gentle treatment"
                            className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                            Detailed Review *
                          </label>
                          <textarea
                            rows={3}
                            required
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            placeholder="Share your personal hair refinement experience with fellow patrons..."
                            className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                          />
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setReviewOrderNum(null)}
                            className="px-4 py-2 rounded-full border border-stone-300 text-stone-600 text-xs"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] text-xs font-semibold cursor-pointer"
                          >
                            Submit Verified Review
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* =========================================================================
              TAB: TRACK ORDER (Live Milestone Progress & Details)
              ========================================================================= */}
          {activeTab === 'track_order' && (
            <div className="space-y-6">
              {/* Owner view renders tracking directly without unauthenticated guest lookup */}

              {/* Render Tracking Details if order is selected or located */}
              {activeTrackingOrder && (
                <div className="space-y-6">
                  {/* Order Overview Header Card */}
                  <div className="p-5 sm:p-6 rounded-3xl bg-[#FAF9F6] border border-[#E8E3D7] flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#A17D38] tracking-wider block">
                        Live Tracking Package
                      </span>
                      <h4 className="font-serif text-2xl text-[#2C2D30]">
                        {activeTrackingOrder.orderNumber}
                      </h4>
                      <p className="text-xs text-[#878A94] mt-0.5">
                        Destination: {activeTrackingOrder.customer.city}, {activeTrackingOrder.customer.country}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="p-3 bg-white rounded-2xl border border-[#E8E3D7] text-right">
                        <span className="text-[10px] uppercase font-bold text-[#878A94] block">Courier Partner</span>
                        <span className="font-semibold text-xs text-[#2C2D30]">
                          {activeTrackingOrder.courierName || 'Courier pending confirmation'}
                        </span>
                      </div>

                      {activeTrackingOrder.trackingNumber && (
                        <div className="p-3 bg-white rounded-2xl border border-[#E8E3D7] flex items-center gap-2">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-[#878A94] block">Tracking Code</span>
                            <span className="font-mono text-xs font-semibold text-[#A17D38]">
                              {activeTrackingOrder.trackingNumber}
                            </span>
                          </div>
                          <button
                            onClick={() => copyTrackingNumber(activeTrackingOrder.trackingNumber!)}
                            className="p-1.5 rounded-lg border border-[#DCD7CD] hover:border-[#C5A059] bg-[#FAF9F6] text-stone-600 cursor-pointer"
                            title="Copy tracking code"
                          >
                            {copiedTracking ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Visual Milestone Stepper */}
                  <div className="p-6 rounded-3xl bg-white border border-[#E8E3D7] space-y-6">
                    <div className="flex items-center justify-between">
                      <h5 className="font-serif text-base text-[#2C2D30] font-medium">
                        Fulfillment Milestone Progress
                      </h5>
                      <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {activeTrackingOrder.orderStatus}
                      </span>
                    </div>

                    <div className="relative">
                      {/* Connecting line */}
                      <div className="hidden sm:block absolute top-4 left-6 right-6 h-0.5 bg-stone-200" />
                      
                      <div className="grid grid-cols-1 sm:grid-cols-6 gap-4 relative">
                        {deliveryStages.map((stg, i) => {
                          const currentIdx = getStageIndex(activeTrackingOrder.orderStatus);
                          const isDone = i <= currentIdx;
                          const isCurrent = i === currentIdx;

                          return (
                            <div key={i} className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 z-10 transition-all ${
                                  isCurrent
                                    ? 'bg-[#2C2D30] text-white ring-4 ring-[#C5A059]/30'
                                    : isDone
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-[#FAF9F6] border border-stone-300 text-stone-400'
                                }`}
                              >
                                {isDone ? <Check className="w-4 h-4" /> : <span className="text-xs">{i + 1}</span>}
                              </div>

                              <div className="text-left sm:text-center">
                                <strong className={`text-xs block ${isCurrent ? 'text-[#2C2D30] font-bold' : isDone ? 'text-emerald-800' : 'text-stone-400'}`}>
                                  {stg.title}
                                </strong>
                                <span className="text-[10px] text-[#878A94] leading-tight block hidden sm:block">
                                  {stg.desc}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Bank Transfer Notice if applicable */}
                    {activeTrackingOrder.paymentMethod === 'bank_transfer' && (
                      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                        <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <div>
                          <strong>Bank Verification Status:</strong> {activeTrackingOrder.bankVerificationNotes || 'Awaiting administrator verification of your uploaded transfer slip.'}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Planned Order Refund & Cancellation Card */}
                  <div className="p-6 rounded-3xl bg-white border border-[#E8E3D7] space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#F0EBE1]">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-[#878A94]">Cancellation &amp; Refund Request</span>
                        <h5 className="font-serif text-base text-[#2C2D30]">Planned Order Refund Portal</h5>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          activeTrackingOrder.refundStatus === 'Completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : activeTrackingOrder.refundStatus === 'Requested'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        Refund Status: {activeTrackingOrder.refundStatus}
                      </span>
                    </div>

                    {refundStatusMessage && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                        {refundStatusMessage}
                      </div>
                    )}

                    {activeTrackingOrder.refundStatus === 'None' ? (
                      <form onSubmit={handleRefundSubmit} className="space-y-3">
                        <p className="text-xs text-[#595B64]">
                          Submit a cancellation or refund inquiry for your recorded reference. Final commercial return and refund policies take effect upon official launch.
                        </p>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                            Reason for Refund Request *
                          </label>
                          <select
                            value={refundReason}
                            onChange={(e) => setRefundReason(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                          >
                            <option value="Change of delivery schedule / location">Change of delivery schedule / location</option>
                            <option value="Duplicate order placed by mistake">Duplicate order placed by mistake</option>
                            <option value="Delay in personal hair removal timeline">Delay in personal hair removal timeline</option>
                            <option value="Other / Special circumstance">Other (Please detail below)</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30]">
                            Patron Notes
                          </label>
                          <textarea
                            rows={2}
                            value={refundNotes}
                            onChange={(e) => setRefundNotes(e.target.value)}
                            placeholder="Optional notes for our accounts desk..."
                            className="w-full px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                          />
                        </div>

                        <div className="flex justify-end pt-1">
                          <button
                            type="submit"
                            disabled={isSubmittingRefund}
                            className="px-6 py-2 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {isSubmittingRefund ? 'Submitting...' : 'Submit Formal Refund Request'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] text-xs text-[#595B64] space-y-1">
                        <p><strong>Refund Request Logged:</strong> {activeTrackingOrder.refundRequestedAt || 'Recently'}</p>
                        <p><strong>Reason:</strong> {activeTrackingOrder.refundReason}</p>
                        {activeTrackingOrder.refundCompletedAt && (
                          <p className="text-emerald-700"><strong>Settled Date:</strong> {activeTrackingOrder.refundCompletedAt}</p>
                        )}
                        <p className="text-[10px] text-[#878A94] pt-1">
                          Our administrative accounts desk verifies and confirms all refunds with banking transaction receipts.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========================================================================
              TAB: MY ACCOUNT (Patron Profile, Address & Security)
              ========================================================================= */}
          {activeTab === 'account' && (
            <div className="max-w-2xl mx-auto space-y-6 py-2">
              {customerUser ? (
                /* Authenticated Account Profile */
                <div className="space-y-5">
                  <div className="p-6 rounded-3xl bg-[#FAF9F6] border border-[#E8E3D7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-white border border-[#C5A059] flex items-center justify-center text-[#C5A059] shadow-xs shrink-0">
                        <User className="w-8 h-8" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-serif text-2xl text-[#2C2D30] font-normal">
                            {customerUser.fullName}
                          </h4>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#C5A059]/15 text-[#A17D38] border border-[#C5A059]/30">
                            Authorized Owner (Admin)
                          </span>
                        </div>
                        <p className="text-xs text-[#878A94] font-mono mt-0.5">{customerUser.email}</p>
                        <p className="text-[11px] text-[#878A94] mt-0.5">
                          Member since {customerUser.createdAt.split('T')[0]} • {myOrders.length} Order(s)
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setIsEditingProfile(!isEditingProfile)}
                      className="px-4 py-2 rounded-full border border-[#DCD7CD] bg-white text-[#2C2D30] hover:border-[#C5A059] text-xs font-semibold cursor-pointer shrink-0 transition-colors"
                    >
                      {isEditingProfile ? 'Cancel' : 'Edit Profile'}
                    </button>
                  </div>

                  {/* Profile Edit Form */}
                  {isEditingProfile ? (
                    <form onSubmit={handleSaveProfile} className="p-6 rounded-3xl bg-white border border-[#C5A059] space-y-4">
                      <h5 className="font-serif text-base text-[#2C2D30]">Edit Patron Details & Shipping Address</h5>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-[#2C2D30]">Full Name *</label>
                          <input
                            type="text"
                            required
                            value={profileFullName}
                            onChange={(e) => setProfileFullName(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-[#2C2D30]">Phone Number</label>
                          <input
                            type="tel"
                            value={profilePhone}
                            onChange={(e) => setProfilePhone(e.target.value)}
                            placeholder="+234 or +44..."
                            className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                          />
                        </div>

                        <div className="space-y-1 sm:col-span-2">
                          <label className="text-[10px] font-bold uppercase text-[#2C2D30]">Shipping Address Line 1</label>
                          <input
                            type="text"
                            value={profileAddress1}
                            onChange={(e) => setProfileAddress1(e.target.value)}
                            placeholder="Street address or apartment"
                            className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-[#2C2D30]">City</label>
                          <input
                            type="text"
                            value={profileCity}
                            onChange={(e) => setProfileCity(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-[#2C2D30]">Country</label>
                          <input
                            type="text"
                            value={profileCountry}
                            onChange={(e) => setProfileCountry(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setIsEditingProfile(false)}
                          className="px-4 py-2 rounded-full border border-stone-300 text-stone-600 text-xs"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-6 py-2 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] text-xs font-semibold cursor-pointer"
                        >
                          Save Profile
                        </button>
                      </div>
                    </form>
                  ) : (
                    /* Display Saved Details */
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7] space-y-2">
                        <span className="text-[10px] uppercase font-bold text-[#878A94] block">Default Contact</span>
                        <p className="text-xs text-[#2C2D30] font-medium flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-[#C5A059]" />
                          <span>{customerUser.email}</span>
                        </p>
                        <p className="text-xs text-[#2C2D30] flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-[#C5A059]" />
                          <span>{customerUser.phone || 'No phone number saved'}</span>
                        </p>
                        <p className="text-xs text-[#2C2D30] flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#C5A059]" />
                          <span>{customerUser.country || 'Nigeria'}</span>
                        </p>
                      </div>

                      <div className="p-5 rounded-2xl bg-white border border-[#E8E3D7] space-y-2">
                        <span className="text-[10px] uppercase font-bold text-[#878A94] block">Security & Access</span>
                        <div className="text-xs text-[#595B64] space-y-1">
                          <p>• Account Type: <strong>Authorized Owner (Admin)</strong></p>
                          <p>• Protected with Supabase Row Level Security</p>
                          <p>• Public registration disabled</p>
                        </div>
                        <button
                          onClick={async () => {
                            await resetAdminPassword(customerUser.email);
                            showNotification(`Password reset instructions sent to ${customerUser.email}.`);
                          }}
                          className="text-[#A17D38] hover:underline text-xs font-medium pt-1 block cursor-pointer"
                        >
                          Send Password Reset Email →
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={customerLogout}
                      className="px-6 py-2.5 rounded-full border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer transition-colors"
                    >
                      Sign Out of Owner Session
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* =========================================================================
              TAB: CUSTOMER SUPPORT (Live Concierge Chat, WhatsApp & Desk)
              ========================================================================= */}
          {activeTab === 'support' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Live Concierge Chat */}
              <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E8E3D7] p-5 flex flex-col h-[480px]">
                <div className="pb-3 border-b border-[#F0EBE1] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-[#FAF9F6] border border-[#C5A059] flex items-center justify-center text-[#C5A059]">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <h5 className="font-serif text-sm text-[#2C2D30] font-medium">
                        GEMUZU Live Concierge
                      </h5>
                      <span className="text-[10px] text-emerald-700 flex items-center gap-1 font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Online • Instant Patron Assistance
                      </span>
                    </div>
                  </div>

                  {hasWhatsappConfigured && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-full bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-white transition-colors text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>

                {/* Messages stream */}
                <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
                  {chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.sender === 'customer' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed ${
                          msg.sender === 'customer'
                            ? 'bg-[#2C2D30] text-white rounded-br-xs'
                            : 'bg-[#FAF9F6] text-[#2C2D30] border border-[#E8E3D7] rounded-bl-xs'
                        }`}
                      >
                        <span className="text-[10px] text-[#A17D38] block font-semibold mb-0.5">
                          {msg.senderName}
                        </span>
                        {msg.message}
                      </div>
                      <span className="text-[9px] text-[#878A94] mt-0.5 px-1">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Send chat message input */}
                <form onSubmit={handleSendSupportMessage} className="pt-2 border-t border-[#F0EBE1] flex items-center gap-2">
                  <input
                    type="text"
                    value={supportMessageInput}
                    onChange={(e) => setSupportMessageInput(e.target.value)}
                    placeholder="Type your message to the concierge..."
                    className="flex-1 px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30]"
                  />
                  <button
                    type="submit"
                    className="p-2 rounded-xl bg-[#2C2D30] hover:bg-[#C5A059] text-white transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>

              {/* Right Column: Direct Email Inquiry & WhatsApp Card */}
              <div className="lg:col-span-5 space-y-4">
                {/* Direct Support Channel Card */}
                {hasWhatsappConfigured ? (
                  <div className="p-5 rounded-3xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#2C2D30]">
                      <div className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center">
                        <Phone className="w-3.5 h-3.5" />
                      </div>
                      <span>WhatsApp Priority Desk</span>
                    </div>
                    <p className="text-xs text-[#595B64] leading-relaxed">
                      Chat directly with our GEMUZU BEAUTYCARE CONCEPTS support team regarding your orders and inquiries.
                    </p>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 rounded-full bg-[#25D366] text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#1EBE5D] transition-colors"
                    >
                      <span>Open WhatsApp Support</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ) : (
                  <div className="p-5 rounded-3xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#2C2D30]">
                      <div className="w-7 h-7 rounded-full bg-[#2C2D30] text-[#E5C07B] flex items-center justify-center">
                        <Mail className="w-3.5 h-3.5" />
                      </div>
                      <span>Official Business Email</span>
                    </div>
                    <p className="text-xs text-[#595B64] leading-relaxed">
                      Contact GEMUZU BEAUTYCARE CONCEPTS directly for order inquiries, account assistance, or support.
                    </p>
                    <a
                      href={`mailto:${storeSettings?.supportEmail || 'gemuzupersonalelectrolysis@gmail.com'}`}
                      className="w-full py-2.5 px-3 rounded-full bg-[#2C2D30] text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#C5A059] transition-colors break-all text-center"
                    >
                      <span>{storeSettings?.supportEmail || 'gemuzupersonalelectrolysis@gmail.com'}</span>
                    </a>
                  </div>
                )}

                {/* Email Support Form */}
                <div className="p-5 rounded-3xl bg-white border border-[#E8E3D7] space-y-3">
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">Submit Support Ticket</span>
                  <h5 className="font-serif text-sm text-[#2C2D30]">Formal Email Inquiry</h5>

                  {inquirySent ? (
                    <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs">
                      Thank you! Your inquiry has been received by our team. We will respond as soon as possible.
                    </div>
                  ) : (
                    <form onSubmit={handleSendInquiry} className="space-y-2.5">
                      <input
                        type="text"
                        required
                        value={inquirySubject}
                        onChange={(e) => setInquirySubject(e.target.value)}
                        placeholder="Subject (e.g. Bank proof or delivery inquiry)"
                        className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                      />

                      <textarea
                        rows={3}
                        required
                        value={inquiryText}
                        onChange={(e) => setInquiryText(e.target.value)}
                        placeholder="Describe your inquiry..."
                        className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs"
                      />

                      <button
                        type="submit"
                        disabled={inquirySending}
                        className="w-full py-2.5 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {inquirySending ? 'Sending...' : 'Send Inquiry to Support Desk'}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* =========================================================================
            PORTAL FOOTER
            ========================================================================= */}
        <div className="p-4 border-t border-[#F0EBE1] flex flex-wrap items-center justify-between text-xs text-[#878A94] shrink-0 bg-[#FAF9F6] gap-2">
          <span>GEMUZU Official Store • Customer Care System</span>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-[#A17D38]">Protected with Row Level Security</span>
            <button
              onClick={handleClose}
              className="px-5 py-2 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-colors cursor-pointer"
            >
              Return to Boutique
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default CustomerDashboardModal;
