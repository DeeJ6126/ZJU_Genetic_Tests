export type OptionKey = 'A' | 'B' | 'C' | 'D'
export type QuestionType = 'single' | 'multiple'

export interface QuestionOption {
  key: OptionKey
  text: string
}

export interface QuestionExplanation {
  summary: string
  options: Record<OptionKey, string>
}

export interface Question {
  id: string
  originalNumber: number
  duplicateNumbers: number[]
  chapterId: number
  chapterTitle: string
  type: QuestionType
  score: number
  prompt: string
  options: QuestionOption[]
  answerKeys: OptionKey[]
  explanation: QuestionExplanation
}

export interface ChapterMeta {
  id: number
  title: string
  shortTitle: string
  questionCount: number
}

export interface QuestionBank {
  generatedAt: string
  courseTitle: string
  sourceTitle: string
  rawTotalQuestions: number
  totalQuestions: number
  singleCount: number
  multipleCount: number
  chapters: ChapterMeta[]
  questions: Question[]
}

export interface ScientistEntry {
  id: string
  scientist: string
  chineseName: string
  achievement: string
  tier: 'exam' | 'textbook'
  examYears: string[]
  chapterId: number
  note: string
}

export interface ScientistBank {
  title: string
  description: string
  items: ScientistEntry[]
}

export type SessionMode = 'practice' | 'mistakes' | 'bookmarks' | 'exam'
export type TypeFilter = 'all' | 'single' | 'multiple'
export type StatusFilter = 'all' | 'unanswered' | 'mistakes' | 'bookmarked'
export type OrderMode = 'shuffle' | 'sequential'

export interface PracticeConfig {
  chapterIds: number[]
  typeFilter: TypeFilter
  statusFilter: StatusFilter
  order: OrderMode
  shuffleOptions: boolean
  limit?: number
  timeLimitSec?: number
}

export interface SessionAnswer {
  questionId: string
  selectedKeys: OptionKey[]
  isUnknown: boolean
  isCorrect: boolean
  answeredAt: string
}

export interface PracticeSession {
  id: string
  mode: SessionMode
  title: string
  selectedChapterIds: number[]
  questionOrder: string[]
  optionOrders: Record<string, OptionKey[]>
  currentIndex: number
  answers: Record<string, SessionAnswer>
  draftSelections: Record<string, OptionKey[]>
  startedAt: string
  submittedAt?: string
  timeLimitSec?: number
  elapsedSec: number
}

export interface MistakeRecord {
  questionId: string
  chapterId: number
  lastSelectedKeys: OptionKey[]
  wasUnknown: boolean
  wrongCount: number
  lastAnsweredAt: string
}

export interface QuestionStat {
  attempts: number
  correct: number
  lastAnsweredAt: string
  lastCorrect: boolean
}

export type ThemeMode = 'light' | 'dark'

export interface UserPreferences {
  theme: ThemeMode
  shuffleOptions: boolean
  defaultOrder: OrderMode
  showShortcutHints: boolean
}

export interface ExportBundle {
  version: 1
  app: 'ZJU_Genetic_Tests'
  exportedAt: string
  mistakes: MistakeRecord[]
  bookmarks: string[]
  notes: Record<string, string>
  stats: Record<string, QuestionStat>
  scientistMasteredIds: string[]
  preferences: UserPreferences
}
