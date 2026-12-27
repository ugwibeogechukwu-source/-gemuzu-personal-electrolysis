import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  Camera,
  FileText,
  Globe,
  HeadphonesIcon,
  Layers,
  CheckCircle2,
  AlertCircle,
  Send,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
  Info,
} from 'lucide-react';
import { COUNTRIES } from '../data/initialData';
import { saveWholesaleApplicationToSupabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';

const PARTNER_BENEFITS = [
  {
    number: '01',
    title: 'Wholesale Purchasing Opportunities',
    description:
      'Access to wholesale purchasing opportunities for the GEMUZU Personal Electrolysis Device, discussed privately following application review and approval.',
    icon: Briefcase,
  },
  {
    number: '02',
    title: 'Independent Resale Business',
    description:
      'Opportunity to establish an independent resale business serving clients through your own sales channels, subject to our reseller agreement.',
    icon: Building2,
  },
  {
    number: '03',
    title: 'Approved Private Brand Option',
    description:
      'Opportunity to sell under an approved private brand, subject to formal review and agreement between both parties.',
    icon: Layers,
  },
  {
    number: '04',
    title: 'Approved Marketing Materials',
    description:
      'Access to approved product photographs and marketing materials to present the device accurately and professionally.',
    icon: Camera,
  },
  {
    number: '05',
    title: 'Product & Technical Documentation',
    description:
      'Product information and technical documentation provided as engineering, testing, and manufacturing milestones are finalized.',
    icon: FileText,
  },
  {
    number: '06',
    title: 'International Partnership Opportunities',
    description:
      'International partnership opportunities welcoming qualified distributors and entrepreneurs across Nigeria, the UK, the US, Canada, Europe, and beyond.',
    icon: Globe,
  },
  {
    number: '07',
    title: 'GEMUZU Partner Support',
    description:
      'Access to dedicated GEMUZU partner support for onboarding, branding discussions, product queries, and ongoing business communication.',
    icon: HeadphonesIcon,
  },
];

const APPLICATION_STEPS = [
  {
    step: '01',
    title: 'Submit Your Partnership Application',
    description: 'Complete the business application form below with accurate contact and market details.',
  },
  {
    step: '02',
    title: 'GEMUZU Reviews Your Business Information',
    description: 'Our team carefully reviews each application and evaluates business alignment and market readiness.',
  },
  {
    step: '03',
    title: 'Private Wholesale & Partnership Details',
    description: 'Approved applicants receive private wholesale pricing and partnership details directly.',
  },
  {
    step: '04',
    title: 'Discuss & Agree Commercial Terms',
    description: 'Both parties discuss and agree on branding, payment, shipping, and resale terms.',
  },
  {
    step: '05',
    title: 'Proceed After Agreement Is Finalised',
    description: 'The partner proceeds with an order only after the formal partnership agreement is finalised.',
  },
];

const BUSINESS_TYPES = [
  'Beauty & Personal-Care Distributor',
  'Beauty Salon / Aesthetic Clinic',
  'E-Commerce Retailer',
  'Beauty Supply Store',
  'Spa / Wellness Studio',
  'Entrepreneur / New Business Startup',
  'International Trading Company',
  'Other',
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s\-().]{7,25}$/;

export const WholesalePartnership: React.FC = () => {
  const { showNotification, storeSettings } = useApp();

  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [country, setCountry] = useState('Nigeria');
  const [city, setCity] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [websiteOrSocial, setWebsiteOrSocial] = useState('');
  const [businessType, setBusinessType] = useState(BUSINESS_TYPES[0]);
  const [intendedOrderQuantity, setIntendedOrderQuantity] = useState('');
  const [intendedSellingMarket, setIntendedSellingMarket] = useState('');
  const [privateBrand, setPrivateBrand] = useState<'Yes' | 'No' | ''>('');
  const [additionalInfo, setAdditionalInfo] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const supportEmail = storeSettings?.supportEmail || 'gemuzupersonalelectrolysis@gmail.com';

  const resetForm = () => {
    setFullName('');
    setBusinessName('');
    setCity('');
    setBusinessEmail('');
    setWhatsappNumber('');
    setWebsiteOrSocial('');
    setIntendedOrderQuantity('');
    setIntendedSellingMarket('');
    setPrivateBrand('');
    setAdditionalInfo('');
    setFormError(null);
    setSubmittedRef(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = fullName.trim();
    const cleanBusiness = businessName.trim();
    const cleanCity = city.trim();
    const cleanEmail = businessEmail.trim().toLowerCase();
    const cleanWhatsapp = whatsappNumber.trim();
    const cleanQuantity = intendedOrderQuantity.trim();
    const cleanMarket = intendedSellingMarket.trim();
    const cleanWebsite = websiteOrSocial.trim();

    if (!cleanName || !cleanBusiness || !country || !cleanCity || !cleanEmail || !cleanWhatsapp || !businessType || !cleanQuantity || !cleanMarket || !privateBrand) {
      setFormError('Please complete all required fields marked with an asterisk (*).');
      return;
    }

    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setFormError('Please enter a valid business email address.');
      return;
    }

    if (!PHONE_PATTERN.test(cleanWhatsapp) || !cleanWhatsapp.startsWith('+')) {
      setFormError('Please include your country code in your WhatsApp number (for example: +234 800 000 0000 or +44 7700 900000).');
      return;
    }

    if (cleanWebsite) {
      const lower = cleanWebsite.toLowerCase();
      if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
        setFormError('Please enter a valid website URL or social media page link.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const result = await saveWholesaleApplicationToSupabase({
        fullName: cleanName,
        businessName: cleanBusiness,
        country,
        city: cleanCity,
        businessEmail: cleanEmail,
        whatsappNumber: cleanWhatsapp,
        websiteOrSocial: cleanWebsite || undefined,
        businessType,
        intendedOrderQuantity: cleanQuantity,
        intendedSellingMarket: cleanMarket,
        privateBrand: privateBrand === 'Yes',
        additionalInfo: additionalInfo.trim() || undefined,
      });

      if (!result.success) {
        const isMissingTable =
          result.error?.includes('wholesale_applications') &&
          (result.error?.includes('does not exist') || result.error?.includes('schema cache'));
        setFormError(
          isMissingTable
            ? `Your application could not be saved yet because the partnership database table is pending setup. Please contact ${supportEmail} directly or ask your site administrator to run the updated Supabase SQL schema.`
            : result.error || 'We could not save your application to the database. Please try again or email us directly.'
        );
        return;
      }

      setSubmittedRef(result.referenceCode || 'Recorded');
      showNotification('Partnership application submitted successfully for review.');
    } catch {
      setFormError('A network error prevented your application from being saved. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="wholesale" className="py-20 sm:py-28 bg-white relative border-t border-[#EAE6DD]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-20">

        {/* Header & Introduction */}
        <div className="text-center max-w-4xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.22em] bg-[#FAF9F6] border border-[#E2DDD2] text-[#A17D38]">
            <span>Wholesale &amp; Reseller Partnership Programme</span>
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#2C2D30] font-normal tracking-tight text-balance">
            Become a GEMUZU <span className="italic text-[#A17D38]">Wholesale Partner</span>
          </h2>

          <p className="font-serif text-lg sm:text-xl text-[#595B64] font-normal">
            Build Your Own Business with GEMUZU Personal Electrolysis.
          </p>

          <div className="pt-2 space-y-4 text-sm sm:text-base text-[#595B64] font-light leading-relaxed max-w-3xl mx-auto">
            <p>
              <strong className="font-medium text-[#2C2D30]">GEMUZU BEAUTYCARE CONCEPTS</strong> welcomes entrepreneurs, beauty businesses, distributors, and international business owners interested in partnering with us to distribute GEMUZU Personal Electrolysis devices.
            </p>
            <p>
              Our wholesale programme provides qualified partners with the opportunity to purchase devices at wholesale rates and resell them through their own businesses, subject to our reseller and branding agreements.
            </p>
            <p>
              Whether you are an established distributor or an entrepreneur looking to start a new business, we welcome your interest in becoming a GEMUZU business partner.
            </p>
          </div>

          {/* Private Commercial Terms Notice — Zero Public Pricing */}
          <div className="mt-6 max-w-2xl mx-auto p-4 rounded-2xl bg-[#FAF8F3] border border-[#E5C07B]/50 flex items-start gap-3 text-left">
            <Info className="w-4 h-4 text-[#A17D38] shrink-0 mt-0.5" />
            <p className="text-xs text-[#595B64] leading-relaxed">
              <strong className="text-[#2C2D30] font-semibold">Private Commercial Terms:</strong> Wholesale pricing, order quantities, and commercial terms are not published publicly and are shared privately only with applicants whose applications have been reviewed and approved.
            </p>
          </div>

          <div className="pt-2">
            <a
              href="#wholesale-application-form"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-xs uppercase tracking-[0.18em] font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-all shadow-sm"
            >
              <span>Apply for Partnership</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#E5C07B]" />
            </a>
          </div>
        </div>

        {/* Partner Benefits Grid */}
        <div className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A17D38] block">
              Programme Advantages
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl text-[#2C2D30] font-normal">
              Partner Benefits
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {PARTNER_BENEFITS.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <div
                  key={benefit.number}
                  className={`p-6 sm:p-7 rounded-3xl bg-[#FAF9F6] border border-[#E8E3D7] hover:border-[#C5A059] transition-all space-y-4 ${
                    index === PARTNER_BENEFITS.length - 1 ? 'md:col-span-2 lg:col-span-3 lg:max-w-xl lg:mx-auto lg:w-full' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-white border border-[#E5C07B]/50 flex items-center justify-center text-[#C5A059] shadow-xs">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="font-serif text-lg text-[#C5A059]/70">{benefit.number}</span>
                  </div>

                  <div className="space-y-1.5">
                    <h4 className="font-serif text-xl text-[#2C2D30] font-normal leading-snug">
                      {benefit.title}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#595B64] font-light leading-relaxed">
                      {benefit.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Application Process Steps */}
        <div className="rounded-3xl bg-[#FAF9F6] border border-[#E8E3D7] p-7 sm:p-10 lg:p-12 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A17D38] block">
              How It Works
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl text-[#2C2D30] font-normal">
              Application Process
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-5">
            {APPLICATION_STEPS.map((item) => (
              <div
                key={item.step}
                className="bg-white rounded-2xl p-5 border border-[#EAE6DD] space-y-2.5 flex flex-col"
              >
                <span className="w-9 h-9 rounded-full bg-[#2C2D30] text-[#E5C07B] font-serif text-sm flex items-center justify-center">
                  {item.step}
                </span>
                <h4 className="font-serif text-base text-[#2C2D30] font-medium leading-snug">
                  {item.title}
                </h4>
                <p className="text-xs text-[#595B64] font-light leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-2 text-center">
            <p className="inline-flex items-start sm:items-center gap-2 text-xs text-[#595B64] bg-white px-4 py-2.5 rounded-2xl border border-[#E8E3D7] text-left sm:text-center">
              <ShieldCheck className="w-4 h-4 text-[#C5A059] shrink-0 mt-0.5 sm:mt-0" />
              <span>
                Please note: Submitting a partnership application does not guarantee approval. All applications are reviewed individually by GEMUZU BEAUTYCARE CONCEPTS.
              </span>
            </p>
          </div>
        </div>

        {/* Partnership Application Form */}
        <div
          id="wholesale-application-form"
          className="scroll-mt-24 max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-10 lg:p-12 border border-[#E8E3D7] shadow-pearl space-y-6"
        >
          <div className="text-center space-y-2 pb-4 border-b border-[#F0EBE1]">
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#A17D38] block">
              Official Intake Form
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl text-[#2C2D30] font-normal">
              Partnership Application Form
            </h3>
            <p className="text-xs sm:text-sm text-[#595B64] font-light max-w-xl mx-auto">
              Tell us about your business and target market. All submitted information is stored securely and reviewed confidentially by our authorised team.
            </p>
          </div>

          {submittedRef ? (
            <div className="py-10 px-4 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div className="space-y-2">
                <h4 className="font-serif text-2xl sm:text-3xl text-[#2C2D30] font-normal">
                  Partnership Application Received
                </h4>
                <p className="text-xs uppercase tracking-[0.2em] text-[#A17D38] font-semibold">
                  Reference: {submittedRef}
                </p>
                <p className="text-xs sm:text-sm text-[#595B64] font-light max-w-lg mx-auto leading-relaxed">
                  Thank you for applying to partner with <strong className="font-medium text-[#2C2D30]">GEMUZU BEAUTYCARE CONCEPTS</strong>. Your application has been saved for review by our team. If approved, we will contact you privately via <span className="font-medium text-[#2C2D30] break-all">{businessEmail}</span> or WhatsApp with partnership details.
                </p>
                <p className="text-[11px] text-[#878A94] max-w-md mx-auto">
                  Submitting an application does not guarantee approval. Current status: Pending Review.
                </p>
              </div>

              <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2.5 rounded-full text-xs uppercase tracking-wider font-medium border border-[#DCD7CD] text-[#595B64] hover:border-[#2C2D30] hover:text-[#2C2D30] transition-colors cursor-pointer"
                >
                  Submit Another Application
                </button>
                <a
                  href={`mailto:${supportEmail}`}
                  className="px-6 py-2.5 rounded-full text-xs uppercase tracking-wider font-medium bg-[#FAF9F6] border border-[#E5C07B] text-[#A17D38] hover:bg-[#C5A059] hover:text-white transition-colors"
                >
                  Contact Support Email
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {formError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span className="leading-relaxed">{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="wp-full-name" className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30] block">
                    Full Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="wp-full-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Chidinma Okafor"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs sm:text-sm text-[#2C2D30] focus:outline-none focus:bg-white focus:border-[#C5A059] transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wp-business-name" className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30] block">
                    Business or Company Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="wp-business-name"
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Okafor Beauty Distribution Ltd"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs sm:text-sm text-[#2C2D30] focus:outline-none focus:bg-white focus:border-[#C5A059] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="wp-country" className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30] block">
                    Country <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="wp-country"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs sm:text-sm text-[#2C2D30] focus:outline-none focus:bg-white focus:border-[#C5A059] transition-colors"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wp-city" className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30] block">
                    City <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="wp-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Lagos, London, Toronto"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs sm:text-sm text-[#2C2D30] focus:outline-none focus:bg-white focus:border-[#C5A059] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="wp-email" className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30] block">
                    Business Email <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="wp-email"
                    type="email"
                    required
                    value={businessEmail}
                    onChange={(e) => setBusinessEmail(e.target.value)}
                    placeholder="e.g. partnerships@yourbusiness.com"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs sm:text-sm text-[#2C2D30] focus:outline-none focus:bg-white focus:border-[#C5A059] transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wp-whatsapp" className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30] block">
                    WhatsApp Number (with Country Code) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="wp-whatsapp"
                    type="tel"
                    required
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="e.g. +234 800 000 0000"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs sm:text-sm text-[#2C2D30] focus:outline-none focus:bg-white focus:border-[#C5A059] transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="wp-website" className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30] block">
                    Website or Social Media Business Page
                  </label>
                  <input
                    id="wp-website"
                    type="text"
                    value={websiteOrSocial}
                    onChange={(e) => setWebsiteOrSocial(e.target.value)}
                    placeholder="https://... or @yourbusiness"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs sm:text-sm text-[#2C2D30] focus:outline-none focus:bg-white focus:border-[#C5A059] transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wp-business-type" className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30] block">
                    Type of Business <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="wp-business-type"
                    required
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs sm:text-sm text-[#2C2D30] focus:outline-none focus:bg-white focus:border-[#C5A059] transition-colors"
                  >
                    {BUSINESS_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="wp-quantity" className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30] block">
                    Intended Order Quantity <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="wp-quantity"
                    type="text"
                    required
                    value={intendedOrderQuantity}
                    onChange={(e) => setIntendedOrderQuantity(e.target.value)}
                    placeholder="Describe your planned order volume"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs sm:text-sm text-[#2C2D30] focus:outline-none focus:bg-white focus:border-[#C5A059] transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="wp-market" className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30] block">
                    Intended Selling Country or Market <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="wp-market"
                    type="text"
                    required
                    value={intendedSellingMarket}
                    onChange={(e) => setIntendedSellingMarket(e.target.value)}
                    placeholder="e.g. Nigeria, United Kingdom, EU"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs sm:text-sm text-[#2C2D30] focus:outline-none focus:bg-white focus:border-[#C5A059] transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30] block">
                  Would you like to sell under your own brand? <span className="text-rose-600">*</span>
                </span>
                <div className="grid grid-cols-2 gap-3 max-w-xs">
                  {(['Yes', 'No'] as const).map((choice) => (
                    <label
                      key={choice}
                      className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-xs sm:text-sm font-medium cursor-pointer transition-all ${
                        privateBrand === choice
                          ? 'border-[#C5A059] bg-[#FAF8F3] text-[#2C2D30] ring-1 ring-[#C5A059]'
                          : 'border-[#DCD7CD] bg-[#FAF9F6] text-[#595B64] hover:border-[#C5A059]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="privateBrand"
                        value={choice}
                        checked={privateBrand === choice}
                        onChange={() => setPrivateBrand(choice)}
                        className="accent-[#C5A059]"
                        required
                      />
                      <span>{choice}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="wp-additional" className="text-[11px] font-semibold uppercase tracking-wider text-[#2C2D30] block">
                  Additional Information
                </label>
                <textarea
                  id="wp-additional"
                  rows={4}
                  value={additionalInfo}
                  onChange={(e) => setAdditionalInfo(e.target.value)}
                  placeholder="Share any relevant details about your distribution channels, launch plans, or questions for our team..."
                  className="w-full px-4 py-3 rounded-xl bg-[#FAF9F6] border border-[#DCD7CD] text-xs sm:text-sm text-[#2C2D30] focus:outline-none focus:bg-white focus:border-[#C5A059] transition-colors"
                />
              </div>

              <div className="pt-2 space-y-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 rounded-full text-xs uppercase tracking-[0.18em] font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin text-[#E5C07B]" />
                      <span>Submitting Application...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 text-[#E5C07B]" />
                      <span>SUBMIT PARTNERSHIP APPLICATION</span>
                    </>
                  )}
                </button>

                <p className="text-[11px] text-center text-[#878A94] leading-relaxed">
                  Submitting an application does not guarantee approval. Private wholesale rates and commercial terms are communicated only after review and approval.
                </p>
              </div>
            </form>
          )}
        </div>

      </div>
    </section>
  );
};
