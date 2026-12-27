import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  Star,
  ShoppingBag,
  CheckCircle2,
  Zap,
  Sparkles,
  Clock,
} from 'lucide-react';

export const ProductDetailModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    selectedProduct,
    selectedCurrency,
    formatPrice,
    getProductPrice,
    addToCart,
    openModal,
    reviews,
    addReview,
    customerUser,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'details' | 'specs' | 'instructions' | 'reviews'>('details');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  // Review submission state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState(customerUser?.fullName || '');
  const [reviewCountry, setReviewCountry] = useState(customerUser?.country || 'Nigeria');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);

  if (activeModal !== 'product-detail' || !selectedProduct) return null;

  const currentPrice = getProductPrice(selectedProduct, selectedCurrency);
  const productReviews = reviews.filter((r) => r.productId === selectedProduct.id);
  const displayImage = selectedImage || selectedProduct.image;

  const handleAddToCart = () => {
    addToCart(selectedProduct, quantity, true);
  };

  const handleBuyNow = () => {
    addToCart(selectedProduct, quantity, false);
    closeModal();
    openModal('checkout');
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) return;

    addReview({
      productId: selectedProduct.id,
      authorName: reviewName.trim(),
      rating: reviewRating,
      title: reviewTitle.trim() || 'Patron Feedback',
      comment: reviewComment.trim(),
      country: reviewCountry,
      verifiedPurchase: false,
    });

    setReviewTitle('');
    setReviewComment('');
    setShowReviewForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full p-5 sm:p-8 border border-[#E8E3D7] shadow-2xl relative my-auto max-h-[92vh] flex flex-col">
        
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#F0EBE1] shrink-0">
          <div className="flex items-center gap-2 text-xs">
            <span className="uppercase font-bold tracking-widest text-[#A17D38]">
              {selectedProduct.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#878A94]">
              {selectedProduct.availability} — Coming Soon
            </span>
          </div>

          <button
            onClick={closeModal}
            className="w-8 h-8 rounded-full bg-[#FAF9F6] hover:bg-stone-200 text-stone-500 hover:text-stone-800 flex items-center justify-center text-sm transition-colors cursor-pointer"
            aria-label="Close product details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto py-5 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            
            {/* Left: Uncropped Device Gallery */}
            <div className="md:col-span-5 space-y-3">
              <div className="w-full aspect-square rounded-2xl overflow-hidden bg-white border border-[#E8E3D7] relative flex items-center justify-center p-3">
                <img
                  src={displayImage}
                  alt={selectedProduct.title}
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>

              {selectedProduct.gallery && selectedProduct.gallery.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {selectedProduct.gallery.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(img)}
                      className={`w-14 h-14 rounded-xl overflow-hidden border-2 bg-white p-1 transition-all cursor-pointer shrink-0 ${
                        displayImage === img ? 'border-[#C5A059] shadow-xs' : 'border-[#EAE6DD] opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt={`View ${idx + 1}`} className="w-full h-full object-contain" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Product Info & Actions */}
            <div className="md:col-span-7 space-y-4">
              <div>
                {selectedProduct.reviewCount > 0 ? (
                  <div className="flex items-center gap-2 mb-1">
                    <div className="flex items-center text-[#C5A059]">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < Math.floor(selectedProduct.rating) ? 'fill-[#C5A059]' : 'text-stone-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-semibold text-[#2C2D30]">
                      {selectedProduct.rating} / 5.0
                    </span>
                    <span className="text-xs text-[#878A94]">
                      ({selectedProduct.reviewCount} reviews)
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#A17D38] mb-1">
                    <Clock className="w-3.5 h-3.5 text-[#C5A059]" />
                    <span>IN DEVELOPMENT — COMING SOON</span>
                  </div>
                )}

                <h2 className="font-serif text-2xl sm:text-3xl text-[#2C2D30] font-normal mt-1 leading-snug">
                  {selectedProduct.title}
                </h2>
                <p className="text-xs text-[#595B64] font-light mt-1">
                  {selectedProduct.subtitle}
                </p>
              </div>

              {/* Price Estimate Banner */}
              <div className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] flex items-baseline justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#878A94] block">
                    Estimated Pre-Launch Price
                  </span>
                  <span className="font-serif text-2xl sm:text-3xl text-[#2C2D30] font-medium tabular-nums">
                    {formatPrice(currentPrice, selectedCurrency)}
                  </span>
                </div>
                <span className="text-[10px] uppercase font-semibold text-[#A17D38]">
                  Subject to Final Confirmation
                </span>
              </div>

              {/* Quantity & CTA Buttons */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3">
                  <span className="text-xs uppercase tracking-wider font-semibold text-[#878A94]">
                    Preview Qty:
                  </span>
                  <div className="flex items-center border border-[#DCD7CD] rounded-xl bg-white overflow-hidden">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="px-3 py-1.5 text-xs text-[#595B64] hover:bg-stone-100 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-3 py-1.5 text-xs font-semibold text-[#2C2D30] min-w-[32px] text-center">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity((q) => q + 1)}
                      className="px-3 py-1.5 text-xs text-[#595B64] hover:bg-stone-100 cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <span className="text-xs text-[#A17D38] font-medium flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Pre-Launch Preview Mode
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    onClick={handleAddToCart}
                    className="py-3 px-4 rounded-full text-xs font-semibold uppercase tracking-wider bg-white border border-[#DCD7CD] hover:border-[#C5A059] text-[#2C2D30] flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-[#C5A059]" />
                    <span>Add to Preview Bag</span>
                  </button>

                  <button
                    onClick={handleBuyNow}
                    className="py-3 px-4 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#2C2D30] hover:bg-[#C5A059] text-white flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
                  >
                    <Zap className="w-3.5 h-3.5 text-[#E5C07B]" />
                    <span>Checkout Preview (Test Mode)</span>
                  </button>
                </div>
              </div>

              {/* Honest Development & Launch Notices */}
              <div className="text-[11px] text-[#878A94] space-y-1 pt-1">
                <p>• Plug-in-powered system (non-rechargeable) currently undergoing testing and manufacturing preparation.</p>
                <p>• Shipping, returns, and refund policies will take effect upon official commercial launch.</p>
              </div>
            </div>

          </div>

          {/* Deep Tabs */}
          <div className="pt-4 border-t border-[#F0EBE1] space-y-4">
            <div className="flex items-center gap-2 border-b border-[#EAE6DD] pb-2 overflow-x-auto text-xs">
              <button
                onClick={() => setActiveTab('details')}
                className={`py-1.5 px-3 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'details'
                    ? 'bg-[#2C2D30] text-white'
                    : 'text-[#595B64] hover:bg-[#FAF9F6]'
                }`}
              >
                Overview &amp; Modes
              </button>
              <button
                onClick={() => setActiveTab('specs')}
                className={`py-1.5 px-3 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'specs'
                    ? 'bg-[#2C2D30] text-white'
                    : 'text-[#595B64] hover:bg-[#FAF9F6]'
                }`}
              >
                Planned Specifications
              </button>
              <button
                onClick={() => setActiveTab('instructions')}
                className={`py-1.5 px-3 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'instructions'
                    ? 'bg-[#2C2D30] text-white'
                    : 'text-[#595B64] hover:bg-[#FAF9F6]'
                }`}
              >
                How It Works
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`py-1.5 px-3 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'reviews'
                    ? 'bg-[#2C2D30] text-white'
                    : 'text-[#595B64] hover:bg-[#FAF9F6]'
                }`}
              >
                Reviews ({productReviews.length})
              </button>
            </div>

            {activeTab === 'details' && (
              <div className="space-y-4 text-xs sm:text-sm text-[#595B64] leading-relaxed">
                <p className="font-light">{selectedProduct.description}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-2">
                    <strong className="text-xs uppercase tracking-wider text-[#2C2D30] block">
                      Planned Architecture
                    </strong>
                    <ul className="space-y-1.5 text-xs text-[#595B64]">
                      {selectedProduct.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#C5A059] shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-2">
                    <strong className="text-xs uppercase tracking-wider text-[#2C2D30] block">
                      Design Focus
                    </strong>
                    <ul className="space-y-1.5 text-xs text-[#595B64]">
                      {selectedProduct.benefits.map((b, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-[#A17D38] shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'specs' && (
              <div className="overflow-x-auto rounded-2xl border border-[#E8E3D7]">
                <table className="w-full text-left text-xs divide-y divide-[#F0EBE1]">
                  <tbody className="divide-y divide-[#F0EBE1]">
                    {Object.entries(selectedProduct.specifications).map(([key, val]) => (
                      <tr key={key} className="hover:bg-[#FAF9F6] transition-colors">
                        <td className="py-3 px-4 font-semibold text-[#2C2D30] w-1/3 bg-[#FAF9F6]/50">
                          {key}
                        </td>
                        <td className="py-3 px-4 text-[#595B64] font-light">{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'instructions' && (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-3">
                  <strong className="text-xs uppercase tracking-wider text-[#2C2D30] block">
                    Planned Operating Overview (Subject to Final Release Manual)
                  </strong>
                  <div className="space-y-2 text-xs text-[#595B64]">
                    {selectedProduct.instructions.map((step, i) => (
                      <div key={i} className="flex items-start gap-3 p-2.5 rounded-xl bg-white border border-[#EAE6DD]">
                        <span className="w-5 h-5 rounded-full bg-[#FAF9F6] border border-[#C5A059] text-[#A17D38] font-bold text-[10px] flex items-center justify-center shrink-0">
                          {i + 1}
                        </span>
                        <p className="leading-relaxed">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7]">
                  <div>
                    <h4 className="text-xs uppercase tracking-wider font-semibold text-[#2C2D30]">
                      Customer Reviews &amp; Community Feedback
                    </h4>
                    <p className="text-xs text-[#878A94]">
                      {productReviews.length > 0
                        ? `Average ${selectedProduct.rating} out of 5 across ${productReviews.length} review(s).`
                        : 'Reviews will appear here once commercial units ship to verified patrons.'}
                    </p>
                  </div>

                  <button
                    onClick={() => setShowReviewForm(!showReviewForm)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-colors cursor-pointer"
                  >
                    {showReviewForm ? 'Cancel' : 'Leave Feedback'}
                  </button>
                </div>

                {showReviewForm && (
                  <form onSubmit={handleSubmitReview} className="p-5 rounded-2xl bg-[#FAF9F6] border border-[#E5C07B]/60 space-y-3">
                    <h5 className="font-serif text-base text-[#2C2D30] font-medium">
                      Share Your Feedback
                    </h5>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#878A94]">Rating:</span>
                      <div className="flex items-center gap-1 cursor-pointer">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            onClick={() => setReviewRating(star)}
                            className={`w-4 h-4 ${
                              star <= reviewRating ? 'fill-[#C5A059] text-[#C5A059]' : 'text-stone-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <input
                        type="text"
                        required
                        value={reviewName}
                        onChange={(e) => setReviewName(e.target.value)}
                        placeholder="Your Full Name"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30]"
                      />
                      <input
                        type="text"
                        required
                        value={reviewCountry}
                        onChange={(e) => setReviewCountry(e.target.value)}
                        placeholder="Country"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30]"
                      />
                    </div>

                    <input
                      type="text"
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      placeholder="Headline"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30]"
                    />

                    <textarea
                      rows={3}
                      required
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Share your thoughts..."
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#DCD7CD] text-xs text-[#2C2D30]"
                    />

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-all cursor-pointer"
                      >
                        Submit
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-3">
                  {productReviews.length === 0 ? (
                    <p className="text-xs text-stone-400 py-4 text-center">
                      No customer reviews published yet — device is currently in development.
                    </p>
                  ) : (
                    productReviews.map((rev) => (
                      <div key={rev.id} className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E8E3D7] space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs text-[#2C2D30]">{rev.authorName}</span>
                          <span className="text-[10px] text-[#878A94]">{rev.country}</span>
                        </div>
                        <h6 className="font-medium text-xs text-[#2C2D30]">{rev.title}</h6>
                        <p className="text-xs text-[#595B64] font-light leading-relaxed">{rev.comment}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Modal Footer */}
        <div className="pt-3 border-t border-[#F0EBE1] flex items-center justify-between text-xs shrink-0">
          <span className="text-[#878A94]">GEMUZU Personal Electrolysis Device • In Development</span>
          <button
            onClick={closeModal}
            className="px-5 py-2 rounded-full bg-[#2C2D30] text-white hover:bg-[#C5A059] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
