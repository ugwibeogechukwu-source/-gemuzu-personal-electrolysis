/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { ProductVision } from './components/ProductVision';
import { WhyGemuzu } from './components/WhyGemuzu';
import { ProductCatalog } from './components/ProductCatalog';
import { ReserveInterest } from './components/ReserveInterest';
import { AboutGemuzu } from './components/AboutGemuzu';
import { WholesalePartnership } from './components/WholesalePartnership';
import { FaqSection } from './components/FaqSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { AdminPortal } from './components/AdminPortal';
import { PolicyModals } from './components/PolicyModals';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrderConfirmationModal } from './components/OrderConfirmationModal';
import { CustomerDashboardModal } from './components/CustomerDashboardModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ShippingDeliveryModal } from './components/ShippingDeliveryModal';
import { CustomerSupportChat } from './components/CustomerSupportChat';
import { Sparkles } from 'lucide-react';

const ToastNotification: React.FC = () => {
  const { notification } = useApp();
  if (!notification) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-[#2C2D30] text-white p-4 rounded-2xl border border-[#C5A059]/50 shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="w-8 h-8 rounded-full bg-[#C5A059]/20 text-[#E5C07B] flex items-center justify-center shrink-0">
        <Sparkles className="w-4 h-4" />
      </div>
      <p className="text-xs text-[#FAF9F6] font-medium leading-snug flex-1">
        {notification}
      </p>
    </div>
  );
};

function MainLayout() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#2C2D30] flex flex-col font-sans">
      <Header />
      
      <main className="flex-1">
        <Hero />
        <ProductVision />
        <WhyGemuzu />
        <ProductCatalog />
        <ReserveInterest />
        <AboutGemuzu />
        <WholesalePartnership />
        <FaqSection />
        <ContactSection />
      </main>

      <Footer />

      {/* Customer E-Commerce Drawers and Modals */}
      <CartDrawer />
      <ProductDetailModal />
      <CheckoutModal />
      <OrderConfirmationModal />
      <CustomerDashboardModal />
      <ShippingDeliveryModal />
      <CustomerSupportChat />

      {/* Policy Modals */}
      <PolicyModals />
      <ToastNotification />
    </div>
  );
}

function AppRouter() {
  const { currentRoute } = useApp();

  // Strict separation: /admin and /admin-dashboard are served by the private AdminPortal
  const isAdminRoute = currentRoute === '/admin' || currentRoute === '/admin-dashboard';

  if (isAdminRoute) {
    return (
      <>
        <AdminPortal />
        <ToastNotification />
      </>
    );
  }

  return <MainLayout />;
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
