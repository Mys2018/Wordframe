import { useState, type FormEvent } from 'react';
import { useAuth } from '@/entities/session';
import { Icon, buttonStyles } from '@/shared/ui';
import styles from './AuthOverlay.module.css';

export function AuthOverlay() {
  const { login, register, enterGuestMode } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const trimmedName = name.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,32}$/.test(trimmedName)) {
      setError('Логин: 3–32 символа (латиница a–z, цифры или _).');
      return;
    }
    if (password.length < 10 || password.length > 128) {
      setError('Пароль должен содержать от 10 до 128 символов.');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setError('Пароли не совпадают.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        await login(trimmedName, password);
      } else {
        await register(trimmedName, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Нет связи с сервером.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.overlay}>
      <section className={styles.panel}>
        <span className={styles.brand}>Wordframe</span>
        <h1>Английский в контексте</h1>
        <p>
          {mode === 'login'
            ? 'Войди, чтобы продолжить обучение на любом устройстве.'
            : 'Создай аккаунт, чтобы сохранять словарь, серию дней и прогресс.'}
        </p>
        <div className={styles.tabs}>
          <button
            type="button"
            aria-pressed={mode === 'login'}
            onClick={() => switchMode('login')}
          >
            Вход
          </button>
          <button
            type="button"
            aria-pressed={mode === 'register'}
            onClick={() => switchMode('register')}
          >
            Регистрация
          </button>
        </div>
        <form className={styles.form} noValidate onSubmit={handleSubmit}>
          <label>
            Логин
            <input
              name="name"
              autoComplete="username"
              maxLength={32}
              placeholder="Латинские буквы, цифры или _"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {mode === 'register' && (
              <small className={styles.hint}>3–32 символа: a–z, 0–9 или _</small>
            )}
          </label>
          <label>
            Пароль
            <div className={styles.passwordWrap}>
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                maxLength={128}
                placeholder="Минимум 10 символов"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className={styles.eyeBtn}
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                onClick={() => setShowPassword((v) => !v)}
              >
                <Icon name={showPassword ? 'eye-off' : 'eye'} />
              </button>
            </div>
            {mode === 'register' && (
              <small className={styles.hint}>От 10 до 128 символов</small>
            )}
          </label>
          {mode === 'register' && (
            <label>
              Повтори пароль
              <input
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                maxLength={128}
                placeholder="Введи пароль ещё раз"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>
          )}
          <p className={styles.error} role="alert">
            {error}
          </p>
          <button className={buttonStyles.primary} type="submit" disabled={busy}>
            {mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </button>
        </form>
        <div className={styles.guestRow}>
          <button
            type="button"
            className={`${buttonStyles.quietbtn} ${styles.guestBtn}`}
            onClick={enterGuestMode}
          >
            Попробовать без регистрации
          </button>
          <small className={styles.hint}>
            Гостевой режим сохраняет прогресс локально и позволяет перенести его в аккаунт позже.
          </small>
        </div>
      </section>
    </div>
  );
}
