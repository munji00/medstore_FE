import React, { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { CartDrawer } from './components/CartDrawer';
import { ProductListingPage } from './pages/ProductListingPage';

import { api } from './lib/api';
import { loadShiprocketAssets } from './lib/shiprocket';
import { applyRouteTabMetadata } from './lib/seo';

function lazyPage<T extends Record<string, React.ComponentType<any>>, K extends keyof T>(
  loader: () => Promise<T>,
  exportName: K
) {
  return lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] };
  });
}

// Lazy-loaded customer pages
const ProductDetailPage = lazyPage(() => import('./pages/ProductDetailPage'), 'ProductDetailPage');
const CheckoutPage = lazyPage(() => import('./pages/CheckoutPage'), 'CheckoutPage');
const ShiprocketReturnPage = lazyPage(() => import('./pages/ShiprocketReturnPage'), 'ShiprocketReturnPage');
const OrderTrackingPage = lazyPage(() => import('./pages/OrderTrackingPage'), 'OrderTrackingPage');
const OrdersListPage = lazyPage(() => import('./pages/OrdersListPage'), 'OrdersListPage');
const PaymentFailedPage = lazyPage(() => import('./pages/PaymentFailedPage'), 'PaymentFailedPage');
const NotFoundPage = lazyPage(() => import('./pages/NotFoundPage'), 'NotFoundPage');
const AccountPage = lazyPage(() => import('./pages/AccountPage'), 'AccountPage');

// Lazy-loaded admin pages
const AdminLayout = lazyPage(() => import('./admin/AdminLayout'), 'AdminLayout');
const AdminLoginPage = lazyPage(() => import('./admin/AdminLoginPage'), 'AdminLoginPage');
const AdminAnalyticsPage = lazyPage(() => import('./admin/AdminAnalyticsPage'), 'AdminAnalyticsPage');
const AdminProductsPage = lazyPage(() => import('./admin/AdminProductsPage'), 'AdminProductsPage');
const AdminOrdersPage = lazyPage(() => import('./admin/AdminOrdersPage'), 'AdminOrdersPage');
const AdminRatingPage = lazyPage(() => import('./admin/AdminRatingPage'), 'AdminRatingPage');
const AdminBannersPage = lazyPage(() => import('./admin/AdminBannersPage'), 'AdminBannersPage');
const AdminCategoriesPage = lazyPage(() => import('./admin/AdminCategoriesPage'), 'AdminCategoriesPage');
const AdminBrandsPage = lazyPage(() => import('./admin/AdminBrandsPage'), 'AdminBrandsPage');
const AdminCombosPage = lazyPage(() => import('./admin/AdminCombosPage'), 'AdminCombosPage');
const AdminMaintenancePage = lazyPage(() => import('./admin/AdminMaintenancePage'), 'AdminMaintenancePage');
const AdminSettingsPage = lazyPage(() => import('./admin/AdminSettingsPage'), 'AdminSettingsPage');

const AppContent: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isCheckoutRoute = location.pathname === '/checkout';

  const [cart, setCart] = useState<any>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchFilterOpen, setIsSearchFilterOpen] = useState(false);

  useEffect(() => {
    applyRouteTabMetadata(location.pathname);
    if (location.pathname !== '/') {
      setIsSearchFilterOpen(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    refreshCart();
    if (!isAdminRoute) {
      loadShiprocketAssets().catch(() => {});
    }
  }, []);

  const refreshCart = async () => {
    try {
      const res = await api.getCart();
      if (res.success) {
        setCart(res.data);
      }
    } catch (e) {
      console.error('Failed to load cart', e);
    }
  };

  const handleAddToCart = async (product: any, quantity: number = 1, comboId?: string) => {
    try {
      const res = await api.addToCart(product.id, quantity, comboId);
      if (res.success) {
        setCart(res.data);
        setIsCartOpen(true);
      }
    } catch (err: any) {
      alert(err.message || 'Could not add to cart');
    }
  };

  const totalCartCount = (cart?.items || []).reduce(
    (sum: number, it: any) => sum + (it.quantity || 1),
    0
  );

  const handleToggleSearch = () => {
    if (location.pathname !== '/') {
      setIsSearchFilterOpen(true);
      navigate('/');
      return;
    }
    setIsSearchFilterOpen((prev) => !prev);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between">
      {/* Show Navbar on customer storefront pages only */}
      {!isAdminRoute && !isCheckoutRoute && (
        <Navbar
          cartCount={totalCartCount}
          onOpenCart={() => setIsCartOpen(true)}
          showSearchButton={location.pathname === '/'}
          isSearchOpen={isSearchFilterOpen}
          onToggleSearch={handleToggleSearch}
        />
      )}

      {/* Main Routes */}
      <div className="flex-1">
        <Suspense
          fallback={
            <div className="min-h-[50vh] flex items-center justify-center text-sm font-medium text-gray-500">
              Loading...
            </div>
          }
        >
          <Routes>
          {/* Customer Storefront Routes */}
          <Route
            path="/"
            element={
              <ProductListingPage
                onAddToCart={handleAddToCart}
                showSearchAndFilter={isSearchFilterOpen}
              />
            }
          />
          <Route
            path="/product/:slug"
            element={<ProductDetailPage onAddToCart={handleAddToCart} />}
          />
          <Route
            path="/checkout"
            element={<CheckoutPage cart={cart} onRefreshCart={refreshCart} />}
          />
          <Route
            path="/checkout/shiprocket-return"
            element={<ShiprocketReturnPage onRefreshCart={refreshCart} />}
          />
          <Route path="/orders" element={<OrdersListPage />} />
          <Route path="/orders/:id" element={<OrderTrackingPage />} />
          <Route path="/payment-failed" element={<PaymentFailedPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/profile" element={<AccountPage />} />

          {/* Admin Login Screen */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Admin Routes with AdminLayout */}
          <Route
            path="/admin"
            element={
              <AdminLayout>
                <AdminAnalyticsPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/products"
            element={
              <AdminLayout>
                <AdminProductsPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <AdminLayout>
                <AdminOrdersPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/ratings"
            element={
              <AdminLayout>
                <AdminRatingPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/banners"
            element={
              <AdminLayout>
                <AdminBannersPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <AdminLayout>
                <AdminCategoriesPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/brands"
            element={
              <AdminLayout>
                <AdminBrandsPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/combos"
            element={
              <AdminLayout>
                <AdminCombosPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/maintenance"
            element={
              <AdminLayout>
                <AdminMaintenancePage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <AdminLayout>
                <AdminSettingsPage />
              </AdminLayout>
            }
          />

            {/* Catch-all 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </div>

      {/* Show Footer on storefront pages */}
      {!isAdminRoute && !isCheckoutRoute && <Footer />}

      {/* Mobile Bottom Navigation Bar */}
      {!isAdminRoute && !isCheckoutRoute && (
        <MobileBottomNav
          cartCount={totalCartCount}
          onOpenCart={() => setIsCartOpen(true)}
        />
      )}

      {/* Slide-over Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onRefreshCart={refreshCart}
      />
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
