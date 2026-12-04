import { useEffect, useState } from 'react';

/**
 * Tiny hash router (no dependency): works on any static host.
 * Routes look like  #/compare  or  #/pharmacy/orders/ord-123
 */
export interface Route {
  path: string;
  segments: string[];
  query: URLSearchParams;
}

function parse(): Route {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  return {
    path,
    segments: path.split('/').filter(Boolean),
    query: new URLSearchParams(qs),
  };
}

export function navigate(to: string): void {
  window.location.hash = to;
  window.scrollTo({ top: 0 });
}

export function useRoute(): Route {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const onChange = () => setRoute(parse());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

/** Route paths in one place so links never drift. */
export const paths = {
  home: '/',
  search: (q = '') => `/search${q ? `?q=${encodeURIComponent(q)}` : ''}`,
  medicine: (productId: string) => `/medicine/${productId}`,
  compare: '/compare',
  checkout: '/checkout',
  orders: '/orders',
  order: (id: string) => `/orders/${id}`,
  admin: {
    overview: '/admin',
    pharmacies: '/admin/pharmacies',
    orders: '/admin/orders',
    catalogue: '/admin/catalogue',
    distributors: '/admin/distributors',
  },
  pharmacy: {
    dashboard: '/pharmacy',
    orders: '/pharmacy/orders',
    order: (id: string) => `/pharmacy/orders/${id}`,
    inventory: '/pharmacy/inventory',
    receive: '/pharmacy/receive',
    scan: '/pharmacy/scan',
    reorder: '/pharmacy/reorder',
    revenue: '/pharmacy/revenue',
    counter: '/pharmacy/counter-sale',
    invoices: '/pharmacy/invoices',
    profile: '/pharmacy/profile',
    verification: '/pharmacy/verification',
  },
};
