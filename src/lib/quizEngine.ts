import type {
  MistakeRecord,
  OptionKey,
  PracticeConfig,
  PracticeSession,
  Question,
  QuestionBank,
  QuestionStat,
  SessionAnswer,
  SessionMode,
} from '../types'

const BASE_OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D']

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = result[i]
    result[i] = result[j]
    result[j] = tmp
  }
  return result
}

export function sortOptionKeys(keys: readonly OptionKey[]): OptionKey[] {
  const unique = Array.from(new Set(keys))
  return unique.sort((a, b) => BASE_OPTION_KEYS.indexOf(a) - BASE_OPTION_KEYS.indexOf(b))
}

export function isAnswerExactMatch(
  selectedKeys: readonly OptionKey[],
  answerKeys: readonly OptionKey[],
): boolean {
  const a = sortOptionKeys(selectedKeys)
  const b = sortOptionKeys(answerKeys)
  if (a.length !== b.length) {
    return false
  }
  return a.every((key, idx) => key === b[idx])
}

export type OptionJudgment = 'idle' | 'selected' | 'correct' | 'missed' | 'wrong' | 'muted'

export function getOptionJudgment(
  optionKey: OptionKey,
  answerKeys: readonly OptionKey[],
  selectedKeys: readonly OptionKey[],
  isRevealed: boolean,
  isUnknown = false,
): OptionJudgment {
  const isPicked = selectedKeys.includes(optionKey)
  if (!isRevealed) {
    return isPicked ? 'selected' : 'idle'
  }
  const isCorrectKey = answerKeys.includes(optionKey)
  if (isUnknown) {
    return isCorrectKey ? 'missed' : 'muted'
  }
  if (isCorrectKey && isPicked) {
    return 'correct'
  }
  if (isCorrectKey && !isPicked) {
    return 'missed'
  }
  if (!isCorrectKey && isPicked) {
    return 'wrong'
  }
  return 'muted'
}

export function getOrderedOptions(
  question: Question,
  optionOrder?: OptionKey[],
): Question['options'] {
  if (!optionOrder || optionOrder.length !== question.options.length) {
    return question.options
  }
  const map = new Map(question.options.map((opt) => [opt.key, opt]))
  const ordered = optionOrder
    .map((key) => map.get(key))
    .filter((opt): opt is Question['options'][number] => Boolean(opt))
  return ordered.length === question.options.length ? ordered : question.options
}

export function buildQuestionPool(
  bank: QuestionBank,
  config: PracticeConfig,
  stats: Record<string, QuestionStat>,
  mistakes: MistakeRecord[],
  bookmarks: string[],
): Question[] {
  const chapterSet = new Set(config.chapterIds)
  const mistakeSet = new Set(mistakes.map((m) => m.questionId))
  const bookmarkSet = new Set(bookmarks)

  return bank.questions.filter((q) => {
    if (chapterSet.size > 0 && !chapterSet.has(q.chapterId)) {
      return false
    }
    if (config.typeFilter !== 'all' && q.type !== config.typeFilter) {
      return false
    }
    if (config.statusFilter === 'unanswered' && stats[q.id]?.attempts) {
      return false
    }
    if (config.statusFilter === 'mistakes' && !mistakeSet.has(q.id)) {
      return false
    }
    if (config.statusFilter === 'bookmarked' && !bookmarkSet.has(q.id)) {
      return false
    }
    return true
  })
}

export function createPracticeSession(params: {
  mode: SessionMode
  title: string
  questions: Question[]
  selectedChapterIds: number[]
  order: 'shuffle' | 'sequential'
  shuffleOptions: boolean
  limit?: number
  timeLimitSec?: number
  rng?: () => number
}): PracticeSession | null {
  const {
    mode,
    title,
    questions,
    selectedChapterIds,
    order,
    shuffleOptions,
    limit,
    timeLimitSec,
    rng = Math.random,
  } = params

  if (!questions.length) {
    return null
  }

  let ordered =
    order === 'shuffle'
      ? shuffleArray(questions, rng)
      : [...questions].sort((a, b) => a.originalNumber - b.originalNumber)

  if (limit && limit > 0 && limit < ordered.length) {
    ordered = ordered.slice(0, limit)
  }

  const optionOrders: Record<string, OptionKey[]> = {}
  for (const q of ordered) {
    const keys = q.options.map((opt) => opt.key)
    optionOrders[q.id] = shuffleOptions ? shuffleArray(keys, rng) : keys
  }

  return {
    id: `sess-${Date.now()}-${Math.floor(rng() * 10000)}`,
    mode,
    title,
    selectedChapterIds,
    questionOrder: ordered.map((q) => q.id),
    optionOrders,
    currentIndex: 0,
    answers: {},
    draftSelections: {},
    startedAt: new Date().toISOString(),
    timeLimitSec,
    elapsedSec: 0,
  }
}

export interface SessionSummary {
  total: number
  answered: number
  correct: number
  incorrect: number
  unanswered: number
  accuracy: number
  earnedScore: number
  totalScore: number
}

export function computeSessionSummary(
  session: PracticeSession,
  questionMap: Record<string, Question>,
): SessionSummary {
  const total = session.questionOrder.length
  let answered = 0
  let correct = 0
  let earnedScore = 0
  let totalScore = 0

  for (const qid of session.questionOrder) {
    const q = questionMap[qid]
    if (!q) {
      continue
    }
    totalScore += q.score
    const ans = session.answers[qid]
    if (ans) {
      answered += 1
      if (ans.isCorrect) {
        correct += 1
        earnedScore += q.score
      }
    }
  }

  const incorrect = answered - correct
  const unanswered = total - answered
  const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0

  return {
    total,
    answered,
    correct,
    incorrect,
    unanswered,
    accuracy,
    earnedScore: Math.round(earnedScore * 10) / 10,
    totalScore: Math.round(totalScore * 10) / 10,
  }
}

export function gradeExamSession(
  session: PracticeSession,
  questionMap: Record<string, Question>,
): PracticeSession {
  const now = new Date().toISOString()
  const answers: Record<string, SessionAnswer> = {}

  for (const qid of session.questionOrder) {
    const q = questionMap[qid]
    if (!q) {
      continue
    }
    const picked = sortOptionKeys(session.draftSelections[qid] ?? [])
    const isUnknown = picked.length === 0
    const isCorrect = !isUnknown && isAnswerExactMatch(picked, q.answerKeys)
    answers[qid] = {
      questionId: qid,
      selectedKeys: picked,
      isUnknown,
      isCorrect,
      answeredAt: now,
    }
  }

  return {
    ...session,
    answers,
    submittedAt: now,
  }
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
