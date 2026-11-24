import { FALLBACK_PRODUCTS } from './fallbackProducts';

const API_BASE = '/api/v1';

// Session management
export function getCartId(): string {
  let cartId = localStorage.getItem('medstore_cart_id');
  if (!cartId) {
    cartId = 'cart_' + Math.random().toString(36).substring(2, 11);
    localStorage.setItem('medstore_cart_id', cartId);
  }
  return cartId;
}

export function getAuthToken(): string | null {
  return localStorage.getItem('medstore_token');
}

export function setAuthToken(token: string): void {
  localStorage.setItem('medstore_token', token);
}

export function clearAuthToken(): void {
  localStorage.removeItem('medstore_token');
  localStorage.removeItem('medstore_user');
}

export function getAdminToken(): string | null {
  return localStorage.getItem('medstore_admin_token');
}

export function setAdminToken(token: string): void {
  localStorage.setItem('medstore_admin_token', token);
}

export function clearAdminToken(): void {
  localStorage.removeItem('medstore_admin_token');
}

export function isAdminLoggedIn(): boolean {
  return !!localStorage.getItem('medstore_admin_token');
}

export function getCurrentUser(): any {
  const u = localStorage.getItem('medstore_user');
  return u ? JSON.parse(u) : null;
}

export function setCurrentUser(user: any): void {
  localStorage.setItem('medstore_user', JSON.stringify(user));
}

// Fetch helper with headers
async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = endpoint.startsWith('/admin') ? (getAdminToken() || getAuthToken()) : getAuthToken();
  const cartId = getCartId();
  const user = getCurrentUser();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-cart-id': cartId,
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (user && user.id) {
    headers['x-user-id'] = user.id;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message || 'API request failed');
  }
  return json;
}

