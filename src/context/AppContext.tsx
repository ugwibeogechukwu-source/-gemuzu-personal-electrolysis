import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  CurrencyCode,
  DevelopmentStage,
  WaitlistEntry,
  ReservationRecord,
  ContactMessage,
  InquiryStatus,
  Product,
  CartItem,
  OrderItem,
  OrderRecord,
  CustomerProfile,
  ProductReview,
  SupportChatMessage,
  OrderDeliveryStatus,
  OrderPaymentStatus,
  OrderRefundStatus,
  ShippingAddress,
  PaymentMethodType,
  ShippingRegionZone,
  ShippingMethodConfig,
  NewsletterSubscriber,
  StoreSettings,
  PaymentPlanType,
  InstalmentScheduleItem,
} from '../types';
import { buildInstalmentSchedule, getInstalmentCount } from '../lib/instalments';
import { CURRENCIES, INITIAL_STAGES, INITIAL_SHIPPING_ZONES } from '../data/initialData';
import { INITIAL_PRODUCTS, INITIAL_PRODUCT_REVIEWS, GEMUZU_DEVICE_IMAGE } from '../data/products';
import { INITIAL_ORDERS_SAMPLE, INITIAL_CHAT_MESSAGES, DEFAULT_STORE_SETTINGS } from '../data/initialOrders';
import {
  saveWaitlistToSupabase,
  saveReservationToSupabase,
  requestRefundInSupabase,
  saveInquiryToSupabase,
  saveOrderToSupabase,
  updateOrderInSupabase,
  saveReviewToSupabase,
  saveNewsletterToSupabase,
  fetchShippingZonesFromSupabase,
  saveShippingZoneToSupabase,
  deleteShippingZoneFromSupabase,
  saveShippingMethodToSupabase,
  deleteShippingMethodFromSupabase,
  fetchProductsFromSupabase,
  saveProductToSupabase,
  deleteProductFromSupabase,
  fetchReviewsFromSupabase,
  fetchCustomerOrdersFromSupabase,
  fetchAllOrdersAdminFromSupabase,
  fetchAllInquiriesAdminFromSupabase,
  updateInquiryInSupabase,
  deleteInquiryFromSupabase,
  fetchAllCustomersAdminFromSupabase,
  updateCustomerProfileInSupabase,
  fetchWaitlistAdminFromSupabase,
  fetchNewsletterSubscribersAdminFromSupabase,
  fetchSupportMessagesFromSupabase,
  saveSupportMessageToSupabase,
  fetchStoreSettingsFromSupabase,
  saveStoreSettingsToSupabase,
  verifyAdminAuthorization,
  isAuthorizedOwnerEmail,
  ensureUserProfile,
  UserProfileRecord,
  getSupabaseStatus,
  SupabaseConfigStatus,
  supabase,
} from '../lib/supabase';

interface AppContextType {
  // Currencies
  selectedCurrency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
  currencyConfig: typeof CURRENCIES[CurrencyCode];
  formatPrice: (amount: number, currency?: CurrencyCode) => string;
  getProductPrice: (product: Product, currency?: CurrencyCode) => number;

  // Products Catalogue
  products: Product[];
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;

  // Shopping Cart
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  cartCount: number;
  cartSubtotal: number;
  promoCode: string;
  setPromoCode: (code: string) => void;
  discountAmount: number;
  applyPromoCode: (code: string) => boolean;

  // Orders & Checkout
  orders: OrderRecord[];
  addOrder: (orderData: {
    customer: ShippingAddress;
    items: (OrderItem | { productId: string; title: string; category: string; quantity: number; unitPrice: number; currency?: CurrencyCode; image: string })[];
    currency: CurrencyCode;
    subtotal: number;
    discount: number;
    shippingFee: number;
    totalAmount: number;
    paymentMethod: PaymentMethodType;
    paymentMethodTitle: string;
    paymentReference?: string;
    paymentStatus?: OrderPaymentStatus;
    orderStatus?: OrderDeliveryStatus;
    proofOfPaymentUrl?: string;
    notes?: string;
    paymentPlan?: PaymentPlanType;
    instalmentSchedule?: InstalmentScheduleItem[];
  }) => Promise<OrderRecord>;
  updateOrderStatus: (orderNumber: string, status: OrderDeliveryStatus, courier?: string, tracking?: string) => void;
  verifyBankTransferPayment: (orderNumber: string, isApproved: boolean, adminNotes?: string, partialUpdate?: Partial<OrderRecord>) => void;
  submitOrderRefundRequest: (orderNumber: string, reason: string, notes?: string) => Promise<{ success: boolean; message: string }>;
  processAdminRefund: (orderNumber: string, newRefundStatus: OrderRefundStatus, notes?: string) => void;
  selectedOrder: OrderRecord | null;
  setSelectedOrder: (order: OrderRecord | null) => void;

  // Customer Authentication & Profile
  customerUser: CustomerProfile | null;
  setCustomerUser: (user: CustomerProfile | null) => void;
  customerLogout: () => void;
  updateCustomerProfile: (updates: Partial<CustomerProfile>) => void;

  // Routing & Route Protection
  currentRoute: string;
  navigateTo: (path: string) => void;

  // Product Reviews
  reviews: ProductReview[];
  addReview: (reviewData: Omit<ProductReview, 'id' | 'createdAt'>) => void;

  // Customer Service Chat
  chatMessages: SupportChatMessage[];
  sendChatMessage: (message: string, sender?: 'customer' | 'support', orderNumberRef?: string) => void;
  isChatOpen: boolean;
  setIsChatOpen: (open: boolean) => void;

  // Legacy Waitlist & Reservations
  waitlist: WaitlistEntry[];
  addWaitlistEntry: (entry: Omit<WaitlistEntry, 'id' | 'createdAt' | 'queueNumber'>) => Promise<WaitlistEntry>;
  reservations: ReservationRecord[];
  addReservation: (reservation: Omit<ReservationRecord, 'id' | 'reservationNumber' | 'createdAt' | 'paymentStatus' | 'refundStatus' | 'refundRequestDate' | 'refundCompletionDate'>) => Promise<ReservationRecord>;
  requestRefund: (reservationNumber: string, email: string, notes?: string) => Promise<{ success: boolean; message: string }>;
  refundReservation: (id: string) => void;
  lastReservation: ReservationRecord | null;
  setLastReservation: (res: ReservationRecord | null) => void;

  // Inquiries
  inquiries: ContactMessage[];
  addInquiry: (inquiry: Omit<ContactMessage, 'id' | 'createdAt' | 'status'>) => Promise<ContactMessage>;
  updateInquiryStatus: (id: string, status: InquiryStatus, adminNotes?: string) => void;
  deleteInquiry: (id: string) => void;

  // Stages & Site Settings
  stages: DevelopmentStage[];
  updateStage: (id: number, updates: Partial<DevelopmentStage>) => void;
  isReservationLive: boolean;
  setIsReservationLive: (live: boolean) => void;

  // Worldwide Shipping Configuration
  shippingZones: ShippingRegionZone[];
  addShippingZone: (zone: Omit<ShippingRegionZone, 'id'>) => void;
  updateShippingZone: (id: string, updates: Partial<ShippingRegionZone>) => void;
  deleteShippingZone: (id: string) => void;
  addShippingMethod: (zoneId: string, method: Omit<ShippingMethodConfig, 'id'>) => void;
  updateShippingMethod: (zoneId: string, methodId: string, updates: Partial<ShippingMethodConfig>) => void;
  deleteShippingMethod: (zoneId: string, methodId: string) => void;
  getShippingMethodsForCountry: (countryName: string) => ShippingMethodConfig[];

