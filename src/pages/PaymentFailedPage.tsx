import React from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';

export const PaymentFailedPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderNumber = searchParams.get('order') || '98241';

  return (
    <div className="min-h-[75vh] bg-[#E6ECE4] flex items-center justify-center px-4 py-8 md:py-16 pb-24 md:pb-16">
      {/* Container: centered card on desktop matching Wireframe 6, flat on mobile matching Wireframe M6 */}
      <div className="bg-transparent md:bg-white md:rounded-2xl md:p-12 md:border md:border-gray-200/90 md:shadow-sm max-w-lg w-full text-center space-y-5 md:space-y-6">
        
        {/* Red dashed circle with exclamation mark matching Wireframe 6 & M6 */}
        <div className="w-18 h-18 md:w-20 md:h-20 mx-auto rounded-full border-2 border-dashed border-red-400 bg-red-50/50 flex items-center justify-center">
          <span className="text-red-500 font-extrabold text-2xl md:text-3xl">!</span>
        </div>

        {/* Headings */}
        <div className="space-y-2">
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">
            Payment was not completed
          </h1>
          <p className="text-xs md:text-sm text-gray-600 leading-relaxed max-w-md mx-auto">
            <span className="hidden md:inline">Your order #{orderNumber} is saved for 15 minutes. If money was deducted, it will be refunded automatically within 3 business days.</span>
            <span className="md:hidden">Order #{orderNumber} is saved for 15 minutes. If money was deducted, it is refunded automatically within 3 days.</span>
          </p>
        </div>

        {/* 3 Action Buttons matching Wireframe 6 & M6 */}
        <div className="space-y-3 pt-2 max-w-sm mx-auto">
          <button
            onClick={() => navigate('/checkout')}
            className="w-full bg-[#174E37] hover:bg-[#123E2C] text-white py-3 rounded-lg text-xs md:text-sm font-bold transition-colors shadow-xs"
          >
            Retry payment
          </button>
          <button
            onClick={() => navigate('/checkout')}
            className="w-full border border-[#174E37] text-[#174E37] bg-[#E6ECE4] md:bg-white hover:bg-emerald-50/50 py-3 rounded-lg text-xs md:text-sm font-bold transition-colors"
          >
            Pay with a different method
          </button>
          <button
            onClick={() => navigate('/checkout')}
            className="w-full border border-[#174E37] text-[#174E37] bg-[#E6ECE4] md:bg-white hover:bg-emerald-50/50 py-3 rounded-lg text-xs md:text-sm font-bold transition-colors"
          >
            Switch to cash on delivery (extra charge applies)
          </button>
        </div>

        {/* Footer Support and Orders Links matching Wireframe 6 & M6 */}
        <div className="text-xs text-gray-600 pt-2">
          <span className="hidden md:inline">Need help? </span>
          <Link to="/#support" className="hover:underline font-semibold text-gray-700">
            Contact support
          </Link>
          <span className="mx-1.5 text-gray-400">·</span>
          <Link to="/orders" className="hover:underline font-semibold text-gray-700">
            My orders
          </Link>
        </div>

      </div>
    </div>
  );
};
