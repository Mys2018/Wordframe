import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppState, useContent } from '@/entities/session';
import { cardReportData, currentContext } from '@/entities/word';
import type { CardReportTarget } from '@/features/card-report';
import { computeListeningDiff } from '@/features/exercise-listen';
import { cleared, getWordIpa, normalizeDictation, speakText } from '@/shared/lib';
import { useNotice } from '@/shared/model';
import type { SessionState, WordCard } from '@/shared/types';
import { buttonStyles, Icon, LookupPhrase, panelStyles } from '@/shared/ui';
import cardStyles from '@/features/exercise-translation/TranslationCard.module.css';
import styles from './SpeakingCard.module.css';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as (new () => SpeechRecognitionLike) | null;
}

/**
 * Balanced F1 match ratio over word tokens (penalizes BOTH missing and extra words).
 */
export function computeSpeakingF1(expected: string, actual: string): number {
  const expectedTokens = normalizeDictation(expected).split(/\s+/).filter(Boolean);
  const actualTokens = normalizeDictation(actual).split(/\s+/).filter(Boolean);
  if (!expectedTokens.length || !actualTokens.length) return 0;
  const diff = computeListeningDiff(expected, actual);
  const sameCount = diff.filter((t) => t.kind === 'same').length;
  if (sameCount === 0) return 0;
  const precision = sameCount / actualTokens.length;
  const recall = sameCount / expectedTokens.length;
  return (2 * precision * recall) / (precision + recall);
}

function supportsSelfRecording(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  );
}

interface SpeakingCardProps {
  session: SessionState;
  card: WordCard;
  onNext: () => void;
  onReport?: (target: CardReportTarget) => void;
  endsWorkout: boolean;
}

