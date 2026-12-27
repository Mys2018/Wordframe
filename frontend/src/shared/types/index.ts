export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
export type ThinkingLevelFilter = 'all-levels' | 'A2' | 'B1' | 'B2' | 'C1';
export type PracticeMode = 'en-ru' | 'ru-en' | 'gap' | 'flash' | 'listen' | 'speak' | 'scramble';
export type TranslationDirection = 'en-ru' | 'ru-en';
export type AnswerFormat = 'choice' | 'typed';
export type SentenceStyle = 'standard' | 'complex';
export type ThinkingMode = 'en2en' | 'situation' | 'frame' | 'dialogue';
export type ThemeId = 'light' | 'sepia' | 'dark' | 'midnight' | 'ocean' | 'amethyst';
export type PageId = 'practice' | 'dictionary' | 'grammar' | 'thinking' | 'reading' | 'stats' | 'settings';
export type SpeechAccent = 'en-US' | 'en-GB';
export type ListeningSubMode = 'full' | 'cloze';

export interface DailyMeta {
  date: string;
  correct: number;
  maxCombo: number;
  thinking: number;
  goalBonusClaimed?: boolean;
}

export interface WordContext {
  sentence: string;
  translation: string;
  glosses?: string[];
}

export interface WordCard {
  id: string;
  level: string;
  part: string;
  word: string;
  ipa?: string;
  right: string;
  options: string[];
  legacyOptions?: string[];
  optionTranslations?: string[];
  reverseOptions?: string[];
  reverseTranslations?: string[];
  sentence: string;
  translation: string;
  hint?: string;
  phrasal?: boolean;
  collection?: string;
  contexts?: WordContext[];
  glosses?: string[];
  legacyPhrasal?: boolean;
  tags?: string[];
}

export interface GrammarExercise {
  id: string;
  sentence: string;
  cue: string;
  answers: string[];
  answerGloss?: string;
  translation?: string;
  glosses?: string[];
  explanation: string;
  topicId?: string;
}

export interface GrammarTopic {
  id: string;
  group: string;
  title: string;
  level: string;
  rule: string;
  examples: [string, string][];
  exercises: GrammarExercise[];
}

export interface GrammarVisual {
  example?: string[];
  formula?: string[];
  timeline?: {
    description: string;
    bars: [number, number][];
    dots: number[];
    reference: number;
  };
  relationship?: string[];
  description?: string;
}

export interface ThinkingEn2En {
  id: string;
  level: string;
  word: string;
  part?: string;
  definition: string;
  clue: string;
  options: string[];
  noteRu?: string;
  isAi?: boolean;
}

export interface ThinkingSituation {
  id: string;
  level: string;
  prompt: string;
  goal?: string;
  chunks?: string[];
  models: string[];
  noteRu?: string;
  isAi?: boolean;
}

export interface ThinkingFrame {
  id: string;
  level: string;
  frame: string;
  frameMeaning: string;
  source: string;
  sourceRu?: string;
  task?: string;
  models: string[];
  noteRu?: string;
  isAi?: boolean;
}

export interface ThinkingData {
  en2en: ThinkingEn2En[];
  situations: ThinkingSituation[];
  frames: ThinkingFrame[];
}

export interface ChunkDetail {
  phrase: string;
  translationRu: string;
  example: string;
  exampleRu: string;
}

export interface ThinkingEvalResult {
  score: number;
  verdict: string;
  corrected?: string;
  native?: string;
  calque?: string;
  chunks?: string[];
  chunkDetails?: ChunkDetail[];
  quotaCharged?: number | null;
}

export interface SavedCalque {
  id: string;
  date: string;
  prompt: string;
  userAnswer: string;
  calque: string;
  native: string;
  resolved?: boolean;
}

export interface DialogueMessage {
  role: 'assistant' | 'user';
  text: string;
  textRu?: string;
  quickCorrection?: string;
}

export interface DialogueTurnResponse {
  reply: string;
  replyRu: string;
  nudge: string;
  quickCorrection: string;
  done: boolean;
  quotaCharged?: number | null;
}

export interface DialogueSummaryResult {
  score: number;
  verdict: string;
  highlights: string[];
  improvements: Array<{ original: string; better: string; noteRu: string }>;
  calques: string[];
  chunks: ChunkDetail[];
  quotaCharged?: number | null;
}

export interface ReadingStoryResult {
  title: string;
  titleRu: string;
  paragraphs: Array<{ en: string; ru: string }>;
  wordGlosses: Record<string, string>;
  questions: Array<{
    question: string;
    options: string[];
    explanationRu: string;
  }>;
  quotaCharged?: number | null;
}

export interface WordRecord {
  n: number;
  ok: number;
  reviewStage?: number;
  reviewDue?: number;
  ease?: number;
  interval?: number;
  updatedAt?: number;
}

export interface Assessment {
  kind: 'exact' | 'alias' | 'typo' | 'other-sense' | 'wrong';
  expected?: string;
}

