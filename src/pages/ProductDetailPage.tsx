import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Star,
  ShieldCheck,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Plus,
  Check,
  Leaf,
  Heart,
  Share2,
  ThumbsUp,
  MessageSquare,
  Award,
  Sparkles,
  Stethoscope,
  Phone,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  ArrowRight,
  Truck,
  X
} from 'lucide-react';
import {
  api,
  getAuthToken,
  getCurrentUser,
  getSavedAddressIds,
  getSavedOrderNumbers,
  getSavedDeliveryPincode,
  saveDeliveryPincode
} from '../lib/api';
import { launchShiprocketCheckout } from '../lib/shiprocket';
import { setTabMetadata } from '../lib/seo';
import { ReviewImageUploader } from '../components/ReviewImageUploader';
import { ResponsiveImage } from '../components/ResponsiveImage';

interface ProductDetailPageProps {
  onAddToCart: (product: any, quantity: number, comboId?: string) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({ onAddToCart }) => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [product, setProduct] = useState<any>(null);
  const [similarProducts, setSimilarProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number; lockedAxis: 'x' | 'y' | null }>({
    x: 0,
    y: 0,
    lockedAxis: null
  });
  const [quantity, setQuantity] = useState(1);
  const [selectedComboId, setSelectedComboId] = useState<string | null>(null);

