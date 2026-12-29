import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Star, SlidersHorizontal, Search, X, ArrowUpDown } from 'lucide-react';
import { api } from '../lib/api';
import { ResponsiveImage } from '../components/ResponsiveImage';
import { FilterBottomSheet } from '../components/FilterBottomSheet';

interface ProductListingPageProps {
  onAddToCart: (product: any) => void;
  showSearchAndFilter?: boolean;
}

export const ProductListingPage: React.FC<ProductListingPageProps> = ({
  onAddToCart,
  showSearchAndFilter = false
}) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState<number>(() => {
    return parseInt(searchParams.get('page') || '1', 10);
  });
  const [totalPages, setTotalPages] = useState<number>(1);
  const [banners, setBanners] = useState<any[]>([]);
  const [activeBannerIdx, setActiveBannerIdx] = useState<number>(0);
  const [isBannerPaused, setIsBannerPaused] = useState<boolean>(false);
  const [isBannerSwiping, setIsBannerSwiping] = useState<boolean>(false);
  const [bannerDragOffsetPx, setBannerDragOffsetPx] = useState<number>(0);
  const bannerDragRef = useRef<{
    startX: number;
    startY: number;
    lockedAxis: 'x' | 'y' | null;
    isPointerDown: boolean;
    didDrag: boolean;
  }>({ startX: 0, startY: 0, lockedAxis: null, isPointerDown: false, didDrag: false });

  // Categories list dynamically loaded from database
  const [categoriesList, setCategoriesList] = useState<{ name: string; count: number }[]>([]);

  // Filter states
  const selectedCategories = searchParams.get('category')?.split(',').filter(Boolean) || [];
  const selectedForms = searchParams.get('dosageForm')?.split(',').filter(Boolean) || [];
  const selectedAvailability = searchParams.get('availability') || '';
  const maxPriceParam = searchParams.get('maxPrice') || '6000';
  const sortParam = searchParams.get('sort') || 'featured';
  const searchQuery = searchParams.get('search') || '';

  const [maxPrice, setMaxPrice] = useState<number>(Number(maxPriceParam) || 6000);
  const [mobileSearch, setMobileSearch] = useState(searchQuery);

  useEffect(() => {
    setMobileSearch(searchQuery);
  }, [searchQuery]);

  const handleMobileSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    if (mobileSearch.trim()) {
      newParams.set('search', mobileSearch.trim());
    } else {
      newParams.delete('search');
    }
    newParams.set('page', '1');
    setCurrentPage(1);
    setSearchParams(newParams);
  };

  const hasActiveFilters = selectedCategories.length > 0 || selectedForms.length > 0 || !!selectedAvailability || maxPrice < 6000;

  useEffect(() => {
    const pageFromUrl = parseInt(searchParams.get('page') || '1', 10);
    if (pageFromUrl !== currentPage) {
      setCurrentPage(pageFromUrl);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchProducts();
  }, [searchParams, currentPage]);

  useEffect(() => {
    loadBanners();
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const res = await api.getCategories();
      if (res && res.success && Array.isArray(res.data)) {
        setCategoriesList(
          res.data.map((cat: any) => ({
            name: cat.name,
            count: cat._count?.products ?? cat.productsCount ?? 0
          }))
        );
      }
    } catch {
      setCategoriesList([]);
    }
  };

  const loadBanners = async () => {
    try {
      const res = await api.getBanners();
      if (res && res.success && Array.isArray(res.data)) {
        setBanners(res.data);
      }
    } catch {
      setBanners([]);
    }
  };

  useEffect(() => {
    if (banners.length <= 1 || isBannerPaused || isBannerSwiping) return;
    const interval = setInterval(() => {
      setActiveBannerIdx(prev => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [banners.length, isBannerPaused, isBannerSwiping, activeBannerIdx]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {
        page: currentPage.toString(),
        limit: '20',
        sort: sortParam
      };

      if (searchQuery) params.search = searchQuery;
      if (selectedCategories.length) params.category = selectedCategories.join(',');
      if (selectedForms.length) params.dosageForm = selectedForms.join(',');
      if (selectedAvailability) params.availability = selectedAvailability;
      if (maxPrice < 6000) params.maxPrice = maxPrice.toString();

      const res = await api.getProducts(params);
      if (res && res.success && Array.isArray(res.data)) {
        setProducts(res.data);
        if (res.meta) {
          setTotalCount(res.meta.total);
          setTotalPages(res.meta.totalPages || (res.meta.total > 0 ? Math.ceil(res.meta.total / 20) : 1));
        } else if (res.totalCount !== undefined) {
          setTotalCount(res.totalCount);
          setTotalPages(res.totalCount > 0 ? Math.ceil(res.totalCount / 20) : 1);
        } else {
          setTotalCount(res.data.length);
          setTotalPages(1);
        }
      } else {
        setProducts([]);
        setTotalCount(0);
        setTotalPages(1);
      }
    } catch (e) {
      console.error('Error fetching products:', e);
      setProducts([]);
      setTotalCount(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages || newPage === currentPage) return;
    setCurrentPage(newPage);
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', newPage.toString());
    setSearchParams(newParams);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategoryToggle = (catName: string) => {
    const next = selectedCategories.includes(catName)
      ? selectedCategories.filter(c => c !== catName)
      : [...selectedCategories, catName];

    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', '1');
    setCurrentPage(1);
    if (next.length) {
      newParams.set('category', next.join(','));
    } else {
      newParams.delete('category');
    }
    setSearchParams(newParams);
  };

  const handleFormToggle = (formName: string) => {
    const next = selectedForms.includes(formName)
      ? selectedForms.filter(f => f !== formName)
      : [...selectedForms, formName];

    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', '1');
    setCurrentPage(1);
    if (next.length) {
      newParams.set('dosageForm', next.join(','));
    } else {
      newParams.delete('dosageForm');
    }
    setSearchParams(newParams);
  };

  const handleAvailabilityChange = (avail: string) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', '1');
    setCurrentPage(1);
    if (selectedAvailability === avail) {
      newParams.delete('availability');
    } else {
      newParams.set('availability', avail);
    }
    setSearchParams(newParams);
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('sort', e.target.value);
    newParams.set('page', '1');
    setCurrentPage(1);
    setSearchParams(newParams);
  };

  const handlePriceChange = (val: number) => {
    setMaxPrice(val);
    const newParams = new URLSearchParams(searchParams);
    newParams.set('maxPrice', val.toString());
    newParams.set('page', '1');
    setCurrentPage(1);
    setSearchParams(newParams);
  };

  const handleResetFilters = () => {
    setMaxPrice(6000);
    setCurrentPage(1);
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="max-w-7xl mx-auto px-2 md:px-8 py-4 pb-10 md:pb-12">
      {/* Search Header Banner if filtering */}
      {searchQuery && (
        <div className="mb-4 p-3 bg-white rounded-lg border border-gray-200 flex items-center justify-between text-sm">
          <span>
            Search results for <span className="font-bold text-[#174E37]">"{searchQuery}"</span>
          </span>
          <button
            onClick={() => {
              const newParams = new URLSearchParams(searchParams);
              newParams.delete('search');
              newParams.set('page', '1');
              setSearchParams(newParams);
            }}
            className="text-xs text-red-600 hover:underline font-medium"
          >
            Clear search
          </button>
        </div>
      )}

      {/* Mobile Top Controls Row: Smoothly slides/fades open when Search icon is toggled */}
      <div
        className={`md:hidden grid transition-all duration-300 ease-in-out ${
          showSearchAndFilter
            ? 'grid-rows-[1fr] opacity-100 translate-y-0 mb-4'
            : 'grid-rows-[0fr] opacity-0 -translate-y-2 mb-0 pointer-events-none'
        }`}
        aria-hidden={!showSearchAndFilter}
      >
        <div className="overflow-hidden">
          <div className="flex items-center gap-2 p-1">
        {/* 1. Filter Icon Only */}
        <button
          type="button"
          onClick={() => setIsFilterSheetOpen(true)}
          className={`relative flex items-center justify-center w-11 h-11 rounded-lg border border-[#174E37] bg-white text-[#174E37] hover:bg-emerald-50 transition-colors shadow-xs flex-shrink-0 box-border ${
            hasActiveFilters ? 'bg-emerald-50 ring-1 ring-[#174E37]' : ''
          }`}
          aria-label="Filter products"
          title="Filter"
        >
          <SlidersHorizontal className="w-5 h-5" />
          {hasActiveFilters && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white" />
          )}
        </button>

        {/* 2. Search Bar in the middle (Exact same 44px height) */}
        <form
          onSubmit={handleMobileSearchSubmit}
          className="relative flex-1 min-w-0 h-11"
        >
          <input
            type="text"
            placeholder="Search medicines, brands..."
            value={mobileSearch}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMobileSearch(e.target.value)}
            className="w-full h-11 bg-white text-gray-900 placeholder-gray-400 rounded-lg pl-9 pr-8 text-sm sm:text-sm border border-gray-300 focus:outline-none focus:ring-1 focus:ring-[#174E37] focus:border-[#174E37] shadow-xs box-border"
          />
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          {mobileSearch && (
            <button
              type="button"
              onClick={() => {
                setMobileSearch('');
                const newParams = new URLSearchParams(searchParams);
                newParams.delete('search');
                newParams.set('page', '1');
                setCurrentPage(1);
                setSearchParams(newParams);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        {/* 3. Sort Icon Only (Exact same 44px height) */}
        <div className="relative flex-shrink-0 w-11 h-11">
          <button
            type="button"
            className={`flex items-center justify-center w-full h-full rounded-lg border border-[#174E37] bg-white text-[#174E37] hover:bg-emerald-50 transition-colors shadow-xs box-border ${
              sortParam !== 'featured' ? 'bg-emerald-50 ring-1 ring-[#174E37]' : ''
            }`}
            aria-label="Sort products"
            title="Sort"
          >
            <ArrowUpDown className="w-5 h-5" />
          </button>
          <select
            value={sortParam}
            onChange={handleSortChange}
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
            aria-label="Select sorting option"
          >
            <option value="featured">Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating_desc">Highest Rated</option>
          </select>
          {sortParam !== 'featured' && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-[#174E37] rounded-full ring-2 ring-white" />
          )}
        </div>
          </div>
        </div>
      </div>

      {/* Promotional Hero Banners for Product Listing (Manual Swipe + Auto-Slide + Hold to Pause) */}
      {banners.length > 0 && !searchQuery && (
        <div className="mb-6 md:hidden">
          <div
            onTouchStart={(e) => {
              setIsBannerPaused(true);
              if (e.touches.length !== 1) return;
              bannerDragRef.current = {
                startX: e.touches[0].clientX,
                startY: e.touches[0].clientY,
                lockedAxis: null,
                isPointerDown: true,
                didDrag: false
              };
            }}
            onTouchMove={(e) => {
              if (!bannerDragRef.current.isPointerDown || banners.length <= 1 || e.touches.length !== 1) return;
              const dx = e.touches[0].clientX - bannerDragRef.current.startX;
              const dy = e.touches[0].clientY - bannerDragRef.current.startY;
              if (!bannerDragRef.current.lockedAxis) {
                if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
                bannerDragRef.current.lockedAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
              }
              if (bannerDragRef.current.lockedAxis === 'x') {
                setIsBannerSwiping(true);
                if (Math.abs(dx) > 8) bannerDragRef.current.didDrag = true;
                const atStart = activeBannerIdx === 0 && dx > 0;
                const atEnd = activeBannerIdx === banners.length - 1 && dx < 0;
                setBannerDragOffsetPx(atStart || atEnd ? dx * 0.25 : dx);
              }
            }}
            onTouchEnd={() => {
              const offset = bannerDragOffsetPx;
              if (bannerDragRef.current.lockedAxis === 'x' && banners.length > 1) {
                if (offset < -40) {
                  setActiveBannerIdx((prev) => (prev === banners.length - 1 ? 0 : prev + 1));
                } else if (offset > 40) {
                  setActiveBannerIdx((prev) => (prev === 0 ? banners.length - 1 : prev - 1));
                }
              }
              bannerDragRef.current.isPointerDown = false;
              bannerDragRef.current.lockedAxis = null;
              setIsBannerSwiping(false);
              setBannerDragOffsetPx(0);
              setIsBannerPaused(false);
            }}
            onTouchCancel={() => {
              bannerDragRef.current.isPointerDown = false;
              bannerDragRef.current.lockedAxis = null;
              setIsBannerSwiping(false);
              setBannerDragOffsetPx(0);
              setIsBannerPaused(false);
            }}
            onMouseDown={(e) => {
              setIsBannerPaused(true);
              bannerDragRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                lockedAxis: 'x',
                isPointerDown: true,
                didDrag: false
              };
            }}
            onMouseMove={(e) => {
              if (!bannerDragRef.current.isPointerDown || banners.length <= 1) return;
              const dx = e.clientX - bannerDragRef.current.startX;
              if (Math.abs(dx) > 6) {
                bannerDragRef.current.didDrag = true;
                setIsBannerSwiping(true);
                setBannerDragOffsetPx(dx);
              }
            }}
            onMouseUp={() => {
              const offset = bannerDragOffsetPx;
              if (bannerDragRef.current.isPointerDown && banners.length > 1) {
                if (offset < -40) {
                  setActiveBannerIdx((prev) => (prev === banners.length - 1 ? 0 : prev + 1));
                } else if (offset > 40) {
                  setActiveBannerIdx((prev) => (prev === 0 ? banners.length - 1 : prev - 1));
                }
              }
              bannerDragRef.current.isPointerDown = false;
              bannerDragRef.current.lockedAxis = null;
              setIsBannerSwiping(false);
              setBannerDragOffsetPx(0);
              setIsBannerPaused(false);
            }}
            onMouseEnter={() => setIsBannerPaused(true)}
            onMouseLeave={() => {
              bannerDragRef.current.isPointerDown = false;
              bannerDragRef.current.lockedAxis = null;
              setIsBannerSwiping(false);
              setBannerDragOffsetPx(0);
              setIsBannerPaused(false);
            }}
            onClickCapture={(e) => {
              if (bannerDragRef.current.didDrag) {
                e.preventDefault();
                e.stopPropagation();
                bannerDragRef.current.didDrag = false;
              }
            }}
            className="relative rounded-lg overflow-hidden shadow-2xs border border-gray-200/80 bg-[#1B4D35] group touch-pan-y select-none cursor-grab active:cursor-grabbing"
          >
            <div className="relative aspect-[2/1] w-full overflow-hidden bg-[#1B4D35]">
              <div
                className={`flex h-full w-full ${
                  isBannerSwiping ? '' : 'transition-transform duration-300 ease-out'
                }`}
                style={{
                  transform: `translate3d(calc(-${activeBannerIdx * 100}% + ${bannerDragOffsetPx}px), 0, 0)`
                }}
              >
                {banners.map((b, idx) => {
                  const content = (
                    <ResponsiveImage
                      src={b.imageUrl}
                      srcSet={b.srcSet}
                      sizes="100vw"
                      alt={b.title}
                      priority={idx === 0}
                      width={1400}
                      height={700}
                      className="w-full h-full object-contain pointer-events-none"
                    />
                  );

                  if (b.linkUrl) {
                    const isExternal = b.linkUrl.startsWith('http://') || b.linkUrl.startsWith('https://');
                    return isExternal ? (
                      <a
                        key={b.id}
                        href={b.linkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block w-full h-full flex-shrink-0"
                        draggable={false}
                      >
                        {content}
                      </a>
                    ) : (
                      <Link key={b.id} to={b.linkUrl} className="block w-full h-full flex-shrink-0" draggable={false}>
                        {content}
                      </Link>
                    );
                  }
                  return (
                    <div key={b.id} className="w-full h-full flex-shrink-0">
                      {content}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Manual Slider Controls if multiple banners */}
            {banners.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveBannerIdx(prev => (prev === 0 ? banners.length - 1 : prev - 1))}
                  className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-gray-800 flex items-center justify-center shadow-md transition-opacity font-bold"
                  aria-label="Previous banner"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => setActiveBannerIdx(prev => (prev === banners.length - 1 ? 0 : prev + 1))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-gray-800 flex items-center justify-center shadow-md transition-opacity font-bold"
                  aria-label="Next banner"
                >
                  ›
                </button>
              </>
            )}
          </div>

          {/* Slider Pagination Dots below the banner so no banner edges or content are obscured */}
          {banners.length > 1 && (
            <div className="flex justify-center items-center gap-1.5 mt-2.5">
              {banners.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveBannerIdx(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === activeBannerIdx ? 'w-5 bg-[#174E37]' : 'w-1.5 bg-gray-300 hover:bg-gray-400'
                  }`}
                  aria-label={`Go to slide ${i + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col md:flex-row items-start">
        {/* Desktop Left Sidebar Filters (Smoothly animates in/out when Search icon is toggled) */}
        <div
          className={`hidden md:block overflow-hidden flex-shrink-0 transition-all duration-300 ease-in-out ${
            showSearchAndFilter
              ? 'md:w-64 lg:w-72 md:mr-8 opacity-100 translate-x-0 max-h-[1400px]'
              : 'md:w-0 md:mr-0 opacity-0 -translate-x-4 max-h-0 pointer-events-none'
          }`}
          aria-hidden={!showSearchAndFilter}
        >
          <aside className="w-64 lg:w-72 bg-white p-5 rounded-lg border border-gray-200/90 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 text-base">Filters</h2>
            <button
              onClick={handleResetFilters}
              className="text-xs text-[#174E37] hover:underline font-semibold"
            >
              Reset
            </button>
          </div>

          {/* Category Filter */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-2.5">Category</h3>
            <div className="space-y-2">
              {categoriesList.map(item => (
                <label
                  key={item.name}
                  className="flex items-center justify-between text-sm text-gray-700 cursor-pointer hover:text-black"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(item.name)}
                      onChange={() => handleCategoryToggle(item.name)}
                      className="rounded border-gray-300 text-[#174E37] focus:ring-[#174E37] w-4 h-4"
                    />
                    <span>{item.name}</span>
                  </div>
                  <span className="text-xs text-gray-400">({item.count})</span>
                </label>
              ))}
            </div>
          </div>

          {/* Availability */}
          <div className="border-t border-gray-100 pt-4">
            <h3 className="text-sm font-semibold text-gray-900 mb-2.5">Availability</h3>
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer hover:text-black">
                <input
                  type="checkbox"
                  checked={selectedAvailability === 'in_stock'}
                  onChange={() => handleAvailabilityChange('in_stock')}
                  className="rounded border-gray-300 text-[#174E37] focus:ring-[#174E37] w-4 h-4"
                />
                <span>In stock</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer hover:text-black">
                <input
                  type="checkbox"
                  checked={selectedAvailability === 'out_of_stock'}
                  onChange={() => handleAvailabilityChange('out_of_stock')}
                  className="rounded border-gray-300 text-[#174E37] focus:ring-[#174E37] w-4 h-4"
                />
                <span>Out of stock</span>
              </label>
            </div>
          </div>

          {/* Price Range Slider */}
          <div className="border-t border-gray-100 pt-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-gray-900">Price</h3>
              <span className="text-xs font-bold text-[#174E37]">
                Up to Rs. {maxPrice.toLocaleString('en-IN')}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="6000"
              step="50"
              value={maxPrice}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => handlePriceChange(Number(e.target.value))}
              className="w-full accent-[#174E37] cursor-pointer"
            />
          </div>
          </aside>
        </div>

        {/* Product Grid Area */}
        <main className="flex-1 w-full min-w-0 transition-all duration-300">
          {/* Desktop Sort Header (Smoothly animates in/out when Search & Filter is active) */}
          <div
            className={`hidden md:grid transition-all duration-300 ease-in-out ${
              showSearchAndFilter
                ? 'grid-rows-[1fr] opacity-100 mb-5'
                : 'grid-rows-[0fr] opacity-0 mb-0 pointer-events-none'
            }`}
            aria-hidden={!showSearchAndFilter}
          >
            <div className="overflow-hidden">
              <div className="flex items-center justify-between py-0.5">
                <div className="text-xs text-gray-500 font-medium">
                  Page {currentPage} of {totalPages}
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-500">Sort by:</span>
                  <select
                    value={sortParam}
                    onChange={handleSortChange}
                    className="bg-white border border-gray-300 rounded px-2.5 py-1.5 text-sm font-medium focus:ring-1 focus:ring-[#174E37] outline-none"
                  >
                    <option value="featured">Featured</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="rating_desc">Highest Rated</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Loading Skeleton */}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-5">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-lg p-2.5 md:p-4 border border-gray-200 animate-pulse">
                  <div className="w-full aspect-square bg-gray-200 rounded mb-2.5" />
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-1/2 mb-2.5" />
                  <div className="h-8 bg-gray-200 rounded" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-lg p-10 text-center border border-gray-200">
              <p className="text-gray-500 mb-3">No products found matching your current filter selection.</p>
              <button
                onClick={handleResetFilters}
                className="px-4 py-2 bg-[#174E37] text-white rounded text-sm font-medium hover:bg-[#123E2C]"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <>
              {/* Product Grid: 2-column on mobile (M1. Listing.png), 3-col on tablet/desktop */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-1.5 md:gap-5">
                {products.map(product => {
                  return (
                    <div
                      key={product.id}
                      onMouseEnter={() => setHoveredCard(product.id)}
                      onMouseLeave={() => setHoveredCard(null)}
                      className="bg-white rounded-lg border border-none p-1 md:p-4 flex flex-col justify-between  shadow-xs hover:shadow-lg transition-shadow relative group"
                    >
                      {/* Product Image Link */}
                      <Link to={`/product/${product.slug}`} className="block relative">
                        <div className="w-full aspect-square bg-[#F7F9F6] rounded-md overflow-hidden mb-2 flex items-center justify-center">
                          <ResponsiveImage
                            src={product.primaryImage || '/dummy-product.jpg'}
                            srcSet={product.primaryImageSrcSet}
                            sizes="(max-width: 768px) 45vw, 300px"
                            alt={product.name}
                            width={300}
                            height={300}
                            className="w-full h-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>

                        {/* Title */}
                        <h3 className="font-bold text-gray-900 text-xs md:text-sm line-clamp-2 leading-tight mb-1 group-hover:text-[#174E37] transition-colors">
                          {product.name}
                        </h3>

                        {/* Rating row: show only when reviews are available */}
                        {(product.reviewCount ?? 0) > 0 && (
                          <div className="flex items-center gap-1.5 text-[11px] md:text-xs text-gray-600 mb-1.5">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((starIdx) => (
                                <Star
                                  key={starIdx}
                                  className={`w-3 md:w-3.5 h-3 md:h-3.5 flex-shrink-0 ${
                                    starIdx <= Math.round(product.rating ?? 0)
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'fill-gray-200 text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-gray-400 text-[11px]">({product.reviewCount})</span>
                          </div>
                        )}

                        {/* Pricing row */}
                        <div className="flex items-baseline gap-1.5 md:gap-2 mb-2 md:mb-3">
                          <span className="text-sm md:text-base font-bold text-gray-900">
                            Rs. {product.price}
                          </span>
                          {product.mrp > product.price && (
                            <span className="text-[11px] md:text-xs text-gray-400 line-through">
                              Rs. {product.mrp}
                            </span>
                          )}
                          {product.discountPercent > 0 && (
                            <span className="text-[10px] md:text-xs font-semibold text-emerald-700">
                              {product.discountPercent}% off
                            </span>
                          )}
                        </div>
                      </Link>

                      {/* Add to Cart Button */}
                      <button
                        type="button"
                        onClick={() => onAddToCart(product)}
                        className="w-full py-2 md:py-2.5 bg-[#174E37] hover:bg-[#123E2C] text-white rounded text-sm md:text-sm font-semibold transition-colors flex items-center justify-center shadow-xs"
                      >
                        Add to cart
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Page Pagination Controls */}
              {totalPages > 1 && (
                <nav className="mt-8 pt-4 border-t border-gray-200/80 flex items-center justify-center gap-2" aria-label="Pagination">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => handlePageChange(currentPage - 1)}
                    className="px-3.5 py-2 rounded-lg border border-gray-300 text-xs md:text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>

                  {/* Page Numbers */}
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                      .map((page, idx, arr) => {
                        const prevPage = arr[idx - 1];
                        const showEllipsis = prevPage && page - prevPage > 1;

                        return (
                          <React.Fragment key={page}>
                            {showEllipsis && <span className="px-1 text-gray-400">...</span>}
                            <button
                              type="button"
                              onClick={() => handlePageChange(page)}
                              className={`w-8 h-8 md:w-9 md:h-9 rounded-lg text-xs md:text-sm font-semibold transition-colors ${
                                currentPage === page
                                  ? 'bg-[#174E37] text-white shadow-xs'
                                  : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                              }`}
                            >
                              {page}
                            </button>
                          </React.Fragment>
                        );
                      })}
                  </div>

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => handlePageChange(currentPage + 1)}
                    className="px-3.5 py-2 rounded-lg border border-gray-300 text-xs md:text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Filter Bottom Sheet (M7) */}
      <FilterBottomSheet
        isOpen={isFilterSheetOpen}
        onClose={() => setIsFilterSheetOpen(false)}
        categories={categoriesList}
        selectedForms={selectedCategories}
        onToggleForm={handleCategoryToggle}
        selectedAvailability={selectedAvailability}
        onSelectAvailability={handleAvailabilityChange}
        maxPrice={maxPrice}
        onChangeMaxPrice={handlePriceChange}
        onReset={handleResetFilters}
        onApply={fetchProducts}
        totalCount={totalCount}
      />
    </div>
  );
};
