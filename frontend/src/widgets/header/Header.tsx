import { useEffect, useRef, useState } from 'react';
import { useAppState, useAuth, useContent } from '@/entities/session';
import { QuotaWidget } from '@/features/ai-quota';
import { Icon, type IconName } from '@/shared/ui';
import type { PageId } from '@/shared/types';
import styles from './Header.module.css';

const NAV_ITEMS: { id: PageId; href: string; label: string; icon: IconName }[] = [
  { id: 'practice', href: '#practice', label: 'Тренажёр', icon: 'layers' },
  { id: 'dictionary', href: '#dictionary', label: 'Словарь', icon: 'book' },
  { id: 'grammar', href: '#grammar', label: 'Грамматика', icon: 'grammar' },
  { id: 'thinking', href: '#thinking', label: 'Мышление', icon: 'brain' },
  { id: 'reading', href: '#reading', label: 'Чтение', icon: 'file-text' },
  { id: 'stats', href: '#stats', label: 'Прогресс', icon: 'chart' },
];

export function Header() {
  const { page, syncStatus } = useAppState();
  const { config } = useContent();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className={styles.header}>
      <div className={styles.navwrap} ref={wrapRef}>
        <a className={styles.brand} href="#practice" aria-label="Wordframe — тренажёр">
          <span className={styles.mark}>
            <b />
            <b />
            <b />
            <b />
            <b />
          </span>
          Wordframe
        </a>

        <nav
          id="main-nav"
          aria-label="Разделы"
          className={`${styles.nav} ${menuOpen ? styles.navOpen : ''}`}
          onClick={(e) => {
            const target = e.target as HTMLElement;
            if (target.closest('a,button') && !target.closest('[data-quota-wrap]')) {
              setMenuOpen(false);
            }
          }}
        >
          {NAV_ITEMS.map((item) => {
            const active = page === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                data-nav={item.id}
                aria-current={active ? 'page' : undefined}
                className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}
              >
                <Icon name={item.icon} />
                {item.label}
              </a>
            );
          })}

          {user && config.quota && (
            <div className={styles.quotaSlot} data-quota-wrap="1">
              <QuotaWidget />
            </div>
          )}

          {user && syncStatus !== 'idle' && syncStatus !== 'saved' && (
            <span
              role="status"
              title={
                syncStatus === 'saving'
                  ? 'Сохраняем прогресс…'
                  : syncStatus === 'offline'
                    ? 'Нет сети — прогресс сохраняется локально'
                    : 'Ошибка синхронизации — повторим позже'
              }
              style={{
                fontSize: '12px',
                fontWeight: 600,
                padding: '4px 9px',
                borderRadius: '999px',
                background: syncStatus === 'error' ? 'var(--bad-bg)' : 'var(--warn-bg)',
                color: syncStatus === 'error' ? 'var(--bad-ink)' : 'var(--warn-ink)',
                whiteSpace: 'nowrap',
              }}
            >
              {syncStatus === 'saving' ? 'Сохранение…' : syncStatus === 'offline' ? 'Офлайн' : 'Не сохранено'}
            </span>
          )}

          {config.localSettings && (
            <a
              href="#settings"
              data-nav="settings"
              title="Настройки"
              aria-label="Настройки"
              aria-current={page === 'settings' ? 'page' : undefined}
              className={`${styles.navIcon} ${styles.settingsLink} ${page === 'settings' ? styles.navIconActive : ''}`}
            >
              <Icon name="settings" />
              <span className={styles.navIconLabel}>Настройки</span>
            </a>
          )}

          {user && (
            <button
              type="button"
              className={`${styles.navIcon} ${styles.logoutBtn}`}
              aria-label={`Выйти из аккаунта ${user.name}`}
              title="Выйти из аккаунта"
              onClick={() => void logout()}
            >
              <Icon name="logout" />
              <span className={styles.navIconLabel}>Выйти</span>
            </button>
          )}
        </nav>

        <button
          ref={toggleRef}
          type="button"
          className={styles.menuToggle}
          aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span />
          <span />
          <span />
        </button>

        {!config.localSettings && (
          <span className={styles.lang}>
            <Icon name="globe" /> EN <span>/</span> RU
          </span>
        )}
      </div>
    </header>
  );
}
