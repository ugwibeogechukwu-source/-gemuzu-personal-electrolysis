import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Product } from '../types';
import {
  ShoppingBag,
  Star,
  Eye,
  Check,
  ShieldCheck,
  Sparkles,
  Zap,
  ArrowRight,
  Clock,
  Plug,
} from 'lucide-react';

export const ProductCatalog: React.FC = () => {
  const {
    products,
    selectedCurrency,
    formatPrice,
    getProductPrice,
    addToCart,
    setSelectedProduct,
    openModal,
  } = useApp();

  const [addedAnimationId, setAddedAnimationId] = useState<string | null>(null);

  const activeProducts = products.filter((p) => p.isActive);

  const handleAddToCart = (product: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1, false);
    setAddedAnimationId(product.id);
    setTimeout(() => setAddedAnimationId(null), 1800);
  };

  const handleBuyNow = (product: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1, false);
    openModal('checkout');
  };

  const handleQuickView = (product: Product) => {
    setSelectedProduct(product);
    openModal('product-detail');
  };

  return (
    <section id="shop" className="py-20 sm:py-28 bg-[#FFFFFF] border-b border-[#ECE8DF] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A17D38]">
            Storefront Preview · Pre-Launch Catalogue
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#2C2D30] font-normal tracking-tight text-balance">
            Featured <span className="italic text-[#A17D38]">Device.</span>
          </h2>

          <p className="text-base sm:text-lg text-[#595B64] font-light leading-relaxed">
            Explore our flagship device currently in development. Pricing across currencies reflects live estimated conversions; checkout operates in pre-launch test mode while manufacturing preparation continues.
          </p>

          {/* Currency & Gateway Preview Info */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-4 text-xs text-[#878A94]">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C5A059]" />
              Supported Display Currencies: NGN (₦), USD ($), GBP (£), EUR (€), CAD (CA$)
            </span>
            <span className="hidden sm:inline">·</span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#C5A059]" />
              Pre-Launch Preview Mode
            </span>
          </div>
        </div>

        {/* Featured Product Showcase Layout (handles 1 flagship item gracefully or multi-product admin additions) */}
        <div
          className={`mt-12 ${
            activeProducts.length === 1
              ? 'max-w-4xl mx-auto'
              : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8'
          }`}
        >
          {activeProducts.map((product) => {
            const currentPrice = getProductPrice(product, selectedCurrency);
            const isAdded = addedAnimationId === product.id;

            if (activeProducts.length === 1) {
              return (
                <div
                  key={product.id}
                  onClick={() => handleQuickView(product)}
                  className="bg-[#FAF9F6] rounded-3xl p-6 sm:p-8 border border-[#E8E3D7] hover:border-[#C5A059] shadow-pearl transition-all duration-300 grid grid-cols-1 md:grid-cols-12 gap-8 items-center cursor-pointer"
                >
                  {/* Uncropped Device Thumbnail */}
                  <div className="md:col-span-6">
                    <div className="w-full aspect-square rounded-2xl overflow-hidden bg-white relative border border-[#EAE6DD] flex items-center justify-center p-3">
                      <img
                        src={product.image}
                        alt={product.title}
                        className="w-full h-full object-contain transition-transform duration-500 hover:scale-[1.02]"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>

                  {/* Details & Controls */}
                  <div className="md:col-span-6 space-y-5">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#A17D38] font-medium">
                        <span className="uppercase tracking-wider">{product.availability || 'In Development'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#595B64]">Coming Soon</span>
                      </div>

                      {product.reviewCount > 0 && (
                        <div className="flex items-center gap-1.5 text-xs text-[#A17D38]">
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${
                                  i < Math.floor(product.rating)
                                    ? 'fill-[#C5A059] text-[#C5A059]'
                                    : 'text-stone-300'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="font-semibold text-[11px] text-[#2C2D30]">{product.rating}</span>
                          <span className="text-[10px] text-[#878A94]">({product.reviewCount})</span>
                        </div>
                      )}

                      <h3 className="font-serif text-2xl sm:text-3xl text-[#2C2D30] font-normal leading-snug">
                        {product.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-[#595B64] font-light leading-relaxed">
                        {product.subtitle}
                      </p>
                    </div>

                    {/* Price Estimate */}
                    <div className="p-4 rounded-2xl bg-white border border-[#EAE6DD] flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-[#878A94] block mb-0.5">
                          Estimated Pre-Launch Price
                        </span>
                        <span className="font-serif text-2xl sm:text-3xl text-[#2C2D30] font-medium tabular-nums">
                          {formatPrice(currentPrice, selectedCurrency)}
                        </span>
                      </div>
                      <span className="text-[11px] uppercase tracking-wider text-[#A17D38] font-semibold">
                        {selectedCurrency}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleQuickView(product);
                          }}
                          className="py-3 px-4 rounded-full text-xs font-semibold uppercase tracking-wider bg-white text-[#2C2D30] border border-[#DCD7CD] hover:border-[#C5A059] transition-all flex items-center justify-center gap-1.5 cursor-pointer text-center"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
                          <span>View Specifications</span>
                        </button>

                        <button
                          onClick={(e) => handleAddToCart(product, e)}
                          className={`py-3 px-4 rounded-full text-xs font-semibold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer border text-center ${
                            isAdded
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-white text-[#2C2D30] border-[#DCD7CD] hover:border-[#C5A059]'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5 shrink-0" />
                              <span>Added to Bag</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
                              <span>Add to Preview Bag</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          onClick={(e) => handleBuyNow(product, e)}
                          className="py-3 px-4 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs text-center"
                        >
                          <span>Checkout Preview (Test Mode)</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </button>

                        <a
                          href="#waitlist"
                          onClick={(e) => e.stopPropagation()}
                          className="py-3 px-4 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#FAF8F3] text-[#A17D38] border border-[#E5C07B] hover:bg-[#C5A059] hover:text-white transition-all flex items-center justify-center gap-1.5 text-center"
                        >
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>Join Waiting List</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }

            // Multi-card layout if additional items are added via Admin Portal
            return (
              <div
                key={product.id}
                onClick={() => handleQuickView(product)}
                className="group bg-[#FAF9F6] rounded-3xl p-5 border border-[#E8E3D7] hover:border-[#C5A059] shadow-pearl transition-all duration-300 flex flex-col justify-between cursor-pointer relative"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#878A94] mb-3">
                    <span className="uppercase tracking-wider font-medium text-[#A17D38]">
                      {product.category}
                    </span>
                    <span className="uppercase tracking-wider">
                      {product.availability}
                    </span>
                  </div>

                  <div className="w-full aspect-square rounded-2xl overflow-hidden bg-white relative border border-[#EAE6DD]/60 flex items-center justify-center p-3">
                    <img
                      src={product.image}
                      alt={product.title}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  <div className="mt-4 space-y-1">
                    {product.reviewCount > 0 && (
                      <div className="flex items-center gap-1.5 text-xs text-[#A17D38]">
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < Math.floor(product.rating)
                                  ? 'fill-[#C5A059] text-[#C5A059]'
                                  : 'text-stone-300'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="font-semibold text-[11px] text-[#2C2D30]">{product.rating}</span>
                        <span className="text-[10px] text-[#878A94]">({product.reviewCount})</span>
                      </div>
                    )}

                    <h3 className="font-serif text-lg text-[#2C2D30] font-normal leading-snug group-hover:text-[#A17D38] transition-colors">
                      {product.title}
                    </h3>

                    <p className="text-xs text-[#595B64] line-clamp-2 font-light leading-relaxed">
                      {product.subtitle}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[#EAE6DD] space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="font-serif text-xl sm:text-2xl text-[#2C2D30] font-medium tabular-nums">
                      {formatPrice(currentPrice, selectedCurrency)}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-[#878A94] font-medium">
                      {selectedCurrency}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={(e) => handleAddToCart(product, e)}
                      className={`py-2.5 px-3 rounded-full text-xs font-semibold uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer border ${
                        isAdded
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-[#2C2D30] border-[#DCD7CD] hover:border-[#C5A059]'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3.5 h-3.5 text-[#C5A059]" />
                          <span>Add</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={(e) => handleBuyNow(product, e)}
                      className="py-2.5 px-3 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-all flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                    >
                      <span>Preview</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Honest Pre-Launch Notice Cards */}
        <div className="mt-16 p-6 rounded-3xl bg-[#FAF9F6] border border-[#E8E3D7] grid grid-cols-1 sm:grid-cols-3 gap-6 text-center sm:text-left">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white border border-[#C5A059] flex items-center justify-center text-[#C5A059] shrink-0 shadow-xs">
              <Plug className="w-5 h-5" />
            </div>
            <div>
              <strong className="text-xs font-semibold uppercase tracking-wider text-[#2C2D30] block">
                Plug-In-Powered Design
              </strong>
              <p className="text-xs text-[#595B64] mt-0.5 leading-relaxed font-light">
                Engineered as a direct plug-in unit (not rechargeable); final electrical ratings pending manufacturer confirmation.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white border border-[#C5A059] flex items-center justify-center text-[#C5A059] shrink-0 shadow-xs">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <strong className="text-xs font-semibold uppercase tracking-wider text-[#2C2D30] block">
                Pre-Launch Payment Preview
              </strong>
              <p className="text-xs text-[#595B64] mt-0.5 leading-relaxed font-light">
                NGN, USD, GBP, EUR &amp; CAD estimates via live rates. Paystack, Stripe &amp; bank transfer flows operate in preview/test mode until launch.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white border border-[#C5A059] flex items-center justify-center text-[#C5A059] shrink-0 shadow-xs">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <strong className="text-xs font-semibold uppercase tracking-wider text-[#2C2D30] block">
                Shipping &amp; Returns Pending Launch
              </strong>
              <p className="text-xs text-[#595B64] mt-0.5 leading-relaxed font-light">
                Official shipping timelines, courier partners, and commercial return/refund policies will take effect upon commercial release.
              </p>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
