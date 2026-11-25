import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Star, ShieldCheck, Truck, RefreshCw, ChevronDown, ChevronUp, ChevronRight, ChevronLeft } from 'lucide-react';
import { api } from '../lib/api';

interface ProductDetailPageProps {
  onAddToCart: (product: any, quantity: number) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ onAddToCart }) => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [product, setProduct] = useState<any>(null);
  const [similarProducts, setSimilarProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  // Accordion state for mobile PDP (matching Wireframe M2)
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    description: true,
    uses: false,
    directions: false,
    composition: false,
    sideEffects: false,
    reviews: false
  });

  // Delivery estimation
  const [pincode, setPincode] = useState('560001');
  const [pincodeResult, setPincodeResult] = useState<any>({
    serviceable: true,
    expectedDeliveryDate: '24 Nov 2026',
    codAvailable: true
  });
  const [isCheckingPincode, setIsCheckingPincode] = useState(false);

  useEffect(() => {
    if (slug) {
      loadProduct(slug);
    }
  }, [slug]);

  const loadProduct = async (productSlug: string) => {
    setLoading(true);
    try {
      const res = await api.getProduct(productSlug);
      if (res.success && res.data) {
        setProduct(res.data);
        // Load real similar products from same category/dosageForm excluding current product
        try {
          const cat = res.data.categoryId || res.data.category;
          const simRes = await api.getProducts({ category: cat, limit: 8 });
          if (simRes.success && Array.isArray(simRes.data)) {
            setSimilarProducts(simRes.data.filter((p: any) => p.id !== res.data.id));
          } else {
            setSimilarProducts([]);
          }
        } catch {
          setSimilarProducts([]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || pincode.length !== 6) return;
    setIsCheckingPincode(true);
    try {
      const res = await api.checkDelivery(product.id, pincode);
      if (res.success) {
        setPincodeResult(res.data);
      }
    } catch (err: any) {
      alert(err.message || 'Error checking pincode');
    } finally {
      setIsCheckingPincode(false);
    }
  };

  const toggleAccordion = (key: string) => {
    setOpenAccordions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-6 bg-gray-200 rounded w-1/3" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="h-96 bg-gray-200 rounded-lg" />
            <div className="space-y-4">
              <div className="h-8 bg-gray-200 rounded w-3/4" />
              <div className="h-6 bg-gray-200 rounded w-1/2" />
              <div className="h-24 bg-gray-200 rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-16 text-center">
        <h2 className="text-xl font-bold text-gray-900">Product not found</h2>
        <button
          onClick={() => navigate('/')}
          className="mt-4 px-4 py-2 bg-[#174E37] text-white rounded font-medium"
        >
          Back to all products
        </button>
      </div>
    );
  }

  const allImages = [
    product.primaryImage,
    ...(product.secondaryImage && product.secondaryImage !== product.primaryImage ? [product.secondaryImage] : []),
    ...(Array.isArray(product.galleryImages)
      ? product.galleryImages.filter((img: string) => img && img !== product.primaryImage && img !== product.secondaryImage)
      : [])
  ].filter(Boolean);

  if (allImages.length === 0) {
    allImages.push('/dummy-product.jpg');
  }

  const currentImage = allImages[selectedImageIndex] || allImages[0] || '/dummy-product.jpg';

  const isOutOfStock = product.stock === 0;

  const handleBuyNow = () => {
    onAddToCart(product, quantity);
    navigate('/checkout');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 md:py-6 pb-28 md:pb-12">
      {/* Breadcrumb */}
      <nav className="text-xs text-gray-500 mb-4 md:mb-6 flex items-center gap-1.5 flex-wrap">
        <span className="hover:text-gray-800 cursor-pointer" onClick={() => navigate('/')}>Home</span>
        <span>/</span>
        <span className="hover:text-gray-800 cursor-pointer" onClick={() => navigate(`/?category=${product.category}`)}>
          {product.category}
        </span>
        <span>/</span>
        <span className="text-gray-900 font-medium truncate">{product.name}</span>
      </nav>

      {/* Top Section: Responsive Images & Product Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start mb-8 md:mb-12">
        {/* Left: Product Images Slider (Mobile Swipeable + Desktop Thumbnails) */}
        <div className="lg:col-span-6 space-y-3">
          {/* Main preview box */}
          <div className="relative aspect-square w-full bg-[#FAF9F6] border border-dashed border-gray-300 rounded-lg overflow-hidden flex items-center justify-center p-4">
            <img
              src={currentImage}
              alt={product.name}
              className="max-h-full max-w-full object-contain mix-blend-multiply transition-opacity duration-200"
              onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
            />
            {isOutOfStock && (
              <div className="absolute top-4 left-4 bg-red-100 text-red-700 font-bold px-3 py-1 rounded text-sm">
                Out of Stock
              </div>
            )}

            {/* Mobile Image Navigation Arrows */}
            {allImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedImageIndex(prev => (prev > 0 ? prev - 1 : allImages.length - 1))}
                  className="md:hidden absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 p-1.5 rounded-full shadow text-gray-800"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedImageIndex(prev => (prev < allImages.length - 1 ? prev + 1 : 0))}
                  className="md:hidden absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 p-1.5 rounded-full shadow text-gray-800"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Mobile Pagination Pill (Matching M2: "1 / 5") */}
            <div className="md:hidden absolute bottom-3 right-3 bg-black/60 text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
              {selectedImageIndex + 1} / {allImages.length}
            </div>
          </div>

          {/* Desktop Thumbnails strip */}
          <div className="hidden md:grid grid-cols-4 gap-3">
            {allImages.slice(0, 4).map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedImageIndex(idx)}
                className={`aspect-square rounded-md border p-1 bg-white overflow-hidden transition-all ${
                  selectedImageIndex === idx
                    ? 'border-[#174E37] ring-2 ring-[#174E37]/30'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <img
                  src={img}
                  alt={`Thumbnail ${idx + 1}`}
                  className="w-full h-full object-cover rounded"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Product Buy Info */}
        <div className="lg:col-span-6 space-y-4 md:space-y-5">
          {/* Subtitle & Title matching M2 */}
          <div>
            <p className="text-xs md:text-sm text-gray-600 font-medium">
              By {product.manufacturer || product.brand} · {product.packSize}
            </p>
            <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight mt-1">
              {product.name}
            </h1>
          </div>

          {/* Star Rating */}
          <div className="flex items-center gap-2 text-xs md:text-sm text-gray-600">
            <div className="flex items-center text-amber-500">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-4 h-4 ${i < Math.floor(product.rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                />
              ))}
            </div>
            <span className="font-bold text-gray-900">{product.rating}</span>
            <span className="text-gray-500">({product.reviews?.length ?? (product.reviewCount ?? 0)} reviews)</span>
          </div>

          {/* Price matching M2 */}
          <div className="space-y-1">
            <div className="flex items-baseline gap-2.5 md:gap-3">
              <span className="text-2xl md:text-3xl font-extrabold text-gray-900">
                Rs. {product.price}
              </span>
              {product.mrp > product.price && (
                <span className="text-sm md:text-base text-gray-400 line-through">
                  Rs. {product.mrp}
                </span>
              )}
              {product.discountPercent > 0 && (
                <span className="text-xs md:text-base font-bold text-emerald-700">
                  {product.discountPercent}% off
                </span>
              )}
            </div>
            <div className="text-[11px] md:text-xs text-gray-500">
              Inclusive of all taxes
            </div>
          </div>

          {/* Desktop Quantity Selector & Buttons (Hidden on mobile sticky bar) */}
          <div className="hidden md:block space-y-4 pt-2">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-gray-700">Quantity</span>
              <div className="flex items-center border border-gray-300 rounded bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-1.5 hover:bg-gray-100 text-gray-600 font-bold"
                >
                  -
                </button>
                <span className="px-4 py-1.5 text-sm font-bold text-gray-900">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  disabled={quantity >= product.stock}
                  className="px-3 py-1.5 hover:bg-gray-100 text-gray-600 font-bold disabled:opacity-40"
                >
                  +
                </button>
              </div>
              {product.stock <= 10 && product.stock > 0 && (
                <span className="text-xs text-amber-700 font-semibold">
                  Only {product.stock} units left!
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onAddToCart(product, quantity)}
                disabled={isOutOfStock}
                className={`py-3 px-4 rounded-md font-bold text-sm shadow-sm transition-colors text-center ${
                  isOutOfStock
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : 'border-2 border-[#174E37] text-[#174E37] bg-white hover:bg-emerald-50'
                }`}
              >
                Add to cart
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className={`py-3 px-4 rounded-md font-bold text-sm shadow-sm transition-colors text-center ${
                  isOutOfStock
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : 'bg-[#174E37] text-white hover:bg-[#123E2C]'
                }`}
              >
                Buy now
              </button>
            </div>
          </div>

          {/* Delivery & Pincode Checker Card */}
          <div className="bg-[#FAF9F6] border border-gray-200/90 rounded-lg p-3.5 md:p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs md:text-sm font-semibold text-gray-900">
              <Truck className="w-4 h-4 text-[#174E37]" />
              <span>Delivery & Pincode check</span>
            </div>
            <form onSubmit={handleCheckDelivery} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPincode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit pincode"
                className="w-full bg-white border border-gray-300 rounded px-3 py-1.5 text-xs md:text-sm font-medium focus:ring-1 focus:ring-[#174E37] outline-none"
              />
              <button
                type="submit"
                disabled={pincode.length !== 6 || isCheckingPincode}
                className="px-4 py-1.5 bg-[#174E37] hover:bg-[#123E2C] text-white font-semibold text-xs md:text-sm rounded transition-colors disabled:opacity-50"
              >
                {isCheckingPincode ? 'Checking...' : 'Check'}
              </button>
            </form>

            {pincodeResult && (
              <div className="text-xs text-gray-700 space-y-1 pt-1 border-t border-gray-200/60">
                <div className="flex items-center gap-1 text-emerald-800 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Expected delivery: {pincodeResult.expectedDeliveryDate}</span>
                </div>
                <div className="text-gray-500">
                  Cash on Delivery {pincodeResult.codAvailable ? 'available' : 'unavailable'} for this pincode.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Accordion Details Section (Matching Wireframe M2 on mobile & clean desktop tabs) */}
      <div className="space-y-2 mb-5
      ">
        {/* 1. Description */}
        <div className="border border-gray-200 rounded-lg bg-white overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => toggleAccordion('description')}
            className="w-full p-3 flex items-center justify-between text-left font-bold text-sm md:text-base text-gray-900 hover:bg-gray-50"
          >
            <span>Description</span>
            {openAccordions.description ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
          </button>
          {openAccordions.description && (
            <div className="px-4 pb-4 pt-1 text-xs md:text-sm text-gray-700 leading-relaxed border-t border-gray-100">
              {product.description || 'Advanced standardized herbal supplement designed for natural health and bodily balance.'}
            </div>
          )}
        </div>

        {/* 2. Uses and benefits */}
        <div className="border border-gray-200 rounded-lg bg-white overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => toggleAccordion('uses')}
            className="w-full p-3 flex items-center justify-between text-left font-bold text-sm md:text-base text-gray-900 hover:bg-gray-50"
          >
            <span>Uses and benefits</span>
            {openAccordions.uses ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
          </button>
          {openAccordions.uses && (
            <div className="px-4 pb-4 pt-1 text-xs md:text-sm text-gray-700 leading-relaxed border-t border-gray-100">
              <ul className="list-disc pl-5 space-y-1.5">
                {(product.uses && Array.isArray(product.uses) ? product.uses : [product.shortBenefit || 'Supports immune balance and systemic vitality.']).map((u: string, idx: number) => (
                  <li key={idx}>{u}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* 3. Directions and dosage */}
        <div className="border border-gray-200 rounded-lg bg-white overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => toggleAccordion('directions')}
            className="w-full p-3 flex items-center justify-between text-left font-bold text-sm md:text-base text-gray-900 hover:bg-gray-50"
          >
            <span>Directions and dosage</span>
            {openAccordions.directions ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
          </button>
          {openAccordions.directions && (
            <div className="px-4 pb-4 pt-1 text-xs md:text-sm text-gray-700 leading-relaxed border-t border-gray-100">
              {product.directions || 'Take 1 tablet twice daily 30 minutes before meals with warm water, or as advised by your healthcare physician.'}
            </div>
          )}
        </div>

        {/* 4. Composition */}
        <div className="border border-gray-200 rounded-lg bg-white overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => toggleAccordion('composition')}
            className="w-full p-3 flex items-center justify-between text-left font-bold text-sm md:text-base text-gray-900 hover:bg-gray-50"
          >
            <span>Composition</span>
            {openAccordions.composition ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
          </button>
          {openAccordions.composition && (
            <div className="px-4 pb-4 pt-1 text-xs md:text-sm text-gray-700 leading-relaxed border-t border-gray-100">
              {product.composition || 'Standardized active extracts. 100% vegetarian capsule shell.'}
            </div>
          )}
        </div>

        {/* 5. Side effects and warnings */}
        <div className="border border-gray-200 rounded-lg bg-white overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => toggleAccordion('sideEffects')}
            className="w-full p-3 flex items-center justify-between text-left font-bold text-sm md:text-base text-gray-900 hover:bg-gray-50"
          >
            <span>Side effects and warnings</span>
            {openAccordions.sideEffects ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
          </button>
          {openAccordions.sideEffects && (
            <div className="px-4 pb-4 pt-1 text-xs md:text-sm text-gray-700 leading-relaxed border-t border-gray-100">
              <p><strong>Side effects:</strong> {product.sideEffects || 'Generally well tolerated with no reported adverse reactions.'}</p>
              <p className="mt-2"><strong>Warnings:</strong> {product.warnings || 'Consult your physician if pregnant, lactating, or on prescription medication.'}</p>
            </div>
          )}
        </div>

        {/* 6. Reviews */}
        <div className="border border-gray-200 rounded-lg bg-white overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => toggleAccordion('reviews')}
            className="w-full p-3 flex items-center justify-between text-left font-bold text-sm md:text-base text-gray-900 hover:bg-gray-50"
          >
            <span>Reviews ({product.reviews?.length ?? (product.reviewCount ?? 0)})</span>
            {openAccordions.reviews ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
          </button>
          {openAccordions.reviews && (
            <div className="px-4 pb-4 pt-1 text-xs md:text-sm text-gray-700 leading-relaxed border-t border-gray-100 space-y-3">
              {Array.isArray(product.reviews) && product.reviews.length > 0 ? (
                product.reviews.map((rev: any, idx: number) => (
                  <div key={rev.id || idx} className="p-3 bg-gray-50 rounded border border-gray-200">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900">{rev.userName || 'Verified Buyer'}</span>
                      {rev.createdAt && (
                        <span className="text-[11px] text-gray-400">
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    {rev.label && (
                      <span className="inline-block mt-1 text-[10px] text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded font-semibold">
                        {rev.label}
                      </span>
                    )}
                    <div className="flex items-center text-amber-500 my-1">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${i < Math.floor(rev.rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                        />
                      ))}
                    </div>
                    {rev.text && <p className="text-gray-600">{rev.text}</p>}
                  </div>
                ))
              ) : (
                <p className="text-gray-500 py-2">No customer reviews yet for this product.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Similar products horizontal scroll (Only render if real products exist) */}
      {similarProducts.length > 0 && (
        <div className="mt-8 mb-6">
          <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3">Similar products</h2>
          <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-none">
            {similarProducts.map((sub: any) => (
              <Link
                key={sub.id}
                to={`/product/${sub.slug}`}
                className="flex-shrink-0 w-36 md:w-44 bg-white border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow"
              >
                <div className="w-full aspect-square bg-[#FAF9F6] rounded mb-2 overflow-hidden flex items-center justify-center p-2">
                  <img
                    src={sub.primaryImage || '/dummy-product.jpg'}
                    alt={sub.name}
                    className="w-full h-full object-contain mix-blend-multiply"
                    onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                  />
                </div>
                <div className="text-[11px] text-gray-500 truncate">{sub.brandName || sub.brand || sub.manufacturer}</div>
                <div className="text-xs font-bold text-gray-900 truncate">{sub.name}</div>
                <div className="text-xs font-semibold text-[#174E37] mt-1">Rs. {sub.price}</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Sticky Bottom Action Bar on Mobile (Matching Wireframe M2) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FFFFFF] border-gray-300/80 p-2 shadow-lg">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onAddToCart(product, quantity)}
            disabled={isOutOfStock}
            className={`py-2.5 rounded-lg border-2 border-[#174E37] text-[#174E37] bg-white font-bold text-sm shadow-xs transition-colors text-center ${
              isOutOfStock ? 'opacity-50 cursor-not-allowed' : 'hover:bg-emerald-50'
            }`}
          >
            Add to cart
          </button>
          <button
            type="button"
            onClick={handleBuyNow}
            disabled={isOutOfStock}
            className={`py-2.5 rounded-lg bg-[#174E37] text-white font-bold text-sm shadow-xs transition-colors text-center ${
              isOutOfStock ? 'bg-gray-400 cursor-not-allowed' : 'hover:bg-[#123E2C]'
            }`}
          >
            Buy now
          </button>
        </div>
      </div>
    </div>
  );
};
