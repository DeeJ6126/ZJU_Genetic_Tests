import {
  AlertCircle,
  Check,
  ChevronRight,
  Clock,
  Play,
  RotateCw,
  Star,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuiz } from '../context/QuizContext'
import { shouldIgnoreGlobalKey } from '../lib/keyboard'
import { buildQuestionPool } from '../lib/quizEngine'
import type { OrderMode, StatusFilter, TypeFilter } from '../types'

export function DashboardPage() {
  const {
    questionBank,
    scientistBank,
    session,
    mistakes,
    bookmarks,
    notes,
    stats,
    scientistMasteredIds,
    preferences,
    updatePreferences,
    startConfiguredPractice,
    startMockExam,
    startMistakesPractice,
  } = useQuiz()
  const navigate = useNavigate()

  const allChapterIds = useMemo(
    () => questionBank.chapters.map((c) => c.id),
    [questionBank.chapters],
  )

  const [selectedChapters, setSelectedChapters] = useState<number[]>(allChapterIds)
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [order, setOrder] = useState<OrderMode>(preferences.defaultOrder)
  const [focusedRow, setFocusedRow] = useState(0)

  const selectedSet = useMemo(() => new Set(selectedChapters), [selectedChapters])

  const previewPool = useMemo(
    () =>
      buildQuestionPool(
        questionBank,
        {
          chapterIds: selectedChapters,
          typeFilter,
          statusFilter,
          order,
          shuffleOptions: preferences.shuffleOptions,
        },
        stats,
        mistakes,
        bookmarks,
      ),
    [
      questionBank,
      selectedChapters,
      typeFilter,
      statusFilter,
      order,
      preferences.shuffleOptions,
      stats,
      mistakes,
      bookmarks,
    ],
  )

  const overallMetrics = useMemo(() => {
    const practicedIds = Object.keys(stats)
    let totalAttempts = 0
    let totalCorrect = 0
    let mastered = 0
    for (const q of questionBank.questions) {
      const st = stats[q.id]
      if (st) {
        totalAttempts += st.attempts
        totalCorrect += st.correct
        if (st.lastCorrect) {
          mastered += 1
        }
      }
    }
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0
    return {
      practiced: practicedIds.length,
      mastered,
      accuracy,
    }
  }, [questionBank.questions, stats])

  const chapterProgress = useMemo(() => {
    const map: Record<number, { done: number; correct: number; mistakes: number }> = {}
    const mistakeSet = new Set(mistakes.map((m) => m.questionId))
    for (const c of questionBank.chapters) {
      map[c.id] = { done: 0, correct: 0, mistakes: 0 }
    }
    for (const q of questionBank.questions) {
      const entry = map[q.chapterId]
      if (!entry) {
        continue
      }
      if (stats[q.id]?.attempts) {
        entry.done += 1
        if (stats[q.id].lastCorrect) {
          entry.correct += 1
        }
      }
      if (mistakeSet.has(q.id)) {
        entry.mistakes += 1
      }
    }
    return map
  }, [questionBank, stats, mistakes])

  function toggleChapter(chapterId: number) {
    setSelectedChapters((prev) =>
      prev.includes(chapterId)
        ? prev.filter((id) => id !== chapterId)
        : [...prev, chapterId].sort((a, b) => a - b),
    )
  }

  function handleStartSelected() {
    if (!selectedChapters.length || !previewPool.length) {
      return
    }
    const next = startConfiguredPractice({
      chapterIds: selectedChapters,
      typeFilter,
      statusFilter,
      order,
      shuffleOptions: preferences.shuffleOptions,
    })
    if (next) {
      navigate('/practice')
    }
  }

  function handleQuickStartAll() {
    const next = startConfiguredPractice(
      {
        chapterIds: allChapterIds,
        typeFilter: 'all',
        statusFilter: 'all',
        order: 'shuffle',
        shuffleOptions: preferences.shuffleOptions,
      },
      '全库乱序刷题',
    )
    if (next) {
      navigate('/practice')
    }
  }

  function handleQuickMistakes() {
    const next = startMistakesPractice()
    if (next) {
      navigate('/practice')
    }
  }

  function handleStartExamPreset(limit: number, type: 'all' | 'single', minutes: number, title: string) {
    const next = startMockExam({
      limit,
      typeFilter: type,
      timeLimitSec: minutes * 60,
      title,
    })
    if (next) {
      navigate('/practice')
    }
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreGlobalKey(event)) {
        return
      }
      const maxIdx = questionBank.chapters.length - 1
      if (event.key === 'ArrowDown' || event.key === 'j' || event.key === 's') {
        event.preventDefault()
        setFocusedRow((i) => Math.min(i + 1, maxIdx))
      } else if (event.key === 'ArrowUp' || event.key === 'k' || event.key === 'w') {
        event.preventDefault()
        setFocusedRow((i) => Math.max(i - 1, 0))
      } else if (event.key === ' ') {
        event.preventDefault()
        const ch = questionBank.chapters[focusedRow]
        if (ch) {
          toggleChapter(ch.id)
        }
      } else if (event.key === 'Enter') {
        event.preventDefault()
        handleStartSelected()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const examScientistsTotal = scientistBank.items.filter((i) => i.tier === 'exam').length
  const examScientistsMastered = scientistBank.items.filter(
    (i) => i.tier === 'exam' && scientistMasteredIds.includes(i.id),
  ).length

  return (
    <div className="stack-lg">
      <section className="dashboard-header">
        <div className="dashboard-title">
          <h1>遗传学及实验 · 期末刷题台</h1>
          <p>
            原卷 170 题已去重为 {questionBank.totalQuestions} 道独立题（{questionBank.singleCount}{' '}
            单选 + {questionBank.multipleCount} 多选），按课程 15 讲归类并补全逐项解析。
          </p>
        </div>

        <div className="quick-actions">
          {session ? (
            <button
              className="btn btn-primary"
              onClick={() => navigate('/practice')}
              type="button"
            >
              <Play size={14} />
              <span>
                继续练习（{session.currentIndex + 1}/{session.questionOrder.length}）
              </span>
            </button>
          ) : (
            <button className="btn btn-primary" onClick={handleQuickStartAll} type="button">
              <Play size={14} />
              <span>全库乱序开刷</span>
            </button>
          )}

          {mistakes.length > 0 ? (
            <button className="btn btn-secondary" onClick={handleQuickMistakes} type="button">
              <AlertCircle size={14} />
              <span>重练错题（{mistakes.length}）</span>
            </button>
          ) : null}

          <button
            className="btn btn-secondary"
            onClick={() => navigate('/matching')}
            type="button"
          >
            <Users size={14} />
            <span>科学家配伍</span>
          </button>
        </div>
      </section>

      <section className="metrics-strip">
        <div className="surface metric-tile">
          <div className="metric-head">
            <span>已刷进度</span>
            <span className="mono">
              {Math.round((overallMetrics.practiced / questionBank.totalQuestions) * 100)}%
            </span>
          </div>
          <div className="metric-value mono">
            {overallMetrics.practiced} / {questionBank.totalQuestions}
          </div>
          <div className="metric-sub">
            累计正确率 <strong className="mono">{overallMetrics.accuracy}%</strong>
          </div>
        </div>

        <div className="surface metric-tile">
          <div className="metric-head">
            <span>错题本</span>
            <AlertCircle size={14} />
          </div>
          <div className="metric-value mono">{mistakes.length}</div>
          <div className="metric-sub">答错或选“不知道”自动收录</div>
        </div>

        <div className="surface metric-tile">
          <div className="metric-head">
            <span>收藏与笔记</span>
            <Star size={14} />
          </div>
          <div className="metric-value mono">
            {bookmarks.length} / {Object.keys(notes).length}
          </div>
          <div className="metric-sub">刷题时按 F 收藏，按 N 记笔记</div>
        </div>

        <div className="surface metric-tile">
          <div className="metric-head">
            <span>真题科学家配伍</span>
            <Users size={14} />
          </div>
          <div className="metric-value mono">
            {examScientistsMastered} / {examScientistsTotal}
          </div>
          <div className="metric-sub">共收录 {scientistBank.items.length} 位高频学者</div>
        </div>
      </section>

      <div className="console-grid">
        <section className="surface">
          <div className="section-bar">
            <h2>按课程 15 讲选题</h2>
            <div className="section-bar-tools">
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setSelectedChapters(allChapterIds)}
                type="button"
              >
                全选
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  setSelectedChapters(
                    allChapterIds.filter((id) => !selectedSet.has(id)),
                  )
                }
                type="button"
              >
                反选
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setSelectedChapters([])}
                type="button"
              >
                清空
              </button>
            </div>
          </div>

          <div className="chapter-table" role="listbox" aria-label="课程章节选择">
            {questionBank.chapters.map((chapter, index) => {
              const isSelected = selectedSet.has(chapter.id)
              const isFocused = focusedRow === index
              const prog = chapterProgress[chapter.id] ?? { done: 0, correct: 0, mistakes: 0 }
              const pct =
                chapter.questionCount > 0
                  ? Math.round((prog.done / chapter.questionCount) * 100)
                  : 0

              return (
                <button
                  aria-selected={isSelected}
                  className={[
                    'chapter-row',
                    isSelected ? 'is-selected' : '',
                    isFocused ? 'is-focused' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  key={chapter.id}
                  onClick={() => {
                    setFocusedRow(index)
                    toggleChapter(chapter.id)
                  }}
                  role="option"
                  type="button"
                >
                  <span className={isSelected ? 'checkbox-box is-checked' : 'checkbox-box'}>
                    {isSelected ? <Check size={11} strokeWidth={3} /> : null}
                  </span>
                  <span className="chapter-num mono">
                    {String(chapter.id).padStart(2, '0')}
                  </span>
                  <span className="chapter-info">
                    <span className="chapter-name">{chapter.title}</span>
                    {prog.mistakes > 0 ? (
                      <span className="chapter-sub">含 {prog.mistakes} 道错题</span>
                    ) : null}
                  </span>
                  <span className="progress-inline" title={`已刷 ${prog.done}/${chapter.questionCount}`}>
                    <span className="progress-track">
                      <span
                        className={pct === 100 ? 'progress-fill is-done' : 'progress-fill'}
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                    <span className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)', width: 30, textAlign: 'right' }}>
                      {pct}%
                    </span>
                  </span>
                  <span className="chapter-count mono">{chapter.questionCount} 题</span>
                </button>
              )
            })}
          </div>

          <div className="kbd-hint-strip" style={{ borderTop: '1px solid var(--border)' }}>
            <div className="kbd-hint-list">
              <span className="kbd-hint-item">
                <kbd>↑</kbd>
                <kbd>↓</kbd> 移动章节
              </span>
              <span className="kbd-hint-item">
                <kbd>Space</kbd> 勾选
              </span>
              <span className="kbd-hint-item">
                <kbd>Enter</kbd> 开始刷题
              </span>
            </div>
            <span className="mono">已选 {selectedChapters.length} / 15 讲</span>
          </div>
        </section>

        <aside className="config-sidebar">
          <section className="surface config-card">
            <h2>出题配置</h2>

            <div className="config-group">
              <span className="config-label">题型范围</span>
              <div className="segmented">
                {(
                  [
                    ['all', '全部'],
                    ['single', '仅单选'],
                    ['multiple', '仅多选'],
                  ] as [TypeFilter, string][]
                ).map(([val, label]) => (
                  <button
                    className={typeFilter === val ? 'segmented-btn is-active' : 'segmented-btn'}
                    key={val}
                    onClick={() => setTypeFilter(val)}
                    type="button"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="config-group">
              <span className="config-label">题目状态</span>
              <div className="segmented">
                {(
                  [
                    ['all', '全部'],
                    ['unanswered', '未做'],
                    ['mistakes', '错题'],
                    ['bookmarked', '收藏'],
                  ] as [StatusFilter, string][]
                ).map(([val, label]) => (
                  <button
                    className={statusFilter === val ? 'segmented-btn is-active' : 'segmented-btn'}
                    key={val}
                    onClick={() => setStatusFilter(val)}
                    type="button"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="config-group">
              <span className="config-label">题目顺序</span>
              <div className="segmented">
                <button
                  className={order === 'shuffle' ? 'segmented-btn is-active' : 'segmented-btn'}
                  onClick={() => {
                    setOrder('shuffle')
                    updatePreferences({ defaultOrder: 'shuffle' })
                  }}
                  type="button"
                >
                  随机乱序
                </button>
                <button
                  className={order === 'sequential' ? 'segmented-btn is-active' : 'segmented-btn'}
                  onClick={() => {
                    setOrder('sequential')
                    updatePreferences({ defaultOrder: 'sequential' })
                  }}
                  type="button"
                >
                  原卷顺序
                </button>
              </div>
            </div>

            <div className="toggle-row">
              <span>随机打乱选项位置</span>
              <button
                aria-checked={preferences.shuffleOptions}
                className={preferences.shuffleOptions ? 'switch is-on' : 'switch'}
                onClick={() => updatePreferences({ shuffleOptions: !preferences.shuffleOptions })}
                role="switch"
                type="button"
              />
            </div>

            <div className="pool-preview">
              <span>当前条件命中题数</span>
              <strong className="mono">{previewPool.length} 题</strong>
            </div>

            <button
              className="btn btn-primary"
              disabled={!selectedChapters.length || !previewPool.length}
              onClick={handleStartSelected}
              style={{ width: '100%' }}
              type="button"
            >
              <Play size={14} />
              <span>开始刷题</span>
              <kbd style={{ marginLeft: 4 }}>Enter</kbd>
            </button>
          </section>

          <section className="surface config-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2>限时模拟考</h2>
              <Clock size={14} style={{ color: 'var(--ink-muted)' }} />
            </div>

            <div className="exam-presets">
              <button
                className="preset-btn"
                onClick={() => handleStartExamPreset(20, 'single', 20, '仿期末单选模拟（20 题）')}
                type="button"
              >
                <div>
                  <strong>仿期末客观单选</strong>
                  <span>随机 20 道单选 · 限时 20 分钟 · 统一判分</span>
                </div>
                <ChevronRight size={15} style={{ color: 'var(--ink-muted)' }} />
              </button>

              <button
                className="preset-btn"
                onClick={() => handleStartExamPreset(50, 'all', 45, '综合摸底模拟（50 题）')}
                type="button"
              >
                <div>
                  <strong>综合摸底测验</strong>
                  <span>随机 50 题（含多选）· 限时 45 分钟</span>
                </div>
                <ChevronRight size={15} style={{ color: 'var(--ink-muted)' }} />
              </button>

              <button
                className="preset-btn"
                onClick={() =>
                  handleStartExamPreset(
                    questionBank.totalQuestions,
                    'all',
                    90,
                    '全库模拟卷（150 题）',
                  )
                }
                type="button"
              >
                <div>
                  <strong>全库极限模拟</strong>
                  <span>全部 150 题 · 限时 90 分钟 · 仿真计分</span>
                </div>
                <ChevronRight size={15} style={{ color: 'var(--ink-muted)' }} />
              </button>
            </div>

            {session ? (
              <button
                className="btn btn-ghost btn-sm"
                onClick={handleQuickStartAll}
                style={{ width: '100%' }}
                type="button"
              >
                <RotateCw size={13} />
                <span>丢弃旧进度，重新全库开刷</span>
              </button>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  )
}
