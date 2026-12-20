import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { isAdminLoggedIn, clearAdminToken } from '../lib/api';
import {
  BarChart3,
  Package,
  FolderTree,
  Layers,
  ShoppingCart,
  Star,
  Ticket,
  RotateCcw,
  Wrench,
  Settings,
  Megaphone,
  Award,
  Search,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Bell,
  ChevronRight,
  MoreHorizontal
} from 'lucide-react';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [globalSearch, setGlobalSearch] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isAdminLoggedIn()) {
      navigate('/admin/login');
    }
  }, [navigate]);

  const handleLogout = () => {
    clearAdminToken();
    navigate('/admin/login');
  };

  const menuItems = [
    { name: 'Dashboard', path: '/admin', icon: BarChart3 },
    { name: 'Products', path: '/admin/products', icon: Package },
    { name: 'Categories', path: '/admin/categories', icon: FolderTree },
    { name: 'Brands', path: '/admin/brands', icon: Award },
    { name: 'Combos', path: '/admin/combos', icon: Layers },
    { name: 'Orders', path: '/admin/orders', icon: ShoppingCart },
    { name: 'Reviews and ratings', path: '/admin/ratings', icon: Star },
    { name: 'Coupons', path: '/admin/coupons', icon: Ticket },
    { name: 'Banners & notices', path: '/admin/banners', icon: Megaphone },
    { name: 'Returns', path: '/admin/returns', icon: RotateCcw },
    { name: 'Maintenance', path: '/admin/maintenance', icon: Wrench },
    { name: 'Settings', path: '/admin/settings', icon: Settings }
  ];

  const getPageTitle = () => {
    const p = location.pathname;
    if (p === '/admin') return 'Analytics';
    if (p.startsWith('/admin/products')) return 'Products';
    if (p.startsWith('/admin/categories')) return 'Categories';
    if (p.startsWith('/admin/brands')) return 'Brands';
    if (p.startsWith('/admin/combos')) return 'Combos';
    if (p.startsWith('/admin/orders')) return 'Orders';
    if (p.startsWith('/admin/ratings')) return 'Reviews and ratings';
    if (p.startsWith('/admin/coupons')) return 'Coupons';
    if (p.startsWith('/admin/banners')) return 'Banners & notices';
    if (p.startsWith('/admin/returns')) return 'Returns';
    if (p.startsWith('/admin/maintenance')) return 'Maintenance';
    if (p.startsWith('/admin/settings')) return 'Settings';
    return 'Admin';
  };

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (globalSearch.trim()) {
      navigate(`/admin/products?search=${encodeURIComponent(globalSearch.trim())}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#E6ECE4] flex flex-col md:flex-row pb-16 md:pb-0">
      {/* Desktop Left Dark Green Sidebar */}
      <aside className="w-64 bg-[#174E37] text-white flex-shrink-0 flex flex-col justify-between hidden md:flex">
        <div>
          {/* Brand Logo */}
          <div className="p-6 border-b border-emerald-800/80">
            <Link to="/admin" className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-white rotate-45 inline-block" />
              <span>MedStore Admin</span>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.path === '/admin'
                  ? location.pathname === '/admin'
                  : location.pathname.startsWith(item.path);

              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#1F6B4C] text-white shadow-2xs'
                      : 'text-emerald-100/90 hover:bg-[#123E2C] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 opacity-80" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* View Store & Logout links */}
        <div className="p-4 border-t border-emerald-800/80 space-y-2">
          <Link
            to="/"
            className="flex items-center justify-between text-xs font-semibold text-emerald-200 hover:text-white bg-[#123E2C] p-2.5 rounded transition-colors"
          >
            <span>Visit Storefront</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-between text-xs font-semibold text-red-200 hover:text-white bg-red-950/40 hover:bg-red-900/60 p-2.5 rounded transition-colors"
          >
            <span>Log out</span>
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* Mobile Top Header matching MA1. Analytics.png */}
      <header className="md:hidden sticky top-0 z-40 bg-[#174E37] text-white px-4 py-3 flex items-center justify-between shadow-xs">
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex items-center gap-1.5 text-sm font-bold text-white hover:text-emerald-200"
        >
          <Menu className="w-5 h-5" />
          <span>Menu</span>
        </button>

        <h1 className="text-base font-bold text-white tracking-tight">
          {getPageTitle()}
        </h1>

        <button
          type="button"
          onClick={() => alert('Notifications: All background systems operational.')}
          className="flex items-center gap-1 text-xs font-semibold text-emerald-200 hover:text-white"
        >
          <span>Alerts</span>
        </button>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Header */}
        <header className="hidden md:flex bg-white border-b border-gray-200/90 px-6 py-3 items-center justify-between gap-4">
          <form onSubmit={handleGlobalSearch} className="relative w-72">
            <input
              type="text"
              placeholder="Search catalog or SKU..."
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              className="w-full bg-gray-50 border border-gray-300 rounded-md py-1.5 pl-3 pr-8 text-xs focus:ring-1 focus:ring-[#174E37] outline-none"
            />
            <button type="submit" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400">
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="flex items-center gap-4 text-xs font-medium text-gray-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Systems Online</span>
            <div className="border-l pl-4 flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-[#174E37] text-white font-bold flex items-center justify-center text-[11px]">
                  A
                </div>
                <span className="font-semibold text-gray-900">Admin</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs text-red-600 hover:text-red-800 font-semibold flex items-center gap-1 hover:underline ml-2"
                title="Log out of Admin"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log out</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 p-3 md:p-6 overflow-y-auto">
          {children}
        </div>
      </div>

      {/* Mobile Admin Bottom Navigation Bar matching MA1 */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#123E2C] text-white border-t border-[#1a573d] shadow-lg">
        <div className="grid grid-cols-4 h-14">
          <Link
            to="/admin"
            className={`flex flex-col items-center justify-center text-[11px] font-medium transition-colors ${
              location.pathname === '/admin' ? 'text-white font-bold bg-[#174E37]' : 'text-emerald-100'
            }`}
          >
            <BarChart3 className="w-4 h-4 mb-0.5" />
            <span>Dashboard</span>
          </Link>

          <Link
            to="/admin/products"
            className={`flex flex-col items-center justify-center text-[11px] font-medium transition-colors ${
              location.pathname.startsWith('/admin/products') ? 'text-white font-bold bg-[#174E37]' : 'text-emerald-100'
            }`}
          >
            <Package className="w-4 h-4 mb-0.5" />
            <span>Products</span>
          </Link>

          <Link
            to="/admin/orders"
            className={`flex flex-col items-center justify-center text-[11px] font-medium transition-colors ${
              location.pathname.startsWith('/admin/orders') ? 'text-white font-bold bg-[#174E37]' : 'text-emerald-100'
            }`}
          >
            <ShoppingCart className="w-4 h-4 mb-0.5" />
            <span>Orders</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center text-[11px] font-medium text-emerald-100 hover:text-white"
          >
            <MoreHorizontal className="w-4 h-4 mb-0.5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile Admin Drawer Menu matching MA7. Admin menu.png */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 transition-opacity backdrop-blur-xs"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          <div className="relative w-4/5 max-w-xs bg-[#174E37] text-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200">
            {/* Header matching MA7 */}
            <div className="p-5 border-b border-emerald-800/80 flex items-center justify-between">
              <h2 className="text-xl font-bold tracking-tight">MedStore Admin</h2>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-xs font-semibold text-emerald-200 hover:text-white"
              >
                Close
              </button>
            </div>

            {/* Menu Links with right chevrons matching MA7 */}
            <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
              {menuItems.map((item) => {
                const isActive =
                  item.path === '/admin'
                    ? location.pathname === '/admin'
                    : location.pathname.startsWith(item.path);

                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#1F6B4C] text-white shadow-xs'
                        : 'text-emerald-100 hover:bg-emerald-800/60'
                    }`}
                  >
                    <span>{item.name}</span>
                    <ChevronRight className="w-4 h-4 text-emerald-300" />
                  </Link>
                );
              })}
            </div>

            {/* Footer matching MA7 */}
            <div className="p-5 border-t border-emerald-800/80 space-y-2">
              <div className="text-xs text-emerald-200 font-medium">Administrator</div>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleLogout();
                }}
                className="text-xs font-bold text-red-300 hover:text-white hover:underline block"
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
