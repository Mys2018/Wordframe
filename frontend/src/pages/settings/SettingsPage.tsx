import { CustomAiForm, PlusVibeSettings } from '@/features/ai-settings';
import { ThemeSwitcher } from '@/features/theme-switcher';
import { panelStyles } from '@/shared/ui';

export function SettingsPage() {
  return (
    <>
      <div className={panelStyles.rowhead}>
        <h2>Настройки</h2>
      </div>
      <ThemeSwitcher />
      <CustomAiForm />
      <PlusVibeSettings />
    </>
  );
}
