import './styles/tokens.css';
import './styles/global.css';
import './styles/storefront.css';
import './styles/portal.css';
import { Footer } from './components/layout/Footer';
import { TopBar } from './components/layout/TopBar';
import { TrustStrip } from './components/layout/TrustStrip';
import { PortalShell } from './components/portal/PortalShell';
import { StorefrontShell } from './components/storefront/StorefrontShell';
import { AppProvider, useApp } from './store/AppContext';

export function AppContent() {
  const { state } = useApp();

  return (
    <div className="app-shell">
      <TopBar />
      <TrustStrip />
      <main className="app-main">
        <div className="container">
          {state.portalMode === 'storefront' ? (
            <StorefrontShell />
          ) : (
            <PortalShell />
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
