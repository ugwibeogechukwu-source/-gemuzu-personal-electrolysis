export type CurrencyCode = 'USD' | 'GBP' | 'NGN' | 'EUR' | 'CAD';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  flag: string;
  reservationAmount: number;
  formattedAmount: string;
}

export interface WaitlistEntry {
  id: string;
  fullName: string;
  email: string;
  country: string;
  interestReason?: string;
  consentUpdates: boolean;
  createdAt: string;
  queueNumber: number;
}

export type PaymentStatus = 'Pending' | 'Confirmed' | 'Failed';
export type RefundStatus = 'None' | 'Requested' | 'Completed';

export interface ReservationRecord {
  id: string;
  reservationNumber: string;
  fullName: string;
  email: string;
  country: string;
  amount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  refundStatus: RefundStatus;
  refundRequestDate?: string;
  refundCompletionDate?: string;
  notes?: string;
  createdAt: string;
  currency?: string;
  formattedAmount?: string;
}

export interface DevelopmentStage {
  id: number;
  title: string;
  stageName: string;
  status: 'Active' | 'Upcoming' | 'Completed';
  headline: string;
  description: string;
  details: string[];
  lastUpdated: string;
}

export interface SiteSettings {
  reservationProgramActive: boolean; // Controls whether payment checkout is live or in waitlist-preview
  activeNotice: string;
}

export type InquiryStatus = 'Unread' | 'In Review' | 'Responded' | 'Archived';

export interface ContactMessage {
  id: string;
  fullName: string;
  email: string;
  country: string;
  subject: string;
  message: string;
  status: InquiryStatus;
  adminNotes?: string;
  respondedAt?: string;
  createdAt: string;
}

// ==========================================
// E-COMMERCE TYPES & MODELS
// ==========================================

export type ProductCategory = 'System' | 'Accessories' | 'Care' | 'Protection';
export type ProductAvailability =
  | 'In Development'
  | 'Coming Soon'
  | 'In Stock'
  | 'Pre-Order'
  | 'Low Stock'
  | 'Sold Out';

export interface Product {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: ProductCategory;
  prices: Record<CurrencyCode, number>;
  compareAtPrices?: Record<CurrencyCode, number>;
  inventoryCount: number;
  availability: ProductAvailability;
  image: string;
  gallery: string[];
  description: string;
  features: string[];
  benefits: string[];
  specifications: Record<string, string>;
  instructions: string[];
  rating: number;
  reviewCount: number;
  badge?: string;
  isActive: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  stateOrProvince: string;
  postalCode: string;
  country: string;
  deliveryNotes?: string;
}

export type PaymentMethodType = 'paystack' | 'stripe' | 'bank_transfer';

export type PaymentPlanType = 'full' | '2_instalments' | '3_instalments';

export type OrderPaymentStatus =
  | 'Pending'
  | 'Payment Under Review'
  | 'Partially Paid'
  | 'Paid'
  | 'Failed'
  | 'Refunded';

export type OrderDeliveryStatus =
  | 'Order Placed'
  | 'Payment Received'
  | 'Payment Verified'
  | 'Awaiting Further Instalment'
  | 'Fully Paid'
  | 'Processing'
  | 'Manufacturing/Procurement'
  | 'Ready for Dispatch'
  | 'Dispatched'
  | 'In Transit'
  | 'Delivered'
  | 'Cancelled';

export type OrderRefundStatus =
  | 'None'
  | 'Requested'
  | 'In Review'
  | 'Approved'
  | 'Rejected'
  | 'Completed';

export interface InstalmentScheduleItem {
  instalmentNumber: number;
  label: string;
  percentage: number;
  amount: number;
  dueDate: string;
  status: 'Pending' | 'Payment Under Review' | 'Paid';
  paidAt?: string;
  reference?: string;
  receiptNumber?: string;
}

