import { useState, type FormEvent } from 'react';
import { useAuth } from '@/entities/session';
import { useNotice } from '@/shared/model';
import { buttonStyles, panelStyles } from '@/shared/ui';
import styles from './AccountSecurity.module.css';

export function AccountSecurity() {
  const { user, changePassword, logoutAll, deleteAccount } = useAuth();
  const { note } = useNotice();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [delBusy, setDelBusy] = useState(false);

  if (!user) return null;

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (pwBusy) return;
    if (newPassword.length < 10) {
      note('Новый пароль должен быть не короче 10 символов.');
      return;
    }
    if (newPassword !== confirmPassword) {
      note('Пароли не совпадают.');
      return;
    }
    setPwBusy(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      note('Пароль обновлён. Остальные сессии завершены.');
    } catch (err) {
      note(err instanceof Error ? err.message : 'Не удалось сменить пароль.');
    } finally {
      setPwBusy(false);
    }
  };

  const handleLogoutAll = async () => {
    if (!window.confirm('Выйти из аккаунта на всех устройствах?')) return;
    try {
      await logoutAll();
    } catch (err) {
      note(err instanceof Error ? err.message : 'Не удалось завершить сессии.');
    }
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (delBusy || !deletePassword) return;
    if (!window.confirm('Удалить аккаунт и весь облачный прогресс безвозвратно?')) return;
    setDelBusy(true);
    try {
      await deleteAccount(deletePassword);
    } catch (err) {
      note(err instanceof Error ? err.message : 'Не удалось удалить аккаунт.');
      setDelBusy(false);
    }
  };

  return (
    <section className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.panel}`} aria-label="Аккаунт и безопасность">
      <div className={styles.heading}>
        <h3>Аккаунт ({user.name})</h3>
        <p>Смена пароля, завершение всех сессий и удаление профиля.</p>
      </div>

      <form className={styles.form} onSubmit={handlePasswordSubmit}>
        <div className={styles.fieldsGrid}>
          <label className={styles.field}>
            Текущий пароль
            <input
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </label>
          <label className={styles.field}>
            Новый пароль (от 10 символов)
            <input
              type="password"
              autoComplete="new-password"
              minLength={10}
              maxLength={128}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>
          <label className={styles.field}>
            Повтори новый пароль
            <input
              type="password"
              autoComplete="new-password"
              minLength={10}
              maxLength={128}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>
        </div>
        <div className={styles.actions}>
          <button type="submit" className={buttonStyles.primary} disabled={pwBusy}>
            {pwBusy ? 'Сохраняем…' : 'Сменить пароль'}
          </button>
          <button type="button" className={buttonStyles.quietbtn} onClick={() => void handleLogoutAll()}>
            Выйти на всех устройствах
          </button>
        </div>
      </form>

      <hr className={styles.divider} />

      <div className={styles.dangerZone}>
        <h4>Удаление аккаунта</h4>
        <p>Действие необратимо: будут удалены профиль, прогресс, сессии и сохранённые ключи.</p>
        {!deleteOpen ? (
          <div>
            <button
              type="button"
              className={`${buttonStyles.quietbtn} ${styles.dangerBtn}`}
              onClick={() => setDeleteOpen(true)}
            >
              Удалить аккаунт…
            </button>
          </div>
        ) : (
          <form className={styles.deleteForm} onSubmit={handleDeleteAccount}>
            <label className={styles.field}>
              Подтверди паролем
              <input
                type="password"
                autoComplete="current-password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
              />
            </label>
            <div className={styles.actions}>
              <button
                type="submit"
                className={`${buttonStyles.quietbtn} ${styles.dangerBtn}`}
                disabled={delBusy}
              >
                {delBusy ? 'Удаляем…' : 'Подтвердить удаление'}
              </button>
              <button
                type="button"
                className={buttonStyles.quietbtn}
                onClick={() => {
                  setDeleteOpen(false);
                  setDeletePassword('');
                }}
              >
                Отмена
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
