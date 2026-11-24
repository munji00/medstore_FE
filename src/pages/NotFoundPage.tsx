import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/');
    }
  };

  const popularCategories = ['Powder', 'Syrups', 'Capsules', 'Mazoon'];

  return (
    <div className="min-h-[75vh] bg-[#E6ECE4] px-4 py-8 md:py-16 flex flex-col items-center justify-center text-center pb-24 md:pb-16">
      <div className="max-w-2xl w-full flex flex-col items-center space-y-5 md:space-y-6">
        
        {/* Illustration placeholder matching Wireframe 5 & M5 */}
        <div className="w-full max-w-lg h-36 md:h-52 rounded-xl border-2 border-dashed border-gray-300/80 bg-white/40 flex items-center justify-center text-gray-400 text-xs md:text-sm font-medium">
          Illustration placeholder
        </div>

        {/* 404 & Heading matching Wireframe 5 & M5 */}
        <div className="space-y-2">
          <h1 className="text-5xl md:text-7xl font-extrabold text-gray-900 tracking-tight">
            404
          </h1>
          <h2 className="text-xl md:text-3xl font-extrabold text-gray-900">
            We could not find that page
          </h2>
          <p className="text-xs md:text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
            The link may be broken or the product is no longer available.
            <span className="hidden md:inline"> Try searching, or go back to the store.</span>
          </p>
        </div>

        {/* Desktop In-page Search Bar matching Wireframe 5 */}
        <form
          onSubmit={handleSearchSubmit}
          className="w-full max-w-lg hidden md:flex items-center gap-2"
        >
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Search medicines, brands, health needs"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-md py-2.5 px-4 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[#174E37] shadow-xs"
            />
          </div>
          <button
            type="submit"
            className="bg-[#174E37] hover:bg-[#123E2C] text-white px-6 py-2.5 rounded-md text-xs font-bold transition-colors shadow-2xs"
          >
            Search
          </button>
        </form>

        {/* Desktop Action Buttons matching Wireframe 5 */}
        <div className="hidden md:flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => navigate('/')}
            className="bg-[#174E37] hover:bg-[#123E2C] text-white px-6 py-2.5 rounded-md text-xs font-bold transition-colors shadow-2xs"
          >
            Back to home
          </button>
          <button
            onClick={() => navigate('/')}
            className="bg-white/80 border border-[#174E37] text-[#174E37] hover:bg-white px-6 py-2.5 rounded-md text-xs font-bold transition-colors shadow-2xs"
          >
            Browse all products
          </button>
        </div>

        {/* Mobile 3 Stacked Action Buttons matching Wireframe M5 */}
        <div className="md:hidden w-full max-w-xs space-y-3 pt-2">
          <button
            onClick={() => {
              const mobileSearchInput = document.querySelector('header input') as HTMLInputElement;
              if (mobileSearchInput) mobileSearchInput.focus();
              else navigate('/');
            }}
            className="w-full bg-[#174E37] hover:bg-[#123E2C] text-white py-3 rounded-lg text-sm font-bold transition-colors shadow-xs"
          >
            Search
          </button>
          <button
            onClick={() => navigate('/')}
            className="w-full border border-[#174E37] text-[#174E37] bg-[#E6ECE4] hover:bg-white/50 py-3 rounded-lg text-sm font-bold transition-colors"
          >
            Back to home
          </button>
          <button
            onClick={() => navigate('/')}
            className="w-full border border-[#174E37] text-[#174E37] bg-[#E6ECE4] hover:bg-white/50 py-3 rounded-lg text-sm font-bold transition-colors"
          >
            Browse all products
          </button>
        </div>

        {/* Popular right now pills (Desktop matching Wireframe 5) */}
        <div className="hidden md:block pt-4 space-y-2.5">
          <p className="text-xs text-gray-500 font-medium">Popular right now</p>
          <div className="flex items-center justify-center gap-3">
            {popularCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => navigate(`/?category=${encodeURIComponent(cat)}`)}
                className="bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 text-xs font-semibold px-5 py-2.5 rounded-lg shadow-2xs transition-all hover:border-[#174E37]/40"
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Contact support link matching Wireframe 5 & M5 */}
        <div className="text-xs text-gray-600 pt-2">
          Need help?{' '}
          <Link to="/#support" className="underline hover:text-gray-900 font-medium">
            Contact support
          </Link>
        </div>

      </div>
    </div>
  );
};
