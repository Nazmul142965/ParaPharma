import {
  ArrowLeftRight,
  BarChart3,
  ScanLine,
  Truck,
  BadgeCheck,
  Boxes,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Menu,
  PackagePlus,
  Pill,
  Receipt,
  Settings,
  ShoppingCart,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { navigate, paths, type Route } from '../../app/router';
import { Badge } from '../../shared/ui';
import { useApp, useAppActions } from '../../state';
import { selectIsShopStale, selectPortalOrders, selectPortalShop } from '../../state/selectors';
import { CounterSalePage } from './pages/CounterSalePage';
import { DashboardPage } from './pages/DashboardPage';
import { InventoryPage } from './pages/InventoryPage';
import { InvoicesPage } from './pages/InvoicesPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReceiveStockPage } from './pages/ReceiveStockPage';
import { ReorderPage } from './pages/ReorderPage';
import { RevenuePage } from './pages/RevenuePage';
import { ScanInvoicePage } from './pages/ScanInvoicePage';
import { VerificationPage } from './pages/VerificationPage';

interface NavItem { to: string; label: string; icon: LucideIcon; key: string; count?: number }

function resolve(route: Route) {
  const [, section, id] = route.segments;
  switch (section) {
    case undefined: return <DashboardPage />;
    case 'orders': return id ? <OrderDetailPage orderId={id} /> : <OrdersPage />;
    case 'inventory': return <InventoryPage />;
    case 'receive': return <ReceiveStockPage />;
    case 'scan': return <ScanInvoicePage />;
    case 'reorder': return <ReorderPage />;
    case 'revenue': return <RevenuePage />;
    case 'counter-sale': return <CounterSalePage />;
    case 'invoices': return <InvoicesPage />;
    case 'profile': return <ProfilePage />;
    case 'verification': return <VerificationPage />;
    default: return <DashboardPage />;
  }
}

export function PharmacyApp({ route }: { route: Route }) {
  const { state } = useApp();
  const actions = useAppActions();
  const [open, setOpen] = useState(false);
  const shop = selectPortalShop(state);
  const pending = selectPortalOrders(state).filter((o) => o.status === 'confirmed').length;
  const section = route.segments[1] ?? '';

  const groups: Array<{ title: string; items: NavItem[] }> = [
    {
      title: 'Overview',
      items: [
        { key: '', to: paths.pharmacy.dashboard, label: 'Dashboard', icon: LayoutDashboard },
        { key: 'revenue', to: paths.pharmacy.revenue, label: 'Revenue', icon: BarChart3 },
      ],
    },
    {
      title: 'Sales',
      items: [
        { key: 'orders', to: paths.pharmacy.orders, label: 'Online orders', icon: ClipboardList, count: pending },
        { key: 'counter-sale', to: paths.pharmacy.counter, label: 'Counter sale', icon: ShoppingCart },
        { key: 'invoices', to: paths.pharmacy.invoices, label: 'Invoices', icon: Receipt },
      ],
    },
    {
      title: 'Stock',
      items: [
        { key: 'inventory', to: paths.pharmacy.inventory, label: 'Inventory', icon: Boxes },
        { key: 'scan', to: paths.pharmacy.scan, label: 'Scan invoice (OCR)', icon: ScanLine },
        { key: 'receive', to: paths.pharmacy.receive, label: 'Receive manually', icon: PackagePlus },
        { key: 'reorder', to: paths.pharmacy.reorder, label: 'Reorder', icon: Truck },
      ],
    },
    {
      title: 'Shop',
      items: [
        { key: 'profile', to: paths.pharmacy.profile, label: 'Shop profile', icon: Settings },
        { key: 'verification', to: paths.pharmacy.verification, label: 'Verification', icon: BadgeCheck },
      ],
    },
  ];

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <div className="p-shell">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`p-sidebar ${open ? 'is-open' : ''}`}>
        <div className="logo"><span className="logo-mark"><Pill size={18} /></span>ParaPharma</div>
        <div className="p-sidebar-tag">Pharmacy workspace</div>

        <div className="shop-switch">
          <label htmlFor="shop-switch">Demo: signed in as</label>
          <select id="shop-switch" value={state.activePortalShopId} onChange={(e) => actions.setActivePortalShop(e.target.value)}>
            {state.shops.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        <nav className="p-nav" aria-label="Pharmacy">
          {groups.map((g) => (
            <div key={g.title}>
              <div className="p-nav-group">{g.title}</div>
              {g.items.map((item) => (
                <button key={item.key} className={`p-nav-link ${section === item.key ? 'is-active' : ''}`} onClick={() => go(item.to)}>
                  <item.icon size={17} /> {item.label}
                  {!!item.count && <span className="p-nav-count">{item.count}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-sidebar-foot">
          <button className="p-nav-link" onClick={() => go(paths.home)}>
            <ArrowLeftRight size={17} /> Switch to customer app
          </button>
          <button className="p-nav-link" onClick={() => go(paths.admin.overview)}>
            <ArrowLeftRight size={17} /> System admin (demo)
          </button>
        </div>
      </aside>

      <div className="p-main">
        <header className="p-topbar">
          <button className="btn btn-ghost btn-sm menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={18} /></button>
          <div className="grow">
            <div style={{ fontWeight: 650 }}>{shop?.name}</div>
            <div className="subtle">{shop?.address}</div>
          </div>
          {shop && (
            <div className="row hide-sm">
              {shop.verified ? <Badge tone="success" icon={BadgeCheck}>Verified</Badge> : <Badge tone="warning">Verification {shop.verificationStatus.replace('_', ' ')}</Badge>}
              <Badge tone={shop.isOpen ? 'success' : 'neutral'}>{shop.isOpen ? 'Open' : 'Closed'}</Badge>
              {selectIsShopStale(state, shop.id) && <Badge tone="warning" icon={FileText}>Stock needs reconfirming</Badge>}
            </div>
          )}
        </header>
        <div className="p-content">{resolve(route)}</div>
      </div>
    </div>
  );
}
