export function resolveApiBase(rawUrl?: string): string {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '/api/v1';
  return trimmed.endsWith('/api/v1') ? trimmed : `${trimmed}/api/v1`;
}

const API_BASE = resolveApiBase(import.meta.env.VITE_API_URL);
export const API_ORIGIN = API_BASE.startsWith('http') ? new URL(API_BASE).origin : '';

export function resolveAssetUrl(url?: string | null): string {
  if (!url) return '/dummy-product.jpg';
  if (API_ORIGIN && url.startsWith('/uploads/')) {
    return `${API_ORIGIN}${url}`;
  }
  return url;
}

function mapUploadStrings(value: unknown, mode: 'resolve' | 'strip'): any {
  if (!API_ORIGIN || value == null) return value;
  if (typeof value === 'string') {
    if (mode === 'resolve' && value.startsWith('/uploads/')) {
      return `${API_ORIGIN}${value}`;
    }
    if (mode === 'strip' && value.startsWith(`${API_ORIGIN}/uploads/`)) {
      return value.slice(API_ORIGIN.length);
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => mapUploadStrings(item, mode));
  }
  if (typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = mapUploadStrings(v, mode);
    }
    return out;
  }
  return value;
}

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

const PLACED_ORDERS_KEY = 'medstore_placed_orders';
const DELIVERY_PINCODE_KEY = 'medstore_delivery_pincode';

export function getSavedDeliveryPincode(): string {
  try {
    const raw = String(localStorage.getItem(DELIVERY_PINCODE_KEY) || '').replace(/\D/g, '').slice(0, 6);
    return /^\d{6}$/.test(raw) ? raw : '';
  } catch {
    return '';
  }
}

export function saveDeliveryPincode(pincode?: string | null): void {
  const clean = typeof pincode === 'string' ? pincode.replace(/\D/g, '').slice(0, 6) : '';
  if (!/^\d{6}$/.test(clean)) return;
  try {
    localStorage.setItem(DELIVERY_PINCODE_KEY, clean);
  } catch {}
}

export function getSavedOrderNumbers(): string[] {
  try {
    const raw = localStorage.getItem(PLACED_ORDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.map((v) => String(v || '').trim()).filter(Boolean).slice(0, 25)
      : [];
  } catch {
    return [];
  }
}

export function savePlacedOrderNumber(orderRef?: string | null): void {
  const clean = typeof orderRef === 'string' ? orderRef.trim().replace(/^#/, '') : '';
  if (!clean) return;
  try {
    const existing = getSavedOrderNumbers().filter((x) => x !== clean);
    localStorage.setItem(PLACED_ORDERS_KEY, JSON.stringify([clean, ...existing].slice(0, 25)));
  } catch {}
}

const SAVED_ADDRESS_IDS_KEY = 'medstore_saved_address_ids';

export function getSavedAddressIds(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_ADDRESS_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.map((v) => String(v || '').trim()).filter(Boolean).slice(0, 25)
      : [];
  } catch {
    return [];
  }
}

export function saveAddressId(id?: string | null): void {
  const clean = typeof id === 'string' ? id.trim() : '';
  if (!clean) return;
  try {
    const existing = getSavedAddressIds().filter((x) => x !== clean);
    localStorage.setItem(SAVED_ADDRESS_IDS_KEY, JSON.stringify([clean, ...existing].slice(0, 25)));
  } catch {}
}

function removeSavedAddressId(id: string): void {
  try {
    const remaining = getSavedAddressIds().filter((x) => x !== id);
    localStorage.setItem(SAVED_ADDRESS_IDS_KEY, JSON.stringify(remaining));
  } catch {}
}

function buildAddressScopeQuery(): string {
  const params = new URLSearchParams();
  const orderNums = getSavedOrderNumbers();
  const addrIds = getSavedAddressIds();
  if (orderNums.length > 0) params.set('orderNumbers', orderNums.join(','));
  if (addrIds.length > 0) params.set('addressIds', addrIds.join(','));
  const qs = params.toString();
  return qs ? `?${qs}` : '';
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

  let body = options.body;
  if (API_ORIGIN && typeof body === 'string') {
    try {
      body = JSON.stringify(mapUploadStrings(JSON.parse(body), 'strip'));
    } catch {}
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    body,
    headers
  });

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(json?.message || json?.error?.message || `API request failed (${res.status})`);
  }
  return mapUploadStrings(json, 'resolve');
}

