import styles from './Notice.module.css';

export function Notice({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className={styles.notice} role="status">
      {message}
    </div>
  );
}