export interface SessionState {
  ids: string[];
  pos: number;
  answers: Record<string, number>;
  responses?: Record<string, string>;
  assessments?: Record<string, Assessment>;
  contexts?: Record<string, number | 'ai'>;
  layouts?: Record<string, number[]>;
  aiContexts?: Record<string, WordContext>;
  aiGaps?: Record<string, GrammarExercise>;
  repairedPhrasal?: Record<string, boolean>;
  flashFlipped?: boolean;
  draft?: string;
  direction?: TranslationDirection;
  format?: AnswerFormat;
  isMix?: boolean;
  itemModes?: Record<string, PracticeMode>;
}

export interface ThinkingSessionState {
  mode: ThinkingMode;
  level: ThinkingLevelFilter;
  items: (ThinkingEn2En | ThinkingSituation | ThinkingFrame)[];
  pos: number;
  answers: Record<string, number>;
  responses: Record<string, string>;
  assessments: Record<string, Assessment>;
  layouts: Record<string, number[]>;
  chunksOpen: Record<string, boolean>;
  sourceRuOpen: Record<string, boolean>;
  revealed: Record<string, boolean>;
  evaluations: Record<string, ThinkingEvalResult>;
  evalErrors: Record<string, string>;
  counted: Record<string, boolean>;
}

export interface AppState {
  level: string;
  part: string;
  mode: PracticeMode;
  direction: TranslationDirection;
  answerFormat: AnswerFormat;
  gapTopic: string;
  saved: string[];
  sessions: Record<string, SessionState>;
  records: Record<string, WordRecord>;
  days: Record<string, number>;
  review: SessionState | null;
  aiCards: WordCard[];
  aiDeckIds: string[];
  aiDeckFilter?: { level: string; part: string };
  activeAiDeck: boolean;
  gapCount: number;
  aiGapHistory: string[];
  infinite: boolean;
  includeCasualties: boolean;
  sentenceStyle: SentenceStyle;
  aiTheme: string;
  dailyReview: SessionState | null;
  dailyGoal: number;
  speechRate: number;
  speechAccent: SpeechAccent;
  autoSpeak: boolean;
  customAliases: Record<string, string[]>;
  customCards: WordCard[];
  wordTags: Record<string, string[]>;
  xp: number;
  combo: number;
  bestCombo: number;
  dailyMeta: DailyMeta;
  unlockedAchievements: string[];
  thinkingDone: Record<string, number>;
  thinkingMode: ThinkingMode;
  thinkingLevel: ThinkingLevelFilter;
  thinkingEnFormat: AnswerFormat;
  thinkingAiItems: Record<ThinkingMode, (ThinkingEn2En | ThinkingSituation | ThinkingFrame)[]>;
  savedCalques: SavedCalque[];
  streakFreezes: number;
  frozenDays: string[];
  placementDone: boolean;
  listeningMode: ListeningSubMode;
}

export interface AppConfig {
  accounts: boolean;
  quota: boolean;
  localSettings: boolean;
  aiEnabled: boolean;
  aiBatch: boolean;
  aiCount: boolean;
  aiC1: boolean;
  aiGapBatch: boolean;
  customAi: boolean;
  cardReport: boolean;
  thinkingAi: boolean;
  thinkingDialogue?: boolean;
  readingStory?: boolean;
}

export interface AccountUser {
  id: number;
  name: string;
}

export interface AiModelInfo {
  id: string;
  label: string;
  speed: 'fast' | 'balanced' | string;
}

export interface AiQuotaInfo {
  limit: number;
  remaining: number;
  resetsAt: number | null;
  allowed?: boolean;
}

export interface AiSettings {
  configured: boolean;
  keySource?: 'shared' | 'personal';
  hasPersonalKey?: boolean;
  model: string;
  models: AiModelInfo[];
  quota?: AiQuotaInfo | null;
}

export interface CustomAiConfig {
  enabled: boolean;
  format: 'openai' | 'anthropic';
  endpoint: string;
  model: string;
  key: string;
  persist?: boolean;
}

export interface ContentBootstrap {
  words: WordCard[];
  glosses: Record<string, string[]>;
  levels: string[];
  authoredDistractors: Record<string, string[]>;
  grammarTopics: GrammarTopic[];
  grammarVisuals: Record<string, GrammarVisual>;
  thinkingData: ThinkingData;
}

export interface CardReportPayload {
  kind: 'vocabulary' | 'context' | 'gap';
  reason: 'translation' | 'answer' | 'sentence' | 'other';
  sentence: string;
  answer: string;
  translation: string;
  comment: string;
}

export type GlossTarget =
  | { kind: 'word'; wordId: string; index: number | 'target'; contextIndex: number | 'ai' }
  | { kind: 'gap'; exerciseId: string; index: number | 'answer' }
  | { kind: 'grammar-ai'; topicId: string; exampleIndex: number; glossIndex: number };
