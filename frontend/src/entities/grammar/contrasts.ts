export interface GrammarContrastPair {
  id: string;
  title: string;
  level: string;
  topicIds: [string, string];
  summary: string;
  ruTrap: string;
  rows: Array<{ label: string; left: string; right: string }>;
  pairs: Array<{ leftEn: string; leftRu: string; rightEn: string; rightRu: string }>;
}

export const GRAMMAR_CONTRASTS: readonly GrammarContrastPair[] = [
  {
    id: 'past-simple-vs-present-perfect',
    title: 'Past Simple vs Present Perfect',
    level: 'A2–B1',
    topicIds: ['past-simple', 'present-perfect'],
    summary: 'Завершённый факт в прошлом с закрытым временем vs опыт или результат, важный прямо сейчас.',
    ruTrap: 'В русском обе формы переводятся прошедшим временем («я потерял»). Ориентируйся на маркер: yesterday/ago → Past Simple, связь с настоящим (уже, ещё нет, опыт) → Present Perfect.',
    rows: [
      { label: 'Фокус', left: 'Когда именно в прошлом', right: 'Результат или опыт сейчас' },
      { label: 'Маркеры', left: 'yesterday, last week, in 2022, ago', right: 'already, yet, just, ever, never, since, for' },
      { label: 'Связь с «сейчас»', left: 'Нет (период закрыт)', right: 'Да (период открыт или виден итог)' },
    ],
    pairs: [
      {
        leftEn: 'I lost my keys yesterday.',
        leftRu: 'Я потерял ключи вчера (факт из прошлого).',
        rightEn: "I've lost my keys — I can't get in.",
        rightRu: 'Я потерял ключи — не могу войти (результат сейчас).',
      },
      {
        leftEn: 'She lived in Berlin in 2020.',
        leftRu: 'Она жила в Берлине в 2020 (уже нет).',
        rightEn: 'She has lived in Berlin since 2020.',
        rightRu: 'Она живёт в Берлине с 2020 (до сих пор).',
      },
    ],
  },
  {
    id: 'present-simple-vs-continuous',
    title: 'Present Simple vs Present Continuous',
    level: 'A1–A2',
    topicIds: ['present-simple', 'present-continuous'],
    summary: 'Привычки, факты и расписания vs действие прямо сейчас или временный период.',
    ruTrap: 'В русском «я работаю» одинаково и для профессии вообще, и для «прямо сейчас за ноутбуком». В английском эти два смысла строго разделены.',
    rows: [
      { label: 'Фокус', left: 'Регулярность, закон, факт', right: 'Процесс в момент речи или временно' },
      { label: 'Маркеры', left: 'always, usually, every day, often', right: 'now, at the moment, today, this week' },
      { label: 'Глаголы состояния', left: 'know, like, want, need, believe', right: 'Обычно НЕ используются в Continuous' },
    ],
    pairs: [
      {
        leftEn: 'He drinks coffee every morning.',
        leftRu: 'Он пьёт кофе каждое утро (привычка).',
        rightEn: 'He is drinking coffee right now.',
        rightRu: 'Он пьёт кофе прямо сейчас (в процессе).',
      },
      {
        leftEn: 'I live in Kazan.',
        leftRu: 'Я живу в Казани (постоянно).',
        rightEn: 'I am staying with a friend this week.',
        rightRu: 'На этой неделе я живу у друга (временно).',
      },
    ],
  },
  {
    id: 'past-simple-vs-past-continuous',
    title: 'Past Simple vs Past Continuous',
    level: 'A2',
    topicIds: ['past-simple', 'past-continuous'],
    summary: 'Короткое завершённое событие vs фоновый процесс, который его сопровождал или был прерван.',
    ruTrap: 'Если в рассказе «когда я шёл домой, пошёл дождь», длительный фон идёт в Past Continuous, а внезапное событие — в Past Simple.',
    rows: [
      { label: 'Роль в истории', left: 'Двигает сюжет вперёд (факт)', right: 'Рисует фон / процесс в конкретный миг' },
      { label: 'Типичный союз', left: 'when + короткое действие', right: 'while + длительное действие' },
    ],
    pairs: [
      {
        leftEn: 'My phone rang during dinner.',
        leftRu: 'Мой телефон зазвонил во время ужина.',
        rightEn: 'I was cooking when my phone rang.',
        rightRu: 'Я готовил (фон), когда телефон зазвонил (перебил).',
      },
      {
        leftEn: 'We watched the match and went to bed.',
        leftRu: 'Мы посмотрели матч и легли спать (по очереди).',
        rightEn: 'At 9 pm we were watching the match.',
        rightRu: 'В 9 вечера мы смотрели матч (были в процессе).',
      },
    ],
  },
  {
    id: 'present-perfect-vs-continuous',
    title: 'Present Perfect vs Present Perfect Continuous',
    level: 'B1',
    topicIds: ['present-perfect', 'present-perfect-continuous'],
    summary: 'Завершённый количественный результат vs длительность процесса и «следы» усталости/усилий.',
    ruTrap: 'Нельзя спрашивать «How long have you known?» в Continuous — с глаголами состояния (know, own, be) всегда берётся простой Present Perfect.',
    rows: [
      { label: 'Вопрос', left: 'How many? / How much? (итог)', right: 'How long? (длительность)' },
      { label: 'Акцент', left: 'Готовый результат', right: 'Сам процесс и непрерывность' },
    ],
    pairs: [
      {
        leftEn: "I've painted the kitchen.",
        leftRu: 'Я покрасил кухню (она готова).',
        rightEn: "I've been painting the kitchen all day.",
        rightRu: 'Я весь день крашу кухню (ещё в процессе / весь в краске).',
      },
      {
        leftEn: "She's written three emails.",
        leftRu: 'Она написала три письма (количество).',
        rightEn: "She's been writing emails since 9 am.",
        rightRu: 'Она пишет письма с 9 утра (длительность).',
      },
    ],
  },
  {
    id: 'first-vs-second-conditional',
    title: 'First Conditional vs Second Conditional',
    level: 'A2–B1',
    topicIds: ['first-conditional', 'second-conditional'],
    summary: 'Реальный шанс в будущем vs воображаемая или маловероятная ситуация сейчас/в будущем.',
    ruTrap: 'Русское «если бы» путают с реальным условием. В английском НЕ ставь will/would после if!',
    rows: [
      { label: 'Вероятность', left: 'Реальная, вполне возможная', right: 'Гипотетическая / воображаемая' },
      { label: 'Схема', left: 'If + Present Simple, will + V', right: 'If + Past Simple, would + V' },
    ],
    pairs: [
      {
        leftEn: 'If it rains, we will stay home.',
        leftRu: 'Если пойдёт дождь (реально), мы останемся дома.',
        rightEn: 'If I had more time, I would learn Japanese.',
        rightRu: 'Если бы у меня было больше времени (сейчас нет), я бы учил японский.',
      },
      {
        leftEn: 'If I get the job, I will move.',
        leftRu: 'Если я получу эту работу, я перееду.',
        rightEn: 'If I won the lottery, I would travel for a year.',
        rightRu: 'Если бы я выиграл в лотерею, я бы год путешествовал.',
      },
    ],
  },
  {
    id: 'second-vs-third-conditional',
    title: 'Second Conditional vs Third Conditional',
    level: 'B1–B2',
    topicIds: ['second-conditional', 'third-conditional'],
    summary: 'Нереальное условие в настоящем/будущем vs сожаление о том, что уже случилось в прошлом.',
    ruTrap: 'В русском «если бы я знал» не меняет форму для прошлого и настоящего — в английском для прошлого обязательно нужна тяжёлая конструкция had + V3 / would have + V3.',
    rows: [
      { label: 'Время', left: 'Сейчас / вообще / будущее', right: 'Прошлое (уже не изменить)' },
      { label: 'Схема', left: 'If + Past Simple, would + V', right: 'If + had + V3, would have + V3' },
    ],
    pairs: [
      {
        leftEn: 'If I spoke German, I would apply.',
        leftRu: 'Если бы я говорил по-немецки (вообще сейчас), я бы подал заявку.',
        rightEn: 'If I had seen the email, I would have replied.',
        rightRu: 'Если бы я увидел то письмо (вчера), я бы ответил.',
      },
      {
        leftEn: 'If I were you, I would rest.',
        leftRu: 'На твоём месте я бы отдохнул (сейчас).',
        rightEn: 'If I had left earlier, I would have caught the train.',
        rightRu: 'Если бы я вышел раньше (тогда), я бы успел на поезд.',
      },
    ],
  },
  {
    id: 'gerund-infinitive-vs-modals',
    title: 'Gerund / Infinitive vs Modal Verbs',
    level: 'B1',
    topicIds: ['gerund-infinitive', 'modal-verbs'],
    summary: 'Связка двух смысловых глаголов (to do / doing) vs чистый глагол после модальных (can/must/should).',
    ruTrap: 'Классическая ошибка — «must to go» или «I enjoy to read». После модальных никогда не ставь to (кроме have to / ought to), а после enjoy/avoid/suggest нужен герундий -ing.',
    rows: [
      { label: 'После модальных', left: 'Смысловой глагол с to или -ing', right: 'Всегда голый инфинитив (can go, should ask)' },
      { label: 'Пример', left: 'enjoy reading / decide to go', right: 'might stay / must finish' },
    ],
    pairs: [
      {
        leftEn: 'I decided to leave early.',
        leftRu: 'Я решил уйти пораньше (decide + to V).',
        rightEn: 'I should leave early.',
        rightRu: 'Мне стоит уйти пораньше (без to!).',
      },
      {
        leftEn: 'She avoided talking about money.',
        leftRu: 'Она избегала разговора о деньгах (avoid + V-ing).',
        rightEn: 'She can talk to him directly.',
        rightRu: 'Она может поговорить с ним напрямую.',
      },
    ],
  },
  {
    id: 'articles-vs-quantifiers',
    title: 'Articles (a/the/Ø) vs Quantifiers',
    level: 'A1–A2',
    topicIds: ['articles', 'quantifiers'],
    summary: 'Артикль определяет конкретность предмета vs квантификатор задаёт количество (исчисляемое / неисчисляемое).',
    ruTrap: 'Слова advice, information, money, news в английском неисчисляемые — нельзя сказать «an advice» или «many advices», правильно: some advice / a piece of advice.',
    rows: [
      { label: 'Функция', left: 'Любой (a/an), конкретный (the), обобщение (Ø)', right: 'Количество (much/little vs many/few, some/any)' },
      { label: 'С неисчисляемыми', left: 'Без a/an! (water, advice, time)', right: 'much, a little, some, any' },
    ],
    pairs: [
      {
        leftEn: 'I bought a book. The book is great.',
        leftRu: 'Впервые упоминаем (a) → конкретная уже известна (the).',
        rightEn: 'I have a few books, but not much time.',
        rightRu: 'books (считаем → few), time (не считаем → much).',
      },
      {
        leftEn: 'Coffee wakes me up in the morning.',
        leftRu: 'Кофе вообще (нулевой артикль Ø).',
        rightEn: 'Can I have some coffee and a little sugar?',
        rightRu: 'Небольшое количество (some / a little).',
      },
    ],
  },
];
