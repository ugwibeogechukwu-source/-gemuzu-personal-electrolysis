import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { COUNTRIES } from '../data/initialData';
import { PaymentMethodType, ShippingAddress, CurrencyCode, ShippingMethodConfig, PaymentPlanType } from '../types';
import { buildInstalmentSchedule, getInstalmentCount, getPaymentPlanLabel } from '../lib/instalments';
import {
  Lock,
  X,
  CreditCard,
  Building2,
  Upload,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Info,
  Calendar,
} from 'lucide-react';

export const CheckoutModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    cart,
    cartSubtotal,
    discountAmount,
    selectedCurrency,
    formatPrice,
    getProductPrice,
    addOrder,
    openModal,
    customerUser,
    getShippingMethodsForCountry,
    storeSettings,
  } = useApp();

  const [checkoutStep, setCheckoutStep] = useState<'address' | 'payment' | 'review'>('address');

  // Customer & Shipping Address Form
  const [fullName, setFullName] = useState(customerUser?.fullName || '');
  const [email, setEmail] = useState(customerUser?.email || '');
  const [phone, setPhone] = useState(customerUser?.phone || '');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateOrProvince, setStateOrProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState(
    selectedCurrency === 'NGN' ? 'Nigeria' : selectedCurrency === 'GBP' ? 'United Kingdom' : 'United States'
  );
  const [deliveryNotes, setDeliveryNotes] = useState('');

  // Shipping Method
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'priority'>('standard');
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');

  // Configured Dynamic Shipping Methods for Selected Country
  const configuredShippingMethods = useMemo(() => {
    return getShippingMethodsForCountry(country);
  }, [country, getShippingMethodsForCountry]);

  // Keep selectedMethodId matched to active zone methods
  useEffect(() => {
    if (configuredShippingMethods.length > 0) {
      if (!selectedMethodId || !configuredShippingMethods.some((m: ShippingMethodConfig) => m.id === selectedMethodId)) {
        setSelectedMethodId(configuredShippingMethods[0].id);
      }
    }
  }, [configuredShippingMethods, selectedMethodId]);

  const activeShippingConfig = configuredShippingMethods.find((m: ShippingMethodConfig) => m.id === selectedMethodId);

  // Payment Selection & Instalment Plan
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('bank_transfer');
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlanType>('full');
  const [gatewayConfig, setGatewayConfig] = useState<{ paystackConfigured: boolean; stripeConfigured: boolean }>({
    paystackConfigured: false,
    stripeConfigured: false,
  });

  useEffect(() => {
    if (activeModal !== 'checkout') return;
    fetch('/api/payments/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg) => {
        if (cfg) {
          setGatewayConfig({
            paystackConfigured: Boolean(cfg.paystackConfigured),
            stripeConfigured: Boolean(cfg.stripeConfigured),
          });
        }
      })
      .catch(() => {});
  }, [activeModal]);

  // Bank Transfer Proof of Payment Upload
  const [proofImage, setProofImage] = useState<string | null>(null);
  const [proofFileName, setProofFileName] = useState<string | null>(null);
  const [bankSenderName, setBankSenderName] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const shippingFee = useMemo(() => {
    if (activeShippingConfig) {
      const thresholds = activeShippingConfig.freeAboveThreshold || activeShippingConfig.freeThreshold;
      const freeThreshold = thresholds?.[selectedCurrency];
      if (freeThreshold !== undefined && freeThreshold > 0 && cartSubtotal >= freeThreshold) {
        return 0;
      }
      const rate = activeShippingConfig.rates[selectedCurrency] ?? activeShippingConfig.rates.USD ?? 0;
      return rate > 0 ? rate : 0;
    }
    return 0;
  }, [activeShippingConfig, selectedCurrency, cartSubtotal]);

  const isShippingRatePending = shippingFee === 0 && !(
    activeShippingConfig &&
    ((activeShippingConfig.freeAboveThreshold || activeShippingConfig.freeThreshold)?.[selectedCurrency] || 0) > 0 &&
    cartSubtotal >= ((activeShippingConfig.freeAboveThreshold || activeShippingConfig.freeThreshold)?.[selectedCurrency] || 0)
  );

  const totalAmount = Math.max(0, cartSubtotal - discountAmount) + shippingFee;

  const instalmentSchedule = useMemo(
    () => buildInstalmentSchedule(totalAmount, paymentPlan, selectedCurrency),
    [totalAmount, paymentPlan, selectedCurrency]
  );
  const dueToday = instalmentSchedule[0]?.amount ?? totalAmount;
  const remainingScheduledBalance = Math.max(0, totalAmount - dueToday);
  const totalInstalments = getInstalmentCount(paymentPlan);

  if (activeModal !== 'checkout' || cart.length === 0) return null;

  // Handle proof file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setFormError('Transfer proof image must be less than 5MB.');
        return;
      }
      setProofFileName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProofImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNextToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!fullName.trim() || !email.trim() || !phone.trim() || !addressLine1.trim() || !city.trim()) {
      setFormError('Please fill out all mandatory delivery address fields.');
      return;
    }

    setCheckoutStep('payment');
  };

  const handleFinalPlaceOrder = async () => {
    setFormError(null);

    if (paymentMethod === 'bank_transfer' && !proofImage) {
      setFormError('Please upload your bank transfer payment proof receipt to enable order verification.');
      return;
    }

    setIsSubmitting(true);

    try {
      const paymentTitles: Record<PaymentMethodType, string> = {
        paystack: 'Paystack Payment Gateway (Nigeria / Multi-Currency)',
        stripe: 'International Card (Stripe SSL Tokenized)',
        bank_transfer: selectedCurrency === 'NGN' ? 'Direct Bank Transfer (Nigeria / NGN)' : 'Direct Bank Transfer (UK / International)',
      };

      const shippingData: ShippingAddress = {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        addressLine1: addressLine1.trim(),
        addressLine2: addressLine2.trim() || undefined,
        city: city.trim(),
        stateOrProvince: stateOrProvince.trim(),
        postalCode: postalCode.trim(),
        country,
        deliveryNotes: deliveryNotes.trim() || undefined,
      };

      const orderItems = cart.map((item) => ({
        productId: item.product.id,
        title: item.product.title,
        category: item.product.category,
        quantity: item.quantity,
        unitPrice: getProductPrice(item.product, selectedCurrency),
        currency: selectedCurrency,
        image: item.product.image,
      }));

      // Determine truthful initial payment status (never falsely mark 'Paid' without verified server confirmation)
      const selectedShippingLabel = activeShippingConfig
        ? `${activeShippingConfig.carrier || activeShippingConfig.courierName} - ${activeShippingConfig.name} (${activeShippingConfig.estimatedDays})`
        : shippingMethod === 'priority'
        ? 'Planned Priority Delivery (Pending Launch)'
        : 'Planned Standard Delivery (Pending Launch)';

      const orderNoteParts: string[] = [];
      if (deliveryNotes) orderNoteParts.push(deliveryNotes);
      if (paymentMethod === 'bank_transfer' && (bankSenderName || fullName)) {
        orderNoteParts.push(`Bank transfer by: ${bankSenderName || fullName}`);
      }
      orderNoteParts.push(`Shipping: ${selectedShippingLabel}`);

      const initialPaymentStatus = paymentMethod === 'bank_transfer' ? 'Payment Under Review' : 'Pending';
      const initialRef =
        paymentMethod === 'bank_transfer'
          ? `BT-REF-${Math.floor(10000 + Math.random() * 90000)}`
          : `PEND-${Date.now().toString().slice(-6)}`;

      const createdOrder = await addOrder({
        customer: shippingData,
        items: orderItems,
        currency: selectedCurrency,
        subtotal: cartSubtotal,
        discount: discountAmount,
        shippingFee,
        totalAmount,
        paymentMethod,
        paymentMethodTitle: paymentTitles[paymentMethod],
        paymentReference: initialRef,
        paymentStatus: initialPaymentStatus,
        orderStatus: 'Order Placed',
        proofOfPaymentUrl: proofImage || undefined,
        notes: `${orderNoteParts.join(' | ')} | Plan: ${getPaymentPlanLabel(paymentPlan)}`,
        paymentPlan,
        instalmentSchedule,
      });

      // If Paystack live keys are configured on server, initialize hosted checkout redirect for dueToday
      if (paymentMethod === 'paystack' && gatewayConfig.paystackConfigured) {
        const callbackUrl = `${window.location.origin}/?payment_verify=paystack&order=${encodeURIComponent(createdOrder.orderNumber)}`;
        const initRes = await fetch('/api/payments/paystack/initialize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: shippingData.email,
            amount: dueToday,
            currency: selectedCurrency,
            orderNumber: createdOrder.orderNumber,
            paymentPlan,
            instalmentNumber: 1,
            totalInstalments,
            callbackUrl,
          }),
        });
        const initData = await initRes.json();
        if (initData.success && initData.authorizationUrl) {
          window.location.href = initData.authorizationUrl;
          return;
        }
        setIsSubmitting(false);
        setFormError(initData.message || 'Could not initialize Paystack checkout. Your order remains Pending until payment is completed.');
        return;
      }

      // If Stripe live keys are configured on server, initialize hosted Stripe Checkout redirect for dueToday
      if (paymentMethod === 'stripe' && gatewayConfig.stripeConfigured) {
        const successUrl = `${window.location.origin}/?payment_verify=stripe&session_id={CHECKOUT_SESSION_ID}&order=${encodeURIComponent(createdOrder.orderNumber)}`;
        const cancelUrl = `${window.location.origin}/?payment_cancelled=${encodeURIComponent(createdOrder.orderNumber)}`;
        const initRes = await fetch('/api/payments/stripe/create-checkout-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: shippingData.email,
            amount: dueToday,
            currency: selectedCurrency,
            orderNumber: createdOrder.orderNumber,
            paymentPlan,
            instalmentNumber: 1,
            totalInstalments,
            items: orderItems,
            successUrl,
            cancelUrl,
          }),
        });
        const initData = await initRes.json();
        if (initData.success && initData.url) {
          window.location.href = initData.url;
          return;
        }
        setIsSubmitting(false);
        setFormError(initData.message || 'Could not initialize Stripe checkout. Your order remains Pending until payment is completed.');
        return;
      }

      setIsSubmitting(false);
      closeModal();
      openModal('order-confirmation');
    } catch (err: any) {
      setIsSubmitting(false);
      setFormError('Unable to process order. Please check your network and try again.');
    }
  };

  const bankInfo = country === 'Nigeria' ? storeSettings.nigeriaBank : storeSettings.internationalBank;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 border border-[#E8E3D7] shadow-2xl relative my-auto max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#F0EBE1] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#FAF9F6] border border-[#C5A059] flex items-center justify-center text-[#C5A059]">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif text-xl text-[#2C2D30] font-normal">
                Checkout Preview (Pre-Launch Test Mode)
              </h3>
              <span className="text-[10px] uppercase tracking-wider text-[#A17D38]">
                In Development · Payment &amp; Shipping Preview Only
              </span>
            </div>
          </div>

          <button
            onClick={closeModal}
            className="p-1 text-stone-400 hover:text-stone-700"
            aria-label="Close checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="py-3 border-b border-[#F0EBE1] flex items-center justify-between text-[11px] sm:text-xs font-medium shrink-0 gap-1 sm:gap-2">
          <div className={`flex items-center gap-1 sm:gap-1.5 shrink-0 ${checkoutStep === 'address' ? 'text-[#A17D38] font-semibold' : 'text-stone-400'}`}>
            <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[10px]">1</span>
            <span className="hidden sm:inline">Delivery Address</span>
            <span className="sm:hidden">Address</span>
          </div>
          <span className="flex-1 h-px bg-stone-200 mx-1 sm:mx-2" aria-hidden="true" />
          <div className={`flex items-center gap-1 sm:gap-1.5 shrink-0 ${checkoutStep === 'payment' ? 'text-[#A17D38] font-semibold' : 'text-stone-400'}`}>
            <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[10px]">2</span>
            <span className="hidden sm:inline">Payment Method</span>
            <span className="sm:hidden">Payment</span>
          </div>
          <span className="flex-1 h-px bg-stone-200 mx-1 sm:mx-2" aria-hidden="true" />
          <div className={`flex items-center gap-1 sm:gap-1.5 shrink-0 ${checkoutStep === 'review' ? 'text-[#A17D38] font-semibold' : 'text-stone-400'}`}>
            <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[10px]">3</span>
            <span className="hidden sm:inline">Confirmation</span>
            <span className="sm:hidden">Review</span>
          </div>
        </div>

        {formError && (
          <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto py-4 space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-[#FAF8F3] border border-[#E5C07B]/50 text-[#595B64] text-[11px] flex items-start gap-2">
            <Info className="w-4 h-4 text-[#C5A059] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[#2C2D30]">Pre-Launch Preview Mode:</strong> The GEMUZU Personal Electrolysis Device is currently in development. Gateways (Paystack, Stripe, Bank Transfer) are in preview/test configuration until commercial launch.
            </span>
          </div>
          
          {/* STEP 1: DELIVERY ADDRESS */}
          {checkoutStep === 'address' && (
            <form id="address-form" onSubmit={handleNextToPayment} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-[#2C2D30] tracking-wider">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Adebayo Adeleke"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] focus:bg-white text-xs text-[#2C2D30]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-[#2C2D30] tracking-wider">
                    Email Address (for Receipt & Tracking) *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="patron@domain.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] focus:bg-white text-xs text-[#2C2D30]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-[#2C2D30] tracking-wider">
                    Telephone (with Country Code) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 803 000 0000 or +44 7700..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] focus:bg-white text-xs text-[#2C2D30]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-[#2C2D30] tracking-wider">
                    Destination Country *
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30]"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-[#2C2D30] tracking-wider">
                  Street Address & Apartment / Suite *
                </label>
                <input
                  type="text"
                  required
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  placeholder="e.g. 14 Admiralty Way, Lekki Phase 1"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] focus:bg-white text-xs text-[#2C2D30]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-[#2C2D30] tracking-wider">
                    City / Town *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Lagos or London"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-[#2C2D30] tracking-wider">
                    State / Region
                  </label>
                  <input
                    type="text"
                    value={stateOrProvince}
                    onChange={(e) => setStateOrProvince(e.target.value)}
                    placeholder="e.g. Lagos State or Greater London"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-[#2C2D30] tracking-wider">
                    Postal / Zip Code
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="e.g. 105102 or W8 4DB"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30]"
                  />
                </div>
              </div>

              {/* Shipping Method Selector */}
              <div className="space-y-2 pt-2 border-t border-[#F0EBE1]">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] uppercase font-bold text-[#2C2D30] tracking-wider block">
                    Select Shipping Method *
                  </label>
                  <span className="text-[10px] text-[#878A94]">
                    Destination: <strong className="text-[#A17D38]">{country}</strong>
                  </span>
                </div>

                {configuredShippingMethods.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {configuredShippingMethods.map((m: ShippingMethodConfig) => {
                      const isSelected = selectedMethodId === m.id;
                      const thresholds = m.freeAboveThreshold || m.freeThreshold;
                      const freeThreshold = thresholds?.[selectedCurrency];
                      const meetsFreeThreshold =
                        freeThreshold !== undefined && freeThreshold > 0 && cartSubtotal >= freeThreshold;
                      const rawRate = m.rates[selectedCurrency] ?? m.rates.USD ?? 0;
                      const isPendingRate = !meetsFreeThreshold && rawRate <= 0;
                      const cost = meetsFreeThreshold ? 0 : rawRate;

                      return (
                        <div
                          key={m.id}
                          onClick={() => setSelectedMethodId(m.id)}
                          className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                            isSelected
                              ? 'border-[#C5A059] bg-[#FAF8F3] shadow-xs ring-1 ring-[#C5A059]'
                              : 'border-[#EAE6DD] hover:border-stone-300 bg-white'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-xs text-[#2C2D30]">{m.name}</span>
                              <span className="text-[9px] uppercase px-1.5 py-0.5 bg-[#2C2D30]/5 text-[#595B64] rounded font-medium">
                                {m.carrier || m.courierName}
                              </span>
                            </div>
                            <span className="text-[10px] text-[#878A94] block mt-0.5">
                              {m.estimatedDays}
                            </span>
                          </div>

                          <div className="shrink-0">
                            {meetsFreeThreshold ? (
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                                FREE
                              </span>
                            ) : isPendingRate ? (
                              <span className="text-[11px] font-bold text-[#A17D38] bg-[#FAF8F3] border border-[#E5C07B]/50 px-2 py-0.5 rounded-full">
                                TBD
                              </span>
                            ) : (
                              <span className="text-xs font-bold text-[#A17D38]">
                                +{formatPrice(cost, selectedCurrency)}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl border border-[#C5A059] bg-[#FAF8F3] flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-xs text-[#2C2D30] block">Shipping Rate Pending Launch Confirmation</span>
                      <span className="text-[10px] text-[#878A94]">Courier options and delivery fees will be confirmed prior to dispatch</span>
                    </div>
                    <span className="text-[11px] font-bold text-[#A17D38] bg-white border border-[#E5C07B]/50 px-2 py-0.5 rounded-full shrink-0">
                      TBD
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-[#2C2D30] tracking-wider">
                  Special Delivery Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="Gate code, concierge instructions, or preferred delivery timing"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs text-[#2C2D30]"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-3 rounded-full text-xs uppercase tracking-wider font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <span>Continue to Payment Options</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: PAYMENT PLAN, METHOD & BANK TRANSFER PROOF */}
          {checkoutStep === 'payment' && (
            <div className="space-y-5">
              {/* PAYMENT PLAN SELECTOR (Full / 2 Instalments / 3 Instalments) */}
              <div className="space-y-2.5">
                <span className="text-[10px] uppercase font-bold text-[#2C2D30] tracking-wider block">
                  1. Choose Your Payment Plan:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {([
                    {
                      id: 'full' as PaymentPlanType,
                      title: 'Pay in Full',
                      tag: '100% Today',
                      desc: 'Single payment. Order marked Fully Paid upon confirmation.',
                    },
                    {
                      id: '2_instalments' as PaymentPlanType,
                      title: '2 Instalments',
                      tag: '50% / 50%',
                      desc: 'Split total into two equal scheduled payments.',
                    },
                    {
                      id: '3_instalments' as PaymentPlanType,
                      title: '3 Instalments',
                      tag: '~33% × 3',
                      desc: 'Three scheduled payments ending with exact balance.',
                    },
                  ]).map((planOpt) => {
                    const previewSchedule = buildInstalmentSchedule(totalAmount, planOpt.id, selectedCurrency);
                    const isSelected = paymentPlan === planOpt.id;
                    return (
                      <button
                        key={planOpt.id}
                        type="button"
                        onClick={() => setPaymentPlan(planOpt.id)}
                        className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#C5A059] bg-[#FAF8F3] ring-1 ring-[#C5A059]'
                            : 'border-[#EAE6DD] bg-white hover:border-stone-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-semibold text-xs text-[#2C2D30]">{planOpt.title}</span>
                            <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                              isSelected ? 'bg-[#2C2D30] text-[#E5C07B]' : 'bg-stone-100 text-stone-600'
                            }`}>
                              {planOpt.tag}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#595B64] mt-1.5 leading-snug">{planOpt.desc}</p>
                        </div>
                        <div className="mt-2.5 pt-2 border-t border-[#EAE6DD]/80 text-[11px] flex items-center justify-between">
                          <span className="text-[#878A94]">Due today:</span>
                          <strong className="text-[#A17D38] tabular-nums">
                            {formatPrice(previewSchedule[0]?.amount ?? totalAmount, selectedCurrency)}
                          </strong>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Exact Schedule Preview */}
                <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#2C2D30]">
                    <Calendar className="w-3.5 h-3.5 text-[#C5A059]" />
                    <span>Payment Schedule — {getPaymentPlanLabel(paymentPlan)}</span>
                  </div>
                  <div className="divide-y divide-[#EAE6DD]">
                    {instalmentSchedule.map((item) => (
                      <div key={item.instalmentNumber} className="py-1.5 flex items-center justify-between text-[11px] gap-2">
                        <span className="text-[#595B64]">
                          <strong className="text-[#2C2D30]">{item.label}</strong>
                          <span className="text-[#878A94] ml-2">
                            {item.instalmentNumber === 1
                              ? 'Due today'
                              : `Est. due ${new Date(item.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}
                          </span>
                        </span>
                        <span className="font-semibold text-[#2C2D30] tabular-nums shrink-0">
                          {formatPrice(item.amount, selectedCurrency)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-[#878A94] pt-1">
                    Estimated order-based international fulfilment and delivery timeframe: <strong>30–60 days</strong> following applicable payment and processing requirements.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] uppercase font-bold text-[#2C2D30] tracking-wider block">
                  2. Select Payment Gateway:
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {/* Paystack */}
                  <div
                    onClick={() => setPaymentMethod('paystack')}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                      paymentMethod === 'paystack'
                        ? 'border-[#C5A059] bg-[#FAF8F3] shadow-xs'
                        : 'border-[#EAE6DD] hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#0AA5FF]">Paystack</span>
                      <span className="text-[9px] uppercase font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                        {country === 'Nigeria' || selectedCurrency === 'NGN' ? 'Recommended' : 'Nigeria'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#595B64] mt-2">
                      Nigerian Cards, Bank Transfer &amp; USSD (Server Verified)
                    </p>
                  </div>

                  {/* Direct Bank Transfer */}
                  <div
                    onClick={() => setPaymentMethod('bank_transfer')}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                      paymentMethod === 'bank_transfer'
                        ? 'border-[#C5A059] bg-[#FAF8F3] shadow-xs'
                        : 'border-[#EAE6DD] hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#2C2D30] flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-[#C5A059]" />
                        Bank Transfer
                      </span>
                      <span className="text-[9px] uppercase font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded">
                        Proof Upload
                      </span>
                    </div>
                    <p className="text-[11px] text-[#595B64] mt-2">
                      Direct NGN NIP / UK Faster Payments Transfer
                    </p>
                  </div>

                  {/* Stripe Card */}
                  <div
                    onClick={() => setPaymentMethod('stripe')}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                      paymentMethod === 'stripe'
                        ? 'border-[#C5A059] bg-[#FAF8F3] shadow-xs'
                        : 'border-[#EAE6DD] hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#635BFF] flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5" />
                        Stripe
                      </span>
                      <span className="text-[9px] uppercase font-bold text-stone-600 bg-stone-100 px-1.5 py-0.5 rounded">
                        {country !== 'Nigeria' && selectedCurrency !== 'NGN' ? 'Recommended' : 'Global'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#595B64] mt-2">
                      International Cards (USD, GBP, EUR, CAD — Server Verified)
                    </p>
                  </div>
                </div>
              </div>

              {/* DIRECT BANK TRANSFER DETAILS & PROOF UPLOAD */}
              {paymentMethod === 'bank_transfer' && (
                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5C07B]/60 space-y-3.5">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#C5A059]" />
                    <span className="font-semibold text-xs text-[#2C2D30]">
                      Official GEMUZU Bank Transfer Coordinates:
                    </span>
                  </div>

                  {/* Placeholder Bank Information */}
                  <div className="p-3.5 rounded-xl bg-white border border-[#E8E3D7] space-y-1.5 font-mono text-[11px] text-[#2C2D30]">
                    <div className="flex justify-between">
                      <span className="text-[#878A94]">Bank:</span>
                      <strong className="font-sans">{bankInfo.bankName}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#878A94]">Account Name:</span>
                      <strong className="font-sans">{bankInfo.accountName}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#878A94]">Account Number:</span>
                      <strong className="text-[#A17D38] text-xs">{bankInfo.accountNumber}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#878A94]">Sort / Routing:</span>
                      <span>{bankInfo.sortCode}</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-stone-100">
                      <span className="text-[#878A94]">
                        {paymentPlan === 'full' ? 'Exact Total to Transfer:' : `Instalment 1 of ${totalInstalments} Due Today:`}
                      </span>
                      <strong className="text-sm text-[#2C2D30] font-sans">
                        {formatPrice(dueToday, selectedCurrency)}
                      </strong>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#595B64] leading-relaxed">
                    {bankInfo.instructions}
                  </p>

                  {/* Upload Receipt / Evidence Field */}
                  <div className="space-y-2 pt-1 border-t border-[#EAE6DD]">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-[#2C2D30] block">
                      Upload Proof of Payment (Transfer Slip / Screenshot) *
                    </label>

                    <div className="flex items-center gap-3">
                      <label className="px-4 py-2.5 rounded-xl bg-white border border-dashed border-[#C5A059] text-xs text-[#A17D38] hover:bg-[#FAF8F3] transition-colors cursor-pointer flex items-center gap-2 shadow-xs">
                        <Upload className="w-4 h-4" />
                        <span>{proofFileName ? 'Replace Receipt' : 'Choose Receipt Image (PNG / JPG)'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                      </label>

                      {proofFileName && (
                        <span className="text-[11px] text-emerald-700 font-medium truncate max-w-[200px]">
                          ✓ {proofFileName}
                        </span>
                      )}
                    </div>

                    {proofImage && (
                      <div className="mt-2 p-2 rounded-xl border border-[#DCD7CD] bg-white inline-block">
                        <img
                          src={proofImage}
                          alt="Proof preview"
                          className="max-h-32 rounded-lg object-contain"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* GATEWAY CHECKOUT STATUS (Paystack / Stripe Hosted Flow) */}
              {(paymentMethod === 'stripe' || paymentMethod === 'paystack') && (
                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-[#2C2D30]">
                      {paymentMethod === 'paystack' ? 'Paystack Hosted Checkout' : 'Stripe Hosted Checkout'}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-emerald-700">
                      <Lock className="w-3 h-3" />
                      PCI-DSS Compliant
                    </span>
                  </div>

                  {(paymentMethod === 'paystack' ? gatewayConfig.paystackConfigured : gatewayConfig.stripeConfigured) ? (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
                      <p className="font-semibold flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-700" />
                        Live {paymentMethod === 'paystack' ? 'Paystack' : 'Stripe'} Gateway Active
                      </p>
                      <p className="text-[11px] leading-relaxed">
                        After reviewing your order, clicking Confirm will redirect you securely to {paymentMethod === 'paystack' ? 'Paystack' : 'Stripe'} to authorize payment. Your order is marked Paid automatically upon server-side confirmation.
                      </p>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
                      <p className="font-semibold flex items-center gap-1.5">
                        <Info className="w-4 h-4 text-amber-700 shrink-0" />
                        Online {paymentMethod === 'paystack' ? 'Paystack' : 'Stripe'} Merchant Keys Pending Configuration
                      </p>
                      <p className="text-[11px] leading-relaxed">
                        Instant card redirect is awaiting server merchant key configuration. We recommend selecting{' '}
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('bank_transfer')}
                          className="underline font-semibold text-[#2C2D30] cursor-pointer"
                        >
                          Direct Bank Transfer (with proof upload)
                        </button>{' '}
                        for immediate verification, or place the order now as <strong>Pending Payment</strong> to receive an official payment link from our desk.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('address')}
                  className="text-xs text-[#878A94] hover:underline"
                >
                  ← Back to Delivery Address
                </button>

                <button
                  type="button"
                  onClick={() => setCheckoutStep('review')}
                  className="px-6 py-3 rounded-full text-xs uppercase tracking-wider font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
                >
                  <span>Review Final Order</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>
          )}

          {/* STEP 3: ORDER REVIEW & PLACE ORDER */}
          {checkoutStep === 'review' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-3">
                <h4 className="font-serif text-base text-[#2C2D30] font-medium">
                  Order Summary
                </h4>

                <div className="divide-y divide-[#F0EBE1] text-xs">
                  {cart.map((item) => (
                    <div key={item.product.id} className="py-2 flex items-center justify-between">
                      <span className="text-[#595B64]">
                        {item.quantity}x {item.product.title}
                      </span>
                      <span className="font-semibold text-[#2C2D30] tabular-nums">
                        {formatPrice(getProductPrice(item.product, selectedCurrency) * item.quantity, selectedCurrency)}
                      </span>
                    </div>
                  ))}

                  {discountAmount > 0 && (
                    <div className="py-2 flex justify-between text-emerald-700">
                      <span>Promo Discount</span>
                      <span>-{formatPrice(discountAmount, selectedCurrency)}</span>
                    </div>
                  )}

                  <div className="py-2 flex justify-between gap-2 text-[#878A94]">
                    <span className="truncate">Planned Shipping ({activeShippingConfig?.name || 'Pending Confirmation'})</span>
                    <span className={shippingFee === 0 ? 'text-[#A17D38] font-semibold shrink-0' : 'text-[#2C2D30] font-semibold shrink-0'}>
                      {isShippingRatePending ? 'TBD' : shippingFee === 0 ? 'FREE' : formatPrice(shippingFee, selectedCurrency)}
                    </span>
                  </div>

                  <div className="py-2 flex justify-between text-xs text-[#595B64]">
                    <span>Total Order Value</span>
                    <span className="font-semibold text-[#2C2D30] tabular-nums">
                      {formatPrice(totalAmount, selectedCurrency)}
                    </span>
                  </div>

                  <div className="py-2 flex justify-between text-xs text-[#595B64]">
                    <span>Selected Payment Plan</span>
                    <span className="font-semibold text-[#2C2D30]">
                      {getPaymentPlanLabel(paymentPlan)}
                    </span>
                  </div>

                  {remainingScheduledBalance > 0 && (
                    <div className="py-2 flex justify-between text-xs text-[#878A94]">
                      <span>Remaining Scheduled Balance (after Instalment 1)</span>
                      <span className="font-semibold text-[#2C2D30] tabular-nums">
                        {formatPrice(remainingScheduledBalance, selectedCurrency)}
                      </span>
                    </div>
                  )}

                  <div className="py-2.5 flex justify-between text-sm font-semibold text-[#2C2D30]">
                    <span>{paymentPlan === 'full' ? 'Amount Due Today (100%)' : `Instalment 1 of ${totalInstalments} Due Today`}</span>
                    <span className="font-serif text-xl text-[#A17D38]">
                      {formatPrice(dueToday, selectedCurrency)}
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-[#595B64] pt-1">
                  <strong>Order-Based Fulfilment:</strong> Estimated fulfilment and delivery timeframe is <strong>30–60 days</strong> following applicable payment and order processing requirements. Electronic receipts are issued only after server/admin payment verification.
                </p>
              </div>

              {/* Destination & Payment Method Check */}
              <div className="p-4 rounded-2xl bg-white border border-[#E8E3D7] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">Deliver To:</span>
                  <p className="font-semibold text-[#2C2D30] mt-0.5">{fullName}</p>
                  <p className="text-[#595B64] text-[11px]">{addressLine1}, {city}, {country}</p>
                  <p className="text-[#878A94] text-[10px]">{phone}</p>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-[#878A94] block">Payment Gateway &amp; Plan:</span>
                  <p className="font-semibold text-[#2C2D30] mt-0.5 uppercase">{paymentMethod.replace('_', ' ')}</p>
                  <p className="text-[11px] text-[#595B64]">{getPaymentPlanLabel(paymentPlan)}</p>
                  {paymentMethod === 'bank_transfer' && (
                    <span className="text-[10px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full inline-block mt-1">
                      Proof Uploaded • Pending Admin Verification
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCheckoutStep('payment')}
                  className="text-xs text-[#878A94] hover:underline"
                >
                  ← Edit Payment Method
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleFinalPlaceOrder}
                  className="px-8 py-3.5 rounded-full text-xs uppercase tracking-[0.18em] font-semibold bg-[#2C2D30] hover:bg-[#C5A059] text-white transition-all cursor-pointer shadow-md flex items-center gap-2 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#E5C07B]" />
                      <span>Authorizing Order with {paymentMethod}...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#E5C07B]" />
                      <span>
                        {paymentPlan === 'full'
                          ? `Confirm & Place Order (${formatPrice(dueToday, selectedCurrency)})`
                          : `Confirm Plan & Pay Instalment 1 (${formatPrice(dueToday, selectedCurrency)})`}
                      </span>
                    </>
                  )}
                </button>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
