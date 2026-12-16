export interface WordContext {
  sentence: string;
  translation: string;
  glosses?: string[];
}

export interface WordCard {
  id: string;
  level: string;
  word: string;
  right: string;
  options: string[];
  part: string;
  phrasal?: boolean;
  collection?: string;
  sentence?: string;
  translation?: string;
  hint?: string;
  contexts?: WordContext[];
  legacyOptions?: string[];
  optionTranslations?: string[];
}

export interface GrammarExercise {
  id: string;
  sentence: string;
  cue: string;
  answers: string[];
  explanation: string;
  answerGloss?: string;
  translation?: string;
  glosses?: string[];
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

export interface GrammarData {
  topics: GrammarTopic[];
  visuals: Record<string, unknown>;
}

export interface ThinkingData {
  en2en: unknown[];
  situations: unknown[];
  frames: unknown[];
}

export interface ContentBundle {
  words: WordCard[];
  glosses: Record<string, string[]>;
  levels: readonly string[];
  authoredDistractors: Record<string, string[]>;
  grammar: GrammarData;
  thinking: ThinkingData;
  cardById: Map<string, WordCard>;
  topicById: Map<string, GrammarTopic>;
  counts: {
    words: number;
    grammarTopics: number;
    thinkingTotal: number;
  };
}
