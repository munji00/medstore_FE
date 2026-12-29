import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, User } from 'lucide-react';
import { api } from '../lib/api';
import { NoticeBar } from './NoticeBar';

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  showSearchButton?: boolean;
  isSearchOpen?: boolean;
  onToggleSearch?: () => void;
  categories?: any[];
  onSelectCategory?: (category: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  onOpenCart,
  showSearchButton = false,
  isSearchOpen = false,
  onToggleSearch
}) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length >= 2) {
      const timer = setTimeout(async () => {
        try {
          const res = await api.searchSuggest(searchQuery);
          if (res.success) {
            setSuggestions(res.data);
            setShowSuggestions(true);
          }
        } catch (e) {
          console.error(e);
        }
      }, 250);
      return () => clearTimeout(timer);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowSuggestions(false);
      navigate(`/?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-gray-200/90 shadow-2xs">
      {/* Running Notice Bar above Header */}
      <NoticeBar />

      {/* Top Header Bar: Clean white background */}
      <div className="bg-white text-gray-900 px-2 md:px-8 py-0 md:py-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 md:gap-4">
          
          {/* Company Brand Logo at left corner */}
          <Link
            to="/"
            className="flex items-center flex-shrink-0"
            aria-label="SidHerbs Home"
          >
            <img
              src="/SidHerbs.png"
              alt="SidHerbs"
              className="h-15 sm:h-9 md:h-10 w-auto object-contain"
            />
          </Link>

          {/* Optional Desktop Inline Search Bar shown with smooth transition when Search icon is toggled */}
          <div className="flex-1 min-w-0 flex justify-center">
            {showSearchButton && (
              <div
                ref={searchRef}
                className={`hidden md:block relative w-full transition-all duration-300 ease-in-out ${
                  isSearchOpen
                    ? 'max-w-xl opacity-100 translate-y-0 mx-4'
                    : 'max-w-0 opacity-0 -translate-y-1 mx-0 pointer-events-none overflow-hidden'
                }`}
                aria-hidden={!isSearchOpen}
              >
                <form onSubmit={handleSearchSubmit} className="relative w-full">
                  <input
                    type="text"
                    placeholder="Search medicines, brands..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                    tabIndex={isSearchOpen ? 0 : -1}
                    className="w-full bg-[#FAF9F6] border border-gray-300 hover:border-gray-400 text-gray-900 placeholder-gray-500 rounded-lg py-1.5 md:py-2 pl-3 md:pl-4 pr-9 text-xs md:text-sm focus:outline-none focus:bg-white focus:border-[#174E37] focus:ring-1 focus:ring-[#174E37] transition-all shadow-2xs"
                  />
                  <button
                    type="submit"
                    tabIndex={isSearchOpen ? 0 : -1}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#174E37] p-1"
                    title="Search"
                  >
                    <Search className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  </button>
                </form>

                {/* Autosuggest Dropdown */}
                {isSearchOpen && showSuggestions && suggestions.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-xl border border-gray-100 py-1.5 z-50 overflow-hidden">
                    <div className="px-3 py-1 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      Medicines & Products
                    </div>
                    {suggestions.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setShowSuggestions(false);
                          setSearchQuery('');
                          navigate(`/product/${item.slug}`);
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-gray-50 flex items-center justify-between text-xs md:text-sm transition-colors"
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <img
                            src={item.image || '/dummy-product.jpg'}
                            alt=""
                            className="w-7 h-7 object-contain rounded bg-gray-100 flex-shrink-0"
                            onError={(e) => { (e.target as HTMLImageElement).src = '/dummy-product.jpg'; }}
                          />
                          <div className="truncate">
                            <div className="font-medium text-gray-900 truncate">{item.name}</div>
                            <div className="text-[11px] text-gray-500 truncate">{item.category}</div>
                          </div>
                        </div>
                        <div className="font-semibold text-[#174E37] text-xs md:text-sm ml-2 flex-shrink-0">
                          Rs. {item.price}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Icons: Optional Search Icon (only on listing page), User Profile Icon and Shopping Cart */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {showSearchButton && (
              <button
                type="button"
                onClick={() => {
                  if (onToggleSearch) {
                    onToggleSearch();
                  } else {
                    navigate('/');
                  }
                }}
                className={`p-1.5 md:p-2 transition-colors rounded-lg flex items-center justify-center ${
                  isSearchOpen
                    ? 'text-[#174E37] bg-emerald-50 ring-1 ring-[#174E37]/30'
                    : 'text-gray-700 hover:text-[#174E37] hover:bg-gray-100'
                }`}
                title="Search & Filter"
                aria-label="Toggle Search and Filters"
                aria-expanded={isSearchOpen}
              >
                <Search className="w-6 h-6 md:w-7 md:h-7" />
              </button>
            )}

            {/* User Icon linking to /account */}
            <Link
              to="/account"
              className="p-1.5 md:p-2 text-gray-700 hover:text-[#174E37] hover:bg-gray-100 transition-colors rounded-lg flex items-center justify-center"
              title="My Account, Orders & Support"
              aria-label="My Account"
            >
              <User className="w-6 h-6 md:w-7 md:h-7" />
            </Link>

            {/* Cart Icon with red badge at top right corner */}
            <button
              type="button"
              onClick={onOpenCart}
              className="relative p-1.5 md:p-2 text-gray-700 hover:text-[#174E37] hover:bg-gray-100 transition-colors rounded-lg flex items-center justify-center"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="w-6 h-6 md:w-7 md:h-7" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] md:text-xs font-black min-w-4.5 h-4.5 px-1 rounded-full flex items-center justify-center shadow-xs leading-none ring-2 ring-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>

        </div>
      </div>

      {/* Secondary Categories bar */}
      {/* <div className="bg-[#FAF9F6] border-b border-gray-200/80 px-4 md:px-8 py-2 text-xs md:text-sm">
        <div className="max-w-7xl mx-auto flex items-center gap-5 md:gap-8 overflow-x-auto scrollbar-none font-medium text-gray-800">
          <Link to="/" className="text-[#174E37] font-semibold hover:underline flex-shrink-0">
            All categories
          </Link>
          <Link to="/?category=Tablets" className="hover:text-[#174E37] flex-shrink-0">
            Tablets
          </Link>
          <Link to="/?category=Syrups%20and%20juices" className="hover:text-[#174E37] flex-shrink-0">
            Syrups & juices
          </Link>
          <Link to="/?dosageForm=Combos" className="hover:text-[#174E37] flex-shrink-0">
            Combos
          </Link>
          <Link to="/#offers" className="hover:text-[#174E37] flex-shrink-0">
            Offers
          </Link>
          <span className="text-gray-400 cursor-not-allowed flex-shrink-0">
            Consult doctor
          </span>
        </div>
      </div> */}
    </header>
  );
};