  // Newsletter Patron Registry
  newsletterSubscribers: NewsletterSubscriber[];
  subscribeNewsletter: (email: string, country?: string) => Promise<{ success: boolean; message: string; alreadySubscribed?: boolean }>;

  // Live Store Settings, Exchange Rates & Admin Sync
  storeSettings: StoreSettings;
  updateStoreSettings: (updates: Partial<StoreSettings>) => Promise<{ success: boolean; error?: string }>;
  exchangeRates: {
    base: string;
    rates: Record<CurrencyCode, number>;
    source: string;
    lastUpdated: string;
  } | null;
  adminCustomers: UserProfileRecord[];
  refreshAdminDataFromSupabase: () => Promise<void>;

  // Modals & Navigation
  activeModal: string | null;
  openModal: (modalName: string) => void;
  closeModal: () => void;

  // Notifications & Analytics
  notification: string | null;
  showNotification: (msg: string) => void;
  analytics: {
    pageViews: number;
    waitlistCount: number;
    reservationCount: number;
    refundedCount: number;
    inquiriesCount: number;
    unreadInquiriesCount: number;
    totalOrdersCount: number;
    pendingBankVerificationCount: number;
    totalSalesByCurrency: Record<CurrencyCode, number>;
  };
  supabaseStatus: SupabaseConfigStatus;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  CURRENCY: 'gemuzu_currency_v2',
  WAITLIST: 'gemuzu_waitlist_records_v3',
  RESERVATIONS: 'gemuzu_reservation_records_v3',
  INQUIRIES: 'gemuzu_inquiries_records_v3',
  STAGES: 'gemuzu_stages_data_v3',
  SETTINGS: 'gemuzu_settings_data_v2',
  STORE_SETTINGS: 'gemuzu_store_settings_v4',
  PAGEVIEWS: 'gemuzu_pageviews_v2',
  PRODUCTS: 'gemuzu_products_catalog_v5',
  CART: 'gemuzu_cart_items_v4',
  ORDERS: 'gemuzu_orders_records_v3',
  REVIEWS: 'gemuzu_product_reviews_v4',
  CHAT: 'gemuzu_support_chat_v3',
  CUSTOMER_USER: 'gemuzu_customer_user_v2',
  SHIPPING_ZONES: 'gemuzu_shipping_zones_v4',
  NEWSLETTER: 'gemuzu_newsletter_subscribers_v3',
};