  // Accordion state
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    description: true,
    uses: true,
    directions: false,
    composition: false,
    sideEffects: false
  });

  // Combos & Frequently Bought Together state
  const [comboIncluded, setComboIncluded] = useState<Record<string, boolean>>({
    main: true,
    item1: true,
    item2: true
  });
  const [comboAddedSuccess, setComboAddedSuccess] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewFilter, setReviewFilter] = useState<'all' | '5' | '4' | 'verified'>('all');
  const [isWriteReviewOpen, setIsWriteReviewOpen] = useState(false);
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewHoverRating, setNewReviewHoverRating] = useState(0);
  const [newReviewName, setNewReviewName] = useState('');
  const [newReviewTitle, setNewReviewTitle] = useState('');
  const [newReviewText, setNewReviewText] = useState('');
  const [newReviewImages, setNewReviewImages] = useState<string[]>([]);
  const [isUploadingReviewImages, setIsUploadingReviewImages] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewSubmitMessage, setReviewSubmitMessage] = useState<string | null>(null);
  const [helpfulVoted, setHelpfulVoted] = useState<Record<string, boolean>>({});
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);

  // Delivery pincode & ETA state
  const [deliveryPincode, setDeliveryPincode] = useState<string>(() => getSavedDeliveryPincode());
  const [pincodeInput, setPincodeInput] = useState('');
  const [isEditingPincode, setIsEditingPincode] = useState(false);
  const [checkingDelivery, setCheckingDelivery] = useState(false);
  const [deliveryEstimate, setDeliveryEstimate] = useState<{
    pincode: string;
    isDeliverable: boolean;
    expectedDeliveryDate?: string;
    courier?: string;
  } | null>(null);
  const [pincodeError, setPincodeError] = useState<string | null>(null);

  const lookupDeliveryEstimate = async (pin: string, persist = true) => {
    const clean = pin.replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(clean)) {
      setPincodeError('Enter a valid 6-digit pincode');
      return;
    }

    setCheckingDelivery(true);
    setPincodeError(null);
    try {
      const res = await api.checkPincode(clean);
      if (res?.success && res.data) {
        setDeliveryEstimate(res.data);
        setDeliveryPincode(clean);
        setIsEditingPincode(false);
        if (persist) saveDeliveryPincode(clean);
      } else {
        setPincodeError('Could not check delivery for this pincode');
      }
    } catch {
      setPincodeError('Could not check delivery for this pincode');
    } finally {
      setCheckingDelivery(false);
    }
  };

  useEffect(() => {
    let active = true;
    const initUserPincode = async () => {
      const savedLocal = getSavedDeliveryPincode();
      const currentUserPin = String(getCurrentUser()?.pincode || '').replace(/\D/g, '').slice(0, 6);
      let resolvedPin = savedLocal || (/^\d{6}$/.test(currentUserPin) ? currentUserPin : '');

      const hasAddressSource = Boolean(
        getAuthToken() || getSavedAddressIds().length > 0 || getSavedOrderNumbers().length > 0
      );
      if (hasAddressSource) {
        try {
          const addrRes = await api.getAddresses();
          const list = Array.isArray(addrRes?.data) ? addrRes.data : [];
          const preferred = list.find((a: any) => a?.isDefault) || list[0];
          const addrPin = String(preferred?.pincode || '').replace(/\D/g, '').slice(0, 6);
          if (/^\d{6}$/.test(addrPin)) {
            resolvedPin = resolvedPin || addrPin;
          }
        } catch {
          // Ignore address lookup errors for guest views
        }
      }

      if (!active || !/^\d{6}$/.test(resolvedPin)) return;
      setDeliveryPincode(resolvedPin);
      await lookupDeliveryEstimate(resolvedPin, false);
    };

    initUserPincode();
    return () => {
      active = false;
    };
  }, []);

  const handleCheckPincodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await lookupDeliveryEstimate(pincodeInput, true);
  };

  useEffect(() => {
    if (slug) {
      loadProduct(slug);
    }
  }, [slug]);

  useEffect(() => {
    if (!product) {
      if (!loading) {
        setTabMetadata('Product Not Found | SidHerbsPharma');
      }
      return;
    }

    const descriptionText = `${product.shortBenefit || ''} ${product.description || ''}`
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);

    setTabMetadata(
      `${product.name}${product.category ? ` — ${product.category}` : ''} | SidHerbsPharma`,
      descriptionText || `${product.name} — Rs. ${product.price} | SidHerbsPharma`
    );
  }, [product, loading]);

  const loadProduct = async (productSlug: string) => {
    setLoading(true);
    setSelectedImageIndex(0);
    setQuantity(1);
    setSelectedComboId(null);
    try {
      const res = await api.getProduct(productSlug);
      if (res.success && res.data) {
        setProduct(res.data);

        // Load real reviews from API
        try {
          const revRes = await api.getProductReviews(res.data.id);
          if (revRes.success && Array.isArray(revRes.data)) {
            setReviews(revRes.data);
          } else if (Array.isArray(res.data.reviews)) {
            setReviews(res.data.reviews);
          } else {
            setReviews([]);
          }
        } catch {
          setReviews(Array.isArray(res.data.reviews) ? res.data.reviews : []);
        }

        // Load similar products from category for recommendations & combos
        try {
          const cat = res.data.categoryId || res.data.category;
          const simRes = await api.getProducts({ category: cat, limit: '8' });
          if (simRes.success && Array.isArray(simRes.data)) {
            const filtered = simRes.data.filter((p: any) => p.id !== res.data.id);
            setSimilarProducts(filtered);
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

  const toggleAccordion = (key: string) => {
    setOpenAccordions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !newReviewName.trim() || !newReviewText.trim() || isUploadingReviewImages) return;
    setIsSubmittingReview(true);
    try {
      const res = await api.submitReview({
        productId: product.id,
        userName: newReviewName.trim(),
        title: newReviewTitle.trim() || undefined,
        rating: newReviewRating,
        text: newReviewText.trim(),
        images: newReviewImages.length > 0 ? newReviewImages : undefined
      });
      if (res.success) {
        setReviewSubmitMessage('Thank you! Your verified review has been submitted.');
        if (res.data) {
          setReviews(prev => [res.data, ...prev]);
        }
        // Update product rating summary
        setProduct((prev: any) => ({
          ...prev,
          reviewCount: (prev?.reviewCount || 0) + 1
        }));
        setTimeout(() => {
          setIsWriteReviewOpen(false);
          setReviewSubmitMessage(null);
          setNewReviewName('');
          setNewReviewTitle('');
          setNewReviewText('');
          setNewReviewImages([]);
          setNewReviewRating(5);
        }, 1500);
      }
    } catch (err: any) {
      alert(err.message || 'Error submitting review');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleHelpfulClick = async (reviewId: string) => {
    if (helpfulVoted[reviewId]) return;
    try {
      await api.markReviewHelpful(reviewId);
      setHelpfulVoted(prev => ({ ...prev, [reviewId]: true }));
      setReviews(prev =>
        prev.map(r => (r.id === reviewId ? { ...r, helpfulCount: (r.helpfulCount || 0) + 1 } : r))
      );
    } catch {
      // Graceful fallback
      setHelpfulVoted(prev => ({ ...prev, [reviewId]: true }));
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-12">
        <div className="animate-pulse space-y-6">
          <div className="h-6 bg-gray-200 rounded w-1/3" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 h-96 bg-gray-200 rounded-xl" />
            <div className="lg:col-span-6 space-y-4">
              <div className="h-8 bg-gray-200 rounded w-3/4" />
              <div className="h-6 bg-gray-200 rounded w-1/2" />
              <div className="h-24 bg-gray-200 rounded" />
              <div className="h-12 bg-gray-200 rounded w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-16 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Product Not Found</h2>
        <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
          The requested Ayurvedic product could not be located or may have been updated.
        </p>
        <button
          onClick={() => navigate('/')}
          className="mt-5 px-5 py-2.5 bg-[#174E37] text-white rounded-lg font-semibold text-xs shadow hover:bg-[#123E2C] transition-colors"
        >
          Explore All Formulations
        </button>
      </div>
    );
  }

  // Active combos linked to product by admin
  const activeCombos = Array.isArray(product.combos) ? product.combos.filter((c: any) => c.isActive !== false) : [];
  const hasCombos = activeCombos.length > 0;
  const selectedCombo = activeCombos.find((c: any) => c.id === selectedComboId) || null;

  // Construct complete, deduplicated list of gallery images (combo if any, primary, secondary, extra gallery)
  const rawImages = [
    ...(selectedCombo?.image ? [selectedCombo.image] : []),
    product.primaryImage,
    ...(product.secondaryImage && product.secondaryImage !== product.primaryImage ? [product.secondaryImage] : []),
    ...(Array.isArray(product.galleryImages) ? product.galleryImages : [])
  ].filter(Boolean);

  const hasRealImage = rawImages.some((img: string) => img !== '/dummy-product.jpg');
  const allImages = Array.from(new Set(rawImages)).filter(
    (img: string) => !(hasRealImage && img === '/dummy-product.jpg')
  );

  if (allImages.length === 0) {
    allImages.push('/dummy-product.jpg');
  }

  const activeImageIndex = Math.min(selectedImageIndex, allImages.length - 1);
  const isOutOfStock = product.stock === 0;

  // Price calculations based on selected combo or starter single pack
  const basePrice = product.price;
  const baseMrp = product.mrp || product.price;

  const currentPackPrice = selectedCombo ? selectedCombo.price : basePrice;
  const currentPackMrp = selectedCombo
    ? (selectedCombo.mrp || (baseMrp * (selectedCombo.quantity || 2)))
    : baseMrp;
  const totalSavings = Math.max(0, currentPackMrp - currentPackPrice);
  const effectiveDiscountPercent = currentPackMrp > currentPackPrice
    ? Math.round(((currentPackMrp - currentPackPrice) / currentPackMrp) * 100)
    : 0;

  const handleAddToCart = async () => {
    if (selectedCombo) {
      onAddToCart({
        ...product,
        price: selectedCombo.price,
        mrp: selectedCombo.mrp || (product.mrp * selectedCombo.quantity),
        primaryImage: selectedCombo.image || product.primaryImage,
        name: `${product.name} (${selectedCombo.name})`
      }, quantity, selectedCombo.id);
    } else {
      onAddToCart(product, quantity);
    }
  };

  const handleBuyNow = async (e?: React.MouseEvent) => {
    const launched = await launchShiprocketCheckout({
      event: e,
      productId: product.id,
      comboId: selectedCombo?.id,
      quantity,
      onFallback: async () => {
        await handleAddToCart();
        navigate('/checkout');
      }
    });
    if (launched) return;
  };

  // Review filtering & stats
  const filteredReviews = reviews.filter(rev => {
    if (reviewFilter === '5') return rev.rating === 5;
    if (reviewFilter === '4') return rev.rating === 4;
    if (reviewFilter === 'verified') return rev.isVerified;
    return true;
  });

  const ratingCounts = [5, 4, 3, 2, 1].map(stars => ({
    stars,
    count: reviews.filter(r => Math.round(r.rating) === stars).length,
    percentage: reviews.length > 0 ? Math.round((reviews.filter(r => Math.round(r.rating) === stars).length / reviews.length) * 100) : 0
  }));

  const averageRating = product.rating ?? 0;
  const totalReviewsCount = product.reviewCount ?? reviews.length ?? 0;

  return (
    <div className="max-w-7xl mx-auto px-3 md:px-8 py-4 md:py-6 pb-28 md:pb-16 bg-white">
      {/* 1. Breadcrumbs */}
      {/* <nav className="text-xs text-gray-500 mb-4 md:mb-6 flex items-center gap-1.5 flex-wrap">
        <Link to="/" className="hover:text-gray-900 transition-colors">Home</Link>
        <span>/</span>
        <Link to={`/?category=${encodeURIComponent(product.category || product.dosageForm || 'All')}`} className="hover:text-gray-900 transition-colors">
          {product.category || product.dosageForm || 'Ayurvedic Remedies'}
        </Link>
        <span>/</span>
        <span className="text-gray-900 font-semibold truncate max-w-xs md:max-w-md">{product.name}</span>
      </nav> */}

      {/* 2. Top Hero Section: Images & Purchase Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-start mb-10 md:mb-14">
        {/* Left Column: Primary & Secondary Image Gallery */}
        <div className="lg:col-span-6 space-y-1.5">
          {/* Main Display Box with Touch-Slidable Gallery */}
          <div
            onTouchStart={(e) => {
              if (allImages.length <= 1 || e.touches.length !== 1) return;
              touchStartRef.current = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY,
                lockedAxis: null
              };
              setIsSwiping(true);
            }}
            onTouchMove={(e) => {
              if (!isSwiping || allImages.length <= 1 || e.touches.length !== 1) return;
              const dx = e.touches[0].clientX - touchStartRef.current.x;
              const dy = e.touches[0].clientY - touchStartRef.current.y;

              if (!touchStartRef.current.lockedAxis) {
                if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
                touchStartRef.current.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
              }

              if (touchStartRef.current.lockedAxis === 'y') {
                setDragOffsetPx(0);
                return;
              }

              const atStartEdge = selectedImageIndex === 0 && dx > 0;
              const atEndEdge = selectedImageIndex === allImages.length - 1 && dx < 0;
              setDragOffsetPx(atStartEdge || atEndEdge ? dx * 0.25 : dx);
            }}
            onTouchEnd={() => {
              if (!isSwiping) return;
              const threshold = 45;
              if (touchStartRef.current.lockedAxis === 'x') {
                if (dragOffsetPx < -threshold && selectedImageIndex < allImages.length - 1) {
                  setSelectedImageIndex((prev) => prev + 1);
                } else if (dragOffsetPx > threshold && selectedImageIndex > 0) {
                  setSelectedImageIndex((prev) => prev - 1);
                }
              }
              touchStartRef.current.lockedAxis = null;
              setIsSwiping(false);
              setDragOffsetPx(0);
            }}
            onTouchCancel={() => {
              touchStartRef.current.lockedAxis = null;
              setIsSwiping(false);
              setDragOffsetPx(0);
            }}
            className="relative aspect-square w-full bg-white rounded-2xl border border-gray-200/80 shadow-2xs overflow-hidden group touch-pan-y select-none"
          >
            {/* Overlay Discount Badge Only (100% Ayurvedic & In Stock badges removed) */}
            {effectiveDiscountPercent > 0 && (
              <div className="absolute top-2.5 left-2.5 z-10">
                <span className="bg-amber-300 text-gray-950 text-[10px] font-black px-2 py-0.5 rounded shadow-xs">
                  {effectiveDiscountPercent}% OFF
                </span>
              </div>
            )}

            {isOutOfStock && (
              <div className="absolute top-3 right-3 z-10 bg-red-600 text-white font-bold px-2.5 py-1 rounded-full text-xs shadow-xs">
                Out of Stock
              </div>
            )}

            {/* Touch-Slidable Product Image Track */}
            <div
              className={`flex h-full w-full ${
                isSwiping ? '' : 'transition-transform duration-300 ease-out'
              }`}
              style={{
                transform: `translate3d(calc(-${activeImageIndex * 100}% + ${dragOffsetPx}px), 0, 0)`
              }}
            >
              {allImages.map((imgUrl, idx) => (
                <div
                  key={`${imgUrl}-${idx}`}
                  className="w-full h-full flex-shrink-0 flex items-center justify-center"
                >
                  <ResponsiveImage
                    src={imgUrl}
                    srcSet={
                      selectedCombo && selectedCombo.image === imgUrl
                        ? selectedCombo.srcSet
                        : product.imageVariants?.find((g: any) => g.publicUrl === imgUrl)?.srcSet ||
                          (imgUrl === product.primaryImage ? product.primaryImageSrcSet : undefined)
                    }
                    sizes="(max-width: 1024px) 92vw, 600px"
                    alt={`${product.name} view ${idx + 1}`}
                    priority={idx === 0}
                    width={600}
                    height={600}
                    className="max-h-full max-w-full object-contain mix-blend-multiply transition-transform duration-300 md:group-hover:scale-105 pointer-events-none"
                  />
                </div>
              ))}
            </div>

            {/* Left Bottom Rating Pill (Myntra/Flipkart style, shown only when reviews exist) */}
            {totalReviewsCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1 bg-white/95 backdrop-blur-xs border border-gray-200/90 shadow-xs px-2 py-0.5 rounded-md text-xs font-semibold text-gray-900 hover:bg-white transition-colors"
                aria-label={`Rated ${Number(averageRating).toFixed(1)} out of 5 based on ${totalReviewsCount} reviews`}
              >
                <span>{Number(averageRating).toFixed(1)}</span>
                <Star className="w-3.5 h-3.5 fill-[#174E37] text-[#174E37]" />
                <span className="text-gray-600">({totalReviewsCount})</span>
              </button>
            )}

            {/* Mobile Slide Indicator Pill */}
            {allImages.length > 1 && (
              <div className="md:hidden absolute bottom-3 right-3 bg-black/60 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full z-10">
                {activeImageIndex + 1} / {allImages.length}
              </div>
            )}
          </div>

          {/* Secondary & Gallery Thumbnails Strip */}
          {allImages.length > 1 && (
            <div className="grid grid-cols-6 sm:grid-cols-5 md:grid-cols-6 gap-1 pt-1">
              {allImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`aspect-square rounded-sm border p-1 bg-white overflow-hidden transition-all flex items-center justify-center ${
                    activeImageIndex === idx
                      ? 'border-gray-400 shadow-xs'
                      : 'border-gray-200 hover:border-gray-300 opacity-50 hover:opacity-100'
                  }`}
                  aria-label={`View image ${idx + 1}`}
                >
                  <ResponsiveImage
                    src={img}
                    srcSet={product.imageVariants?.find((g: any) => g.publicUrl === img)?.srcSet}
                    sizes="120px"
                    alt={`Thumbnail ${idx + 1}`}
                    width={120}
                    height={120}
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                  {/* <span className="absolute bottom-0.5 left-0.5 right-0.5 text-[8px] bg-black/50 text-white font-mono rounded text-center truncate px-0.5">
                    {idx === 0 ? 'Primary' : idx === 1 ? 'Secondary' : `View ${idx + 1}`}
                  </span> */}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Product Buy Box & Formulation Specs */}
        <div className="lg:col-span-6 space-y-4 md:space-y-5 bg-white md:p-8">
          {/* Brand & Pack Header */}
          <div>
            {/* <div className="flex items-center gap-2 text-xs text-[#174E37] font-bold uppercase tracking-wider mb-1">
              <Leaf className="w-3.5 h-3.5" />
              <span>{product.manufacturer || product.brand || 'Authentic Ayurveda'}</span>
              <span>·</span>
              <span className="text-gray-500 font-medium">{product.packSize || 'Standard Pack'}</span>
            </div> */}
            <h1 className="text-2xl md:text-3xl font-black text-gray-900 tracking-tight leading-snug">
              {product.name}
            </h1>
            {(product.description || product.shortBenefit) && (
              <p className="text-sm text-gray-600 mt-1.5 leading-relaxed line-clamp-3">
                {product.description || product.shortBenefit}
              </p>
            )}
          </div>

          {/* Price, Savings & Taxes */}
          <div className="space-y-1">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl md:text-4xl font-black text-gray-900">
                ₹{currentPackPrice}
              </span>
              {currentPackMrp > currentPackPrice && (
                <span className="text-base md:text-lg text-gray-400 line-through font-medium">
                  ₹{currentPackMrp}
                </span>
              )}
              {effectiveDiscountPercent > 0 && (
                <span className="text-xs md:text-sm font-extrabold text-amber-950 bg-amber-300/20 border border-amber-400/50 px-2.5 py-0.5 rounded-md">
                  {effectiveDiscountPercent}% OFF
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span>Inclusive of all taxes</span>
              {totalSavings > 0 && (
                <>
                  <span>•</span>
                  <span className="text-amber-950 font-bold bg-amber-300/25 px-2 py-0.5 rounded">
                    You Save ₹{totalSavings}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Compact Delivery ETA / Pincode Check (1-2 lines max, right above Key Benefits) */}
          {!isEditingPincode && deliveryPincode ? (
            <div className="flex items-center justify-between gap-2 text-xs text-gray-700 bg-[#F7F9F6] border border-gray-200/80 rounded-lg px-3 py-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Truck className="w-3.5 h-3.5 text-[#174E37] shrink-0" />
                {checkingDelivery ? (
                  <span className="text-gray-600 truncate">Checking delivery to {deliveryPincode}...</span>
                ) : deliveryEstimate?.isDeliverable === false ? (
                  <span className="text-red-600 font-medium truncate">
                    Not deliverable to {deliveryPincode}
                  </span>
                ) : (
                  <span className="truncate">
                    Expected delivery by{' '}
                    <strong className="font-semibold text-[#174E37]">
                      {deliveryEstimate?.expectedDeliveryDate || '3-5 business days'}
                    </strong>{' '}
                    <span className="text-gray-500">({deliveryPincode})</span>
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setPincodeInput(deliveryPincode);
                  setPincodeError(null);
                  setIsEditingPincode(true);
                }}
                className="text-[11px] font-semibold text-[#174E37] hover:underline shrink-0 cursor-pointer"
              >
                Change
              </button>
            </div>
          ) : (
            <form onSubmit={handleCheckPincodeSubmit} className="space-y-1">
              <div className="flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#174E37] shrink-0" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincodeInput}
                  onChange={(e) => {
                    setPincodeInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (pincodeError) setPincodeError(null);
                  }}
                  placeholder="Enter 6-digit pincode for delivery date"
                  className="h-8 flex-1 min-w-0 px-2.5 text-xs bg-white border border-gray-300 rounded-md focus:outline-none focus:border-[#174E37] focus:ring-1 focus:ring-[#174E37]"
                  aria-label="Enter delivery pincode"
                />
                <button
                  type="submit"
                  disabled={checkingDelivery || pincodeInput.length !== 6}
                  className="h-8 px-3 bg-[#174E37] hover:bg-[#123E2C] disabled:opacity-50 text-white text-xs font-semibold rounded-md transition-colors shrink-0 cursor-pointer"
                >
                  {checkingDelivery ? 'Checking...' : 'Check'}
                </button>
                {deliveryPincode && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingPincode(false);
                      setPincodeError(null);
                    }}
                    className="text-[11px] font-medium text-gray-500 hover:text-gray-800 px-1 shrink-0 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
              {pincodeError && (
                <p className="text-[11px] text-red-600 pl-5 leading-tight">{pincodeError}</p>
              )}
            </form>
          )}

          {/* Key Benefits (Up to 3 points from Admin) */}
          {(() => {
            const keyBenefitsList: string[] = (
              Array.isArray(product.keyBenefits)
                ? product.keyBenefits
                : typeof product.keyBenefits === 'string'
                  ? product.keyBenefits.split(',')
                  : []
            )
              .map((b: string) => (typeof b === 'string' ? b.trim() : ''))
              .filter(Boolean)
              .slice(0, 3);

            if (keyBenefitsList.length === 0) return null;
            return (
              <div className="space-y-2 pt-1">
                <h4 className="text-xs font-semibold text-gray-800 uppercase tracking-wide">
                  Key Benefits
                </h4>
                <ul className="space-y-1.5">
                  {keyBenefitsList.map((benefit, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-gray-700">
                      <CheckCircle2 className="w-4 h-4 text-[#174E37] shrink-0 mt-0.5" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })()}

          {/* Pack / Bundle Selection Cards (Focus #2) */}
          {hasCombos && (
            <div className="space-y-2 pt-1">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">
                Select Pack Size / Quantity:
              </label>
              <div className="flex items-stretch gap-1.5 overflow-x-auto py-2 scrollbar-thin">
                {/* Starter Option: 1 Unit (no need for admin to create) */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedComboId(null);
                    setSelectedImageIndex(0);
                  }}
                  className={`p-1 sm:p-3 rounded-xl border text-center transition-all flex-1 min-w-[110px] sm:min-w-[130px] flex flex-col items-center justify-between relative ${
                    selectedComboId === null
                      ? 'border-amber-300 bg-amber-50/70 ring-1 ring-amber-200/50 shadow-xs'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  {/* Starter Product Image */}
                  <div className="w-24 h-24 sm:w-16 sm:h-16 mb-2 flex items-center justify-center bg-gray-50/60 rounded-lg p-1 border border-gray-100">
                    <img
                      src={product.primaryImage || '/dummy-product.jpg'}
                      alt="1 Unit"
                      className="w-full h-full object-contain mix-blend-multiply"
                      onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                    />
                  </div>

                  <div className="w-full">
                    <div className="text-[14px] sm:text-xs font-bold text-gray-900 truncate">
                      {/* 1 {product.dosageForm === 'Tablets' ? 'Bottle' : product.dosageForm || 'Unit'} */}
                      Pack of 1
                    </div>
                    <div className="text-sm sm:text-sm font-black text-[#174E37] mt-0.5">
                      ₹{basePrice}
                    </div>
                    {baseMrp > basePrice ? (
                      <div className="text-[12px] text-amber-900 font-extrabold mt-0.5 truncate">
                        Save ₹{baseMrp - basePrice}
                      </div>
                    ) : (
                      <div className="text-[10px] text-gray-500 font-medium mt-0.5">
                        Single Pack
                      </div>
                    )}
                  </div>
                </button>

                {/* Admin-Created Combos */}
                {activeCombos.map((combo: any) => {
                  const isSelected = selectedComboId === combo.id;
                  const regularMrp = combo.mrp || (basePrice * combo.quantity);
                  const savings = regularMrp - combo.price;
                  const comboImg = combo.image || product.primaryImage || '/dummy-product.jpg';

                  return (
                    <button
                      key={combo.id}
                      type="button"
                      onClick={() => {
                        setSelectedComboId(combo.id);
                        setSelectedImageIndex(0);
                      }}
                      className={`p-1 sm:p-3 rounded-xl border text-center transition-all flex-1 min-w-[115px] sm:min-w-[130px] flex flex-col items-center justify-between relative ${
                        isSelected
                          ? 'border-amber-300 bg-amber-50/70 ring-1 ring-amber-300/50 shadow-xs'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      {combo.badge && (
                        <span className="absolute -top-2 right-1.5 bg-amber-300 text-gray-950 text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase shadow-xs">
                          {combo.badge}
                        </span>
                      )}

                      {/* Combo Image */}
                      <div className="w-24 h-24 sm:w-16 sm:h-16 mb-2 flex items-center justify-center bg-gray-50/60 rounded-lg p-1 border border-gray-100">
                        <ResponsiveImage
                          src={comboImg}
                          srcSet={combo.srcSet}
                          sizes="120px"
                          alt={combo.name}
                          width={120}
                          height={120}
                          className="w-full h-full object-contain mix-blend-multiply"
                        />
                      </div>

                      <div className="w-full">
                        <div className="text-[14px] sm:text-xs font-bold text-gray-900 truncate" title={combo.name}>
                          {combo.name}
                        </div>
                        <div className="text-sm sm:text-sm font-black text-[#174E37] mt-0.5">
                          ₹{combo.price}
                        </div>
                        {savings > 0 ? (
                          <div className="text-[12px] text-amber-900 font-extrabold mt-0.5 truncate">
                            Save ₹{savings}
                          </div>
                        ) : (
                          <div className="text-[10px] text-gray-500 font-medium mt-0.5">
                            {combo.quantity} units
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Desktop Quantity & Action Buttons */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-gray-700">Quantity</span>
              <div className="flex items-center border border-gray-300 rounded-lg bg-white overflow-hidden shadow-2xs">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3.5 py-1.5 hover:bg-gray-100 text-gray-600 font-bold transition-colors"
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className="px-4 py-1.5 text-sm font-extrabold text-gray-900">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(Math.min(product.stock || 50, quantity + 1))}
                  disabled={quantity >= (product.stock || 50)}
                  className="px-3.5 py-1.5 hover:bg-gray-100 text-gray-600 font-bold disabled:opacity-40 transition-colors"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
              {product.stock <= 10 && product.stock > 0 && (
                <span className="text-xs text-amber-700 font-bold animate-pulse">
                  Only {product.stock} units left in stock!
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className={`py-3 px-3 rounded-xl font-bold text-sm md:text-sm shadow-xs transition-all flex items-center justify-center gap-2 ${
                  isOutOfStock
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                    : 'bg-amber-300 hover:bg-amber-500 text-gray-950 border border-amber-400 active:scale-[0.99] shadow-xs'
                }`}
              >
                <ShoppingBag className="w-4 h-4 text-gray-950" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className={`py-3 px-3 rounded-xl font-bold text-sm md:text-sm shadow-md transition-all flex items-center justify-center gap-2 ${
                  isOutOfStock
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-[#174E37] hover:bg-[#123E2C] text-white active:scale-[0.99]'
                }`}
              >
                <span>Buy Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Call to Place Order Section (replaces certification badges) */}
          <div className="bg-white border border-gray-200 rounded-2xl p-2 sm:p-5 space-y-4 shadow-2xs">
            <div className="text-center sm:text-left">
              <h3 className="text-base sm:text-lg font-bold text-gray-900 tracking-tight">
                Any Doubts? Book Your Free Consultation
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                Our Expert's Here To Assist You (10 AM – 7 PM)
              </p>
            </div>

            {/* Horizontally Centered 3-Step Flow */}
            <div className="relative max-w-md mx-auto py-1">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-8 sm:top-9 left-[16.666%] right-[16.666%] flex items-center"
              >
                <div className="w-full border-t-2 border-dashed border-[#174E37]/40" />
                <span className="absolute left-1/4 -translate-x-1/2 w-5 h-5 rounded-full bg-[#174E37] text-white flex items-center justify-center shadow-2xs">
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
                <span className="absolute left-3/4 -translate-x-1/2 w-5 h-5 rounded-full bg-[#174E37] text-white flex items-center justify-center shadow-2xs">
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 items-start relative z-10">
                <div className="flex flex-col items-center text-center">
                  <div className="relative w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-gradient-to-br from-emerald-50 via-white to-amber-50 border-2 border-[#174E37]/25 flex items-center justify-center shadow-xs">
                    <svg className="w-10 h-10 sm:w-11 sm:h-11" viewBox="0 0 64 64" fill="none">
                      <circle cx="32" cy="32" r="28" fill="#ECFDF5" />
                      <path d="M13 53c0-9 7.2-15 16-15s16 6 16 15" fill="#174E37" />
                      <path d="M24 38l5 6 5-6" fill="#FDE68A" />
                      <circle cx="29" cy="24" r="9" fill="#F5CBA7" />
                      <path d="M20 22c0-5.5 4.2-9.5 9.5-9.5 4.8 0 8.5 3.3 8.8 8.2-2.2-1.8-4.8-2.4-8.8-2.2-3.8.2-6.8 1.5-9.5 3.5Z" fill="#1F2937" />
                      <path d="M26 27c1.5 1.5 4.5 1.5 6 0" stroke="#7C2D12" strokeWidth="1.7" strokeLinecap="round" />
                      <rect x="36.5" y="19" width="9" height="16" rx="2.5" fill="#111827" stroke="#FBBF24" strokeWidth="1.5" />
                      <rect x="38.5" y="21.5" width="5" height="9.5" rx="1" fill="#FDE68A" />
                      <path d="M48.5 21a7 7 0 0 1 0 10" stroke="#174E37" strokeWidth="2" strokeLinecap="round" />
                      <path d="M52 18a11 11 0 0 1 0 16" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-300 text-gray-950 text-[10px] font-semibold flex items-center justify-center border border-white shadow-2xs">
                      1
                    </span>
                  </div>
                  <span className="mt-2 text-xs sm:text-sm text-gray-800 font-medium leading-tight">Quick Call</span>
                </div>

                <div className="flex flex-col items-center text-center">
                  <div className="relative w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-gradient-to-br from-emerald-50 via-white to-amber-50 border-2 border-[#174E37]/25 flex items-center justify-center shadow-xs">
                    <svg className="w-10 h-10 sm:w-11 sm:h-11" viewBox="0 0 64 64" fill="none">
                      <circle cx="32" cy="32" r="28" fill="#ECFDF5" />
                      <path d="M15 53c0-8.5 7.5-14.5 17-14.5s17 6 17 14.5" fill="#1E6B4B" />
                      <rect x="23" y="38" width="18" height="15" rx="2.5" fill="#FFFFFF" stroke="#174E37" strokeWidth="1.6" />
                      <path d="M27.5 45.5l2.8 2.8 5.5-5.5" stroke="#174E37" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="32" cy="24.5" r="8.5" fill="#F5CBA7" />
                      <path d="M23.5 23c0-5 3.8-9 8.5-9s8.5 4 8.5 9c-2-1.8-5-2.5-8.5-2.5s-6.5.7-8.5 2.5Z" fill="#1F2937" />
                      <path d="M22 25v-2a10 10 0 0 1 20 0v2" stroke="#111827" strokeWidth="2.2" strokeLinecap="round" />
                      <rect x="19.5" y="23" width="4" height="7" rx="2" fill="#FBBF24" stroke="#111827" strokeWidth="1.2" />
                      <rect x="40.5" y="23" width="4" height="7" rx="2" fill="#FBBF24" stroke="#111827" strokeWidth="1.2" />
                      <path d="M42 29.5c0 3-2.5 4.2-6.5 4.2" stroke="#111827" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-300 text-gray-950 text-[10px] font-semibold flex items-center justify-center border border-white shadow-2xs">
                      2
                    </span>
                  </div>
                  <span className="mt-2 text-xs sm:text-sm text-gray-800 font-medium leading-tight">Confirm Items</span>
                </div>

                <div className="flex flex-col items-center text-center">
                  <div className="relative w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-gradient-to-br from-emerald-50 via-white to-amber-50 border-2 border-[#174E37]/25 flex items-center justify-center shadow-xs">
                    <svg className="w-10 h-10 sm:w-11 sm:h-11" viewBox="0 0 64 64" fill="none">
                      <circle cx="32" cy="32" r="28" fill="#ECFDF5" />
                      <path d="M11 26h7M9 32h6M12 38h5" stroke="#174E37" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
                      <rect x="19" y="21" width="26" height="24" rx="3.5" fill="#D99B52" stroke="#92400E" strokeWidth="1.6" />
                      <path d="M19 29h26" stroke="#92400E" strokeWidth="1.5" />
                      <rect x="29" y="21" width="6" height="10" fill="#FDE68A" />
                      <path d="M27 38c3-4 8-4 10-1-2 3-7 4-10 1Z" fill="#174E37" />
                      <circle cx="45" cy="44" r="8" fill="#174E37" stroke="#FFFFFF" strokeWidth="2" />
                      <path d="M41.5 44l2.3 2.3 4.4-4.5" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-300 text-gray-950 text-[10px] font-semibold flex items-center justify-center border border-white shadow-2xs">
                      3
                    </span>
                  </div>
                  <span className="mt-2 text-xs sm:text-sm text-gray-800 font-medium leading-tight">Fast Delivery</span>
                </div>
              </div>
            </div>

            <a
              href="tel:+917500424748"
              className="w-full py-3 px-4 rounded-xl bg-[#174E37] hover:bg-[#123E2C] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-xs"
            >
              <Phone className="w-4 h-4" />
              <span>Call to Place Order</span>
            </a>
          </div>

          {/* Free Ayurvedic Doctor Consultation Banner */}
          {/* <div className="bg-emerald-900/90 text-white p-3.5 rounded-xl flex items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-emerald-800 flex items-center justify-center flex-shrink-0">
                <Stethoscope className="w-5 h-5 text-emerald-200" />
              </div>
              <div>
                <h4 className="text-xs font-bold leading-tight">Free Ayurvedic Doctor Consultation</h4>
                <p className="text-[10px] text-emerald-200 mt-0.5">
                  Personalized dosage advice & diet charts with every order.
                </p>
              </div>
            </div>
            <a
              href="https://wa.me/?text=Hello%20SidHerbs%20Doctor%2C%20I%20have%20a%20question%20about%20dosage"
              target="_blank"
              rel="noreferrer"
              className="bg-amber-300 hover:bg-amber-500 text-gray-950 font-black text-[11px] px-3.5 py-1.5 rounded-lg whitespace-nowrap transition-colors shadow-xs"
            >
              Ask Vaidya
            </a>
          </div> */}
          {/* 5. Accordion Specifications & Details */}
      <section className="mb-12 space-y-2">
        <h2 className="text-base md:text-lg font-black text-gray-900 tracking-tight mb-3">
          Detailed Specifications & Usage Guide
        </h2>

        {/* 1. Description */}
        <div className="border border-gray-200/90 rounded-xl bg-white overflow-hidden shadow-2xs">
          <button
            type="button"
            onClick={() => toggleAccordion('description')}
            className="w-full p-4 flex items-center justify-between text-left font-bold text-xs md:text-sm text-gray-900 hover:bg-gray-50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Leaf className="w-4 h-4 text-[#174E37]" />
              <span>About this Ayurvedic Formulation</span>
            </span>
            {openAccordions.description ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
          </button>
          {openAccordions.description && (
            <div className="px-5 pb-5 text-xs md:text-sm text-gray-700 leading-relaxed border-t border-gray-100">
              {product.description || 'Advanced standardized herbal supplement designed for natural health and bodily balance.'}
            </div>
          )}
        </div>

        {/* 2. Uses and Benefits */}
        <div className="border border-gray-200/90 rounded-xl bg-white overflow-hidden shadow-2xs">
          <button
            type="button"
            onClick={() => toggleAccordion('uses')}
            className="w-full p-4 flex items-center justify-between text-left font-bold text-xs md:text-sm text-gray-900 hover:bg-gray-50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#174E37]" />
              <span>Targeted Uses & Therapeutic Benefits</span>
            </span>
            {openAccordions.uses ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
          </button>
          {openAccordions.uses && (
            <div className="px-5 pb-5 text-xs md:text-sm text-gray-700 leading-relaxed border-t border-gray-100">
              <ul className="list-disc pl-5 space-y-1.5">
                {(product.uses && Array.isArray(product.uses) && product.uses.length > 0
                  ? product.uses
                  : [product.shortBenefit || 'Supports immune balance and systemic vitality.']
                ).map((u: string, idx: number) => (
                  <li key={idx}>{u}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* 3. Directions and Dosage */}
        <div className="border border-gray-200/90 rounded-xl bg-white overflow-hidden shadow-2xs">
          <button
            type="button"
            onClick={() => toggleAccordion('directions')}
            className="w-full p-4 flex items-center justify-between text-left font-bold text-xs md:text-sm text-gray-900 hover:bg-gray-50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-[#174E37]" />
              <span>Directions for Consumption & Daily Dosage</span>
            </span>
            {openAccordions.directions ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
          </button>
          {openAccordions.directions && (
            <div className="px-5 pb-5 text-xs md:text-sm text-gray-700 leading-relaxed border-t border-gray-100">
              <p>{product.directions || 'Take 1 to 2 units daily with warm water 30 minutes before meals, or as directed by an Ayurvedic physician.'}</p>
            </div>
          )}
        </div>

        {/* 4. Composition & Actives */}
        <div className="border border-gray-200/90 rounded-xl bg-white overflow-hidden shadow-2xs">
          <button
            type="button"
            onClick={() => toggleAccordion('composition')}
            className="w-full p-4 flex items-center justify-between text-left font-bold text-xs md:text-sm text-gray-900 hover:bg-gray-50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#174E37]" />
              <span>Composition & Ingredients</span>
            </span>
            {openAccordions.composition ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
          </button>
          {openAccordions.composition && (
            <div className="px-5 pb-5 text-xs md:text-sm text-gray-700 leading-relaxed border-t border-gray-100">
              <p>{product.composition || '100% pure standardized herbal extract composition. Vegetarian formulation.'}</p>
            </div>
          )}
        </div>

        {/* 5. Side Effects & Warnings */}
        <div className="border border-gray-200/90 rounded-xl bg-white overflow-hidden shadow-2xs">
          <button
            type="button"
            onClick={() => toggleAccordion('sideEffects')}
            className="w-full p-4 flex items-center justify-between text-left font-bold text-xs md:text-sm text-gray-900 hover:bg-gray-50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#174E37]" />
              <span>Safety Instructions & Storage</span>
            </span>
            {openAccordions.sideEffects ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
          </button>
          {openAccordions.sideEffects && (
            <div className="px-5 pb-5 pt-1 text-xs md:text-sm text-gray-700 leading-relaxed border-t border-gray-100 space-y-2">
              <p><strong>Side Effects:</strong> {product.sideEffects || 'Pure herbal preparation with no known adverse side effects when consumed in recommended dosage.'}</p>
              <p><strong>Warnings:</strong> {product.warnings || 'If pregnant, nursing, or undergoing specific clinical medication, consult a healthcare professional before use.'}</p>
              <p><strong>Storage:</strong> Store in a cool, dry place away from direct sunlight. Keep bottle tightly closed.</p>
            </div>
          )}
        </div>
      </section>
        </div>
      </div>



      {/* 4. Images of Product at Bottom (Focus #3: A+ Marketing & Story Content) */}
      <section className="mb-12 space-y-6">
        {/* Real Bottom Images Uploaded by Admin (if any) */}
        {Array.isArray(product.bottomImages) && product.bottomImages.length > 0 && (
          <div className="space-y-4">
            {product.bottomImages.map((img: string, idx: number) => (
              <div key={idx} className="w-full rounded-2xl overflow-hidden border border-gray-200/80 shadow-xs bg-white">
                <img
                  src={img}
                  alt={`Product Story Banner ${idx + 1}`}
                  className="w-full h-auto object-contain"
                  onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                />
              </div>
            ))}
          </div>
        )}        
        {/* Comparison Table (SidHerbs vs Generic Market Brands) */}
        <div className="bg-white rounded-2xl border border-gray-200/90 p-5 md:p-6 shadow-2xs overflow-x-auto">
          <h3 className="font-black text-sm md:text-base text-gray-900 mb-3 text-center md:text-left">
            Why SidHerbs Stands Apart
          </h3>
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="py-2.5 font-bold text-gray-500 uppercase tracking-wide">Purity Attribute</th>
                <th className="py-2.5 font-black text-[#174E37] bg-emerald-50/60 px-3 rounded-t-lg">SidHerbs Formula</th>
                <th className="py-2.5 font-medium text-gray-400 px-3">Conventional Brands</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <tr>
                <td className="py-2.5 font-semibold text-gray-800">Herbal Concentration</td>
                <td className="py-2.5 font-bold text-[#174E37] bg-emerald-50/60 px-3">High Active Botanical Yield (10:1)</td>
                <td className="py-2.5 text-gray-500 px-3">Diluted Crushed Powders</td>
              </tr>
              <tr>
                <td className="py-2.5 font-semibold text-gray-800">Artificial Sweeteners & Sugar</td>
                <td className="py-2.5 font-bold text-[#174E37] bg-emerald-50/60 px-3">Zero Added Sugar or Flavors</td>
                <td className="py-2.5 text-gray-500 px-3">Often contains High-Fructose Syrup</td>
              </tr>
              <tr>
                <td className="py-2.5 font-semibold text-gray-800">Heavy Metal Screening</td>
                <td className="py-2.5 font-bold text-[#174E37] bg-emerald-50/60 px-3">100% Passed ICP-MS Testing</td>
                <td className="py-2.5 text-gray-500 px-3">Rarely Verified / Generic</td>
              </tr>
              <tr>
                <td className="py-2.5 font-semibold text-gray-800">Formulation Origin</td>
                <td className="py-2.5 font-bold text-[#174E37] bg-emerald-50/60 px-3">Traditional Classical Shastra</td>
                <td className="py-2.5 text-gray-500 px-3">Commercial Bulk Blends</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      

      {/* 6. Reviews & Rating System (Focus #4: Matching Reference Screenshot) */}
      <section id="reviews-section" className="mb-14 scroll-mt-20">
        <div className="bg-white rounded-2xl border border-gray-200/90 p-3 md:p-8 shadow-2xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-100">
            <div>
              <span className="text-xs font-bold text-[#174E37] uppercase tracking-wider flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-[#174E37]" />
                <span>Verified Feedback</span>
              </span>
              <h2 className="text-xl md:text-2xl font-black text-gray-900 tracking-tight mt-0.5">
                Customer Ratings & Experiences
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setIsWriteReviewOpen(true)}
              className="bg-[#174E37] hover:bg-[#123E2C] text-white font-semibold text-xs md:text-sm px-5 py-2.5 rounded-xl shadow-xs transition-colors self-start md:self-auto flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Write a Review</span>
            </button>
          </div>

          {totalReviewsCount > 0 && (
            <>
              {/* Rating Breakdown & Score Card */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center bg-[#FAFAFA] p-6 rounded-2xl border border-gray-200/80">
                {/* Big Rating Number */}
                <div className="md:col-span-4 text-center md:border-r md:border-gray-200/80 md:pr-6">
                  <div className="text-5xl font-black text-gray-900 tracking-tight">{averageRating}</div>
                  <div className="flex items-center justify-center text-amber-400 my-2">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-5 h-5 ${
                          i < Math.floor(averageRating) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="text-xs font-semibold text-gray-500">
                    Based on {totalReviewsCount} verified buyers
                  </div>
                </div>

                {/* Rating Distribution Bars */}
                <div className="md:col-span-8 space-y-2">
                  {ratingCounts.map(({ stars, count, percentage }) => (
                    <div key={stars} className="flex items-center gap-3 text-xs">
                      <span className="w-12 font-bold text-gray-700 flex items-center gap-1">
                        <span>{stars}</span>
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      </span>
                      <div className="flex-1 h-2.5 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-300 rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="w-10 text-right text-gray-500 font-mono text-[11px]">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-2 flex-wrap pt-2">
                <span className="text-xs font-bold text-gray-500 mr-1">Filter By:</span>
                <button
                  type="button"
                  onClick={() => setReviewFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    reviewFilter === 'all'
                      ? 'bg-[#174E37] text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  All ({reviews.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('5')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
                    reviewFilter === '5'
                      ? 'bg-[#174E37] text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <span>5 Stars</span>
                  <Star className="w-3 h-3 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('4')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 ${
                    reviewFilter === '4'
                      ? 'bg-[#174E37] text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <span>4 Stars</span>
                  <Star className="w-3 h-3 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={() => setReviewFilter('verified')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    reviewFilter === 'verified'
                      ? 'bg-[#174E37] text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Verified Buyers Only
                </button>
              </div>
            </>
          )}

          {/* Individual Reviews List */}
          <div className="space-y-4 pt-2">
            {filteredReviews.length === 0 ? (
              <div className="text-center py-10 bg-[#FAFAFA] rounded-xl border border-dashed border-gray-300">
                <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <h4 className="text-sm font-bold text-gray-800">
                  {reviews.length === 0 ? 'No Reviews Yet' : 'No Reviews Match Filter'}
                </h4>
                <p className="text-xs text-gray-500 mt-1">Be the first to share your experience with this formulation!</p>
                <button
                  type="button"
                  onClick={() => setIsWriteReviewOpen(true)}
                  className="mt-3 text-xs font-semibold text-[#174E37] hover:underline"
                >
                  Write a Review Now →
                </button>
              </div>
            ) : (
              filteredReviews.map((rev: any, idx: number) => (
                <div
                  key={rev.id || idx}
                  className="p-4 md:p-5 bg-white rounded-xl border border-gray-200/90 shadow-2xs space-y-2.5 transition-shadow hover:shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#174E37] font-black text-xs flex items-center justify-center">
                        {(rev.userName || 'Verified Buyer').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-xs md:text-sm text-gray-900">
                            {rev.userName || 'Verified Buyer'}
                          </span>
                          {rev.isVerified && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-full font-bold">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Verified Buyer</span>
                            </span>
                          )}
                        </div>
                        {rev.label && (
                          <span className="text-[10px] text-gray-500 font-medium block">
                            {rev.label}
                          </span>
                        )}
                      </div>
                    </div>
                    {rev.createdAt && (
                      <span className="text-[11px] text-gray-400">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  {/* Rating Stars */}
                  <div className="flex items-center text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.floor(rev.rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Review Title & Body */}
                  {rev.title && (
                    <h5 className="font-bold text-xs md:text-sm text-gray-900">{rev.title}</h5>
                  )}
                  <p className="text-xs md:text-sm text-gray-700 leading-relaxed">{rev.text}</p>

                  {Array.isArray(rev.images) && rev.images.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {rev.images.map((imgUrl: string, imgIdx: number) => (
                        <button
                          key={`${rev.id || idx}_img_${imgIdx}`}
                          type="button"
                          onClick={() => setLightboxImageUrl(imgUrl)}
                          className="w-16 h-16 md:w-20 md:h-20 rounded-lg overflow-hidden border border-gray-200 bg-gray-50 hover:opacity-90 transition-opacity cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#174E37]"
                          title="View full photo"
                        >
                          <img
                            src={imgUrl}
                            alt={`Review photo ${imgIdx + 1}`}
                            loading="lazy"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
                            }}
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Helpful Vote Button */}
                  <div className="pt-2 flex items-center justify-between border-t border-gray-100 text-[11px] text-gray-500">
                    <span>Did you find this review helpful?</span>
                    <button
                      type="button"
                      onClick={() => handleHelpfulClick(rev.id)}
                      disabled={helpfulVoted[rev.id]}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        helpfulVoted[rev.id]
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200'
                      }`}
                    >
                      <ThumbsUp className="w-3 h-3" />
                      <span>{helpfulVoted[rev.id] ? 'Thank You!' : `Helpful (${rev.helpfulCount || 0})`}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Write a Review Modal Form */}
      {isWriteReviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                <span>Write a Customer Review</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsWriteReviewOpen(false);
                  setNewReviewImages([]);
                }}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {reviewSubmitMessage ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <p className="text-xs font-bold text-emerald-900">{reviewSubmitMessage}</p>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-4 text-xs md:text-sm">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Your Rating *</label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setNewReviewHoverRating(star)}
                        onMouseLeave={() => setNewReviewHoverRating(0)}
                        onClick={() => setNewReviewRating(star)}
                        className="p-1 focus:outline-none transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            (newReviewHoverRating || newReviewRating) >= star
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-bold text-gray-700 ml-2">
                      {newReviewHoverRating || newReviewRating} / 5 Stars
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Priya Sharma"
                    value={newReviewName}
                    onChange={(e) => setNewReviewName(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#174E37] focus:ring-1 focus:ring-[#174E37] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Review Headline (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Excellent natural relief for my daily vitality!"
                    value={newReviewTitle}
                    onChange={(e) => setNewReviewTitle(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#174E37] focus:ring-1 focus:ring-[#174E37] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Your Detailed Experience *</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Describe how this herbal product helped your wellness, taste, packaging, or results..."
                    value={newReviewText}
                    onChange={(e) => setNewReviewText(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg p-2.5 focus:border-[#174E37] focus:ring-1 focus:ring-[#174E37] outline-none"
                  />
                </div>

                {product?.id && (
                  <ReviewImageUploader
                    productId={product.id}
                    uploadScope="review"
                    value={newReviewImages}
                    onChange={setNewReviewImages}
                    onUploadingChange={setIsUploadingReviewImages}
                  />
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsWriteReviewOpen(false);
                      setNewReviewImages([]);
                    }}
                    className="px-4 py-2 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingReview || isUploadingReviewImages || !newReviewName.trim() || !newReviewText.trim()}
                    className="px-5 py-2 bg-[#174E37] hover:bg-[#123E2C] text-white font-semibold rounded-lg text-xs shadow-xs disabled:opacity-50 transition-colors"
                  >
                    {isUploadingReviewImages
                      ? 'Uploading photos...'
                      : isSubmittingReview
                        ? 'Submitting...'
                        : 'Submit Verified Review'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Review Photo Lightbox */}
      {lightboxImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxImageUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImageUrl(null)}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            aria-label="Close photo preview"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImageUrl}
            alt="Full size review photo"
            className="max-w-full max-h-[85vh] rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* 7. Similar & Recommended Formulations */}
      {similarProducts.length > 0 && (
        <section className="mt-8 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg md:text-xl font-black text-gray-900 tracking-tight">
                Recommended Complementary Formulations
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">Explore related Ayurvedic remedies from this category</p>
            </div>
            <Link to="/" className="text-xs font-bold text-[#174E37] hover:underline flex items-center gap-1">
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-none">
            {similarProducts.map((sub: any) => (
              <Link
                key={sub.id}
                to={`/product/${sub.slug}`}
                className="flex-shrink-0 w-44 md:w-52 bg-white border border-gray-200/90 rounded-2xl p-3.5 hover:shadow-md transition-shadow group flex flex-col justify-between"
              >
                <div>
                  <div className="w-full aspect-square bg-[#FAFAFA] rounded-xl mb-2.5 overflow-hidden flex items-center justify-center p-2 group-hover:scale-105 transition-transform">
                    <img
                      src={sub.primaryImage || '/dummy-product.jpg'}
                      alt={sub.name}
                      className="w-full h-full object-contain mix-blend-multiply"
                      onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => {
                        (e.target as HTMLImageElement).src = '/dummy-product.jpg';
                      }}
                    />
                  </div>
                  <div className="text-[10px] text-gray-500 font-bold uppercase tracking-wider truncate">
                    {sub.brandName || sub.brand || sub.manufacturer}
                  </div>
                  <div className="text-xs font-black text-gray-900 line-clamp-2 mt-0.5 group-hover:text-[#174E37] transition-colors">
                    {sub.name}
                  </div>
                </div>
                <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-gray-900">₹{sub.price}</span>
                  <span className="text-[10px] font-bold text-[#174E37] bg-emerald-50 px-2 py-0.5 rounded">
                    View Details
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 8. Sticky Bottom Action Bar on Mobile */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 p-2 shadow-lg">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] text-gray-500 block truncate font-medium">{product.name}</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-black text-gray-900">₹{currentPackPrice}</span>
              {currentPackMrp > currentPackPrice && (
                <span className="text-[10px] text-gray-400 line-through">₹{currentPackMrp}</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock}
              className={`py-2 px-3 rounded-md font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5 ${
                isOutOfStock
                  ? 'opacity-50 cursor-not-allowed bg-gray-200 text-gray-500'
                  : 'bg-amber-300 hover:bg-amber-500 text-gray-950 border border-amber-400 active:scale-95'
              }`}
            >
              {/* <ShoppingBag className="w-3.5 h-3.5 text-gray-950" /> */}
              <span>Add to Cart</span>
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={isOutOfStock}
              className={`py-2 px-3 rounded-md bg-[#174E37] text-white font-bold text-xs shadow-xs transition-colors ${
                isOutOfStock ? 'bg-gray-400 cursor-not-allowed' : 'hover:bg-[#123E2C] active:scale-95'
              }`}
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
