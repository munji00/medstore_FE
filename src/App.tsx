import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { CartDrawer } from './components/CartDrawer';
import { ProductListingPage } from './pages/ProductListingPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ShiprocketReturnPage } from './pages/ShiprocketReturnPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { OrdersListPage } from './pages/OrdersListPage';
import { PaymentFailedPage } from './pages/PaymentFailedPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { AccountPage } from './pages/AccountPage';

// Admin imports
import { AdminLayout } from './admin/AdminLayout';
import { AdminLoginPage } from './admin/AdminLoginPage';
import { AdminAnalyticsPage } from './admin/AdminAnalyticsPage';
import { AdminProductsPage } from './admin/AdminProductsPage';
import { AdminOrdersPage } from './admin/AdminOrdersPage';
import { AdminRatingPage } from './admin/AdminRatingPage';
import { AdminCouponsPage } from './admin/AdminCouponsPage';
import { AdminBannersPage } from './admin/AdminBannersPage';
import { AdminCategoriesPage } from './admin/AdminCategoriesPage';
import { AdminCombosPage } from './admin/AdminCombosPage';
import { AdminReturnsPage } from './admin/AdminReturnsPage';
import { AdminMaintenancePage } from './admin/AdminMaintenancePage';
import { AdminSettingsPage } from './admin/AdminSettingsPage';

import { api } from './lib/api';
import { loadShiprocketAssets } from './lib/shiprocket';

const AppContent: React.FC = () => {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isCheckoutRoute = location.pathname === '/checkout';

  const [cart, setCart] = useState<any>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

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

  return (
    <div className="min-h-screen flex flex-col justify-between">
      {/* Show Navbar on customer storefront pages only */}
      {!isAdminRoute && !isCheckoutRoute && (
        <Navbar
          cartCount={totalCartCount}
          onOpenCart={() => setIsCartOpen(true)}
        />
      )}

      {/* Main Routes */}
      <div className="flex-1">
        <Routes>
          {/* Customer Storefront Routes */}
          <Route
            path="/"
            element={<ProductListingPage onAddToCart={handleAddToCart} />}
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
            path="/admin/coupons"
            element={
              <AdminLayout>
                <AdminCouponsPage />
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
            path="/admin/combos"
            element={
              <AdminLayout>
                <AdminCombosPage />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/returns"
            element={
              <AdminLayout>
                <AdminReturnsPage />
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
