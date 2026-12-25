import { AccountSecurity } from '@/features/account-security';
import { CustomAiForm, PlusVibeSettings } from '@/features/ai-settings';
import { SpeechSettings } from '@/features/speech-settings';
import { ThemeSwitcher } from '@/features/theme-switcher';
import { panelStyles } from '@/shared/ui';

export function SettingsPage() {
  return (
    <>
      <div className={panelStyles.rowhead}>
        <h2>Настройки</h2>
      </div>
      <ThemeSwitcher />
      <SpeechSettings />
      <CustomAiForm />
      <PlusVibeSettings />
      <AccountSecurity />
    </>
  );
}
