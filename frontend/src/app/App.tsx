import { lazy, Suspense } from 'react';
import {
  AiProvider,
  AppStateProvider,
  AuthProvider,
  ContentProvider,
  GlossProvider,
  NoticeProvider,
  useAppState,
  useAuth,
  useContent,
} from '@/app/providers';
import { AuthOverlay } from '@/features/auth';
import { PracticePage } from '@/pages/practice';
import { ErrorBoundary, buttonStyles, panelStyles } from '@/shared/ui';
import { Header } from '@/widgets/header';
import { Hero } from '@/widgets/hero';

const DictionaryPage = lazy(() =>
  import('@/pages/dictionary').then((m) => ({ default: m.DictionaryPage }))
);
const GrammarPage = lazy(() =>
  import('@/pages/grammar').then((m) => ({ default: m.GrammarPage }))
);
const ThinkingPage = lazy(() =>
  import('@/pages/thinking').then((m) => ({ default: m.ThinkingPage }))
);
const StatsPage = lazy(() =>
  import('@/pages/stats').then((m) => ({ default: m.StatsPage }))
);
const SettingsPage = lazy(() =>
  import('@/pages/settings').then((m) => ({ default: m.SettingsPage }))
);

function AppShell() {
  const { loading: contentLoading, error: contentError, reload: reloadContent } = useContent();
  const { loading: authLoading, error: authError, requiresAuth } = useAuth();
  const { page } = useAppState();

  if (contentError || authError) {
    return (
      <main className="wf-main">
        <div className={`${panelStyles.panel} ${panelStyles.sidebox}`}>
          <p>{contentError ?? authError}</p>
          <button
            type="button"
            className={buttonStyles.primary}
            onClick={() => (contentError ? reloadContent() : window.location.reload())}
          >
            Повторить
          </button>
        </div>
      </main>
    );
  }

  if (contentLoading || authLoading) {
    return (
      <main className="wf-main">
        <div className={`${panelStyles.panel} ${panelStyles.sidebox}`}>Загрузка Wordframe…</div>
      </main>
    );
  }

  if (requiresAuth) {
    return <AuthOverlay />;
  }

  return (
    <>
      <Header />
      <main className="wf-main">
        <Hero />
        <div id="view">
          <ErrorBoundary>
            <Suspense
              fallback={
                <div className={`${panelStyles.panel} ${panelStyles.sidebox}`}>Загрузка раздела…</div>
              }
            >
              {page === 'practice' && <PracticePage />}
              {page === 'dictionary' && <DictionaryPage />}
              {page === 'grammar' && <GrammarPage />}
              {page === 'thinking' && <ThinkingPage />}
              {page === 'stats' && <StatsPage />}
              {page === 'settings' && <SettingsPage />}
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>
      <footer className="wf-footer">
        <b>Wordframe</b>
        <span>English vocabulary studio</span>
      </footer>
    </>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <NoticeProvider>
        <ContentProvider>
          <AuthProvider>
            <AppStateProvider>
              <AiProvider>
                <GlossProvider>
                  <AppShell />
                </GlossProvider>
              </AiProvider>
            </AppStateProvider>
          </AuthProvider>
        </ContentProvider>
      </NoticeProvider>
    </ErrorBoundary>
  );
}
