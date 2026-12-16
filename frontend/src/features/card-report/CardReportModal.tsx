import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError } from '@/shared/api/client';
import { useNotice } from '@/shared/model';
import type { CardReportPayload } from '@/shared/types';
import { buttonStyles, panelStyles } from '@/shared/ui';
import styles from './CardReportModal.module.css';

export interface CardReportTarget {
  kind: CardReportPayload['kind'];
  sentence: string;
  answer: string;
  translation: string;
}

export function CardReportModal({
  target,
  onClose,
}: {
  target: CardReportTarget | null;
  onClose: () => void;
}) {
  const { note } = useNotice();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [reason, setReason] = useState<CardReportPayload['reason']>('translation');
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (target) {
      setReason('translation');
      setComment('');
      setStatus('');
      setBusy(false);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [target]);

  if (!target) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setStatus('Отправляем…');
    try {
      await api.reportCard({
        ...target,
        reason,
        comment: comment.trim(),
      });
      note('Сообщение об ошибке отправлено.');
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setStatus(err.message);
      } else {
        setStatus('Не удалось связаться с сервером. Попробуй ещё раз.');
      }
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={`${panelStyles.panel} ${styles.dialog}`}
      aria-labelledby="report-title"
      onCancel={(e) => {
        if (busy) e.preventDefault();
      }}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        <h3 id="report-title">Сообщить об ошибке</h3>
        <label>
          В чём проблема
          <select
            name="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value as CardReportPayload['reason'])}
          >
            <option value="translation">Перевод</option>
            <option value="answer">Проверка ответа</option>
            <option value="sentence">Английская фраза</option>
            <option value="other">Другое</option>
          </select>
        </label>
        <label>
          Комментарий
          <textarea
            name="comment"
            maxLength={400}
            rows={3}
            placeholder="Необязательно"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </label>
        <p className={styles.status} role="status">
          {status}
        </p>
        <div className={styles.actions}>
          <button type="button" className={buttonStyles.quietbtn} disabled={busy} onClick={onClose}>
            Отмена
          </button>
          <button type="submit" className={buttonStyles.primary} disabled={busy}>
            Отправить
          </button>
        </div>
      </form>
    </dialog>
  );
}
