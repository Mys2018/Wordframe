import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

interface GlossContextValue {
  openGloss: (anchorEl: HTMLElement, text: string) => void;
  closeGloss: () => void;
  toggleGloss: (anchorEl: HTMLElement, text: string) => void;
  activeAnchor: HTMLElement | null;
}

const GlossContext = createContext<GlossContextValue | null>(null);

export function GlossProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState<string | null>(null);
  const activeAnchorRef = useRef<HTMLElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);

  const closeGloss = useCallback(() => {
    const anchor = activeAnchorRef.current;
    if (anchor) {
      anchor.classList.remove('chosen');
      anchor.setAttribute('aria-pressed', 'false');
      anchor.removeAttribute('aria-describedby');
      activeAnchorRef.current = null;
    }
    setText(null);
  }, []);

  const positionGloss = useCallback(() => {
    const anchor = activeAnchorRef.current;
    const bubble = bubbleRef.current;
    if (!anchor || !bubble || !anchor.isConnected) {
      if (anchor && !anchor.isConnected) closeGloss();
      return;
    }
    const rect = anchor.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    if (rect.bottom <= 0 || rect.top >= clientHeight) {
      closeGloss();
      return;
    }
    const { width, height } = bubble.getBoundingClientRect();
    const gap = 9;
    const margin = 8;
    const center = rect.left + rect.width / 2;
    const left = Math.max(margin, Math.min(center - width / 2, clientWidth - width - margin));
    const fitsAbove = rect.top >= height + gap + margin;
    const above = fitsAbove || rect.top > clientHeight - rect.bottom;
    const top = above ? rect.top - height - gap : rect.bottom + gap;
    bubble.style.left = `${left}px`;
    bubble.style.top = `${Math.max(margin, Math.min(top, clientHeight - height - margin))}px`;
    bubble.style.setProperty('--arrow-x', `${Math.max(10, Math.min(width - 10, center - left))}px`);
    bubble.classList.toggle('below-word', !above);
  }, [closeGloss]);

  const openGloss = useCallback(
    (anchorEl: HTMLElement, glossText: string) => {
      closeGloss();
      if (!glossText) return;
      activeAnchorRef.current = anchorEl;
      anchorEl.classList.add('chosen');
      anchorEl.setAttribute('aria-pressed', 'true');
      anchorEl.setAttribute('aria-describedby', 'word-translation');
      setText(glossText);
    },
    [closeGloss]
  );

  const toggleGloss = useCallback(
    (anchorEl: HTMLElement, glossText: string) => {
      if (activeAnchorRef.current === anchorEl) {
        closeGloss();
      } else {
        openGloss(anchorEl, glossText);
      }
    },
    [closeGloss, openGloss]
  );

  useLayoutEffect(() => {
    if (text !== null) positionGloss();
  }, [positionGloss, text]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('.lookup')) {
        closeGloss();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeGloss();
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', positionGloss, { passive: true });
    window.addEventListener('resize', positionGloss);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', positionGloss);
      window.removeEventListener('resize', positionGloss);
    };
  }, [closeGloss, positionGloss]);

  return (
    <GlossContext.Provider
      value={{
        openGloss,
        closeGloss,
        toggleGloss,
        activeAnchor: activeAnchorRef.current,
      }}
    >
      {children}
      <div
        ref={bubbleRef}
        id="word-translation"
        className="gloss-bubble"
        role="tooltip"
        lang="ru"
        hidden={text === null}
      >
        {text}
      </div>
    </GlossContext.Provider>
  );
}

export function useGloss(): GlossContextValue {
  const ctx = useContext(GlossContext);
  if (!ctx) throw new Error('useGloss must be used inside GlossProvider');
  return ctx;
}