export const api = {
  // Catalog
  getCategories: async () => {
    try {
      return await request<{ success: boolean; data: any[] }>('/categories');
    } catch {
      return {
        success: true,
        data: [
          { id: 'cat_tablets', name: 'Tablets', slug: 'tablets', count: 28 },
          { id: 'cat_syrups', name: 'Syrups and juices', slug: 'syrups-and-juices', count: 76 },
          { id: 'cat_powders', name: 'Powders', slug: 'powders', count: 57 },
          { id: 'cat_combos', name: 'Combos', slug: 'combos', count: 102 }
        ]
      };
    }
  },
  getProducts: async (params: Record<string, string> = {}) => {
    try {
      const qs = new URLSearchParams(params).toString();
      const res = await request<{
        success: boolean;
        data: any[];
        totalCount?: number;
        filteredCount?: number;
        hasMore?: boolean;
        meta?: { total: number; page: number; limit: number; totalPages: number };
      }>(`/products?${qs}`);
      if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
        res.data = res.data.map(p => ({
          ...p,
          primaryImage: '/dummy-product.jpg',
          secondaryImage: '/dummy-product.jpg',
          galleryImages: ['/dummy-product.jpg', '/dummy-product.jpg']
        }));
        return res;
      }
    } catch (e) {
      // Backend unavailable; fall through to robust local fallback
    }

    // Local fallback processing
    let items = [...FALLBACK_PRODUCTS];
    if (params.search) {
      const q = params.search.toLowerCase();
      items = items.filter(p => p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));
    }
    if (params.category) {
      items = items.filter(p => p.category.toLowerCase() === params.category.toLowerCase());
    }
    if (params.dosageForm) {
      const forms = params.dosageForm.split(',').map(f => f.trim().toLowerCase());
      items = items.filter(p => forms.includes(p.dosageForm.toLowerCase()));
    }
    if (params.availability === 'in_stock') {
      items = items.filter(p => p.stock > 0);
    }
    if (params.maxPrice) {
      const max = parseFloat(params.maxPrice);
      items = items.filter(p => p.price <= max);
    }
    if (params.sort === 'price_asc') items.sort((a, b) => a.price - b.price);
    else if (params.sort === 'price_desc') items.sort((a, b) => b.price - a.price);
    else if (params.sort === 'rating_desc') items.sort((a, b) => b.rating - a.rating);

    const page = Math.max(1, parseInt(params.page || '1'));
    const limit = Math.max(1, parseInt(params.limit || '20'));
    const total = items.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const paged = items.slice((page - 1) * limit, page * limit);

    return {
      success: true,
      data: paged,
      totalCount: total,
      meta: {
        total,
        page,
        limit,
        totalPages
      }
    };
  },
  getProduct: async (idOrSlug: string) => {
    try {
      const res = await request<{ success: boolean; data: any }>(`/products/${idOrSlug}`);
      if (res && res.data) {
        res.data = {
          ...res.data,
          primaryImage: '/dummy-product.jpg',
          secondaryImage: '/dummy-product.jpg',
          galleryImages: ['/dummy-product.jpg', '/dummy-product.jpg']
        };
        return res;
      }
    } catch {
      // Fallback
    }

    const found = FALLBACK_PRODUCTS.find(p => p.slug === idOrSlug || p.id === idOrSlug) || FALLBACK_PRODUCTS[0];
    return {
      success: true,
      data: found
    };
  },
  checkDelivery: (id: string, pincode: string) => request<{ success: boolean; data: any }>(`/products/${id}/delivery?pincode=${pincode}`),
  searchSuggest: async (q: string) => {
    try {
      const res = await request<{ success: boolean; data: any[] }>(`/search/suggest?q=${encodeURIComponent(q)}`);
      if (res && res.data && Array.isArray(res.data)) {
        res.data = res.data.map(p => ({
          ...p,
          image: '/dummy-product.jpg'
        }));
        return res;
      }
    } catch {
      // Fallback
    }

    const matches = FALLBACK_PRODUCTS.filter(p => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 5).map(p => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      category: p.category,
      price: p.price,
      image: '/dummy-product.jpg'
    }));

    return {
      success: true,
      data: matches
    };
  },

  // Cart
  getCart: () => request<{ success: boolean; data: any }>('/cart'),
  addToCart: (productId: string, quantity: number = 1) =>
    request<{ success: boolean; data: any }>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity })
    }),
  removeFromCart: (productId: string) =>
    request<{ success: boolean; data: any }>(`/cart/items/${productId}`, {
      method: 'DELETE'
    }),
  clearCart: () => request<{ success: boolean; data: any }>('/cart', { method: 'DELETE' }),

  // Auth (OTP flow)
  requestOtp: (mobile: string) =>
    request<{ success: boolean; message: string; devOtp?: string }>('/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify({ mobile })
    }),
  verifyOtp: (mobile: string, otp: string) =>
    request<{ success: boolean; data: { user: any; token: string } }>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ mobile, otp, guestCartId: getCartId() })
    }),
  getProfile: () => request<{ success: boolean; data: any }>('/auth/me'),

  // Addresses
  getAddresses: () => request<{ success: boolean; data: any[] }>('/me/addresses'),
  addAddress: (address: any) =>
    request<{ success: boolean; data: any }>('/me/addresses', {
      method: 'POST',
      body: JSON.stringify(address)
    }),
  createAddress: (address: any) =>
    request<{ success: boolean; data: any }>('/me/addresses', {
      method: 'POST',
      body: JSON.stringify(address)
    }),

  // Coupons
  getCoupons: () => request<{ success: boolean; data: any[] }>('/coupons'),
  applyCoupon: (code: string, cartSubtotal: number = 0) =>
    request<{ success: boolean; message: string; data: any }>('/coupons/apply', {
      method: 'POST',
      body: JSON.stringify({ code, cartSubtotal })
    }),
  removeCoupon: () => request<{ success: boolean; message: string }>('/coupons/apply', { method: 'DELETE' }),

  // Orders
  getOrders: () => request<{ success: boolean; data: any[] }>('/orders'),
  getOrder: (id: string) => request<{ success: boolean; data: any }>(`/orders/${id}`),
  createOrder: (orderData: any) =>
    request<{ success: boolean; message: string; data: any }>('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData)
    }),
  cancelOrder: (id: string, reason: string) =>
    request<{ success: boolean; message: string; data: any }>(`/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    }),
  getInvoice: (id: string) => request<{ success: boolean; data: any }>(`/orders/${id}/invoice`),
  advanceOrderStatus: (id: string) =>
    request<{ success: boolean; message: string; data: any }>(`/orders/${id}/advance-status`, {
      method: 'POST'
    }),

  // Returns
  getReturns: () => request<{ success: boolean; data: any[] }>('/returns'),
  createReturn: (returnData: any) =>
    request<{ success: boolean; message: string; data: any }>('/returns', {
      method: 'POST',
      body: JSON.stringify(returnData)
    }),

  // Admin
  adminLogin: (username: string, password: string) =>
    request<{ success: boolean; data: { token: string; user: any } }>('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    }),
  getAdminAnalytics: (range: string = '30d') =>
    request<{ success: boolean; data: any }>(`/admin/analytics?range=${range}`),
  getAdminProducts: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<{ success: boolean; data: any[]; total: number; page: number }>(`/admin/products?${qs}`);
  },
  createProduct: (data: any) =>
    request<{ success: boolean; data: any }>('/admin/products', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updateProduct: (id: string, data: any) =>
    request<{ success: boolean; data: any }>(`/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  deleteProduct: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/products/${id}`, {
      method: 'DELETE'
    }),
  exportProductsCSV: async () => {
    const res = await fetch(`${API_BASE}/admin/products/export`, {
      headers: {
        ...(getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : {})
      }
    });
    return res.text();
  },
  overrideProductRating: (id: string, data: any) =>
    request<{ success: boolean; message: string; data: any }>(`/admin/products/${id}/rating`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),
  getAdminOrders: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request<{ success: boolean; data: any[]; total: number; page: number }>(`/admin/orders?${qs}`);
  },
  adminCancelOrder: (id: string, data: any) =>
    request<{ success: boolean; message: string; data: any }>(`/admin/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  getAdminCoupons: () => request<{ success: boolean; data: any[] }>('/admin/coupons'),
  createCoupon: (data: any) =>
    request<{ success: boolean; data: any }>('/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updateCoupon: (id: string, data: any) =>
    request<{ success: boolean; data: any }>(`/admin/coupons/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  deleteCoupon: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/coupons/${id}`, {
      method: 'DELETE'
    }),
  getAdminReturns: () => request<{ success: boolean; data: any[] }>('/admin/returns'),
  approveReturn: (id: string) =>
    request<{ success: boolean; message: string; data: any }>(`/admin/returns/${id}/approve`, {
      method: 'POST'
    }),
  rejectReturn: (id: string, reason: string) =>
    request<{ success: boolean; message: string; data: any }>(`/admin/returns/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    }),
  getAuditLogs: () => request<{ success: boolean; data: any[] }>('/admin/audit-logs'),
  getSettings: () => request<{ success: boolean; data: any }>('/admin/settings'),
  updateSettings: (data: any) =>
    request<{ success: boolean; data: any }>('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(data)
    })
};
