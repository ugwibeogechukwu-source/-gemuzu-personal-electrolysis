import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CURRENCIES } from '../data/initialData';
import { CurrencyCode } from '../types';
import {
  Menu,
  X,
  ShoppingBag,
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    selectedCurrency,
    setCurrency,
    cartCount,
    setIsCartOpen,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { name: 'Home', href: '#' },
    { name: 'Device', href: '#vision' },
    { name: 'Shop Preview', href: '#shop' },
    { name: 'Waiting List', href: '#waitlist' },
    { name: 'About', href: '#about' },
    { name: 'Partners', href: '#wholesale' },
    { name: 'FAQ', href: '#faq' },
    { name: 'Contact', href: '#contact' },
  ];

  const handleCurrencyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCurrency(e.target.value as CurrencyCode);
  };

  return (
    <>
      {/* Top Status Announcement Bar */}
      <div className="bg-[#2C2D30] text-[#FAF9F6] text-xs py-2 px-4 border-b border-[#3E4046]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-semibold text-[#E5C07B] tracking-wider uppercase whitespace-nowrap">
              In Development
            </span>
            <span className="text-[#878A94]" aria-hidden="true">·</span>
            <span className="text-[#C2C4CC] hidden sm:inline">
              GEMUZU Personal Electrolysis Device — Testing & Manufacturing Preparation Ongoing
            </span>
            <span className="text-[#C2C4CC] sm:hidden">
              Personal Electrolysis Device • Coming Soon
            </span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <a
              href="#contact"
              className="text-[#FAF9F6] hover:text-[#E5C07B] transition-colors font-medium whitespace-nowrap"
            >
              Customer Support
            </a>
          </div>
        </div>
      </div>

      {/* Main Luxury Header */}
      <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E8E4DA] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <a href="#" className="group flex flex-col shrink-0 whitespace-nowrap">
            <span className="font-serif text-2xl sm:text-3xl tracking-[0.2em] font-normal text-[#2C2D30] group-hover:text-[#A17D38] transition-colors">
              GEMUZU
            </span>
            <span className="text-[8px] sm:text-[9px] tracking-[0.22em] uppercase text-[#878A94] -mt-1 font-medium">
              PERSONAL ELECTROLYSIS
            </span>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-3.5 xl:gap-5">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className={`text-xs uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  link.name === 'Waiting List'
                    ? 'text-[#A17D38] font-semibold border-b border-[#C5A059] pb-0.5'
                    : 'text-[#595B64] hover:text-[#C5A059]'
                }`}
              >
                {link.name}
              </a>
            ))}
          </nav>

          {/* Desktop Header Actions */}
          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            {/* Currency Selector */}
            <div className="relative inline-flex items-center">
              <select
                value={selectedCurrency}
                onChange={handleCurrencyChange}
                aria-label="Select currency"
                className="appearance-none bg-white text-xs font-medium text-[#2C2D30] py-2 pl-3 pr-7 rounded-full border border-[#DCD7CD] hover:border-[#C5A059] focus:outline-none focus:ring-1 focus:ring-[#C5A059] cursor-pointer shadow-xs transition-all"
              >
                {Object.values(CURRENCIES).map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.flag} {cur.code} ({cur.symbol})
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#878A94] text-[10px]">
                ▼
              </div>
            </div>

            {/* Shopping Cart Button */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative py-2 px-3.5 rounded-full bg-white border border-[#DCD7CD] hover:border-[#C5A059] text-[#2C2D30] transition-all cursor-pointer shadow-xs flex items-center gap-1.5 whitespace-nowrap"
              aria-label={`View bag with ${cartCount} items`}
            >
              <ShoppingBag className="w-4 h-4 text-[#2C2D30]" />
              <span className="text-xs font-medium hidden md:inline">Bag</span>
              {cartCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-[#C5A059] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Primary CTA */}
            <a
              href="#waitlist"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.14em] font-medium bg-[#2C2D30] text-[#FAF9F6] hover:bg-[#C5A059] hover:text-white transition-all duration-300 shadow-sm whitespace-nowrap"
            >
              <span>Join Waitlist</span>
            </a>
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center gap-2 lg:hidden shrink-0">
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 rounded-full bg-white border border-[#DCD7CD] text-[#2C2D30]"
              aria-label="View bag"
            >
              <ShoppingBag className="w-4 h-4 text-[#2C2D30]" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#C5A059] text-white text-[9px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            <select
              value={selectedCurrency}
              onChange={handleCurrencyChange}
              aria-label="Select currency mobile"
              className="text-xs bg-white py-1.5 px-2 rounded border border-[#DCD7CD] text-[#2C2D30]"
            >
              {Object.values(CURRENCIES).map((cur) => (
                <option key={cur.code} value={cur.code}>
                  {cur.flag} {cur.code}
                </option>
              ))}
            </select>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-[#2C2D30] hover:text-[#C5A059] focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#FAF9F6] border-b border-[#E8E4DA] px-4 pt-3 pb-6 space-y-3">
            <div className="flex flex-col space-y-2">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2 text-sm uppercase tracking-[0.15em] text-[#2C2D30] hover:text-[#C5A059] border-b border-stone-200/60 font-medium cursor-pointer"
                >
                  {link.name}
                </a>
              ))}
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <a
                href="#waitlist"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-3 rounded-full text-xs uppercase tracking-[0.15em] font-medium bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-colors"
              >
                Join the Waiting List
              </a>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsCartOpen(true);
                }}
                className="w-full text-center py-2.5 rounded-full text-xs uppercase tracking-[0.15em] font-medium bg-white border border-[#DCD7CD] text-[#2C2D30] flex items-center justify-center gap-1.5"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#C5A059]" />
                <span>Preview Bag ({cartCount})</span>
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
};
