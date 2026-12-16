import { useState, type FormEvent } from 'react';
import { useAuth } from '@/entities/session';
import { buttonStyles } from '@/shared/ui';
import styles from './AuthOverlay.module.css';

export function AuthOverlay() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') {
        await login(name, password);
      } else {
        await register(name, password);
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
        <p>Войди, чтобы продолжить обучение на любом устройстве.</p>
        <div className={styles.tabs}>
          <button
            type="button"
            aria-pressed={mode === 'login'}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Вход
          </button>
          <button
            type="button"
            aria-pressed={mode === 'register'}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Регистрация
          </button>
        </div>
        <form className={styles.form} onSubmit={handleSubmit}>
          <label>
            Логин
            <input
              name="name"
              autoComplete="username"
              required
              minLength={3}
              maxLength={32}
              placeholder="Латинские буквы и цифры"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Пароль
            <input
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={10}
              maxLength={128}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <p className={styles.error} role="alert">
            {error}
          </p>
          <button className={buttonStyles.primary} type="submit" disabled={busy}>
            {mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </button>
        </form>
      </section>
    </div>
  );
}