export function SpeakingCard({ session, card, onNext, onReport, endsWorkout }: SpeakingCardProps) {
  const { config, glosses } = useContent();
  const { state, answerCard, saveWord, updateState } = useAppState();
  const { note } = useNotice();

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [lastScore, setLastScore] = useState<number | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Local self-recording shadowing state
  const [recording, setRecording] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const recordingUrlRef = useRef<string | null>(null);

  const RecognitionCtor = useMemo(() => getSpeechRecognitionCtor(), []);
  const canSelfRecord = useMemo(() => supportsSelfRecording(), []);
  const context = currentContext(card, session);
  const targetSentence = cleared(context.sentence);
  const ipa = getWordIpa(card.word, card.ipa);
  const value = session.answers[card.id];
  const answered = value !== undefined;
  const saved = state.saved.includes(card.id);
  const entered = session.responses?.[card.id] ?? transcript;
  const reportPayload = config.cardReport ? cardReportData(session, card, false) : null;
  const sentenceGlosses = context.glosses ?? glosses[card.sentence];

  const stopSelfRecordingStream = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }
    mediaRecorderRef.current = null;
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) track.stop();
      mediaStreamRef.current = null;
    }
    setRecording(false);
  };

  useEffect(() => {
    setTranscript('');
    setLastScore(null);
    setListening(false);
    stopSelfRecordingStream();
    if (recordingUrlRef.current) {
      URL.revokeObjectURL(recordingUrlRef.current);
      recordingUrlRef.current = null;
    }
    setRecordingUrl(null);
    if (state.autoSpeak && !answered) {
      speakText(targetSentence, state.speechRate, undefined, state.speechAccent);
    }
    return () => {
      const rec = recognitionRef.current;
      if (rec) {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        try {
          rec.stop();
        } catch {}
        recognitionRef.current = null;
      }
      stopSelfRecordingStream();
      if (recordingUrlRef.current) {
        URL.revokeObjectURL(recordingUrlRef.current);
        recordingUrlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id]);

  const startRecognition = () => {
    if (!RecognitionCtor) return;
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setListening(false);
      return;
    }
    window.speechSynthesis?.cancel();
    const rec = new RecognitionCtor();
    rec.lang = state.speechAccent;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;
    setListening(true);

    rec.onresult = (event) => {
      if (recognitionRef.current !== rec) return;
      const text = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
      setTranscript(text);
    };
    rec.onerror = (event) => {
      if (recognitionRef.current !== rec) return;
      setListening(false);
      if (event.error === 'not-allowed') {
        note('Доступ к микрофону запрещён в браузере.');
      } else if (event.error && event.error !== 'no-speech' && event.error !== 'aborted') {
        note('Не удалось распознать речь. Попробуй ещё раз.');
      }
    };
    rec.onend = () => {
      if (recognitionRef.current !== rec) return;
      setListening(false);
    };
    try {
      rec.start();
    } catch {
      setListening(false);
      note('Не удалось запустить запись с микрофона.');
    }
  };

  const toggleSelfRecord = async () => {
    if (!canSelfRecord) return;
    if (recording) {
      stopSelfRecordingStream();
      return;
    }
    try {
      window.speechSynthesis?.cancel();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        if (mediaStreamRef.current) {
          for (const track of mediaStreamRef.current.getTracks()) track.stop();
          mediaStreamRef.current = null;
        }
        if (chunksRef.current.length > 0) {
          if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          const nextUrl = URL.createObjectURL(blob);
          recordingUrlRef.current = nextUrl;
          setRecordingUrl(nextUrl);
        }
        setRecording(false);
      };
      recorder.start();
      setRecording(true);
    } catch {
      note('Не удалось получить доступ к микрофону для записи.');
      setRecording(false);
    }
  };

  const handleCheck = () => {
    const clean = transcript.trim();
    if (!clean) {
      note('Сначала произнеси фразу в микрофон.');
      return;
    }
    const f1 = computeSpeakingF1(targetSentence, clean);
    setLastScore(Math.round(f1 * 100));
    answerCard(f1 >= 0.8 ? 0 : 1, clean);
  };

  const diffTokens =
    answered && value === 1 && entered ? computeListeningDiff(targetSentence, entered) : [];

  return (
    <section className={`${panelStyles.panel} ${cardStyles.exercise}`}>
      <div className={cardStyles.cardtop}>
        <span className={panelStyles.counter}>
          <strong>{card.level}</strong> Карточка {session.pos + 1} / {session.ids.length}
        </span>
        <div className={panelStyles.tools}>
          <button
            type="button"
            className={`${buttonStyles.iconbtn} ${saved ? buttonStyles.saved : ''}`}
            aria-label={saved ? 'Убрать из словаря' : 'Сохранить в словарь'}
            title={saved ? 'Убрать из словаря' : 'Сохранить в словарь'}
            aria-pressed={saved}
            onClick={() => saveWord(card.id)}
          >
            <Icon name="save" />
          </button>
          {reportPayload && onReport && (
            <button
              type="button"
              className={buttonStyles.iconbtn}
              aria-label="Сообщить об ошибке"
              title="Сообщить об ошибке"
              onClick={() => onReport(reportPayload)}
            >
              <Icon name="flag" />
            </button>
          )}
        </div>
      </div>

      <div className={`${cardStyles.prompt} ${styles.speakPrompt}`}>
        <p className={cardStyles.phrase} lang="en">
          <LookupPhrase
            sentence={context.sentence}
            glosses={sentenceGlosses}
            targetGloss={card.right}
            answered={true}
          />
        </p>
        <p className={panelStyles.meta}>
          {context.translation}
          {ipa ? <span className={styles.ipaTag}> · {ipa}</span> : null}
        </p>

        <div className={styles.speakControls}>
          <button
            type="button"
            className={`${buttonStyles.quietbtn} ${styles.speakBtn}`}
            onClick={() => speakText(targetSentence, state.speechRate, note, state.speechAccent)}
          >
            <Icon name="volume" /> Прослушать образец
          </button>
          {RecognitionCtor && !answered && (
            <button
              type="button"
              className={`${buttonStyles.quietbtn} ${styles.speakBtn} ${listening ? styles.speakActive : ''}`}
              aria-pressed={listening}
              onClick={startRecognition}
            >
              <Icon name="mic" /> {listening ? 'Слушаю… Нажми стоп' : 'Произнести фразу'}
            </button>
          )}
          {canSelfRecord && (
            <button
              type="button"
              className={`${buttonStyles.quietbtn} ${styles.speakBtn} ${recording ? styles.speakActive : ''}`}
              aria-pressed={recording}
              onClick={() => void toggleSelfRecord()}
            >
              <Icon name="mic" /> {recording ? 'Стоп записи' : 'Записать себя'}
            </button>
          )}
        </div>

        {recordingUrl && (
          <div className={styles.selfAudioWrap}>
            <span className={panelStyles.meta}>Твоя запись (локально в браузере):</span>
            <audio controls src={recordingUrl} className={styles.selfAudio} />
          </div>
        )}

        {!RecognitionCtor && (
          <div className={styles.speakUnsupported}>
            Распознавание речи не поддерживается этим браузером (используй Chrome, Edge или Safari).{' '}
            <button
              type="button"
              className={buttonStyles.textbtn}
              onClick={() => updateState((prev) => ({ ...prev, mode: 'listen' }))}
            >
              Перейти в Аудирование
            </button>
          </div>
        )}

        {!answered && transcript && (
          <div className={styles.speakTranscript}>
            <span className={panelStyles.meta}>Распознано: </span>
            <span lang="en">{transcript}</span>
          </div>
        )}
      </div>

      {answered ? (
        <div
          className={`${cardStyles.feedback} ${value === 0 ? cardStyles.feedbackOk : value === 1 ? cardStyles.feedbackBad : ''}`}
          role="status"
        >
          <b>
            {value === 0
              ? `Отличное произношение!${lastScore !== null ? ` (${lastScore}%)` : ''}`
              : value === -1
                ? 'Карточка пропущена.'
                : `Есть расхождения с образцом.${lastScore !== null ? ` (${lastScore}%)` : ''}`}
          </b>
          {value === 1 && diffTokens.length > 0 && (
            <div className={styles.speakDiff} lang="en" aria-label="Сравнение с образцом">
              {diffTokens.map((tok, idx) => (
                <span key={idx}>
                  {tok.kind === 'same' ? (
                    tok.text
                  ) : tok.kind === 'miss' ? (
                    <ins className={styles.diffMiss} title="Пропущено">
                      {tok.text}
                    </ins>
                  ) : (
                    <del className={styles.diffExtra} title="Услышано иначе">
                      {tok.text}
                    </del>
                  )}
                </span>
              ))}
            </div>
          )}
          {entered && (
            <small>
              Твой вариант — <span lang="en">{entered}</span>
            </small>
          )}
        </div>
      ) : (
        <div className={cardStyles.actions}>
          {RecognitionCtor ? (
            <button
              type="button"
              className={buttonStyles.primary}
              disabled={!transcript.trim()}
              onClick={handleCheck}
            >
              Проверить
            </button>
          ) : (
            <span />
          )}
          <button type="button" className={buttonStyles.textbtn} onClick={() => answerCard(-1)}>
            Пропустить <Icon name="skip" />
          </button>
        </div>
      )}

      {answered && (
        <div className={cardStyles.actions}>
          <span />
          <button type="button" className={buttonStyles.primary} onClick={onNext}>
            {endsWorkout ? 'Итоги' : 'Дальше'}
            <Icon name="arrow" />
          </button>
        </div>
      )}
    </section>
  );
}
