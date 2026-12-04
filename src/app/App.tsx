import '../styles/tokens.css';
import '../styles/app.css';
import { AdminApp } from '../features/admin/AdminApp';
import { PharmacyApp } from '../features/portal/PharmacyApp';
import { CustomerApp } from '../features/storefront/CustomerApp';
import { Toast } from '../shared/ui';
import { AppProvider, useApp, useAppActions } from '../state';
import { useRoute } from './router';

export function AppContent() {
  const route = useRoute();
  const { state } = useApp();
  const actions = useAppActions();
  const area = route.segments[0];

  return (
    <>
      {area === 'pharmacy' ? <PharmacyApp route={route} /> : area === 'admin' ? <AdminApp route={route} /> : <CustomerApp route={route} />}
      {state.lastError && <Toast message={state.lastError} onClose={actions.clearError} />}
    </>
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
