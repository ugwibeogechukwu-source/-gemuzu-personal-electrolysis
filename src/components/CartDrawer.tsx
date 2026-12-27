import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  Trash2,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Tag,
} from 'lucide-react';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    updateCartQuantity,
    cartSubtotal,
    cartCount,
    formatPrice,
    getProductPrice,
    selectedCurrency,
    openModal,
    discountAmount,
    applyPromoCode,
  } = useApp();

  const [inputCode, setInputCode] = useState('');

  if (!isCartOpen) return null;

  const totalAfterDiscount = Math.max(0, cartSubtotal - discountAmount);

  const handleCheckout = () => {
    setIsCartOpen(false);
    openModal('checkout');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={() => setIsCartOpen(false)}
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-4 sm:pl-10">
        <div className="w-screen max-w-md bg-white border-l border-[#E8E3D7] shadow-2xl flex flex-col justify-between">
          
          {/* Header */}
          <div className="p-6 border-b border-[#F0EBE1] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#FAF9F6] border border-[#C5A059] flex items-center justify-center text-[#C5A059]">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-serif text-xl text-[#2C2D30] font-normal">
                  Preview Bag ({cartCount})
                </h3>
                <span className="text-[10px] uppercase tracking-wider text-[#878A94]">
                  Pre-Launch Checkout Preview
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsCartOpen(false)}
              className="p-1.5 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
              aria-label="Close bag"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6 space-y-4">
            {cart.length === 0 ? (
              <div className="py-16 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#FAF9F6] border border-[#E8E3D7] flex items-center justify-center text-stone-400 mx-auto">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="font-serif text-lg text-[#2C2D30]">Your Preview Bag is Empty</h4>
                  <p className="text-xs text-[#878A94] mt-1 max-w-xs mx-auto">
                    Explore the GEMUZU Personal Electrolysis Device or join our official waiting list for launch updates.
                  </p>
                </div>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="px-6 py-2.5 rounded-full bg-[#2C2D30] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#C5A059] transition-colors cursor-pointer"
                >
                  Continue Exploring
                </button>
              </div>
            ) : (
              cart.map((item) => {
                const itemPrice = getProductPrice(item.product, selectedCurrency);
                return (
                  <div
                    key={item.product.id}
                    className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] flex items-center gap-3.5"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.title}
                      className="w-16 h-16 rounded-xl object-contain p-1 bg-white border border-[#EAE6DD]"
                      referrerPolicy="no-referrer"
                    />

                    <div className="flex-1 min-w-0 space-y-1">
                      <h5 className="font-serif text-sm text-[#2C2D30] font-normal truncate">
                        {item.product.title}
                      </h5>
                      <span className="text-xs font-semibold text-[#A17D38] block tabular-nums">
                        {formatPrice(itemPrice, selectedCurrency)}
                      </span>

                      <div className="flex items-center gap-2 pt-1">
                        <div className="flex items-center border border-[#DCD7CD] rounded-lg bg-white overflow-hidden text-xs">
                          <button
                            onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                            className="px-2 py-0.5 text-stone-600 hover:bg-stone-100 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="px-2 py-0.5 font-semibold text-[#2C2D30]">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                            className="px-2 py-0.5 text-stone-600 hover:bg-stone-100 cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="p-1 text-stone-400 hover:text-rose-600 transition-colors ml-auto cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Checkout Summary */}
          {cart.length > 0 && (
            <div className="p-6 border-t border-[#F0EBE1] bg-[#FAF9F6] space-y-4">
              
              {/* Promo Code Input */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value)}
                    placeholder="Promo code (optional)"
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30] uppercase"
                  />
                </div>
                <button
                  onClick={() => {
                    if (inputCode.trim()) {
                      applyPromoCode(inputCode);
                      setInputCode('');
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-[#DCD7CD] hover:border-[#C5A059] text-[#2C2D30] cursor-pointer"
                >
                  Apply
                </button>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-[#595B64]">
                  <span>Estimated Subtotal</span>
                  <span className="font-medium text-[#2C2D30] tabular-nums">
                    {formatPrice(cartSubtotal, selectedCurrency)}
                  </span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Promo Discount (10%)</span>
                    <span className="tabular-nums">-{formatPrice(discountAmount, selectedCurrency)}</span>
                  </div>
                )}

                <div className="flex justify-between text-[#595B64]">
                  <span>Planned Shipping</span>
                  <span className="text-[#878A94] font-medium text-[11px]">
                    Pending launch confirmation
                  </span>
                </div>

                <div className="pt-2 border-t border-[#EAE6DD] flex justify-between text-sm">
                  <span className="font-semibold text-[#2C2D30]">Estimated Total</span>
                  <span className="font-serif text-xl font-medium text-[#2C2D30] tabular-nums">
                    {formatPrice(totalAfterDiscount, selectedCurrency)}
                  </span>
                </div>
              </div>

              {/* Checkout Preview Action */}
              <button
                onClick={handleCheckout}
                className="w-full py-3.5 rounded-full text-xs uppercase tracking-[0.16em] font-semibold bg-[#2C2D30] hover:bg-[#C5A059] text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <span>Open Checkout Preview (Test Mode)</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#E5C07B]" />
              </button>

              <div className="text-[10px] text-center text-[#878A94] flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C5A059]" />
                <span>Device In Development · Payment flows in preview/test mode</span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
