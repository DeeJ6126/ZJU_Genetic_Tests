import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'
import {
  buildQuestionPool,
  createPracticeSession,
  gradeExamSession,
  isAnswerExactMatch,
  sortOptionKeys,
} from '../lib/quizEngine'
import {
  applyTheme,
  buildExportBundle,
  defaultPreferences,
  parseImportBundle,
  readStorage,
  sanitizeSession,
  writeStorage,
} from '../lib/storage'
import type {
  MistakeRecord,
  OptionKey,
  OrderMode,
  PracticeConfig,
  PracticeSession,
  Question,
  QuestionBank,
  QuestionStat,
  ScientistBank,
  ThemeMode,
  UserPreferences,
} from '../types'

interface QuizContextValue {
  questionBank: QuestionBank
  scientistBank: ScientistBank
  questionMap: Record<string, Question>
  session: PracticeSession | null
  mistakes: MistakeRecord[]
  bookmarks: string[]
  notes: Record<string, string>
  stats: Record<string, QuestionStat>
  scientistMasteredIds: string[]
  preferences: UserPreferences
  startConfiguredPractice: (config: PracticeConfig, title?: string) => PracticeSession | null
  startMockExam: (params: {
    limit: number
    typeFilter: 'all' | 'single'
    timeLimitSec: number
    title: string
  }) => PracticeSession | null
  startMistakesPractice: (chapterIds?: number[]) => PracticeSession | null
  startBookmarksPractice: () => PracticeSession | null
  startSingleQuestionList: (questionIds: string[], title: string, order?: OrderMode) => PracticeSession | null
  restartSession: () => PracticeSession | null
  clearSession: () => void
  goToIndex: (index: number) => void
  toggleDraftOption: (questionId: string, optionKey: OptionKey) => void
  setDraftSingleOption: (questionId: string, optionKey: OptionKey) => void
  submitPracticeAnswer: (questionId: string, selectedKeys: OptionKey[], isUnknown?: boolean) => void
  submitExamSession: () => void
  tickSessionElapsed: () => void
  hasMistake: (questionId: string) => boolean
  keepMistake: (questionId: string, selectedKeys: OptionKey[], wasUnknown: boolean) => void
  removeMistake: (questionId: string) => void
  clearMistakes: () => void
  isBookmarked: (questionId: string) => boolean
  toggleBookmark: (questionId: string) => void
  setNote: (questionId: string, text: string) => void
  toggleScientistMastered: (id: string) => void
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  updatePreferences: (patch: Partial<UserPreferences>) => void
  exportUserData: () => string
  importUserData: (rawJson: string) => { mistakes: number; bookmarks: number; stats: number }
  resetAllProgress: () => void
}

const QuizContext = createContext<QuizContextValue | null>(null)

