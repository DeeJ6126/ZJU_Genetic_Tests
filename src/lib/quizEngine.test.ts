import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  buildQuestionPool,
  computeSessionSummary,
  createPracticeSession,
  getOptionJudgment,
  gradeExamSession,
  isAnswerExactMatch,
} from './quizEngine'
import type { Question, QuestionBank, ScientistBank } from '../types'

const sampleQuestions: Question[] = [
  {
    id: 'q-001',
    originalNumber: 1,
    duplicateNumbers: [71, 91],
    chapterId: 14,
    chapterTitle: '表观遗传学',
    type: 'single',
    score: 0.5,
    prompt: 'Single choice prompt',
    options: [
      { key: 'A', text: 'Opt A' },
      { key: 'B', text: 'Opt B' },
      { key: 'C', text: 'Opt C' },
      { key: 'D', text: 'Opt D' },
    ],
    answerKeys: ['A'],
    explanation: {
      summary: 'Summary',
      options: { A: 'a', B: 'b', C: 'c', D: 'd' },
    },
  },
  {
    id: 'q-115',
    originalNumber: 115,
    duplicateNumbers: [],
    chapterId: 1,
    chapterTitle: '绪论和孟德尔定律',
    type: 'multiple',
    score: 1.5,
    prompt: 'Multiple choice prompt',
    options: [
      { key: 'A', text: 'Opt A' },
      { key: 'B', text: 'Opt B' },
      { key: 'C', text: 'Opt C' },
      { key: 'D', text: 'Opt D' },
    ],
    answerKeys: ['A', 'C'],
    explanation: {
      summary: 'Summary multi',
      options: { A: 'a', B: 'b', C: 'c', D: 'd' },
    },
  },
]

const sampleBank: QuestionBank = {
  generatedAt: '2026-12-19T00:00:00Z',
  courseTitle: '遗传学及实验',
  sourceTitle: 'test.md',
  rawTotalQuestions: 170,
  totalQuestions: 2,
  singleCount: 1,
  multipleCount: 1,
  chapters: [
    { id: 1, title: '绪论和孟德尔定律', shortTitle: '绪论', questionCount: 1 },
    { id: 14, title: '表观遗传学', shortTitle: '表观', questionCount: 1 },
  ],
  questions: sampleQuestions,
}

describe('quizEngine', () => {
  it('evaluates single and multiple choice answers accurately regardless of order', () => {
    expect(isAnswerExactMatch(['A'], ['A'])).toBe(true)
    expect(isAnswerExactMatch(['B'], ['A'])).toBe(false)
    expect(isAnswerExactMatch(['C', 'A'], ['A', 'C'])).toBe(true)
    expect(isAnswerExactMatch(['A'], ['A', 'C'])).toBe(false)
    expect(isAnswerExactMatch(['A', 'B', 'C'], ['A', 'C'])).toBe(false)
  })

  it('distinguishes correct, missed, wrong, and muted option states for multiple choice', () => {
    expect(getOptionJudgment('A', ['A', 'C'], ['A', 'B'], true)).toBe('correct')
    expect(getOptionJudgment('C', ['A', 'C'], ['A', 'B'], true)).toBe('missed')
    expect(getOptionJudgment('B', ['A', 'C'], ['A', 'B'], true)).toBe('wrong')
    expect(getOptionJudgment('D', ['A', 'C'], ['A', 'B'], true)).toBe('muted')
  })

  it('grades exam session and computes weighted scores', () => {
    const sess = createPracticeSession({
      mode: 'exam',
      title: '模拟考',
      questions: sampleQuestions,
      selectedChapterIds: [1, 14],
      order: 'sequential',
      shuffleOptions: false,
    })
    expect(sess).not.toBeNull()
    if (!sess) return

    const withDrafts = {
      ...sess,
      draftSelections: {
        'q-001': ['A' as const],
        'q-115': ['A' as const, 'C' as const],
      },
    }
    const qMap = Object.fromEntries(sampleQuestions.map((q) => [q.id, q]))
    const graded = gradeExamSession(withDrafts, qMap)
    const summary = computeSessionSummary(graded, qMap)

    expect(summary.correct).toBe(2)
    expect(summary.accuracy).toBe(100)
    expect(summary.earnedScore).toBe(2)
    expect(summary.totalScore).toBe(2)
  })

  it('filters question pools by chapter, type, and status', () => {
    const pool = buildQuestionPool(
      sampleBank,
      {
        chapterIds: [1, 14],
        typeFilter: 'multiple',
        statusFilter: 'all',
        order: 'sequential',
        shuffleOptions: false,
      },
      {},
      [],
      [],
    )
    expect(pool.map((q) => q.id)).toEqual(['q-115'])
  })
})

describe('generated data integrity', () => {
  it('validates public/data/question-bank.json has 150 complete annotated questions', () => {
    const raw = readFileSync(resolve(process.cwd(), 'public/data/question-bank.json'), 'utf-8')
    const bank = JSON.parse(raw) as QuestionBank
    expect(bank.totalQuestions).toBe(150)
    expect(bank.singleCount).toBe(137)
    expect(bank.multipleCount).toBe(13)
    expect(bank.chapters.length).toBe(15)
    expect(bank.chapters.reduce((sum, c) => sum + c.questionCount, 0)).toBe(150)

    for (const q of bank.questions) {
      expect(q.options.length).toBe(4)
      expect(q.answerKeys.length).toBeGreaterThanOrEqual(q.type === 'multiple' ? 2 : 1)
      expect(q.explanation.summary.length).toBeGreaterThan(10)
      for (const k of ['A', 'B', 'C', 'D'] as const) {
        expect(q.explanation.options[k].length).toBeGreaterThan(2)
      }
    }
  })

  it('validates public/data/scientists.json has 30 items including 15 past-exam items', () => {
    const raw = readFileSync(resolve(process.cwd(), 'public/data/scientists.json'), 'utf-8')
    const sBank = JSON.parse(raw) as ScientistBank
    expect(sBank.items.length).toBe(30)
    expect(sBank.items.filter((i) => i.tier === 'exam').length).toBe(15)
  })
})
