import { Product, ProductReview } from '../types';

// Single centralized device image source so replacing the asset updates the entire site consistently
export const GEMUZU_DEVICE_IMAGE =
  '/assets/aistudio/00039642-A9D4-469E-9BEE-B8DB7742126D_2670e0d1.png';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-gemuzu-system',
    slug: 'gemuzu-personal-electrolysis-device',
    title: 'GEMUZU Personal Electrolysis Device',
    subtitle: 'Plug-in personal electrolysis unit featuring Electrolysis, Thermolysis, and Blend modes (In Development — Coming Soon)',
    category: 'System',
    badge: 'In Development',
    availability: 'In Development',
    inventoryCount: 0,
    isActive: true,
    rating: 0,
    reviewCount: 0,
    image: GEMUZU_DEVICE_IMAGE,
    gallery: [GEMUZU_DEVICE_IMAGE],
    prices: {
      USD: 249,
      GBP: 195,
      NGN: 395000,
      EUR: 230,
      CAD: 345,
    },
    description:
      'GEMUZU is developing a thoughtfully designed personal electrolysis device with a focus on precision, usability, and safety. Engineered as a direct plug-in-powered system with a digital display and controls, dedicated handpiece, and foot pedal switch, the device is currently undergoing engineering testing, validation, and manufacturing preparation.',
    features: [
      'Three planned technology modes: Electrolysis (electrical energy), Thermolysis (heat-based energy), and Blend (combined)',
      'Plug-in-powered system — designed for continuous mains operation without rechargeable batteries',
      'Digital display and intuitive front-panel controls for clear setting feedback',
      'Dedicated precision handpiece engineered for careful handling',
      'Connected foot pedal switch for controlled, deliberate activation',
      'Compact pearl-white and champagne-gold form factor in development',
    ],
    benefits: [
      'Designed to bring personal electrolysis technology closer to home care routines',
      'Dedicated handpiece and foot pedal support controlled application cadence',
      'Plug-in power architecture eliminates battery degradation and charging interruptions',
      'Thoughtful, calm aesthetic built for personal care spaces',
    ],
    specifications: {
      'Product Status': 'IN DEVELOPMENT — COMING SOON',
      'Power Design': 'Plug-In Powered System (Not Rechargeable / No Internal Battery)',
      'Technology Modes': 'Electrolysis (electrical energy), Thermolysis (heat-based energy), Blend (combined)',
      'Interface': 'Digital display screen and physical control buttons',
      'Handpiece': 'Dedicated wired handpiece / needle pen',
      'Control Switch': 'Connected foot pedal switch',
      'Electrical Ratings': 'Pending final engineering & manufacturer confirmation prior to commercial release',
      'Availability': 'Pre-launch waiting list open; final specifications, pricing, and shipping dates to be confirmed',
    },
    instructions: [
      'Notice: This device is currently in development. Full operating manuals, probe guidelines, and safety instructions will be published prior to commercial release.',
      'Step 1 (Planned): Connect the plug-in power supply, dedicated handpiece, and foot pedal switch according to the finalized user manual.',
      'Step 2 (Planned): Select the desired technology mode (Electrolysis, Thermolysis, or Blend) and configure controls on the digital display.',
      'Step 3 (Planned): Use the foot pedal switch for controlled energy delivery at the follicle with the dedicated handpiece.',
    ],
  },
];

// No fabricated testimonials or placeholder reviews before commercial release
export const INITIAL_PRODUCT_REVIEWS: ProductReview[] = [];