export function QuizProvider({
  questionBank,
  scientistBank,
  children,
}: PropsWithChildren<{ questionBank: QuestionBank; scientistBank: ScientistBank }>) {
  const questionMap = useMemo(() => {
    const map: Record<string, Question> = {}
    for (const q of questionBank.questions) {
      map[q.id] = q
    }
    return map
  }, [questionBank])

  const validIds = useMemo(() => new Set(questionBank.questions.map((q) => q.id)), [questionBank])

  const [preferences, setPreferences] = useState<UserPreferences>(() => ({
    ...defaultPreferences(),
    ...readStorage<Partial<UserPreferences>>('prefs', {}),
  }))

  const [mistakes, setMistakes] = useState<MistakeRecord[]>(() =>
    readStorage<MistakeRecord[]>('mistakes', []).filter((m) => validIds.has(m.questionId)),
  )

  const [bookmarks, setBookmarks] = useState<string[]>(() =>
    readStorage<string[]>('bookmarks', []).filter((id) => validIds.has(id)),
  )

  const [notes, setNotes] = useState<Record<string, string>>(() =>
    readStorage<Record<string, string>>('notes', {}),
  )

  const [stats, setStats] = useState<Record<string, QuestionStat>>(() =>
    readStorage<Record<string, QuestionStat>>('stats', {}),
  )

  const [scientistMasteredIds, setScientistMasteredIds] = useState<string[]>(() =>
    readStorage<string[]>('scientists', []),
  )

  const [session, setSession] = useState<PracticeSession | null>(() =>
    sanitizeSession(readStorage<PracticeSession | null>('session', null), validIds),
  )

  useEffect(() => {
    applyTheme(preferences.theme)
    writeStorage('prefs', preferences)
  }, [preferences])

  useEffect(() => {
    writeStorage('mistakes', mistakes)
  }, [mistakes])

  useEffect(() => {
    writeStorage('bookmarks', bookmarks)
  }, [bookmarks])

  useEffect(() => {
    writeStorage('notes', notes)
  }, [notes])

  useEffect(() => {
    writeStorage('stats', stats)
  }, [stats])

  useEffect(() => {
    writeStorage('scientists', scientistMasteredIds)
  }, [scientistMasteredIds])

  useEffect(() => {
    writeStorage('session', session)
  }, [session])

  const upsertMistake = useCallback(
    (question: Question, selectedKeys: OptionKey[], wasUnknown: boolean, answeredAt: string, increment: boolean) => {
      setMistakes((prev) => {
        const existing = prev.find((m) => m.questionId === question.id)
        const nextRecord: MistakeRecord = existing
          ? {
              ...existing,
              lastSelectedKeys: sortOptionKeys(selectedKeys),
              wasUnknown,
              wrongCount: increment ? existing.wrongCount + 1 : existing.wrongCount,
              lastAnsweredAt: answeredAt,
            }
          : {
              questionId: question.id,
              chapterId: question.chapterId,
              lastSelectedKeys: sortOptionKeys(selectedKeys),
              wasUnknown,
              wrongCount: 1,
              lastAnsweredAt: answeredAt,
            }
        return [nextRecord, ...prev.filter((m) => m.questionId !== question.id)]
      })
    },
    [],
  )

  const recordStat = useCallback((questionId: string, isCorrect: boolean, answeredAt: string) => {
    setStats((prev) => {
      const curr = prev[questionId]
      return {
        ...prev,
        [questionId]: {
          attempts: (curr?.attempts ?? 0) + 1,
          correct: (curr?.correct ?? 0) + (isCorrect ? 1 : 0),
          lastAnsweredAt: answeredAt,
          lastCorrect: isCorrect,
        },
      }
    })
  }, [])

  const startConfiguredPractice = useCallback(
    (config: PracticeConfig, title?: string) => {
      const pool = buildQuestionPool(questionBank, config, stats, mistakes, bookmarks)
      const label =
        title ??
        (config.chapterIds.length === 0 || config.chapterIds.length === questionBank.chapters.length
          ? '全库刷题'
          : config.chapterIds.length === 1
            ? `第 ${config.chapterIds[0]} 讲专项`
            : `已选 ${config.chapterIds.length} 讲混练`)

      const next = createPracticeSession({
        mode: config.statusFilter === 'mistakes' ? 'mistakes' : config.statusFilter === 'bookmarked' ? 'bookmarks' : 'practice',
        title: label,
        questions: pool,
        selectedChapterIds: config.chapterIds,
        order: config.order,
        shuffleOptions: config.shuffleOptions,
        limit: config.limit,
      })
      if (next) {
        setSession(next)
      }
      return next
    },
    [questionBank, stats, mistakes, bookmarks],
  )

  const startMockExam = useCallback(
    (params: {
      limit: number
      typeFilter: 'all' | 'single'
      timeLimitSec: number
      title: string
    }) => {
      const pool =
        params.typeFilter === 'single'
          ? questionBank.questions.filter((q) => q.type === 'single')
          : questionBank.questions

      const next = createPracticeSession({
        mode: 'exam',
        title: params.title,
        questions: pool,
        selectedChapterIds: questionBank.chapters.map((c) => c.id),
        order: 'shuffle',
        shuffleOptions: preferences.shuffleOptions,
        limit: params.limit,
        timeLimitSec: params.timeLimitSec,
      })
      if (next) {
        setSession(next)
      }
      return next
    },
    [questionBank, preferences.shuffleOptions],
  )

  const startMistakesPractice = useCallback(
    (chapterIds?: number[]) => {
      const chapterSet = chapterIds && chapterIds.length > 0 ? new Set(chapterIds) : null
      const pool = mistakes
        .map((m) => questionMap[m.questionId])
        .filter((q): q is Question => Boolean(q) && (!chapterSet || chapterSet.has(q.chapterId)))

      const next = createPracticeSession({
        mode: 'mistakes',
        title: chapterSet ? `错题重练（${chapterSet.size} 讲）` : '错题本专项重练',
        questions: pool,
        selectedChapterIds: Array.from(new Set(pool.map((q) => q.chapterId))),
        order: 'shuffle',
        shuffleOptions: preferences.shuffleOptions,
      })
      if (next) {
        setSession(next)
      }
      return next
    },
    [mistakes, questionMap, preferences.shuffleOptions],
  )

  const startBookmarksPractice = useCallback(() => {
    const pool = bookmarks
      .map((id) => questionMap[id])
      .filter((q): q is Question => Boolean(q))

    const next = createPracticeSession({
      mode: 'bookmarks',
      title: '收藏夹专项练习',
      questions: pool,
      selectedChapterIds: Array.from(new Set(pool.map((q) => q.chapterId))),
      order: 'shuffle',
      shuffleOptions: preferences.shuffleOptions,
    })
    if (next) {
      setSession(next)
    }
    return next
  }, [bookmarks, questionMap, preferences.shuffleOptions])

  const startSingleQuestionList = useCallback(
    (questionIds: string[], title: string, order: OrderMode = 'shuffle') => {
      const pool = questionIds
        .map((id) => questionMap[id])
        .filter((q): q is Question => Boolean(q))
      const next = createPracticeSession({
        mode: 'practice',
        title,
        questions: pool,
        selectedChapterIds: Array.from(new Set(pool.map((q) => q.chapterId))),
        order,
        shuffleOptions: preferences.shuffleOptions,
      })
      if (next) {
        setSession(next)
      }
      return next
    },
    [questionMap, preferences.shuffleOptions],
  )

  const restartSession = useCallback(() => {
    if (!session) {
      return null
    }
    const pool = session.questionOrder
      .map((id) => questionMap[id])
      .filter((q): q is Question => Boolean(q))

    const next = createPracticeSession({
      mode: session.mode,
      title: session.title,
      questions: pool,
      selectedChapterIds: session.selectedChapterIds,
      order: 'shuffle',
      shuffleOptions: preferences.shuffleOptions,
      timeLimitSec: session.timeLimitSec,
    })
    if (next) {
      setSession(next)
    }
    return next
  }, [session, questionMap, preferences.shuffleOptions])

  const clearSession = useCallback(() => {
    setSession(null)
  }, [])

  const goToIndex = useCallback((index: number) => {
    setSession((curr) => {
      if (!curr) {
        return curr
      }
      const clamped = Math.min(Math.max(index, 0), Math.max(curr.questionOrder.length - 1, 0))
      if (clamped === curr.currentIndex) {
        return curr
      }
      return { ...curr, currentIndex: clamped }
    })
  }, [])

  const toggleDraftOption = useCallback((questionId: string, optionKey: OptionKey) => {
    setSession((curr) => {
      if (!curr) {
        return curr
      }
      if (curr.mode !== 'exam' && curr.answers[questionId]) {
        return curr
      }
      if (curr.mode === 'exam' && curr.submittedAt) {
        return curr
      }
      const existing = curr.draftSelections[questionId] ?? []
      const nextKeys = existing.includes(optionKey)
        ? existing.filter((k) => k !== optionKey)
        : sortOptionKeys([...existing, optionKey])
      return {
        ...curr,
        draftSelections: {
          ...curr.draftSelections,
          [questionId]: nextKeys,
        },
      }
    })
  }, [])

  const setDraftSingleOption = useCallback((questionId: string, optionKey: OptionKey) => {
    setSession((curr) => {
      if (!curr || (curr.mode === 'exam' && curr.submittedAt)) {
        return curr
      }
      return {
        ...curr,
        draftSelections: {
          ...curr.draftSelections,
          [questionId]: [optionKey],
        },
      }
    })
  }, [])

  const submitPracticeAnswer = useCallback(
    (questionId: string, selectedKeys: OptionKey[], isUnknown = false) => {
      const q = questionMap[questionId]
      if (!q || !session || session.mode === 'exam' || session.answers[questionId]) {
        return
      }
      const sorted = isUnknown ? [] : sortOptionKeys(selectedKeys)
      if (!isUnknown && sorted.length === 0) {
        return
      }
      const answeredAt = new Date().toISOString()
      const isCorrect = !isUnknown && isAnswerExactMatch(sorted, q.answerKeys)

      setSession((curr) => {
        if (!curr || curr.mode === 'exam' || curr.answers[questionId]) {
          return curr
        }
        return {
          ...curr,
          answers: {
            ...curr.answers,
            [questionId]: {
              questionId,
              selectedKeys: sorted,
              isUnknown,
              isCorrect,
              answeredAt,
            },
          },
          draftSelections: {
            ...curr.draftSelections,
            [questionId]: sorted,
          },
        }
      })

      recordStat(questionId, isCorrect, answeredAt)
      if (!isCorrect) {
        upsertMistake(q, sorted, isUnknown, answeredAt, true)
      }
    },
    [questionMap, session, recordStat, upsertMistake],
  )

  const submitExamSession = useCallback(() => {
    setSession((curr) => {
      if (!curr || curr.mode !== 'exam' || curr.submittedAt) {
        return curr
      }
      const graded = gradeExamSession(curr, questionMap)
      const now = graded.submittedAt ?? new Date().toISOString()
      for (const qid of graded.questionOrder) {
        const ans = graded.answers[qid]
        const q = questionMap[qid]
        if (!ans || !q) {
          continue
        }
        recordStat(qid, ans.isCorrect, now)
        if (!ans.isCorrect) {
          upsertMistake(q, ans.selectedKeys, ans.isUnknown, now, true)
        }
      }
      return graded
    })
  }, [questionMap, recordStat, upsertMistake])

  const tickSessionElapsed = useCallback(() => {
    setSession((curr) => {
      if (!curr || curr.submittedAt) {
        return curr
      }
      return { ...curr, elapsedSec: curr.elapsedSec + 1 }
    })
  }, [])

  const hasMistake = useCallback(
    (questionId: string) => mistakes.some((m) => m.questionId === questionId),
    [mistakes],
  )

  const keepMistake = useCallback(
    (questionId: string, selectedKeys: OptionKey[], wasUnknown: boolean) => {
      const q = questionMap[questionId]
      if (!q) {
        return
      }
      upsertMistake(q, selectedKeys, wasUnknown, new Date().toISOString(), false)
    },
    [questionMap, upsertMistake],
  )

  const removeMistake = useCallback((questionId: string) => {
    setMistakes((prev) => prev.filter((m) => m.questionId !== questionId))
  }, [])

  const clearMistakes = useCallback(() => {
    setMistakes([])
  }, [])

  const isBookmarked = useCallback(
    (questionId: string) => bookmarks.includes(questionId),
    [bookmarks],
  )

  const toggleBookmark = useCallback((questionId: string) => {
    setBookmarks((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [questionId, ...prev],
    )
  }, [])

  const setNote = useCallback((questionId: string, text: string) => {
    setNotes((prev) => {
      const trimmed = text.trim()
      if (!trimmed) {
        const copy = { ...prev }
        delete copy[questionId]
        return copy
      }
      return { ...prev, [questionId]: text }
    })
  }, [])

  const toggleScientistMastered = useCallback((id: string) => {
    setScientistMasteredIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }, [])

  const setTheme = useCallback((theme: ThemeMode) => {
    setPreferences((prev) => ({ ...prev, theme }))
  }, [])

  const toggleTheme = useCallback(() => {
    setPreferences((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }))
  }, [])

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }))
  }, [])

  const exportUserData = useCallback(() => {
    const bundle = buildExportBundle({
      mistakes,
      bookmarks,
      notes,
      stats,
      scientistMasteredIds,
      preferences,
    })
    return JSON.stringify(bundle, null, 2)
  }, [mistakes, bookmarks, notes, stats, scientistMasteredIds, preferences])

  const importUserData = useCallback(
    (rawJson: string) => {
      const bundle = parseImportBundle(rawJson)
      const validMistakes = bundle.mistakes.filter((m) => validIds.has(m.questionId))
      const validBookmarks = bundle.bookmarks.filter((id) => validIds.has(id))

      setMistakes((prev) => {
        const merged = new Map(prev.map((m) => [m.questionId, m]))
        for (const m of validMistakes) {
          const existing = merged.get(m.questionId)
          if (!existing || m.lastAnsweredAt > existing.lastAnsweredAt) {
            merged.set(m.questionId, m)
          }
        }
        return Array.from(merged.values()).sort((a, b) =>
          b.lastAnsweredAt.localeCompare(a.lastAnsweredAt),
        )
      })

      setBookmarks((prev) => Array.from(new Set([...validBookmarks, ...prev])))
      setNotes((prev) => ({ ...prev, ...bundle.notes }))
      setStats((prev) => {
        const next = { ...prev }
        for (const [id, st] of Object.entries(bundle.stats)) {
          if (!validIds.has(id)) {
            continue
          }
          const cur = next[id]
          if (!cur || st.attempts >= cur.attempts) {
            next[id] = st
          }
        }
        return next
      })
      setScientistMasteredIds((prev) =>
        Array.from(new Set([...prev, ...bundle.scientistMasteredIds])),
      )
      return {
        mistakes: validMistakes.length,
        bookmarks: validBookmarks.length,
        stats: Object.keys(bundle.stats).length,
      }
    },
    [validIds],
  )

  const resetAllProgress = useCallback(() => {
    setSession(null)
    setMistakes([])
    setBookmarks([])
    setNotes({})
    setStats({})
    setScientistMasteredIds([])
  }, [])

  return (
    <QuizContext.Provider
      value={{
        questionBank,
        scientistBank,
        questionMap,
        session,
        mistakes,
        bookmarks,
        notes,
        stats,
        scientistMasteredIds,
        preferences,
        startConfiguredPractice,
        startMockExam,
        startMistakesPractice,
        startBookmarksPractice,
        startSingleQuestionList,
        restartSession,
        clearSession,
        goToIndex,
        toggleDraftOption,
        setDraftSingleOption,
        submitPracticeAnswer,
        submitExamSession,
        tickSessionElapsed,
        hasMistake,
        keepMistake,
        removeMistake,
        clearMistakes,
        isBookmarked,
        toggleBookmark,
        setNote,
        toggleScientistMastered,
        setTheme,
        toggleTheme,
        updatePreferences,
        exportUserData,
        importUserData,
        resetAllProgress,
      }}
    >
      {children}
    </QuizContext.Provider>
  )
}

export function useQuiz(): QuizContextValue {
  const ctx = useContext(QuizContext)
  if (!ctx) {
    throw new Error('useQuiz must be used inside QuizProvider')
  }
  return ctx
}
