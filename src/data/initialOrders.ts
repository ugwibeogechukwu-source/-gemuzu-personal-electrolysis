import { OrderRecord, SupportChatMessage, StoreSettings } from '../types';

export const INITIAL_ORDERS_SAMPLE: OrderRecord[] = [];

export const INITIAL_CHAT_MESSAGES: SupportChatMessage[] = [
  {
    id: 'msg-welcome',
    sender: 'support',
    senderName: 'GEMUZU Concierge',
    message: 'Welcome to GEMUZU. Send us a message anytime regarding our Personal Electrolysis Device development, waiting list updates, planned shipping, or enquiries.',
    timestamp: new Date().toISOString(),
    read: true,
  },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  whatsappPhone: '',
  supportEmail: 'gemuzupersonalelectrolysis@gmail.com',
  nigeriaBank: {
    country: 'Nigeria (NGN)',
    bankName: 'Pending Configuration (Admin Console -> Store Settings)',
    accountName: 'GEMUZU BEAUTYCARE CONCEPTS',
    accountNumber: 'Configure in Admin Console -> Store Settings',
    sortCode: 'Pending',
    currency: 'NGN (₦)',
    instructions:
      'Bank transfer coordinates must be configured in Admin Console -> Store Settings before accepting transfers. Include your Order Number in the transfer narration and upload your transfer receipt below for verification.',
  },
  internationalBank: {
    country: 'United Kingdom & International (GBP / EUR / USD / CAD)',
    bankName: 'Pending Configuration (Admin Console -> Store Settings)',
    accountName: 'GEMUZU BEAUTYCARE CONCEPTS',
    accountNumber: 'Configure in Admin Console -> Store Settings',
    sortCode: 'Pending',
    iban: 'Configure in Admin Console -> Store Settings',
    swiftBic: 'Pending',
    currency: 'GBP (£) / USD ($) / EUR (€) / CAD ($)',
    instructions:
      'International bank transfer coordinates must be configured in Admin Console -> Store Settings before accepting wire transfers. Reference your Order Number and upload your payment confirmation slip below.',
  },
};

export const BANK_TRANSFER_INSTRUCTIONS = {
  nigeria: DEFAULT_STORE_SETTINGS.nigeriaBank,
  ukInternational: DEFAULT_STORE_SETTINGS.internationalBank,
};

