import { api } from './api';

declare global {
  interface Window {
    HeadlessCheckout?: {
      addToCart: (
        event: Event | React.SyntheticEvent | any,
        token: string,
        options?: {
          fallbackUrl?: string;
          isInitiatedFromApp?: boolean;
        }
      ) => void;
    };
  }
}

const DEFAULT_ASSETS = {
  staging: {
    js: 'https://customcheckoutfastrr.netlify.app/assets/js/channels/shopify.js',
    css: 'https://customcheckoutfastrr.netlify.app/assets/styles/shopify.css'
  },
  production: {
    js: 'https://checkout-ui.shiprocket.com/assets/js/channels/shopify.js',
    css: 'https://checkout-ui.shiprocket.com/assets/styles/shopify.css'
  }
};

let loadPromise: Promise<boolean> | null = null;

export function getShiprocketAssetUrls(modeOverride?: string) {
  const rawMode = (modeOverride || import.meta.env.VITE_SHIPROCKET_ENV || 'staging').toLowerCase();
  const envMode = rawMode === 'production' ? 'production' : 'staging';

  const modeJs = envMode === 'production'
    ? import.meta.env.VITE_SHIPROCKET_PROD_SCRIPT_URL
    : import.meta.env.VITE_SHIPROCKET_STAGING_SCRIPT_URL;
  const modeCss = envMode === 'production'
    ? import.meta.env.VITE_SHIPROCKET_PROD_CSS_URL
    : import.meta.env.VITE_SHIPROCKET_STAGING_CSS_URL;

  return {
    env: envMode,
    js: import.meta.env.VITE_SHIPROCKET_SCRIPT_URL || modeJs || DEFAULT_ASSETS[envMode].js,
    css: import.meta.env.VITE_SHIPROCKET_CSS_URL || modeCss || DEFAULT_ASSETS[envMode].css,
    hasExplicitJs: Boolean(import.meta.env.VITE_SHIPROCKET_SCRIPT_URL || modeJs),
    hasExplicitCss: Boolean(import.meta.env.VITE_SHIPROCKET_CSS_URL || modeCss)
  };
}

/**
 * Loads Shiprocket Checkout CSS and JS idempotently from env URLs (with backend fallback).
 */
export async function loadShiprocketAssets(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (window.HeadlessCheckout && typeof window.HeadlessCheckout.addToCart === 'function') {
    return true;
  }

  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const initial = getShiprocketAssetUrls();
      let js = initial.js;
      let css = initial.css;

      // Check backend config as well (ensures frontend & backend stay aligned on staging vs prod)
      try {
        const cfg = await api.getShiprocketConfig();
        if (cfg?.success && cfg.data) {
          if (cfg.data.enabled === false) {
            return false;
          }
          const resolved = import.meta.env.VITE_SHIPROCKET_ENV
            ? initial
            : getShiprocketAssetUrls(cfg.data.env);
          js = resolved.hasExplicitJs ? resolved.js : (cfg.data.scriptUrl || resolved.js);
          css = resolved.hasExplicitCss ? resolved.css : (cfg.data.cssUrl || resolved.css);
        }
      } catch {
        // Ignore config check errors and rely on env URLs
      }

      if (!document.querySelector(`link[href="${css}"]`)) {
        await new Promise<void>((resolve) => {
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          link.href = css;
          const timer = window.setTimeout(() => resolve(), 3000);
          link.onload = () => {
            window.clearTimeout(timer);
            resolve();
          };
          link.onerror = () => {
            window.clearTimeout(timer);
            resolve();
          };
          document.head.appendChild(link);
        });
      }

      if (!document.querySelector(`script[src="${js}"]`)) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement('script');
          script.src = js;
          script.async = true;
          script.onload = () => resolve();
          script.onerror = () => reject(new Error('Failed to load Shiprocket checkout script'));
          document.body.appendChild(script);
        });
      }

      return Boolean(window.HeadlessCheckout && typeof window.HeadlessCheckout.addToCart === 'function');
    } catch (err) {
      console.warn('Shiprocket asset loading fallback triggered:', err);
      return false;
    } finally {
      if (!window.HeadlessCheckout) {
        loadPromise = null;
      }
    }
  })();

  return loadPromise;
}

/**
 * Generates server-side checkout token and triggers HeadlessCheckout.addToCart.
 * Falls back cleanly to native /checkout if Shiprocket is disabled or unavailable.
 */
export async function launchShiprocketCheckout(params: {
  event: any;
  productId?: string;
  comboId?: string;
  quantity?: number;
  onFallback: () => void;
}): Promise<boolean> {
  const { event, productId, comboId, quantity, onFallback } = params;
  const fallbackUrl = `${window.location.origin}/checkout`;
  const redirectUrl = `${window.location.origin}/checkout/shiprocket-return`;

  try {
    const [assetsReady, tokenRes] = await Promise.all([
      loadShiprocketAssets(),
      api.createShiprocketCheckoutToken({
        productId,
        comboId,
        quantity,
        redirectUrl
      })
    ]);

    const token = tokenRes?.data?.token;
    const resolvedFallback = tokenRes?.data?.fallbackUrl || fallbackUrl;

    if (assetsReady && token && window.HeadlessCheckout?.addToCart) {
      // Shiprocket's shopify.js skips pushing a history state on custom domains; push a guard
      // entry so pressing browser Back triggers Shiprocket's exit prompt without navigating
      // the underlying React Router page away.
      if (!window.history.state?.__srCheckoutGuard) {
        window.history.pushState(
          { ...(window.history.state || {}), __srCheckoutGuard: true },
          '',
          window.location.href
        );
      }
      const nativeEvent = event?.nativeEvent || event;
      window.HeadlessCheckout.addToCart(nativeEvent, token, {
        fallbackUrl: resolvedFallback,
        isInitiatedFromApp: false
      });
      return true;
    }
  } catch (err) {
    console.warn('Shiprocket checkout unavailable, falling back to native checkout:', err);
  }

  onFallback();
  return false;
}
