import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Notice } from '@/shared/ui/Notice';

interface NoticeContextValue {
  note: (message: string) => void;
}

const NoticeContext = createContext<NoticeContextValue | null>(null);

export function NoticeProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<number | undefined>(undefined);

  const note = useCallback((msg: string) => {
    setMessage(msg);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setMessage(null), 2800);
  }, []);

  return (
    <NoticeContext.Provider value={{ note }}>
      {children}
      <Notice message={message} />
    </NoticeContext.Provider>
  );
}

export function useNotice(): NoticeContextValue {
  const ctx = useContext(NoticeContext);
  if (!ctx) throw new Error('useNotice must be used inside NoticeProvider');
  return ctx;
}
