const DEFAULT_DESCRIPTION =
  'SidHerbsPharma — Authentic Ayurvedic medicines, herbal supplements, and natural wellness products.';

function upsertDescription(content: string) {
  let el = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', 'description');
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function setTabMetadata(title: string, description?: string) {
  if (typeof document === 'undefined') return;
  document.title = title.trim();
  upsertDescription((description || DEFAULT_DESCRIPTION).trim());
}

const ADMIN_ROUTE_TITLES: Array<{ prefix: string; label: string }> = [
  { prefix: '/admin/login', label: 'Admin Login' },
  { prefix: '/admin/products', label: 'Products' },
  { prefix: '/admin/orders', label: 'Orders' },
  { prefix: '/admin/ratings', label: 'Ratings & Reviews' },
  { prefix: '/admin/coupons', label: 'Coupons' },
  { prefix: '/admin/banners', label: 'Banners' },
  { prefix: '/admin/categories', label: 'Categories' },
  { prefix: '/admin/brands', label: 'Brands' },
  { prefix: '/admin/combos', label: 'Combos & Packs' },
  { prefix: '/admin/returns', label: 'Returns' },
  { prefix: '/admin/maintenance', label: 'Maintenance' },
  { prefix: '/admin/settings', label: 'Settings' },
  { prefix: '/admin', label: 'Admin Dashboard' }
];

export function applyRouteTabMetadata(pathname: string) {
  if (pathname.startsWith('/product/')) {
    setTabMetadata('Product | SidHerbsPharma');
    return;
  }

  if (pathname === '/') {
    setTabMetadata('SidHerbsPharma — Natural Herbal & Ayurvedic Wellness');
    return;
  }

  if (pathname.startsWith('/admin')) {
    const match = ADMIN_ROUTE_TITLES.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
    setTabMetadata(`${match?.label || 'Admin'} | SidHerbsPharma Admin`, 'SidHerbsPharma Admin Panel');
    return;
  }

  const staticTitles: Record<string, string> = {
    '/checkout': 'Checkout | SidHerbsPharma',
    '/checkout/shiprocket-return': 'Order Status | SidHerbsPharma',
    '/orders': 'My Orders | SidHerbsPharma',
    '/payment-failed': 'Payment Failed | SidHerbsPharma',
    '/account': 'My Account | SidHerbsPharma',
    '/profile': 'My Account | SidHerbsPharma'
  };

  if (pathname.startsWith('/orders/')) {
    setTabMetadata('Track Order | SidHerbsPharma');
    return;
  }

  setTabMetadata(staticTitles[pathname] || 'Page Not Found | SidHerbsPharma');
}
