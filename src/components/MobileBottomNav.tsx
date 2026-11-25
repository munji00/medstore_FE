import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Grid, User, ShoppingBag } from 'lucide-react';

interface MobileBottomNavProps {
  cartCount: number;
  onOpenCart: () => void;
  onOpenCategories?: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  cartCount,
  onOpenCart,
  onOpenCategories
}) => {
  const location = useLocation();
  const path = location.pathname;

  return (
    <></>
    // <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#123E2C] text-white border-t border-[#1a573d] shadow-lg">
    //   <div className="grid grid-cols-4 h-14">
    //     {/* Home */}
    //     <Link
    //       to="/"
    //       className={`flex flex-col items-center justify-center text-[11px] font-medium transition-colors ${
    //         path === '/' ? 'text-white font-bold bg-[#174E37]' : 'text-emerald-100 hover:text-white'
    //       }`}
    //     >
    //       <Home className="w-4 h-4 mb-0.5" />
    //       <span>Home</span>
    //     </Link>

    //     {/* Categories */}
    //     <button
    //       type="button"
    //       onClick={onOpenCategories ? onOpenCategories : () => { window.location.href = '/?category=Tablets'; }}
    //       className="flex flex-col items-center justify-center text-[11px] font-medium text-emerald-100 hover:text-white transition-colors"
    //     >
    //       <Grid className="w-4 h-4 mb-0.5" />
    //       <span>Categories</span>
    //     </button>

    //     {/* Account & Orders */}
    //     <Link
    //       to="/account"
    //       className={`flex flex-col items-center justify-center text-[11px] font-medium transition-colors ${
    //         path.startsWith('/account') || path.startsWith('/orders')
    //           ? 'text-white font-bold bg-[#174E37]'
    //           : 'text-emerald-100 hover:text-white'
    //       }`}
    //     >
    //       <User className="w-4 h-4 mb-0.5" />
    //       <span>Account</span>
    //     </Link>

    //     {/* Cart */}
    //     <button
    //       type="button"
    //       onClick={onOpenCart}
    //       className="relative flex flex-col items-center justify-center text-[11px] font-medium text-emerald-100 hover:text-white transition-colors"
    //     >
    //       <div className="relative">
    //         <ShoppingBag className="w-4 h-4 mb-0.5" />
    //         {cartCount > 0 && (
    //           <span className="absolute -top-1.5 -right-2 bg-red-600 text-white text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center shadow">
    //             {cartCount}
    //           </span>
    //         )}
    //       </div>
    //       <span>Cart</span>
    //     </button>
    //   </div>
    // </nav>
  );
};
