import { CurrencyCode, CurrencyConfig, DevelopmentStage, ShippingRegionZone } from '../types';

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  NGN: {
    code: 'NGN',
    symbol: '₦',
    name: 'Nigerian Naira',
    flag: '🇳🇬',
    reservationAmount: 35000,
    formattedAmount: '₦35,000 NGN',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    flag: '🇺🇸',
    reservationAmount: 25,
    formattedAmount: '$25 USD',
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    flag: '🇬🇧',
    reservationAmount: 20,
    formattedAmount: '£20 GBP',
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    flag: '🇪🇺',
    reservationAmount: 25,
    formattedAmount: '€25 EUR',
  },
  CAD: {
    code: 'CAD',
    symbol: 'CA$',
    name: 'Canadian Dollar',
    flag: '🇨🇦',
    reservationAmount: 35,
    formattedAmount: 'CA$35 CAD',
  },
};

export const INITIAL_STAGES: DevelopmentStage[] = [
  {
    id: 1,
    stageName: 'Stage 1',
    title: 'Product Development',
    status: 'Active',
    headline: 'Architecture, Industrial Design & System Refinement',
    description:
      'GEMUZU is actively developing our first personal electrolysis device, focusing on precision, usability, and safety across the console, digital display and controls, dedicated handpiece, foot pedal switch, and plug-in power architecture.',
    details: [
      'Refining the dedicated handpiece ergonomics and precision tip geometry',
      'Integrating digital display and physical control interface',
      'Testing wired foot pedal switch responsiveness and safety interlocks',
      'Developing continuous plug-in power delivery architecture (non-rechargeable)',
    ],
    lastUpdated: 'In Progress',
  },
  {
    id: 2,
    stageName: 'Stage 2',
    title: 'Testing & Validation',
    status: 'Upcoming',
    headline: 'Engineering Evaluation, Safety Testing & Mode Calibration',
    description:
      'Evaluating prototype units to confirm stable performance across Electrolysis, Thermolysis, and Blend modes while verifying electrical and thermal safety boundaries prior to production sign-off.',
    details: [
      'Output stability and safety testing across Electrolysis, Thermolysis, and Blend modes',
      'Plug-in power adapter and electrical specification confirmation',
      'Usability evaluations for handpiece precision and foot pedal control',
      'Documentation of finalized technical specifications and user safety manual',
    ],
    lastUpdated: 'Scheduled Phase',
  },
  {
    id: 3,
    stageName: 'Stage 3',
    title: 'Manufacturing Preparation & Launch Updates',
    status: 'Upcoming',
    headline: 'Tooling Readiness, Regulatory Scoping & Commercial Availability',
    description:
      'Preparing manufacturing workflows, regional compliance assessments, and launch notifications for waiting list members once product testing and approvals are completed.',
    details: [
      'Manufacturing quality tolerances and component sourcing confirmation',
      'Regional electrical and personal-care compliance review',
      'Opening commercial ordering and regional shipping logistics after launch approval',
      'Notifying registered waiting list members first',
    ],
    lastUpdated: 'Upcoming Phase',
  },
];

export const INITIAL_FAQS = [
  {
    question: 'What is the current status of the GEMUZU Personal Electrolysis Device?',
    answer:
      'The GEMUZU Personal Electrolysis Device is currently IN DEVELOPMENT — COMING SOON. We are actively conducting engineering refinement, testing, validation, and manufacturing preparations. Final specifications, pricing, and release dates will be confirmed ahead of official commercial launch.',
  },
  {
    question: 'Is the GEMUZU device rechargeable or plug-in powered?',
    answer:
      'The GEMUZU Personal Electrolysis Device is a plug-in-powered system—it is not rechargeable and does not use an internal battery. Final electrical input/output ratings and regional plug details are pending confirmation during manufacturing preparation.',
  },
  {
    question: 'What technology modes are planned for the device?',
    answer:
      'The device is designed around three personal electrolysis technology modes: Electrolysis (uses electrical energy), Thermolysis (uses heat-based energy), and Blend (combines electrolysis and thermolysis technologies). Final mode parameters remain subject to testing and confirmation.',
  },
  {
    question: 'How do I join the official GEMUZU waiting list?',
    answer:
      'Scroll to the Join the Waiting List section on this page and enter your name, email address, and country. Joining the waiting list is free and non-binding, and allows you to receive development milestones and launch availability updates.',
  },
  {
    question: 'Are online payments and shipping active right now?',
    answer:
      'Because the device is still in development, storefront checkout and payment gateways (Paystack, Stripe, and Bank Transfer) operate in pre-launch preview / test mode only. Planned delivery schedules, courier partners, and returns/refund policies will take effect once commercial launch and regulatory approvals are finalized.',
  },
  {
    question: 'Which currencies are supported on the website?',
    answer:
      'You can preview estimated pricing in Nigerian Naira (NGN), US Dollars (USD), British Pounds (GBP), Euros (EUR), and Canadian Dollars (CAD) using the currency selector in the header. Multi-currency estimates are calculated using live reference exchange rates.',
  },
  {
    question: 'How can I get updates on my order or contact GEMUZU?',
    answer:
      'Order confirmations and updates are sent directly to your email address. For any inquiries, reach our team through the Contact section on this page or email gemuzupersonalelectrolysis@gmail.com.',
  },
];

