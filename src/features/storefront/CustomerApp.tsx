import { MapPin, Package, Pill, Search, Store } from 'lucide-react';
import { navigate, paths, type Route } from '../../app/router';
import { DHAKA_AREAS } from '../../data/shops';
import { useApp, useAppActions } from '../../state';
import { ChatAssistant } from './components/ChatAssistant';
import { CheckoutPage } from './pages/CheckoutPage';
import { ComparePage } from './pages/ComparePage';
import { HomePage } from './pages/HomePage';
import { MedicinePage } from './pages/MedicinePage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { OrdersPage } from './pages/OrdersPage';
import { SearchPage } from './pages/SearchPage';

function resolve(route: Route) {
  const [first, second] = route.segments;
  switch (first) {
    case undefined:
      return <HomePage />;
    case 'search':
      return <SearchPage query={route.query.get('q') ?? ''} />;
    case 'medicine':
      return <MedicinePage productId={second ?? ''} />;
    case 'compare':
      return <ComparePage />;
    case 'checkout':
      return <CheckoutPage />;
    case 'orders':
      return second ? <OrderDetailPage orderId={second} /> : <OrdersPage />;
    default:
      return <HomePage />;
  }
}

export function CustomerApp({ route }: { route: Route }) {
  const { state } = useApp();
  const actions = useAppActions();
  const section = route.segments[0];
  const activeOrders = state.orders.filter((o) => o.status !== 'completed' && o.status !== 'declined').length;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="c-header">
        <div className="c-header-inner">
          <button className="logo" onClick={() => navigate(paths.home)}>
            <span className="logo-mark"><Pill size={18} /></span>
            ParaPharma
          </button>

          <label className="area-chip hide-sm">
            <MapPin size={15} color="var(--c-accent)" />
            <select
              aria-label="Your area"
              value={state.selectedAreaId}
              onChange={(e) => actions.setArea(e.target.value)}
            >
              {DHAKA_AREAS.map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </label>

          <nav className="c-nav" aria-label="Main">
            <button
              className={`c-nav-link ${section === 'search' || section === 'medicine' || section === 'compare' ? 'is-active' : ''}`}
              onClick={() => navigate(paths.search())}
            >
              <Search size={16} /> <span className="c-nav-label">Find medicine</span>
            </button>
            <button
              className={`c-nav-link ${section === 'orders' ? 'is-active' : ''}`}
              onClick={() => navigate(paths.orders)}
            >
              <Package size={16} /> <span className="c-nav-label">My orders</span>
              {activeOrders > 0 && <span className="badge badge-success" style={{ height: 20 }}>{activeOrders}</span>}
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate(paths.pharmacy.dashboard)}>
              <Store size={14} /> <span className="c-nav-label">For pharmacies</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="c-main" style={{ flex: 1, width: '100%' }}>{resolve(route)}</main>

      <footer className="c-footer">
        ParaPharma · Prototype with sample listings for Dhaka · Exact strength &amp; form only — never auto-substituted ·{' '}
        <button className="btn-ghost" style={{ border: 0, background: 'none', cursor: 'pointer', color: 'inherit', textDecoration: 'underline' }} onClick={actions.resetDemo}>
          Reset demo data
        </button>
      </footer>
      <ChatAssistant />
    </div>
  );
}
