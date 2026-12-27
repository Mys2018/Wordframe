import { shuffle } from '@/shared/lib';
import type {
  ThinkingData,
  ThinkingEn2En,
  ThinkingFrame,
  ThinkingLevelFilter,
  ThinkingMode,
  ThinkingSessionState,
  ThinkingSituation,
} from '@/shared/types';

export const thinkingLevels = ['A2', 'B1', 'B2', 'C1'] as const;

export const thinkingLevelLabels = new Map<ThinkingLevelFilter, string>([
  ['all-levels', 'Все уровни'],
  ...thinkingLevels.map((l): [ThinkingLevelFilter, string] => [l, l]),
]);

export const thinkingModes = new Map<ThinkingMode, { label: string; sub: string }>([
  ['en2en', { label: 'Без перевода', sub: 'EN → EN' }],
  ['situation', { label: 'Ситуация → Фраза', sub: 'Речь' }],
  ['frame', { label: 'Фреймы и перефраз', sub: 'Конструкции' }],
  ['dialogue', { label: 'Мини-диалог', sub: 'Ролевая' }],
]);

export interface DialogueScenario {
  id: string;
  level: 'A2' | 'B1' | 'B2' | 'C1';
  category: string;
  title: string;
  scenario: string;
  role: string;
  openingEn: string;
  openingRu: string;
  goal: string;
}

export const DIALOGUE_SCENARIOS: readonly DialogueScenario[] = [
  {
    id: 'cafe-wrong-order',
    level: 'A2',
    category: 'Сервис',
    title: 'Кофе не с тем молоком',
    scenario: 'You ordered an iced latte with oat milk, but the barista accidentally gave you a hot drink with regular milk.',
    role: 'Friendly barista in a busy coffee shop',
    openingEn: 'Here you go! One hot regular latte. Have a great day!',
    openingRu: 'Вот, пожалуйста! Один горячий обычный латте. Хорошего дня!',
    goal: 'Вежливо указать на ошибку и попросить переделать заказ.',
  },
  {
    id: 'hotel-checkin',
    level: 'B1',
    category: 'Поездки',
    title: 'Ранний заезд в отель',
    scenario: 'You arrived three hours before check-in time after a long flight and want to ask about leaving your bags or getting an early room.',
    role: 'Polite hotel receptionist',
    openingEn: "Welcome to Harborview Hotel! Checking in today? I'm afraid standard check-in starts at 3 pm.",
    openingRu: 'Добро пожаловать в отель Harborview! Вы заселяетесь сегодня? Боюсь, стандартное заселение с 15:00.',
    goal: 'Узнать про ранний заезд, оставить чемоданы и уточнить завтрак.',
  },
  {
    id: 'work-deadline',
    level: 'B1',
    category: 'Работа',
    title: 'Перенос дедлайна',
    scenario: 'A teammate expects your draft today, but a critical dependency slipped and you need one extra day.',
    role: 'Supportive but busy project manager',
    openingEn: "Hey! Just checking in — are we still on track to share the draft before 5 pm?",
    openingRu: 'Привет! Просто уточняю — мы всё ещё успеваем скинуть черновик до пяти?',
    goal: 'Спокойно объяснить причину задержки и предложить новый срок.',
  },
  {
    id: 'doctor-symptoms',
    level: 'B1',
    category: 'Здоровье',
    title: 'На приёме у врача',
    scenario: 'You have had a sore throat, fatigue, and mild fever for two days and are explaining your symptoms.',
    role: 'Calm general practitioner',
    openingEn: 'Hi, come on in. What seems to be bothering you today, and when did it start?',
    openingRu: 'Здравствуйте, проходите. Что вас сегодня беспокоит и когда это началось?',
    goal: 'Описать симптомы, длительность и спросить, что принимать.',
  },
  {
    id: 'restaurant-bill',
    level: 'A2',
    category: 'Сервис',
    title: 'Ошибка в счёте',
    scenario: 'You noticed an extra dessert on the restaurant bill that you never ordered.',
    role: 'Attentive waiter',
    openingEn: 'Hope you enjoyed everything! Here is your check whenever you are ready.',
    openingRu: 'Надеюсь, вам всё понравилось! Вот ваш счёт, когда будете готовы.',
    goal: 'Вежливо указать на лишнюю позицию и попросить оплату картой.',
  },
  {
    id: 'rent-apartment',
    level: 'B2',
    category: 'Повседневность',
    title: 'Поломка в съёмной квартире',
    scenario: 'The heating stopped working right before a cold weekend, and you are calling your landlord.',
    role: 'Slightly distracted landlord',
    openingEn: "Oh hi! What's going on? Everything alright at the apartment?",
    openingRu: 'О, привет! Что случилось? В квартире всё в порядке?',
    goal: 'Чётко описать срочность и договориться о времени визита мастера.',
  },
  {
    id: 'interview-strength',
    level: 'B2',
    category: 'Карьера',
    title: 'Сложный вопрос на собеседовании',
    scenario: 'An interviewer asks you about a mistake or disagreement you handled in a past project.',
    role: 'Sharp engineering manager conducting an interview',
    openingEn: 'Tell me about a time you disagreed with a teammate or manager on a decision. How did you handle it?',
    openingRu: 'Расскажите о случае, когда вы не согласились с коллегой или руководителем. Как вы справились?',
    goal: 'Ответить структурированно без самобичевания и показать вывод.',
  },
  {
    id: 'negotiate-scope',
    level: 'C1',
    category: 'Переговоры',
    title: 'Защита скоупа проекта',
    scenario: 'A client asks to add a major new feature at the last minute without changing the launch date or budget.',
    role: 'Demanding but reasonable client stakeholder',
    openingEn: "Before we ship next week, we'd really love to squeeze in the custom analytics dashboard too. Can we just make that happen?",
    openingRu: 'Перед релизом на следующей неделе мы бы очень хотели втиснуть ещё и кастомный дашборд аналитики. Можем просто сделать это?',
    goal: 'Мягко отказать, предложив trade-off: сдвинуть срок или вынести в фазу 2.',
  },
];

export function thinkingPool(
  data: ThinkingData,
  mode: ThinkingMode
): (ThinkingEn2En | ThinkingSituation | ThinkingFrame)[] {
  const list = mode === 'en2en' ? data.en2en : mode === 'situation' ? data.situations : data.frames;
  return Array.isArray(list) ? list : [];
}

export function isThinkingDone(thinkingDone: Record<string, number>, id: string): boolean {
  return Boolean(thinkingDone && thinkingDone[id]);
}

export function buildThinkingSession(
  data: ThinkingData,
  mode: ThinkingMode,
  level: ThinkingLevelFilter,
  thinkingDone: Record<string, number>
): ThinkingSessionState {
  const pool = thinkingPool(data, mode).filter((item) => level === 'all-levels' || item.level === level);
  const unseen = shuffle(pool.filter((item) => !isThinkingDone(thinkingDone, item.id)));
  const seen = shuffle(pool.filter((item) => isThinkingDone(thinkingDone, item.id)));
  const limit = mode === 'en2en' ? 10 : 8;
  const items = [...unseen, ...seen].slice(0, limit);
  const layouts: Record<string, number[]> = {};
  for (const item of items) {
    if (mode === 'en2en') layouts[item.id] = shuffle([0, 1, 2, 3]);
  }
  return {
    mode,
    level,
    items,
    pos: 0,
    answers: {},
    responses: {},
    assessments: {},
    layouts,
    chunksOpen: {},
    sourceRuOpen: {},
    revealed: {},
    evaluations: {},
    evalErrors: {},
    counted: {},
  };
}