export const COUNTRIES = [
  { name: 'Nigeria', code: 'NG', currency: 'NGN' as CurrencyCode },
  { name: 'United Kingdom', code: 'GB', currency: 'GBP' as CurrencyCode },
  { name: 'United States', code: 'US', currency: 'USD' as CurrencyCode },
  { name: 'Canada', code: 'CA', currency: 'CAD' as CurrencyCode },
  { name: 'Germany', code: 'DE', currency: 'EUR' as CurrencyCode },
  { name: 'France', code: 'FR', currency: 'EUR' as CurrencyCode },
  { name: 'Ireland', code: 'IE', currency: 'EUR' as CurrencyCode },
  { name: 'Netherlands', code: 'NL', currency: 'EUR' as CurrencyCode },
  { name: 'Australia', code: 'AU', currency: 'USD' as CurrencyCode },
  { name: 'South Africa', code: 'ZA', currency: 'USD' as CurrencyCode },
  { name: 'Ghana', code: 'GH', currency: 'USD' as CurrencyCode },
  { name: 'Kenya', code: 'KE', currency: 'USD' as CurrencyCode },
  { name: 'United Arab Emirates', code: 'AE', currency: 'USD' as CurrencyCode },
  { name: 'Other International', code: 'OTHER', currency: 'USD' as CurrencyCode },
];

export const INTEREST_REASONS = [
  'Personal facial or body hair care convenience',
  'Compact, plug-in home device design',
  'Exploring Electrolysis, Thermolysis & Blend modes',
  'Precision handpiece & foot pedal control',
  'Following GEMUZU product development updates',
];

export const INITIAL_SHIPPING_ZONES: ShippingRegionZone[] = [
  {
    id: 'zone-ng',
    name: 'Nigeria (Planned Regional Launch Zone)',
    description: 'Planned domestic courier delivery across Nigeria. Final rates and timelines to be confirmed prior to launch.',
    countries: ['Nigeria'],
    isActive: true,
    methods: [
      {
        id: 'method-ng-std',
        name: 'Shipping Rate Pending Launch Confirmation',
        code: 'standard',
        courierName: 'To be confirmed at launch',
        estimatedDays: 'Pending commercial launch',
        rates: { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
        freeThreshold: { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
        isActive: true,
      },
    ],
  },
  {
    id: 'zone-uk',
    name: 'United Kingdom & Ireland (Planned Zone)',
    description: 'Planned tracked fulfillment pending regulatory & launch readiness. Final rates to be confirmed.',
    countries: ['United Kingdom', 'Ireland'],
    isActive: true,
    methods: [
      {
        id: 'method-uk-std',
        name: 'Shipping Rate Pending Launch Confirmation',
        code: 'standard',
        courierName: 'To be confirmed at launch',
        estimatedDays: 'Pending commercial launch',
        rates: { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
        freeThreshold: { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
        isActive: true,
      },
    ],
  },
  {
    id: 'zone-na',
    name: 'North America (US & Canada — Planned Zone)',
    description: 'Planned international delivery pending commercial launch. Final rates to be confirmed.',
    countries: ['United States', 'Canada'],
    isActive: true,
    methods: [
      {
        id: 'method-na-std',
        name: 'Shipping Rate Pending Launch Confirmation',
        code: 'standard',
        courierName: 'To be confirmed at launch',
        estimatedDays: 'Pending commercial launch',
        rates: { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
        freeThreshold: { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
        isActive: true,
      },
    ],
  },
  {
    id: 'zone-eu',
    name: 'European Union (Planned Zone)',
    description: 'Planned European delivery pending compliance & launch approval. Final rates to be confirmed.',
    countries: ['Germany', 'France', 'Netherlands', 'Italy', 'Spain', 'Belgium', 'Austria', 'Switzerland', 'Sweden', 'Poland'],
    isActive: true,
    methods: [
      {
        id: 'method-eu-std',
        name: 'Shipping Rate Pending Launch Confirmation',
        code: 'standard',
        courierName: 'To be confirmed at launch',
        estimatedDays: 'Pending commercial launch',
        rates: { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
        freeThreshold: { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
        isActive: true,
      },
    ],
  },
  {
    id: 'zone-global',
    name: 'Rest of World / International (Planned Zone)',
    description: 'Planned international shipping availability and rates to be confirmed prior to release.',
    countries: ['Australia', 'South Africa', 'Ghana', 'Kenya', 'United Arab Emirates', 'Other International'],
    isActive: true,
    methods: [
      {
        id: 'method-global-std',
        name: 'Shipping Rate Pending Launch Confirmation',
        code: 'standard',
        courierName: 'To be confirmed at launch',
        estimatedDays: 'Pending commercial launch',
        rates: { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
        freeThreshold: { USD: 0, GBP: 0, NGN: 0, EUR: 0, CAD: 0 },
        isActive: true,
      },
    ],
  },
];