export const api = {
  // Catalog
  getCategories: async (includeHidden: boolean = false) => {
    try {
      const qs = includeHidden ? '?includeHidden=true' : '';
      const res = await request<{ success: boolean; data: any[] }>(`/categories${qs}`);
      if (res && res.success && Array.isArray(res.data)) return res;
    } catch (e: any) {
      console.warn('getCategories API error:', e.message);
    }
    return { success: true, data: [] };
  },
  getAdminCategories: async () => {
    try {
      const res = await request<{ success: boolean; data: any[] }>('/admin/categories?includeHidden=true');
      if (res && res.success && Array.isArray(res.data)) return res;
    } catch (e: any) {
      console.warn('getAdminCategories API error:', e.message);
    }
    return { success: true, data: [] };
  },
  getCategoryById: (id: string) =>
    request<{ success: boolean; data: any }>(`/admin/categories/${id}`),
  createCategory: (data: any) =>
    request<{ success: boolean; data: any }>('/admin/categories', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updateCategory: (id: string, data: any) =>
    request<{ success: boolean; data: any }>(`/admin/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  deleteCategory: (id: string, reassignTo?: string) =>
    request<{ success: boolean; message: string; remappedCount?: number }>(
      `/admin/categories/${id}${reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : ''}`,
      { method: 'DELETE' }
    ),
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
      if (res && Array.isArray(res.data)) {
        res.data = res.data.map(p => ({
          ...p,
          primaryImage: p.primaryImage || '/dummy-product.jpg',
          secondaryImage: p.secondaryImage || p.primaryImage || '/dummy-product.jpg',
          galleryImages: Array.isArray(p.galleryImages) && p.galleryImages.length > 0 ? p.galleryImages : [p.primaryImage || '/dummy-product.jpg']
        }));
        return res;
      }
    } catch (e: any) {
      console.warn('getProducts API note:', e.message);
    }

    return {
      success: true,
      data: [],
      totalCount: 0,
      meta: {
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0
      }
    };
  },
  getProduct: async (idOrSlug: string) => {
    try {
      const res = await request<{ success: boolean; data: any }>(`/products/${idOrSlug}`);
      if (res && res.data) {
        res.data = {
          ...res.data,
          primaryImage: res.data.primaryImage || '/dummy-product.jpg',
          secondaryImage: res.data.secondaryImage || res.data.primaryImage || '/dummy-product.jpg',
          galleryImages: Array.isArray(res.data.galleryImages) && res.data.galleryImages.length > 0
            ? res.data.galleryImages
            : [res.data.primaryImage || '/dummy-product.jpg']
        };
        return res;
      }
    } catch (e: any) {
      console.warn('getProduct API note:', e.message);
    }

    return {
      success: false,
      data: null
    };
  },
  checkDelivery: (id: string, pincode: string) => request<{ success: boolean; data: any }>(`/products/${id}/delivery?pincode=${pincode}`),
  checkPincode: (pincode: string) =>
    request<{
      success: boolean;
      data: {
        pincode: string;
        isDeliverable: boolean;
        estimatedDays: number;
        expectedDeliveryDate: string;
        courier: string;
        deliveryFee: number;
        codAvailable: boolean;
      };
    }>(`/shipping/check-pincode/${encodeURIComponent(pincode.trim())}`),
  getProductReviews: (productId: string) => request<{ success: boolean; data: any[] }>(`/reviews/product/${productId}`),
  submitReview: (data: { productId: string; userName: string; rating: number; text: string; title?: string; images?: string[] }) =>
    request<{ success: boolean; data: any }>('/reviews', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  presignReviewMedia: (payload: {
    productId: string;
    files: Array<{
      variant?: string;
      mimeType: string;
      fileSize: number;
      width?: number;
      height?: number;
      altText?: string;
      sortOrder?: number;
      isPrimary?: boolean;
    }>;
  }) =>
    request<{ success: boolean; data: { resourceType: string; resourceId: string; groupId: string; uploads: any[] } }>(
      '/reviews/media/presign',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      }
    ),
  verifyReviewMedia: (assetIds: string[]) =>
    request<{ success: boolean; data: { assets: any[] } }>('/reviews/media/verify', {
      method: 'POST',
      body: JSON.stringify({ assetIds })
    }),
  markReviewHelpful: (reviewId: string) =>
    request<{ success: boolean; data: any }>(`/reviews/${reviewId}/helpful`, {
      method: 'POST'
    }),
  searchSuggest: async (q: string) => {
    try {
      const res = await request<{ success: boolean; data: any[] }>(`/search/suggest?q=${encodeURIComponent(q)}`);
      if (res && res.data && Array.isArray(res.data)) {
        return res;
      }
    } catch {}

    return {
      success: true,
      data: []
    };
  },

  // Cart
  getCart: () => request<{ success: boolean; data: any }>('/cart'),
  addToCart: (productId: string, quantity: number = 1, comboId?: string) =>
    request<{ success: boolean; data: any }>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity, comboId })
    }),
  updateCartItem: (productId: string, quantity: number, comboId?: string) =>
    request<{ success: boolean; data: any }>(`/cart/items/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity, comboId })
    }),
  removeFromCart: (productId: string, comboId?: string) =>
    request<{ success: boolean; data: any }>(`/cart/items/${productId}${comboId ? `?comboId=${comboId}` : ''}`, {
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
  getAddresses: () => request<{ success: boolean; data: any[] }>(`/addresses${buildAddressScopeQuery()}`),
  addAddress: async (address: any) => {
    const res = await request<{ success: boolean; data: any }>('/addresses', {
      method: 'POST',
      body: JSON.stringify(address)
    });
    if (res?.data?.id) saveAddressId(res.data.id);
    return res;
  },
  createAddress: async (address: any) => {
    const res = await request<{ success: boolean; data: any }>('/addresses', {
      method: 'POST',
      body: JSON.stringify(address)
    });
    if (res?.data?.id) saveAddressId(res.data.id);
    return res;
  },
  deleteAddress: async (id: string) => {
    const res = await request<{ success: boolean; message: string }>(`/addresses/${encodeURIComponent(id)}${buildAddressScopeQuery()}`, {
      method: 'DELETE'
    });
    removeSavedAddressId(id);
    return res;
  },

  // Orders
  getOrders: () => {
    const saved = getSavedOrderNumbers();
    const qs = saved.length > 0 ? `?orderNumbers=${encodeURIComponent(saved.join(','))}` : '';
    return request<{ success: boolean; data: any[] }>(`/orders${qs}`);
  },
  getOrder: (id: string) => request<{ success: boolean; data: any }>(`/orders/${encodeURIComponent(id.trim().replace(/^#/, ''))}`),
  refreshOrderTracking: (idOrNumber: string) =>
    request<{ success: boolean; message?: string; data: { refreshed: boolean; message?: string; status: string; order: any } }>(
      `/orders/${encodeURIComponent(idOrNumber.trim().replace(/^#/, ''))}/tracking/refresh`,
      { method: 'POST' }
    ),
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

  // Combos
  getCombos: (params: { productId?: string; isActive?: boolean; search?: string } = {}) => {
    const qs = new URLSearchParams(params as any).toString();
    return request<{ success: boolean; data: any[] }>(`/combos${qs ? `?${qs}` : ''}`);
  },
  getComboById: (id: string) => request<{ success: boolean; data: any }>(`/combos/${id}`),
  createCombo: (data: any) =>
    request<{ success: boolean; message: string; data: any }>('/admin/combos', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updateCombo: (id: string, data: any) =>
    request<{ success: boolean; message: string; data: any }>(`/admin/combos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  deleteCombo: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/combos/${id}`, {
      method: 'DELETE'
    }),

  // Admin
  adminLogin: (username: string, password: string) =>
    request<{ success: boolean; data: { token: string; user: any } }>('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    }),
  getAdminAnalytics: (range: string = '30d') =>
    request<{ success: boolean; data: any }>(`/admin/analytics?range=${range}`),
  getAdminProducts: async (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    try {
      const res = await request<{ success: boolean; data: any[]; total: number; page: number }>(`/admin/products?${qs}`);
      if (res && res.success && Array.isArray(res.data)) return res;
    } catch (e: any) {
      console.warn('getAdminProducts API error:', e.message);
    }
    return {
      success: true,
      data: [],
      total: 0,
      page: 1
    };
  },
  createProduct: async (data: any) => {
    return await request<{ success: boolean; data: any }>('/admin/products', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },
  updateProduct: async (id: string, data: any) => {
    return await request<{ success: boolean; data: any }>(`/admin/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },
  deleteProduct: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/products/${id}`, {
      method: 'DELETE'
    }),
  uploadImage: async (file: File, prefix?: string, folder: string = 'products'): Promise<{ success: boolean; url: string }> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await request<{ success: boolean; url: string }>('/admin/upload', {
            method: 'POST',
            body: JSON.stringify({
              data: reader.result,
              fileName: file.name,
              mimeType: file.type || 'image/jpeg',
              prefix,
              folder
            })
          });
          if (res && res.url) {
            resolve({ success: true, url: res.url });
            return;
          }
        } catch {}
        // Fallback to data URL or dummy if offline
        resolve({ success: true, url: typeof reader.result === 'string' ? reader.result : '/dummy-product.jpg' });
      };
      reader.onerror = () => {
        resolve({ success: true, url: '/dummy-product.jpg' });
      };
      reader.readAsDataURL(file);
    });
  },
  exportProductsCSV: async () => {
    const token = getAdminToken() || getAuthToken();
    const res = await fetch(`${API_BASE}/admin/products/export`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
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
  adminGetOrderCouriers: (id: string) =>
    request<{
      success: boolean;
      data: {
        orderId: string;
        orderNumber: string;
        pickupPostcode: string;
        deliveryPostcode: string;
        weightKg: number;
        cod: boolean;
        recommendedCourierId: number | null;
        couriers: Array<{
          courierCompanyId: number;
          courierName: string;
          rate: number;
          freightCharge: number;
          codCharges: number;
          estimatedDays: number;
          etd: string;
          rating: number | null;
          isSurface: boolean;
          recommended: boolean;
        }>;
      };
    }>(`/admin/orders/${id}/couriers`),
  adminShipOrder: (id: string, data: { courierId?: number } = {}) =>
    request<{ success: boolean; message: string; data: any }>(`/admin/orders/${id}/ship`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  adminRefreshOrderTracking: (id: string) =>
    request<{ success: boolean; message?: string; data: any }>(`/admin/orders/${id}/tracking/refresh`, {
      method: 'POST'
    }),
  adminGetOrderLabel: (id: string) =>
    request<{ success: boolean; data: { labelUrl: string } }>(`/admin/orders/${id}/label`),
  getAuditLogs: () => request<{ success: boolean; data: any[] }>('/admin/audit-logs'),
  getSettings: () => request<{ success: boolean; data: any }>('/admin/settings'),
  updateSettings: (data: any) =>
    request<{ success: boolean; data: any }>('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  // Banners & Notices (Public)
  getBanners: () => request<{ success: boolean; data: any[] }>('/banners'),
  getNotices: () => request<{ success: boolean; data: any[] }>('/notices'),
  // Banners (Admin)
  getAdminBanners: () => request<{ success: boolean; data: any[] }>('/admin/banners'),
  createBanner: (data: any) =>
    request<{ success: boolean; data: any }>('/admin/banners', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updateBanner: (id: string, data: any) =>
    request<{ success: boolean; data: any }>(`/admin/banners/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  deleteBanner: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/banners/${id}`, {
      method: 'DELETE'
    }),
  // Notices (Admin)
  getAdminNotices: () => request<{ success: boolean; data: any[] }>('/admin/notices'),
  createNotice: (data: any) =>
    request<{ success: boolean; data: any }>('/admin/notices', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updateNotice: (id: string, data: any) =>
    request<{ success: boolean; data: any }>(`/admin/notices/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  deleteNotice: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/notices/${id}`, {
      method: 'DELETE'
    }),

  // Shiprocket Checkout (Fastrr)
  getShiprocketConfig: () =>
    request<{ success: boolean; data: { enabled: boolean; env: string; scriptUrl: string; cssUrl: string } }>('/shiprocket/config'),
  createShiprocketCheckoutToken: (payload: { productId?: string; comboId?: string; quantity?: number; redirectUrl?: string } = {}) =>
    request<{ success: boolean; data: { token: string; expiresAt: string; shiprocketOrderId: string; fallbackUrl: string; redirectUrl: string } }>(
      '/shiprocket/checkout-token',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      }
    ),
  verifyShiprocketOrder: (oid: string) =>
    request<{ success: boolean; data: { verifiedStatus: string; order: any; message: string } }>(
      `/shiprocket/orders/verify?oid=${encodeURIComponent(oid)}`
    ),
  adminInitiateShiprocketRefund: (data: { orderId: string; amount: number; reason?: string; idempotencyKey?: string }) =>
    request<{ success: boolean; message: string; data: any }>('/admin/shiprocket/refunds/initiate', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  adminReconcileShiprocketOrders: (data: { startDate?: string; endDate?: string; status?: 'SUCCESS' | 'INITIATED' } = {}) =>
    request<{ success: boolean; message: string; data: { checked: number; synced: number } }>('/admin/shiprocket/orders/reconcile', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // Cloudflare R2 Direct Media Management
  presignMedia: (payload: {
    resourceType: 'PRODUCT' | 'COMBO' | 'CATEGORY' | 'BANNER' | 'BRAND' | 'REVIEW';
    resourceId: string;
    groupId?: string;
    isDraft?: boolean;
    files: Array<{
      variant?: string;
      mimeType: string;
      fileSize: number;
      width?: number;
      height?: number;
      altText?: string;
      sortOrder?: number;
      isPrimary?: boolean;
    }>;
  }) =>
    request<{ success: boolean; data: { resourceType: string; resourceId: string; groupId: string; uploads: any[] } }>(
      '/admin/media/presign',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      }
    ),
  verifyMedia: (assetIds: string[]) =>
    request<{ success: boolean; data: { assets: any[] } }>('/admin/media/verify', {
      method: 'POST',
      body: JSON.stringify({ assetIds })
    }),
  registerMedia: (payload: {
    resourceType: 'PRODUCT' | 'COMBO' | 'CATEGORY' | 'BANNER' | 'BRAND' | 'REVIEW';
    resourceId: string;
    groups: Array<{
      groupId?: string;
      assetIds: string[];
      altText?: string;
      sortOrder?: number;
      isPrimary?: boolean;
      replaceObjectKey?: string;
    }>;
  }) =>
    request<{ success: boolean; data: any }>('/admin/media/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getResourceMedia: (resourceType: string, resourceId: string) =>
    request<{ success: boolean; data: { groups: any[]; assets: any[] } }>(
      `/admin/media/resource/${encodeURIComponent(resourceType)}/${encodeURIComponent(resourceId)}`
    ),
  reorderResourceMedia: (
    resourceType: string,
    resourceId: string,
    payload: { orderedKeys?: string[]; orderedAssetIds?: string[]; primaryObjectKey?: string; primaryAssetId?: string }
  ) =>
    request<{ success: boolean; data: any }>(
      `/admin/media/${encodeURIComponent(resourceType)}/${encodeURIComponent(resourceId)}/reorder`,
      {
        method: 'PUT',
        body: JSON.stringify(payload)
      }
    ),
  deleteMediaAsset: (assetId: string) =>
    request<{ success: boolean; data: any }>(`/admin/media/${encodeURIComponent(assetId)}`, {
      method: 'DELETE'
    }),

  // Brands (Storefront & Admin)
  getBrands: () => request<{ success: boolean; data: any[] }>('/brands'),
  getAdminBrands: () => request<{ success: boolean; data: any[] }>('/admin/brands'),
  createBrand: (data: { id?: string; name: string; slug?: string; imageUrl?: string | null }) =>
    request<{ success: boolean; data: any }>('/admin/brands', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  updateBrand: (id: string, data: { name?: string; slug?: string; imageUrl?: string | null }) =>
    request<{ success: boolean; data: any }>(`/admin/brands/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
  deleteBrand: (id: string) =>
    request<{ success: boolean; message: string }>(`/admin/brands/${id}`, {
      method: 'DELETE'
    })
};