export interface OrderInstalmentPayment {
  id: string;
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  paymentPlan: PaymentPlanType;
  instalmentNumber: number;
  totalInstalments: number;
  amount: number;
  currency: CurrencyCode;
  paymentMethod: PaymentMethodType | string;
  providerReference: string;
  receiptNumber: string;
  status: 'Pending' | 'Payment Under Review' | 'Paid' | 'Failed';
  outstandingBalanceAfter: number;
  paidAt?: string;
  verifiedBy?: string;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  title: string;
  category: string;
  quantity: number;
  unitPrice: number;
  currency: CurrencyCode;
  image: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customer: ShippingAddress;
  items: OrderItem[];
  currency: CurrencyCode;
  subtotal: number;
  discount: number;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethodType;
  paymentMethodTitle: string;
  paymentPlan?: PaymentPlanType;
  totalPaid?: number;
  outstandingBalance?: number;
  completedInstalments?: number;
  totalInstalments?: number;
  nextPaymentAmount?: number;
  nextPaymentDueDate?: string;
  instalmentSchedule?: InstalmentScheduleItem[];
  paymentHistory?: OrderInstalmentPayment[];
  paymentStatus: OrderPaymentStatus;
  paymentReference?: string;
  proofOfPaymentUrl?: string;
  proofUploadedAt?: string;
  bankVerificationNotes?: string;
  orderStatus: OrderDeliveryStatus;
  courierName?: string;
  trackingNumber?: string;
  estimatedDelivery?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  refundStatus: OrderRefundStatus;
  refundReason?: string;
  refundRequestedAt?: string;
  refundCompletedAt?: string;
  refundNotes?: string;
}

export type UserRole = 'user' | 'admin';

export type CustomerNavTab =
  | 'home'
  | 'shop'
  | 'track_order'
  | 'account'
  | 'orders'
  | 'order_history'
  | 'support'
  | 'logout';

export interface CustomerProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  country?: string;
  role?: UserRole;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  stateOrProvince?: string;
  postalCode?: string;
  savedAddresses?: ShippingAddress[];
  createdAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  country: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface SupportChatMessage {
  id: string;
  sender: 'customer' | 'support' | 'system';
  senderName: string;
  senderEmail?: string;
  message: string;
  timestamp: string;
  read: boolean;
  orderNumberRef?: string;
}

export interface BankAccountDetails {
  country: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  sortCode: string;
  iban?: string;
  swiftBic?: string;
  currency: string;
  instructions: string;
}

export interface StoreSettings {
  whatsappPhone: string;
  supportEmail: string;
  nigeriaBank: BankAccountDetails;
  internationalBank: BankAccountDetails;
  updatedAt?: string;
}

export interface ShippingMethodConfig {
  id: string;
  zoneId?: string;
  name: string; // e.g. "Standard Tracked Express", "DHL Express Priority Courier"
  code: string; // e.g. "standard", "priority", "express"
  courierName: string; // e.g. "GIG Logistics / DHL Nigeria", "DHL Express International"
  carrier?: string;
  estimatedDays: string; // e.g. "3 - 5 business days", "1 - 3 business days"
  rates: Record<CurrencyCode, number>;
  freeThreshold?: Record<CurrencyCode, number>;
  freeAboveThreshold?: Record<CurrencyCode, number>;
  isActive: boolean;
}

export interface ShippingRegionZone {
  id: string;
  name: string; // e.g. "Nigeria Domestic", "United Kingdom & Ireland", "North America"
  description?: string;
  countries: string[]; // List of country names in this zone
  isActive: boolean;
  methods: ShippingMethodConfig[];
  createdAt?: string;
  updatedAt?: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  country?: string;
  status: 'Subscribed' | 'Unsubscribed';
  source: string;
  createdAt: string;
}

export type WholesaleApplicationStatus = 'Pending' | 'Under Review' | 'Approved' | 'Rejected';

export interface WholesaleApplication {
  id: string;
  referenceCode: string;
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
  status: WholesaleApplicationStatus;
  adminNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt?: string;
}
