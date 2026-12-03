import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import { clearState, loadState, saveState } from './persistence';
import { appReducer } from './reducer';
import type { AppAction, AppState } from './types';

export { STORAGE_KEY } from './persistence';

interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, rawDispatch] = useReducer(appReducer, undefined, loadState);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const dispatch = useCallback<React.Dispatch<AppAction>>((action) => {
    if (action.type === 'RESET_DEMO_STATE') {
      clearState();
    }
    rawDispatch(action);
  }, []);

  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
}

/** Low-level access. Prefer `useAppActions` + selectors in new UI code. */
export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
}
