import { ArrowLeftRight, BadgeCheck, BookOpen, ClipboardList, LayoutDashboard, Menu, Pill, Truck, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { navigate, paths, type Route } from '../../app/router';
import { Badge } from '../../shared/ui';
import { AdminCataloguePage, AdminDistributorsPage, AdminOrdersPage, AdminOverviewPage, AdminPharmaciesPage } from './AdminPages';

const NAV: Array<{ key: string; to: string; label: string; icon: LucideIcon }> = [
  { key: '', to: paths.admin.overview, label: 'Overview', icon: LayoutDashboard },
  { key: 'pharmacies', to: paths.admin.pharmacies, label: 'Pharmacies', icon: BadgeCheck },
  { key: 'orders', to: paths.admin.orders, label: 'All orders', icon: ClipboardList },
  { key: 'catalogue', to: paths.admin.catalogue, label: 'Catalogue', icon: BookOpen },
  { key: 'distributors', to: paths.admin.distributors, label: 'Distributors', icon: Truck },
];

function resolve(section: string) {
  switch (section) {
    case 'pharmacies': return <AdminPharmaciesPage />;
    case 'orders': return <AdminOrdersPage />;
    case 'catalogue': return <AdminCataloguePage />;
    case 'distributors': return <AdminDistributorsPage />;
    default: return <AdminOverviewPage />;
  }
}

export function AdminApp({ route }: { route: Route }) {
  const [open, setOpen] = useState(false);
  const section = route.segments[1] ?? '';
  const go = (to: string) => { setOpen(false); navigate(to); };

  return (
    <div className="p-shell">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`p-sidebar admin ${open ? 'is-open' : ''}`}>
        <div className="logo"><span className="logo-mark"><Pill size={18} /></span>ParaPharma</div>
        <div className="p-sidebar-tag">System admin</div>
        <nav className="p-nav" aria-label="Admin">
          {NAV.map((item) => (
            <button key={item.key} className={`p-nav-link ${section === item.key ? 'is-active' : ''}`} onClick={() => go(item.to)}>
              <item.icon size={17} /> {item.label}
            </button>
          ))}
        </nav>
        <div className="p-sidebar-foot">
          <button className="p-nav-link" onClick={() => go(paths.home)}><ArrowLeftRight size={17} /> Customer app</button>
          <button className="p-nav-link" onClick={() => go(paths.pharmacy.dashboard)}><ArrowLeftRight size={17} /> Pharmacy app</button>
        </div>
      </aside>
      <div className="p-main">
        <header className="p-topbar">
          <button className="btn btn-ghost btn-sm menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={18} /></button>
          <div className="grow" style={{ fontWeight: 650 }}>ParaPharma Admin</div>
          <Badge tone="brand">Demo admin</Badge>
        </header>
        <div className="p-content">{resolve(section)}</div>
      </div>
    </div>
  );
}