const INITIAL_INQUIRIES_SAMPLE: ContactMessage[] = [];
const INITIAL_WAITLIST_SAMPLE: WaitlistEntry[] = [];

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Selected Currency
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CURRENCY);
    return (saved as CurrencyCode) || 'USD';
  });

  // Products Catalogue
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return INITIAL_PRODUCTS;
      }
    }
    return INITIAL_PRODUCTS;
  });

  // Shopping Cart
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CART);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);

  // Orders
  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ORDERS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return INITIAL_ORDERS_SAMPLE;
      }
    }
    return INITIAL_ORDERS_SAMPLE;
  });

  // Product Reviews
  const [reviews, setReviews] = useState<ProductReview[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.REVIEWS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return INITIAL_PRODUCT_REVIEWS;
      }
    }
    return INITIAL_PRODUCT_REVIEWS;
  });

  // Customer Profile
  const [customerUser, setCustomerUser] = useState<CustomerProfile | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CUSTOMER_USER);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });

  // Customer Support Chat
  const [chatMessages, setChatMessages] = useState<SupportChatMessage[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CHAT);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return INITIAL_CHAT_MESSAGES;
      }
    }
    return INITIAL_CHAT_MESSAGES;
  });
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Modals & Focused items
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [lastReservation, setLastReservation] = useState<ReservationRecord | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  // Client-Side Route State
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p === '/admin' || p === '/admin/' || p === '/admin-dashboard') return '/admin-dashboard';
      if (p === '/customer-dashboard' || p === '/account') return '/customer-dashboard';
      if (p === '/shop') return '/shop';
      if (p === '/track-order') return '/track-order';
      return p || '/';
    }
    return '/';
  });

  const navigateTo = (path: string) => {
    const clean = path.toLowerCase();
    setCurrentRoute(clean);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
      if (clean === '/' || clean === '/shop' || clean === '/wholesale' || clean === '/partners' || clean.startsWith('/#')) {
        // Smooth scroll for anchors
        if (clean === '/shop' || clean === '/#shop') {
          const el = document.getElementById('shop');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        } else if (clean === '/wholesale' || clean === '/partners' || clean === '/#wholesale') {
          const el = document.getElementById('wholesale');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  // Synchronize browser history navigation
  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== 'undefined') {
        const p = window.location.pathname.toLowerCase();
        if (p === '/admin' || p === '/admin/' || p === '/admin-dashboard') {
          setCurrentRoute('/admin-dashboard');
        } else if (p === '/customer-dashboard' || p === '/account') {
          setCurrentRoute('/customer-dashboard');
        } else {
          setCurrentRoute(p || '/');
        }
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Strict Private Route Protection:
  // Only the strictly authorized owner email (verified via backend + Supabase) may access
  // /customer-dashboard, /account, or /track-order. Unauthenticated or non-owner visitors
  // are immediately redirected back to the public storefront (/).
  useEffect(() => {
    let active = true;
    const isPrivatePatronRoute =
      currentRoute === '/customer-dashboard' ||
      currentRoute === '/account' ||
      currentRoute === '/track-order';
    const isAdminRoute = currentRoute === '/admin' || currentRoute === '/admin-dashboard';

    if (isAdminRoute && customerUser && (customerUser.role !== 'admin' || !isAuthorizedOwnerEmail(customerUser.email))) {
      showNotification('Access Denied: Only the authorized owner account may access this console.');
      navigateTo('/');
      return;
    }

    if (isPrivatePatronRoute) {
      (async () => {
        try {
          const { data } = await supabase.auth.getSession();
          if (!active) return;
          if (!data.session?.user) {
            setCustomerUser(null);
            localStorage.removeItem(STORAGE_KEYS.CUSTOMER_USER);
            setActiveModal(null);
            navigateTo('/');
            return;
          }
          const check = await verifyAdminAuthorization(data.session.user, data.session.access_token);
          if (!active) return;
          if (!check.isAuthorized || check.role !== 'admin') {
            setCustomerUser(null);
            localStorage.removeItem(STORAGE_KEYS.CUSTOMER_USER);
            setActiveModal(null);
            await supabase.auth.signOut().catch(() => {});
            showNotification('Access Denied: This dashboard is strictly private and restricted to the website owner.');
            navigateTo('/');
          }
        } catch {
          if (!active) return;
          setCustomerUser(null);
          setActiveModal(null);
          navigateTo('/');
        }
      })();
    }

    return () => {
      active = false;
    };
  }, [currentRoute, customerUser]);

  // Legacy Waitlist & Reservations
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.WAITLIST);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return INITIAL_WAITLIST_SAMPLE;
      }
    }
    return INITIAL_WAITLIST_SAMPLE;
  });

  const [reservations, setReservations] = useState<ReservationRecord[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.RESERVATIONS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });

  const [stages, setStages] = useState<DevelopmentStage[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.STAGES);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return INITIAL_STAGES;
      }
    }
    return INITIAL_STAGES;
  });

  const [isReservationLive, setIsReservationLive] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.isReservationLive ?? false;
      } catch {
        return false;
      }
    }
    return false;
  });

  const [inquiries, setInquiries] = useState<ContactMessage[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.INQUIRIES);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return INITIAL_INQUIRIES_SAMPLE;
      }
    }
    return INITIAL_INQUIRIES_SAMPLE;
  });

  const [pageViews, setPageViews] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PAGEVIEWS);
    const count = saved ? parseInt(saved, 10) + 1 : 1380;
    localStorage.setItem(STORAGE_KEYS.PAGEVIEWS, count.toString());
    return count;
  });

  // Worldwide Shipping Configuration State
  const [shippingZones, setShippingZones] = useState<ShippingRegionZone[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SHIPPING_ZONES);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        return INITIAL_SHIPPING_ZONES;
      }
    }
    return INITIAL_SHIPPING_ZONES;
  });

  // Newsletter Subscribers State
  const [newsletterSubscribers, setNewsletterSubscribers] = useState<NewsletterSubscriber[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.NEWSLETTER);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return [];
      }
    }
    return [];
  });

  // Editable Store & Banking Settings State
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.STORE_SETTINGS);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const normalizedEmail =
          !parsed.supportEmail || parsed.supportEmail === 'enquiries@gemuzuelectrolysis.com'
            ? DEFAULT_STORE_SETTINGS.supportEmail
            : parsed.supportEmail;
        return { ...DEFAULT_STORE_SETTINGS, ...parsed, supportEmail: normalizedEmail };
      } catch {
        return DEFAULT_STORE_SETTINGS;
      }
    }
    return DEFAULT_STORE_SETTINGS;
  });

  const [exchangeRates, setExchangeRates] = useState<{
    base: string;
    rates: Record<CurrencyCode, number>;
    source: string;
    lastUpdated: string;
  } | null>(null);

  const [adminCustomers, setAdminCustomers] = useState<UserProfileRecord[]>([]);

  // Fetch initial public catalog, reviews, shipping zones, store settings & FX rates
  useEffect(() => {
    let isMounted = true;

    fetchShippingZonesFromSupabase()
      .then((zones) => {
        if (isMounted && zones && zones.length > 0) {
          setShippingZones(zones);
        }
      })
      .catch(() => {});

    fetchProductsFromSupabase()
      .then((dbProducts) => {
        if (isMounted && dbProducts && dbProducts.length > 0) {
          const validProducts = dbProducts
            .filter(
              (p) => p.id !== 'prod-gemuzu-travel-case' && p.id !== 'prod-gemuzu-probes' && p.id !== 'prod-gemuzu-calming-gel'
            )
            .map((p) =>
              p.id === 'prod-gemuzu-system'
                ? { ...p, image: GEMUZU_DEVICE_IMAGE, gallery: [GEMUZU_DEVICE_IMAGE] }
                : p
            );
          if (validProducts.length > 0) {
            setProducts(validProducts);
          }
        }
      })
      .catch(() => {});

    fetchReviewsFromSupabase()
      .then((dbReviews) => {
        if (isMounted && dbReviews && dbReviews.length > 0) {
          setReviews(dbReviews.filter((r) => !['rev-101', 'rev-102', 'rev-103', 'rev-104'].includes(r.id)));
        }
      })
      .catch(() => {});

    fetchStoreSettingsFromSupabase()
      .then((dbSettings) => {
        if (isMounted && dbSettings) {
          const normalizedEmail =
            !dbSettings.supportEmail || dbSettings.supportEmail === 'enquiries@gemuzuelectrolysis.com'
              ? DEFAULT_STORE_SETTINGS.supportEmail
              : dbSettings.supportEmail;
          setStoreSettings((prev) => ({
            ...prev,
            ...dbSettings,
            supportEmail: normalizedEmail,
            nigeriaBank: dbSettings.nigeriaBank || prev.nigeriaBank,
            internationalBank: dbSettings.internationalBank || prev.internationalBank,
          }));
        }
      })
      .catch(() => {});

    fetch('/api/rates')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (isMounted && data?.rates) {
          setExchangeRates(data);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  // Restore strictly authorized owner Supabase session on mount & listen for auth changes.
  // Non-owner sessions are rejected immediately and signed out.
  useEffect(() => {
    let isMounted = true;

    const clearUnauthorizedSession = async (shouldSignOut: boolean) => {
      if (isMounted) {
        setCustomerUser(null);
        localStorage.removeItem(STORAGE_KEYS.CUSTOMER_USER);
      }
      if (shouldSignOut) {
        await supabase.auth.signOut().catch(() => {});
      }
    };

    const hydrateOwnerSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!isMounted) return;

        if (!data.session?.user) {
          await clearUnauthorizedSession(false);
          return;
        }

        const user = data.session.user;
        const authCheck = await verifyAdminAuthorization(user, data.session.access_token);
        if (!isMounted) return;

        if (authCheck.isAuthorized && authCheck.role === 'admin') {
          const profile = await ensureUserProfile(user);
          if (isMounted) {
            setCustomerUser({
              id: user.id,
              email: (user.email || '').toLowerCase(),
              fullName: profile.full_name || user.user_metadata?.full_name || 'GEMUZU Owner',
              phone: profile.phone || '',
              country: profile.country || 'Nigeria',
              role: 'admin',
              createdAt: profile.created_at || new Date().toISOString(),
            });
          }
        } else {
          await clearUnauthorizedSession(true);
        }
      } catch {
        await clearUnauthorizedSession(false);
      }
    };

    hydrateOwnerSession();

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      if (event === 'SIGNED_OUT') {
        setCustomerUser(null);
        localStorage.removeItem(STORAGE_KEYS.CUSTOMER_USER);
        return;
      }

      if (event === 'PASSWORD_RECOVERY') {
        // Password recovery is handled strictly inside the private /admin-dashboard route
        return;
      }

      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user) {
        const sessionUser = session.user;
        const accessToken = session.access_token;
        // Defer PostgREST / backend verify calls outside callback to avoid Supabase v2 Web Lock contention
        setTimeout(async () => {
          if (!isMounted) return;
          try {
            const authCheck = await verifyAdminAuthorization(sessionUser, accessToken);
            if (!isMounted) return;
            if (authCheck.isAuthorized && authCheck.role === 'admin') {
              const profile = await ensureUserProfile(sessionUser);
              if (isMounted) {
                setCustomerUser({
                  id: sessionUser.id,
                  email: (sessionUser.email || '').toLowerCase(),
                  fullName: profile.full_name || sessionUser.user_metadata?.full_name || 'GEMUZU Owner',
                  phone: profile.phone || '',
                  country: profile.country || 'Nigeria',
                  role: 'admin',
                  createdAt: profile.created_at || new Date().toISOString(),
                });
              }
            } else {
              await clearUnauthorizedSession(true);
            }
          } catch {
            await clearUnauthorizedSession(false);
          }
        }, 0);
      }
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Load authenticated customer's real orders & support messages from Supabase
  useEffect(() => {
    let isMounted = true;
    if (!customerUser?.email) return;

    fetchCustomerOrdersFromSupabase(customerUser.email)
      .then((dbOrders) => {
        if (isMounted && dbOrders && dbOrders.length > 0) {
          setOrders((prev) => {
            const byNum = new Map<string, OrderRecord>();
            dbOrders.forEach((o) => byNum.set(o.orderNumber, o));
            prev.forEach((o) => {
              if (!byNum.has(o.orderNumber)) byNum.set(o.orderNumber, o);
            });
            return Array.from(byNum.values()).sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          });
        }
      })
      .catch(() => {});

    fetchSupportMessagesFromSupabase(customerUser.email)
      .then((dbMsgs) => {
        if (isMounted && dbMsgs && dbMsgs.length > 0) {
          setChatMessages([...INITIAL_CHAT_MESSAGES, ...dbMsgs]);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [customerUser?.email]);

  // Verify redirect payment returns (?payment_verify=paystack&reference=... or ?payment_verify=stripe&session_id=...&order=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const provider = params.get('payment_verify');
    if (!provider) return;

    const cleanUrl = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete('payment_verify');
      url.searchParams.delete('reference');
      url.searchParams.delete('trxref');
      url.searchParams.delete('session_id');
      url.searchParams.delete('order');
      window.history.replaceState({}, '', url.pathname + url.hash);
    };

    if (provider === 'paystack') {
      const reference = params.get('reference') || params.get('trxref');
      const orderNum = params.get('order');
      if (reference) {
        fetch('/api/payments/paystack/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reference }),
        })
          .then((r) => r.json())
          .then(async (data) => {
            const targetOrder = data.orderNumber || orderNum;
            if (data.success && (data.status === 'Paid' || data.status === 'Partially Paid') && targetOrder) {
              const s = data.summary;
              const nextPaymentStatus: OrderPaymentStatus =
                s?.paymentStatus || (data.status === 'Partially Paid' ? 'Partially Paid' : 'Paid');
              const nextOrderStatus: OrderDeliveryStatus =
                s?.orderStatus || (nextPaymentStatus === 'Paid' ? 'Fully Paid' : 'Awaiting Further Instalment');

              setOrders((prev) =>
                prev.map((o) => {
                  if (o.orderNumber === targetOrder) {
                    const updated: OrderRecord = {
                      ...o,
                      paymentStatus: nextPaymentStatus,
                      orderStatus: nextOrderStatus,
                      paymentReference: data.reference || reference,
                      totalPaid: s?.totalPaid ?? o.totalPaid,
                      outstandingBalance: s?.remainingBalance ?? o.outstandingBalance,
                      completedInstalments: s?.completedInstalments ?? o.completedInstalments,
                      totalInstalments: s?.totalInstalments ?? o.totalInstalments,
                      nextPaymentAmount: s?.nextPaymentAmount ?? o.nextPaymentAmount,
                      nextPaymentDueDate: s?.nextPaymentDueDate ?? o.nextPaymentDueDate,
                      updatedAt: new Date().toISOString(),
                    };
                    setSelectedOrder(updated);
                    return updated;
                  }
                  return o;
                })
              );
              setActiveModal('order-confirmation');
              showNotification(
                nextPaymentStatus === 'Partially Paid'
                  ? `Instalment verified for order ${targetOrder}. Check your account for balance & receipt.`
                  : `Payment verified for order ${targetOrder}.`
              );
            } else {
              showNotification(data.message || 'Paystack payment could not be verified yet.');
            }
          })
          .catch(() => {})
          .finally(cleanUrl);
      } else {
        cleanUrl();
      }
    } else if (provider === 'stripe') {
      const sessionId = params.get('session_id');
      const orderNum = params.get('order');
      if (sessionId) {
        fetch('/api/payments/stripe/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId }),
        })
          .then((r) => r.json())
          .then(async (data) => {
            const targetOrder = data.orderNumber || orderNum;
            if (data.success && (data.status === 'Paid' || data.status === 'Partially Paid') && targetOrder) {
              const s = data.summary;
              const nextPaymentStatus: OrderPaymentStatus =
                s?.paymentStatus || (data.status === 'Partially Paid' ? 'Partially Paid' : 'Paid');
              const nextOrderStatus: OrderDeliveryStatus =
                s?.orderStatus || (nextPaymentStatus === 'Paid' ? 'Fully Paid' : 'Awaiting Further Instalment');

              setOrders((prev) =>
                prev.map((o) => {
                  if (o.orderNumber === targetOrder) {
                    const updated: OrderRecord = {
                      ...o,
                      paymentStatus: nextPaymentStatus,
                      orderStatus: nextOrderStatus,
                      paymentReference: data.paymentIntentId || sessionId,
                      totalPaid: s?.totalPaid ?? o.totalPaid,
                      outstandingBalance: s?.remainingBalance ?? o.outstandingBalance,
                      completedInstalments: s?.completedInstalments ?? o.completedInstalments,
                      totalInstalments: s?.totalInstalments ?? o.totalInstalments,
                      nextPaymentAmount: s?.nextPaymentAmount ?? o.nextPaymentAmount,
                      nextPaymentDueDate: s?.nextPaymentDueDate ?? o.nextPaymentDueDate,
                      updatedAt: new Date().toISOString(),
                    };
                    setSelectedOrder(updated);
                    return updated;
                  }
                  return o;
                })
              );
              setActiveModal('order-confirmation');
              showNotification(
                nextPaymentStatus === 'Partially Paid'
                  ? `Stripe instalment verified for order ${targetOrder}. Check your account for balance & receipt.`
                  : `Stripe payment verified for order ${targetOrder}.`
              );
            } else {
              showNotification(data.message || 'Stripe payment verification pending.');
            }
          })
          .catch(() => {})
          .finally(cleanUrl);
      } else {
        cleanUrl();
      }
    }
  }, []);

  const refreshAdminDataFromSupabase = async () => {
    try {
      const [dbOrders, dbInquiries, dbProfiles, dbWaitlist, dbNewsletter, dbChats, dbSettings] =
        await Promise.all([
          fetchAllOrdersAdminFromSupabase(),
          fetchAllInquiriesAdminFromSupabase(),
          fetchAllCustomersAdminFromSupabase(),
          fetchWaitlistAdminFromSupabase(),
          fetchNewsletterSubscribersAdminFromSupabase(),
          fetchSupportMessagesFromSupabase(),
          fetchStoreSettingsFromSupabase(),
        ]);

      if (dbOrders) setOrders(dbOrders);
      if (dbInquiries) setInquiries(dbInquiries);
      if (dbProfiles) setAdminCustomers(dbProfiles);
      if (dbWaitlist) setWaitlist(dbWaitlist);
      if (dbNewsletter) setNewsletterSubscribers(dbNewsletter);
      if (dbChats && dbChats.length > 0) setChatMessages([...INITIAL_CHAT_MESSAGES, ...dbChats]);
      if (dbSettings) {
        setStoreSettings((prev) => ({
          ...prev,
          ...dbSettings,
          nigeriaBank: dbSettings.nigeriaBank || prev.nigeriaBank,
          internationalBank: dbSettings.internationalBank || prev.internationalBank,
        }));
      }
    } catch (err) {
      console.warn('[Admin] Supabase sync notice:', err);
    }
  };

  const updateStoreSettings = async (updates: Partial<StoreSettings>) => {
    const merged: StoreSettings = {
      ...storeSettings,
      ...updates,
      nigeriaBank: updates.nigeriaBank ? { ...storeSettings.nigeriaBank, ...updates.nigeriaBank } : storeSettings.nigeriaBank,
      internationalBank: updates.internationalBank
        ? { ...storeSettings.internationalBank, ...updates.internationalBank }
        : storeSettings.internationalBank,
      updatedAt: new Date().toISOString(),
    };
    setStoreSettings(merged);
    const res = await saveStoreSettingsToSupabase(merged);
    if (res.success) {
      showNotification('Store & banking settings saved to Supabase.');
      return { success: true };
    }
    showNotification('Settings saved locally (run Supabase SQL schema for cloud persistence).');
    return { success: true, error: res.error };
  };

  // Persistent storage side-effects
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CURRENCY, selectedCurrency);
  }, [selectedCurrency]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
  }, [reviews]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CHAT, JSON.stringify(chatMessages));
  }, [chatMessages]);

  useEffect(() => {
    if (customerUser) {
      localStorage.setItem(STORAGE_KEYS.CUSTOMER_USER, JSON.stringify(customerUser));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_USER);
    }
  }, [customerUser]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WAITLIST, JSON.stringify(waitlist));
  }, [waitlist]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(reservations));
  }, [reservations]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STAGES, JSON.stringify(stages));
  }, [stages]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({ isReservationLive }));
  }, [isReservationLive]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.INQUIRIES, JSON.stringify(inquiries));
  }, [inquiries]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SHIPPING_ZONES, JSON.stringify(shippingZones));
  }, [shippingZones]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.NEWSLETTER, JSON.stringify(newsletterSubscribers));
  }, [newsletterSubscribers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STORE_SETTINGS, JSON.stringify(storeSettings));
  }, [storeSettings]);

  // Notifications
  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  // Live FX-aware product pricing helper (converts from USD using /api/rates when available)
  const getProductPrice = (product: Product, currency: CurrencyCode = selectedCurrency): number => {
    if (currency === 'USD') return product.prices.USD;
    const rate = exchangeRates?.rates?.[currency];
    if (rate && Number.isFinite(rate) && rate > 0 && product.prices.USD > 0) {
      const converted = product.prices.USD * rate;
      // Round nicely for NGN (nearest 100) vs 2-decimal/integer currencies
      return currency === 'NGN' ? Math.round(converted / 100) * 100 : Math.round(converted);
    }
    return product.prices[currency] || product.prices.USD;
  };

  // Price formatting helper
  const formatPrice = (amount: number, currency: CurrencyCode = selectedCurrency): string => {
    if (currency === 'NGN') {
      return `₦${amount.toLocaleString('en-NG')}`;
    }
    if (currency === 'GBP') {
      return `£${amount.toLocaleString('en-GB')}`;
    }
    if (currency === 'EUR') {
      return `€${amount.toLocaleString('de-DE')}`;
    }
    if (currency === 'CAD') {
      return `CA$${amount.toLocaleString('en-CA')}`;
    }
    return `$${amount.toLocaleString('en-US')}`;
  };

  // Cart operations
  const addToCart = (product: Product, quantity = 1, openDrawer = true) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { product, quantity }];
    });
    showNotification(`Added "${product.title}" to your preview bag.`);
    if (openDrawer) {
      setIsCartOpen(true);
    }
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    showNotification('Item removed from bag.');
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartCount = useMemo(() => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  }, [cart]);

  const cartSubtotal = useMemo(() => {
    return cart.reduce((total, item) => {
      const price = getProductPrice(item.product, selectedCurrency);
      return total + price * item.quantity;
    }, 0);
  }, [cart, selectedCurrency, exchangeRates]);

  const discountAmount = useMemo(() => {
    if (appliedPromo === 'GEMUZU10') {
      return Math.round(cartSubtotal * 0.1);
    }
    return 0;
  }, [appliedPromo, cartSubtotal]);

  const applyPromoCode = (code: string): boolean => {
    const clean = code.trim().toUpperCase();
    if (clean === 'GEMUZU10' || clean === 'PATRON10') {
      setAppliedPromo('GEMUZU10');
      showNotification('10% Patron Discount code successfully applied!');
      return true;
    }
    showNotification('Invalid or expired discount code.');
    return false;
  };

  // Products CRUD
  const addProduct = (newProd: Omit<Product, 'id'>) => {
    const id = `prod-${Date.now()}`;
    const product: Product = { ...newProd, id };
    setProducts((prev) => [product, ...prev]);
    saveProductToSupabase(product).catch(() => {});
    showNotification(`Product "${product.title}" added to catalogue.`);
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const updated = { ...p, ...updates };
          saveProductToSupabase(updated).catch(() => {});
          return updated;
        }
        return p;
      })
    );
    showNotification('Product details updated successfully.');
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
    deleteProductFromSupabase(id).catch(() => {});
    showNotification('Product removed from catalogue.');
  };

  // Orders Management
  const addOrder = async (orderData: {
    customer: ShippingAddress;
    items: (OrderItem | { productId: string; title: string; category: string; quantity: number; unitPrice: number; currency?: CurrencyCode; image: string })[];
    currency: CurrencyCode;
    subtotal: number;
    discount: number;
    shippingFee: number;
    totalAmount: number;
    paymentMethod: PaymentMethodType;
    paymentMethodTitle: string;
    paymentReference?: string;
    paymentStatus?: OrderPaymentStatus;
    orderStatus?: OrderDeliveryStatus;
    proofOfPaymentUrl?: string;
    notes?: string;
    paymentPlan?: PaymentPlanType;
    instalmentSchedule?: InstalmentScheduleItem[];
  }): Promise<OrderRecord> => {
    const randNum = Math.floor(10000 + Math.random() * 90000);
    const orderNumber = `GMZ-ORD-${randNum}`;
    const isBank = orderData.paymentMethod === 'bank_transfer';

    const formattedItems: OrderItem[] = orderData.items.map((item) => ({
      productId: item.productId,
      title: item.title,
      category: item.category,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      currency: ('currency' in item && item.currency) ? item.currency : orderData.currency,
      image: item.image,
    }));

    const resolvedPaymentStatus: OrderPaymentStatus =
      orderData.paymentStatus || (isBank ? 'Payment Under Review' : 'Pending');
    const resolvedOrderStatus: OrderDeliveryStatus =
      orderData.orderStatus || (resolvedPaymentStatus === 'Paid' ? 'Fully Paid' : 'Order Placed');

    const plan: PaymentPlanType = orderData.paymentPlan || 'full';
    const createdAtIso = new Date().toISOString();
    const schedule =
      orderData.instalmentSchedule && orderData.instalmentSchedule.length > 0
        ? orderData.instalmentSchedule
        : buildInstalmentSchedule(orderData.totalAmount, plan, orderData.currency, createdAtIso);

    const newOrder: OrderRecord = {
      id: `ord-${Date.now()}`,
      orderNumber,
      customer: orderData.customer,
      items: formattedItems,
      currency: orderData.currency,
      subtotal: orderData.subtotal,
      discount: orderData.discount,
      shippingFee: orderData.shippingFee,
      totalAmount: orderData.totalAmount,
      paymentMethod: orderData.paymentMethod,
      paymentMethodTitle: orderData.paymentMethodTitle,
      paymentStatus: resolvedPaymentStatus,
      paymentReference: orderData.paymentReference || (isBank ? `BT-REF-${randNum}` : `PAY-REF-${randNum}`),
      proofOfPaymentUrl: orderData.proofOfPaymentUrl,
      proofUploadedAt: orderData.proofOfPaymentUrl ? createdAtIso : undefined,
      bankVerificationNotes: isBank ? 'Bank transfer payment proof submitted. Awaiting administrator verification.' : undefined,
      orderStatus: resolvedOrderStatus,
      courierName: 'Order-Based International Fulfilment',
      trackingNumber: `GMZ-TRK-${randNum}X`,
      estimatedDelivery: 'Estimated 30–60 days following applicable payment and order processing',
      notes: orderData.notes,
      createdAt: createdAtIso,
      updatedAt: createdAtIso,
      refundStatus: 'None',
      paymentPlan: plan,
      totalPaid: 0,
      outstandingBalance: orderData.totalAmount,
      completedInstalments: 0,
      totalInstalments: getInstalmentCount(plan),
      nextPaymentAmount: schedule[0]?.amount ?? orderData.totalAmount,
      nextPaymentDueDate: schedule[0]?.dueDate,
      instalmentSchedule: schedule,
    };

    setOrders((prev) => [newOrder, ...prev]);
    setSelectedOrder(newOrder);
    clearCart();

    // Sync to Supabase
    try {
      await saveOrderToSupabase(newOrder);
    } catch (err) {
      console.warn('[Supabase] Order sync deferred:', err);
    }

    showNotification(`Order ${orderNumber} placed successfully!`);
    return newOrder;
  };

  const updateOrderStatus = (
    orderNumber: string,
    status: OrderDeliveryStatus,
    courier?: string,
    tracking?: string
  ) => {
    setOrders((prev) =>
      prev.map((ord) =>
        ord.orderNumber === orderNumber
          ? {
              ...ord,
              orderStatus: status,
              courierName: courier !== undefined ? courier : ord.courierName,
              trackingNumber: tracking !== undefined ? tracking : ord.trackingNumber,
              updatedAt: new Date().toISOString(),
            }
          : ord
      )
    );

    // Sync to Supabase
    try {
      updateOrderInSupabase(orderNumber, {
        order_status: status,
        courier_name: courier,
        tracking_number: tracking,
        updated_at: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('[Supabase] Order status update deferred:', err);
    }

    showNotification(`Order ${orderNumber} updated to "${status}".`);
  };

  const verifyBankTransferPayment = (
    orderNumber: string,
    isApproved: boolean,
    adminNotes?: string,
    partialUpdate?: Partial<OrderRecord>
  ) => {
    const paymentStatus: OrderPaymentStatus =
      partialUpdate?.paymentStatus || (isApproved ? 'Paid' : 'Failed');
    const orderStatus: OrderDeliveryStatus =
      partialUpdate?.orderStatus || (isApproved ? 'Fully Paid' : 'Cancelled');

    setOrders((prev) =>
      prev.map((ord) =>
        ord.orderNumber === orderNumber
          ? {
              ...ord,
              ...partialUpdate,
              paymentStatus,
              orderStatus,
              bankVerificationNotes:
                adminNotes ||
                (isApproved
                  ? 'Bank transfer payment verified by administrator.'
                  : 'Bank transfer proof rejected by administrator.'),
              updatedAt: new Date().toISOString(),
            }
          : ord
      )
    );

    try {
      updateOrderInSupabase(orderNumber, {
        payment_status: paymentStatus,
        order_status: orderStatus,
        bank_verification_notes: adminNotes || (isApproved ? 'Verified' : 'Rejected'),
        updated_at: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('[Supabase] Bank transfer verification sync deferred:', err);
    }

    showNotification(
      isApproved
        ? `Order ${orderNumber}: Payment verified (${paymentStatus}).`
        : `Order ${orderNumber}: Bank transfer payment proof rejected.`
    );
  };

  const submitOrderRefundRequest = async (
    orderNumber: string,
    reason: string,
    notes?: string
  ): Promise<{ success: boolean; message: string }> => {
    setOrders((prev) =>
      prev.map((ord) =>
        ord.orderNumber === orderNumber
          ? {
              ...ord,
              refundStatus: 'Requested',
              refundReason: reason,
              refundRequestedAt: new Date().toISOString(),
              refundNotes: notes,
              updatedAt: new Date().toISOString(),
            }
          : ord
      )
    );

    // Add support inbox message for the administrator
    await addInquiry({
      fullName: 'Customer Order Care',
      email: 'gemuzupersonalelectrolysis@gmail.com',
      country: 'International',
      subject: `Order Refund Request: ${orderNumber}`,
      message: `Customer initiated a refund request for Order ${orderNumber}.\nReason: ${reason}\nNotes: ${notes || 'Standard request'}\nTimestamp: ${new Date().toISOString()}`,
    });

    try {
      await updateOrderInSupabase(orderNumber, {
        refund_status: 'Requested',
        refund_reason: reason,
        refund_requested_at: new Date().toISOString(),
        refund_notes: notes,
      });
    } catch (err) {
      console.warn('[Supabase] Refund request sync deferred:', err);
    }

    const msg = `Refund request for order ${orderNumber} submitted (Status: Requested). In accordance with financial regulations, refund settlement requires administrator confirmation.`;
    showNotification(msg);
    return { success: true, message: msg };
  };

  const processAdminRefund = (orderNumber: string, newRefundStatus: OrderRefundStatus, notes?: string) => {
    setOrders((prev) =>
      prev.map((ord) =>
        ord.orderNumber === orderNumber
          ? {
              ...ord,
              refundStatus: newRefundStatus,
              paymentStatus: newRefundStatus === 'Completed' ? 'Refunded' : ord.paymentStatus,
              refundCompletedAt: newRefundStatus === 'Completed' ? new Date().toISOString() : ord.refundCompletedAt,
              refundNotes: notes || ord.refundNotes,
              updatedAt: new Date().toISOString(),
            }
          : ord
      )
    );

    try {
      updateOrderInSupabase(orderNumber, {
        refund_status: newRefundStatus,
        payment_status: newRefundStatus === 'Completed' ? 'Refunded' : undefined,
        refund_completed_at: newRefundStatus === 'Completed' ? new Date().toISOString() : undefined,
        refund_notes: notes,
      });
    } catch (err) {
      console.warn('[Supabase] Admin refund update deferred:', err);
    }

    showNotification(`Order ${orderNumber} refund status updated to "${newRefundStatus}".`);
  };

  const customerLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('Sign out notice:', err);
    }
    setCustomerUser(null);
    localStorage.removeItem(STORAGE_KEYS.CUSTOMER_USER);
    closeModal();
    navigateTo('/');
    showNotification('You have safely signed out of your GEMUZU patron account.');
  };

  const updateCustomerProfile = (updates: Partial<CustomerProfile>) => {
    setCustomerUser((prev) => {
      if (!prev) return null;
      const merged = { ...prev, ...updates };
      updateCustomerProfileInSupabase(prev.id, updates).catch(() => {});
      return merged;
    });
    showNotification('Your patron profile details have been saved.');
  };

  // Product Reviews
  const addReview = (reviewData: Omit<ProductReview, 'id' | 'createdAt'>) => {
    const newReview: ProductReview = {
      ...reviewData,
      id: `rev-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setReviews((prev) => [newReview, ...prev]);

    // Update product rating
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === reviewData.productId) {
          const productReviews = [newReview, ...reviews.filter((r) => r.productId === p.id)];
          const avg = productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length;
          return {
            ...p,
            rating: parseFloat(avg.toFixed(1)),
            reviewCount: p.reviewCount + 1,
          };
        }
        return p;
      })
    );

    try {
      saveReviewToSupabase(newReview);
    } catch (err) {
      console.warn('[Supabase] Review sync deferred:', err);
    }

    showNotification('Thank you! Your verified product review has been submitted.');
  };

  // Customer Support Chat (Persisted directly to Supabase support_messages — zero simulated auto-bot replies)
  const sendChatMessage = (
    message: string,
    sender: 'customer' | 'support' = 'customer',
    orderNumberRef?: string
  ) => {
    if (!message.trim()) return;

    const newMsg: SupportChatMessage = {
      id: `msg-${Date.now()}`,
      sender,
      senderName: sender === 'customer' ? (customerUser?.fullName || 'Patron') : 'GEMUZU Concierge',
      senderEmail: sender === 'customer' ? customerUser?.email : undefined,
      message: message.trim(),
      timestamp: new Date().toISOString(),
      read: sender === 'support',
      orderNumberRef,
    };

    setChatMessages((prev) => [...prev, newMsg]);
    saveSupportMessageToSupabase(newMsg).catch(() => {});
  };

  // Legacy Waitlist & Reservations
  const addWaitlistEntry = async (
    entry: Omit<WaitlistEntry, 'id' | 'createdAt' | 'queueNumber'>
  ): Promise<WaitlistEntry> => {
    const newQueueNumber = waitlist.length + 1;
    const newEntry: WaitlistEntry = {
      ...entry,
      id: `wl-${Date.now()}`,
      createdAt: new Date().toISOString(),
      queueNumber: newQueueNumber,
    };
    setWaitlist((prev) => [newEntry, ...prev]);

    try {
      await saveWaitlistToSupabase({
        full_name: entry.fullName,
        email: entry.email,
        country: entry.country,
        interest_reason: entry.interestReason,
        consent_updates: entry.consentUpdates,
        queue_number: newQueueNumber,
      });
    } catch (err) {
      console.warn('[Supabase] Waitlist sync deferred:', err);
    }

    showNotification(`You have successfully joined the GEMUZU waitlist (#${newQueueNumber}). Welcome!`);
    return newEntry;
  };

  const addReservation = async (
    resData: Omit<ReservationRecord, 'id' | 'reservationNumber' | 'createdAt' | 'paymentStatus' | 'refundStatus' | 'refundRequestDate' | 'refundCompletionDate'>
  ): Promise<ReservationRecord> => {
    const randNum = Math.floor(100000 + Math.random() * 900000);
    const newRecord: ReservationRecord = {
      ...resData,
      id: `res-${Date.now()}`,
      reservationNumber: `GMZ-${randNum}`,
      paymentStatus: 'Pending',
      refundStatus: 'None',
      createdAt: new Date().toISOString(),
    };
    setReservations((prev) => [newRecord, ...prev]);
    setLastReservation(newRecord);

    try {
      await saveReservationToSupabase({
        reservation_number: newRecord.reservationNumber,
        full_name: newRecord.fullName,
        email: newRecord.email,
        country: newRecord.country,
        amount: newRecord.amount,
        payment_status: newRecord.paymentStatus,
        payment_method: newRecord.paymentMethod,
        refund_status: newRecord.refundStatus,
        notes: newRecord.notes,
      });
    } catch (err) {
      console.warn('[Supabase] Reservation sync deferred:', err);
    }

    showNotification(`Priority reservation ${newRecord.reservationNumber} recorded (Payment pending confirmation).`);
    return newRecord;
  };

  const requestRefund = async (
    reservationNumber: string,
    email: string,
    notes?: string
  ): Promise<{ success: boolean; message: string }> => {
    const cleanNum = reservationNumber.trim();
    const cleanEmail = email.trim().toLowerCase();

    setReservations((prev) =>
      prev.map((r) =>
        r.reservationNumber.toLowerCase() === cleanNum.toLowerCase() &&
        r.email.toLowerCase() === cleanEmail
          ? {
              ...r,
              refundStatus: 'Requested',
              refundRequestDate: new Date().toISOString(),
              notes: notes ? `${r.notes ? r.notes + ' | ' : ''}Refund requested: ${notes}` : r.notes,
            }
          : r
      )
    );

    await addInquiry({
      fullName: 'Refund Request Patron',
      email: cleanEmail,
      country: 'International',
      subject: `Refund Request: ${cleanNum}`,
      message: `Customer initiated a refund request for priority reservation ${cleanNum}.\nPatron Email: ${cleanEmail}\nNotes: ${notes || 'Standard request'}\nTimestamp: ${new Date().toISOString()}`,
    });

    try {
      await requestRefundInSupabase(cleanNum, cleanEmail, notes);
    } catch (err) {
      console.warn('[Supabase] Refund request sync deferred:', err);
    }

    const message = `Refund request for ${cleanNum} submitted (Status: Requested). In accordance with protocol, refunds require verified backend confirmation before completion.`;
    showNotification(message);
    return { success: true, message };
  };

  const refundReservation = (id: string) => {
    setReservations((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              refundStatus: 'Requested',
              refundRequestDate: new Date().toISOString(),
            }
          : r
      )
    );
    showNotification(`Refund marked as "Requested". Verified confirmation required before completion.`);
  };

  const updateStage = (id: number, updates: Partial<DevelopmentStage>) => {
    setStages((prev) =>
      prev.map((stg) => (stg.id === id ? { ...stg, ...updates, lastUpdated: 'Updated just now' } : stg))
    );
    showNotification(`Stage #${id} updated successfully.`);
  };

  const addInquiry = async (
    inquiryData: Omit<ContactMessage, 'id' | 'createdAt' | 'status'>
  ): Promise<ContactMessage> => {
    const newInquiry: ContactMessage = {
      ...inquiryData,
      id: `inq-${Date.now()}`,
      status: 'Unread',
      createdAt: new Date().toISOString(),
    };
    setInquiries((prev) => [newInquiry, ...prev]);

    try {
      await saveInquiryToSupabase({
        full_name: newInquiry.fullName,
        email: newInquiry.email,
        country: newInquiry.country,
        subject: newInquiry.subject,
        message: newInquiry.message,
      });
    } catch (err) {
      console.warn('[Supabase] Inquiry sync deferred:', err);
    }

    showNotification('Inquiry dispatched successfully to the GEMUZU desk.');
    return newInquiry;
  };

  const updateInquiryStatus = (id: string, status: InquiryStatus, adminNotes?: string) => {
    const respondedAt = status === 'Responded' ? new Date().toISOString() : undefined;
    setInquiries((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              adminNotes: adminNotes !== undefined ? adminNotes : item.adminNotes,
              respondedAt: respondedAt || item.respondedAt,
            }
          : item
      )
    );
    updateInquiryInSupabase(id, {
      status,
      admin_notes: adminNotes,
      responded_at: respondedAt,
    }).catch(() => {});
    showNotification(`Inquiry updated to "${status}".`);
  };

  const deleteInquiry = (id: string) => {
    setInquiries((prev) => prev.filter((item) => item.id !== id));
    deleteInquiryFromSupabase(id).catch(() => {});
    showNotification('Inquiry removed.');
  };

  // Worldwide Shipping Configuration Operations
  const addShippingZone = (zoneData: Omit<ShippingRegionZone, 'id'>) => {
    const newZone: ShippingRegionZone = {
      ...zoneData,
      id: `zone-${Date.now()}`,
    };
    setShippingZones((prev) => [...prev, newZone]);
    saveShippingZoneToSupabase(newZone).catch((err) => {
      console.warn('Supabase shipping zone save notice:', err);
    });
    showNotification(`Shipping zone "${newZone.name}" created.`);
  };

  const updateShippingZone = (id: string, updates: Partial<ShippingRegionZone>) => {
    setShippingZones((prev) =>
      prev.map((zone) => {
        if (zone.id === id) {
          const updated = { ...zone, ...updates };
          saveShippingZoneToSupabase(updated).catch((err) => {
            console.warn('Supabase shipping zone update notice:', err);
          });
          return updated;
        }
        return zone;
      })
    );
    showNotification('Shipping zone updated.');
  };

  const deleteShippingZone = (id: string) => {
    setShippingZones((prev) => prev.filter((zone) => zone.id !== id));
    deleteShippingZoneFromSupabase(id).catch((err) => {
      console.warn('Supabase shipping zone delete notice:', err);
    });
    showNotification('Shipping zone removed.');
  };

  const addShippingMethod = (zoneId: string, methodData: Omit<ShippingMethodConfig, 'id'>) => {
    const newMethod: ShippingMethodConfig = {
      ...methodData,
      id: `method-${Date.now()}`,
      zoneId,
    };
    setShippingZones((prev) =>
      prev.map((zone) => {
        if (zone.id === zoneId) {
          return {
            ...zone,
            methods: [...zone.methods, newMethod],
          };
        }
        return zone;
      })
    );
    saveShippingMethodToSupabase(zoneId, newMethod).catch((err) => {
      console.warn('Supabase shipping method save notice:', err);
    });
    showNotification(`Shipping method "${newMethod.name}" added.`);
  };

  const updateShippingMethod = (zoneId: string, methodId: string, updates: Partial<ShippingMethodConfig>) => {
    setShippingZones((prev) =>
      prev.map((zone) => {
        if (zone.id === zoneId) {
          return {
            ...zone,
            methods: zone.methods.map((m) => {
              if (m.id === methodId) {
                const updated = { ...m, ...updates };
                saveShippingMethodToSupabase(zoneId, updated).catch((err) => {
                  console.warn('Supabase shipping method update notice:', err);
                });
                return updated;
              }
              return m;
            }),
          };
        }
        return zone;
      })
    );
    showNotification('Shipping method updated.');
  };

  const deleteShippingMethod = (zoneId: string, methodId: string) => {
    setShippingZones((prev) =>
      prev.map((zone) => {
        if (zone.id === zoneId) {
          return {
            ...zone,
            methods: zone.methods.filter((m) => m.id !== methodId),
          };
        }
        return zone;
      })
    );
    deleteShippingMethodFromSupabase(methodId).catch((err) => {
      console.warn('Supabase shipping method delete notice:', err);
    });
    showNotification('Shipping method removed.');
  };

  const getShippingMethodsForCountry = (countryName: string): ShippingMethodConfig[] => {
    if (!countryName) return [];
    const normalized = countryName.trim().toLowerCase();

    // Look for a zone that explicitly contains this country
    let matchingZone = shippingZones.find((zone) =>
      zone.countries.some((c) => c.trim().toLowerCase() === normalized)
    );

    // If not found, match by region fallback
    if (!matchingZone) {
      matchingZone = shippingZones.find((zone) =>
        zone.name.toLowerCase().includes('rest of world') ||
        zone.name.toLowerCase().includes('international') ||
        zone.name.toLowerCase().includes('global')
      );
    }

    // Default to the first zone if none match
    if (!matchingZone && shippingZones.length > 0) {
      matchingZone = shippingZones[shippingZones.length - 1];
    }

    return matchingZone ? matchingZone.methods.filter((m) => m.isActive) : [];
  };

  // Newsletter Patron Registry Operation
  const subscribeNewsletter = async (
    email: string,
    country?: string
  ): Promise<{ success: boolean; message: string; alreadySubscribed?: boolean }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, message: 'Please enter a valid email address.' };
    }

    const existing = newsletterSubscribers.find((s) => s.email.toLowerCase() === cleanEmail);
    if (existing) {
      return {
        success: true,
        message: 'You are already registered in the GEMUZU Private Patron Registry.',
        alreadySubscribed: true,
      };
    }

    const newSub: NewsletterSubscriber = {
      id: `sub-${Date.now()}`,
      email: cleanEmail,
      country: country || 'International',
      source: 'footer',
      status: 'Subscribed',
      createdAt: new Date().toISOString(),
    };

    setNewsletterSubscribers((prev) => [newSub, ...prev]);

    try {
      await saveNewsletterToSupabase(newSub);
    } catch (err) {
      console.warn('Supabase newsletter subscribe notice:', err);
    }

    showNotification('Welcome to the GEMUZU Private Patron Registry.');
    return {
      success: true,
      message: 'Thank you for registering. You will receive private product releases and clinical announcements.',
    };
  };

  const openModal = (modalName: string) => {
    const blockedPublicModals = new Set(['customer-auth', 'customer-track', 'customer-recovery']);
    if (blockedPublicModals.has(modalName)) {
      return;
    }
    if (modalName === 'customer-dashboard') {
      if (!customerUser || customerUser.role !== 'admin' || !isAuthorizedOwnerEmail(customerUser.email)) {
        return;
      }
    }
    setActiveModal(modalName);
  };

  const closeModal = () => {
    setActiveModal(null);
  };

  // Analytics calculation
  const analytics = useMemo(() => {
    const totalSalesByCurrency: Record<CurrencyCode, number> = {
      USD: 0,
      GBP: 0,
      NGN: 0,
      EUR: 0,
      CAD: 0,
    };

    orders.forEach((ord) => {
      if (ord.paymentStatus === 'Paid') {
        totalSalesByCurrency[ord.currency] = (totalSalesByCurrency[ord.currency] || 0) + ord.totalAmount;
      }
    });

    const pendingBankVerificationCount = orders.filter(
      (o) => o.paymentMethod === 'bank_transfer' && o.paymentStatus === 'Payment Under Review'
    ).length;

    return {
      pageViews,
      waitlistCount: waitlist.length,
      reservationCount: reservations.filter((r) => r.paymentStatus === 'Confirmed' || r.paymentStatus === 'Pending').length,
      refundedCount: reservations.filter((r) => r.refundStatus === 'Requested' || r.refundStatus === 'Completed').length,
      inquiriesCount: inquiries.length,
      unreadInquiriesCount: inquiries.filter((i) => i.status === 'Unread').length,
      totalOrdersCount: orders.length,
      pendingBankVerificationCount,
      totalSalesByCurrency,
    };
  }, [pageViews, waitlist, reservations, inquiries, orders]);

  return (
    <AppContext.Provider
      value={{
        selectedCurrency,
        setCurrency: setSelectedCurrency,
        currencyConfig: CURRENCIES[selectedCurrency] || CURRENCIES.USD,
        formatPrice,
        getProductPrice,

        products,
        addProduct,
        updateProduct,
        deleteProduct,
        selectedProduct,
        setSelectedProduct,

        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        cartCount,
        cartSubtotal,
        promoCode,
        setPromoCode,
        discountAmount,
        applyPromoCode,

        orders,
        addOrder,
        updateOrderStatus,
        verifyBankTransferPayment,
        submitOrderRefundRequest,
        processAdminRefund,
        selectedOrder,
        setSelectedOrder,

        customerUser,
        setCustomerUser,
        customerLogout,
        updateCustomerProfile,

        currentRoute,
        navigateTo,

        reviews,
        addReview,

        chatMessages,
        sendChatMessage,
        isChatOpen,
        setIsChatOpen,

        waitlist,
        addWaitlistEntry,
        reservations,
        addReservation,
        requestRefund,
        refundReservation,
        lastReservation,
        setLastReservation,

        inquiries,
        addInquiry,
        updateInquiryStatus,
        deleteInquiry,

        stages,
        updateStage,
        isReservationLive,
        setIsReservationLive,

        shippingZones,
        addShippingZone,
        updateShippingZone,
        deleteShippingZone,
        addShippingMethod,
        updateShippingMethod,
        deleteShippingMethod,
        getShippingMethodsForCountry,

        newsletterSubscribers,
        subscribeNewsletter,

        storeSettings,
        updateStoreSettings,
        exchangeRates,
        adminCustomers,
        refreshAdminDataFromSupabase,

        activeModal,
        openModal,
        closeModal,

        notification,
        showNotification,
        analytics,
        supabaseStatus: getSupabaseStatus(),
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
