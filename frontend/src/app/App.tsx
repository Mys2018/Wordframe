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
import { DictionaryPage } from '@/pages/dictionary';
import { GrammarPage } from '@/pages/grammar';
import { PracticePage } from '@/pages/practice';
import { SettingsPage } from '@/pages/settings';
import { StatsPage } from '@/pages/stats';
import { ThinkingPage } from '@/pages/thinking';
import { buttonStyles, panelStyles } from '@/shared/ui';
import { Header } from '@/widgets/header';
import { Hero } from '@/widgets/hero';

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
          {page === 'practice' && <PracticePage />}
          {page === 'dictionary' && <DictionaryPage />}
          {page === 'grammar' && <GrammarPage />}
          {page === 'thinking' && <ThinkingPage />}
          {page === 'stats' && <StatsPage />}
          {page === 'settings' && <SettingsPage />}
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
  );
}
