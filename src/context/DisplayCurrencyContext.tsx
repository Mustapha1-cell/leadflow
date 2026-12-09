import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { DisplayCurrency } from '../types';
import type { RateSnapshot } from '../services/ratesService';
import { ratesService } from '../services/ratesService';
import { settingsService } from '../services/settingsService';

type CurrencyContextValue = {
  currency: DisplayCurrency;
  setCurrency: (currency: DisplayCurrency) => void;
  snapshot?: RateSnapshot;
  loading: boolean;
  error: string;
  retry: () => void;
};
const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

export function DisplayCurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setSelected] = useState<DisplayCurrency>(() =>
    settingsService.displayCurrency(),
  );
  const [snapshot, setSnapshot] = useState<RateSnapshot>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void ratesService.load().then((result) => {
      if (!active) return;
      setSnapshot(result.snapshot);
      setError(result.error ?? '');
      if (!result.snapshot && settingsService.displayCurrency() !== 'NGN') {
        setSelected('NGN');
        settingsService.saveDisplayCurrency('NGN');
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  const setCurrency = useCallback(
    (next: DisplayCurrency) => {
      if (next !== 'NGN' && !snapshot) return;
      setSelected(next);
      settingsService.saveDisplayCurrency(next);
    },
    [snapshot],
  );
  const retry = useCallback(() => {
    setLoading(true);
    setAttempt((current) => current + 1);
  }, []);
  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, snapshot, loading, error, retry }}>
      {children}
    </CurrencyContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDisplayCurrency() {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error('useDisplayCurrency must be used inside DisplayCurrencyProvider');
  return value;
}
