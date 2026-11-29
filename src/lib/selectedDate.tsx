import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState as RNAppState } from 'react-native';
import { todayISO } from './calories';

interface SelectedDate {
  dateISO: string;
  setDateISO: (d: string) => void;
}

const Ctx = createContext<SelectedDate | null>(null);

// The day being viewed is shared by Dashboard, Meals and Exercise, like in
// MyNetDiary: pick "yesterday" on one and the others follow. When the app
// returns to the foreground on a new calendar day, a selection that was
// "today" moves to the new today.
export function SelectedDateProvider({ children }: { children: React.ReactNode }) {
  const [dateISO, setDateISO] = useState(todayISO());
  const lastToday = useRef(todayISO());

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (st) => {
      if (st !== 'active') return;
      const now = todayISO();
      if (now !== lastToday.current) {
        setDateISO((cur) => (cur === lastToday.current ? now : cur));
        lastToday.current = now;
      }
    });
    return () => sub.remove();
  }, []);

  const value = useMemo(() => ({ dateISO, setDateISO }), [dateISO]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSelectedDate(): SelectedDate {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSelectedDate must be used inside SelectedDateProvider');
  return v;
}
