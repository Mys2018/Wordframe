import { useEffect, useRef, useState } from 'react';
import { useAi, useAuth, useContent } from '@/entities/session';
import styles from './QuotaWidget.module.css';

function formatQuotaInfo(
  aiSettings: ReturnType<typeof useAi>['aiSettings'],
  usingCustomAi: boolean
): { message: string; percent: number } {
  if (!aiSettings) {
    return { message: 'Загрузка лимита…', percent: 100 };
  }
  if (usingCustomAi || aiSettings.keySource === 'personal') {
    return { message: 'Свой API или ключ: общий лимит не действует.', percent: 100 };
  }
  if (!aiSettings.configured) {
    return { message: 'Общий ключ пока не настроен.', percent: 100 };
  }
  const q = aiSettings.quota;
  if (!q) {
    return { message: '', percent: 100 };
  }
  if (!q.resetsAt || q.resetsAt <= Date.now()) {
    return {
      percent: 100,
      message: `Доступно ${q.limit} карточек.\nОсталось 100%.\nПериод начнётся при генерации.`,
    };
  }
  const percent = q.limit ? (100 * q.remaining) / q.limit : 0;
  const mins = Math.max(1, Math.ceil((q.resetsAt - Date.now()) / 60000));
  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;
  return {
    percent,
    message: `Осталось ${q.remaining} из ${q.limit} карточек.\nОсталось ${Math.round(percent * 10) / 10}%.\nОбновится через ${hours ? `${hours} ч ` : ''}${minutes} мин.`,
  };
}

export function QuotaWidget() {
  const { config } = useContent();
  const { user } = useAuth();
  const { aiSettings, usingCustomAi, refreshQuota } = useAi();
  const [open, setOpen] = useState(false);
  const [, setTick] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    const interval = window.setInterval(() => {
      setTick((t) => t + 1);
    }, 30000);
    return () => {
      document.removeEventListener('click', onDocClick);
      window.clearInterval(interval);
    };
  }, [open]);

  if (!user || !config.quota) return null;

  const { message, percent } = formatQuotaInfo(aiSettings, usingCustomAi);
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div className={styles.quotaWrap} ref={wrapRef}>
      <button
        className={styles.quotaButton}
        type="button"
        aria-label={message ? `Лимит ИИ. ${message}` : 'Лимит ИИ'}
        aria-expanded={open}
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) {
            void refreshQuota();
          }
        }}
      >
        <svg className={styles.quotaRing} aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">
          <circle
            className={styles.quotaRingTrack}
            cx="12"
            cy="12"
            r="8.5"
            fill="none"
            strokeWidth="3"
          />
          <circle
            className={styles.quotaRingFill}
            cx="12"
            cy="12"
            r="8.5"
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={100 - clamped}
            transform="rotate(-90 12 12)"
          />
        </svg>
        <span className={styles.quotaMobileLabel}>Лимит ИИ</span>
      </button>
      <div className={styles.quotaPopover} role="status" hidden={!open}>
        {message}
      </div>
    </div>
  );
}
