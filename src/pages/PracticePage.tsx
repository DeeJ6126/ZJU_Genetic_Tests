import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  FileText,
  Grid,
  HelpCircle,
  RotateCw,
  Send,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuiz } from '../context/QuizContext'
import { isTypingTarget, shouldIgnoreGlobalKey } from '../lib/keyboard'
import {
  computeSessionSummary,
  formatDuration,
  getOptionJudgment,
  getOrderedOptions,
  type OptionJudgment,
} from '../lib/quizEngine'
import type { OptionKey } from '../types'

const JUDGMENT_LABELS: Partial<Record<OptionJudgment, string>> = {
  correct: '正确',
  missed: '正确答案',
  wrong: '错选',
}

export function PracticePage() {
  const {
    session,
    questionMap,
    notes,
    goToIndex,
    toggleDraftOption,
    setDraftSingleOption,
    submitPracticeAnswer,
    submitExamSession,
    tickSessionElapsed,
    restartSession,
    hasMistake,
    keepMistake,
    removeMistake,
    isBookmarked,
    toggleBookmark,
    setNote,
  } = useQuiz()
  const navigate = useNavigate()

  const [focusedOption, setFocusedOption] = useState(0)
  const [sheetOpen, setSheetOpen] = useState(true)
  const [explanationOpen, setExplanationOpen] = useState(true)
  const [noteOpen, setNoteOpen] = useState(false)
  const [confirmSubmitExam, setConfirmSubmitExam] = useState(false)
  const noteInputRef = useRef<HTMLTextAreaElement | null>(null)
  const notesRef = useRef(notes)
  notesRef.current = notes

  const currentQuestionId = session ? session.questionOrder[session.currentIndex] : null
  const question = currentQuestionId ? questionMap[currentQuestionId] : null

  const isExamMode = session?.mode === 'exam'
  const isExamSubmitted = Boolean(isExamMode && session?.submittedAt)
  const answer = session && question ? session.answers[question.id] : undefined
  const isRevealed = Boolean(answer)
  const draftKeys = (session && question ? session.draftSelections[question.id] : undefined) ?? []
  const displaySelectedKeys = answer ? answer.selectedKeys : draftKeys

  const orderedOptions = useMemo(() => {
    if (!question || !session) {
      return []
    }
    return getOrderedOptions(question, session.optionOrders[question.id])
  }, [question, session])

  const summary = useMemo(() => {
    if (!session) {
      return null
    }
    return computeSessionSummary(session, questionMap)
  }, [session, questionMap])

  const examDraftAnsweredCount = useMemo(() => {
    if (!session || !isExamMode) {
      return 0
    }
    return session.questionOrder.filter((id) => (session.draftSelections[id]?.length ?? 0) > 0).length
  }, [session, isExamMode])

  // Reset per-question UI state only when switching questions
  useEffect(() => {
    setFocusedOption(0)
    setConfirmSubmitExam(false)
    setNoteOpen(Boolean(currentQuestionId && notesRef.current[currentQuestionId]))
  }, [currentQuestionId])

  // Auto-open explanation when revealed
  useEffect(() => {
    if (isRevealed) {
      setExplanationOpen(true)
    }
  }, [isRevealed, currentQuestionId])

  // Timer tick for exam mode
  useEffect(() => {
    if (!session || !isExamMode || isExamSubmitted) {
      return
    }
    const timer = window.setInterval(() => {
      tickSessionElapsed()
    }, 1000)
    return () => window.clearInterval(timer)
  }, [session, isExamMode, isExamSubmitted, tickSessionElapsed])

  // Auto-submit exam when countdown hits zero
  useEffect(() => {
    if (
      session &&
      isExamMode &&
      !isExamSubmitted &&
      session.timeLimitSec &&
      session.elapsedSec >= session.timeLimitSec
    ) {
      submitExamSession()
    }
  }, [session, isExamMode, isExamSubmitted, submitExamSession])

  const inMistakes = question ? hasMistake(question.id) : false
  const bookmarked = question ? isBookmarked(question.id) : false
  const isMistakeDrill = session?.mode === 'mistakes'

  function handleOptionAction(optionKey: OptionKey) {
    if (!question || !session) {
      return
    }
    if (isRevealed) {
      return
    }
    if (isExamMode) {
      if (question.type === 'single') {
        setDraftSingleOption(question.id, optionKey)
      } else {
        toggleDraftOption(question.id, optionKey)
      }
      return
    }
    if (question.type === 'single') {
      submitPracticeAnswer(question.id, [optionKey], false)
    } else {
      toggleDraftOption(question.id, optionKey)
    }
  }

  function handleSubmitMulti() {
    if (!question || isRevealed || isExamMode || draftKeys.length === 0) {
      return
    }
    submitPracticeAnswer(question.id, draftKeys, false)
  }

  function handleUnknown() {
    if (!question || isRevealed || isExamMode) {
      return
    }
    submitPracticeAnswer(question.id, [], true)
  }

  function handleNext() {
    if (!session) {
      return
    }
    if (session.currentIndex >= session.questionOrder.length - 1) {
      if (!isExamMode || isExamSubmitted) {
        navigate('/results')
      }
      return
    }
    goToIndex(session.currentIndex + 1)
  }

  function handlePrevious() {
    if (!session || session.currentIndex === 0) {
      return
    }
    goToIndex(session.currentIndex - 1)
  }

  function handleExamSubmitClick() {
    if (!confirmSubmitExam) {
      setConfirmSubmitExam(true)
      return
    }
    submitExamSession()
    setConfirmSubmitExam(false)
    navigate('/results')
  }

  function handleToggleMistakeKeep() {
    if (!question || !answer) {
      return
    }
    if (inMistakes) {
      removeMistake(question.id)
    } else {
      keepMistake(question.id, answer.selectedKeys, answer.isUnknown)
    }
  }

  // Full keyboard workflow
  useEffect(() => {
    if (!session || !question) {
      return
    }
    const activeQuestion = question
    const activeSession = session

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isTypingTarget(event.target)) {
        ;(event.target as HTMLElement).blur()
        return
      }
      if (shouldIgnoreGlobalKey(event)) {
        return
      }

      const key = event.key
      const lower = key.toLowerCase()

      if (key === 'ArrowDown' || lower === 's' || lower === 'j') {
        event.preventDefault()
        setFocusedOption((idx) => (idx + 1) % orderedOptions.length)
        return
      }
      if (key === 'ArrowUp' || lower === 'w' || lower === 'k') {
        event.preventDefault()
        setFocusedOption((idx) => (idx - 1 + orderedOptions.length) % orderedOptions.length)
        return
      }
      if (key === 'ArrowLeft' || lower === 'h' || key === '[') {
        event.preventDefault()
        handlePrevious()
        return
      }
      if (key === 'ArrowRight' || lower === 'l' || key === ']') {
        event.preventDefault()
        handleNext()
        return
      }

      // Direct number keys 1-4 -> visual option slot 0-3
      if (key >= '1' && key <= '4') {
        const slotIdx = Number(key) - 1
        const opt = orderedOptions[slotIdx]
        if (opt) {
          event.preventDefault()
          setFocusedOption(slotIdx)
          handleOptionAction(opt.key)
        }
        return
      }

      // Direct letter keys A-D -> option matching original key
      if (lower === 'a' || lower === 'b' || lower === 'c' || lower === 'd') {
        const targetKey = lower.toUpperCase() as OptionKey
        const slotIdx = orderedOptions.findIndex((opt) => opt.key === targetKey)
        if (slotIdx >= 0) {
          event.preventDefault()
          setFocusedOption(slotIdx)
          handleOptionAction(targetKey)
        }
        return
      }

      if (key === ' ') {
        event.preventDefault()
        if (isRevealed) {
          handleNext()
          return
        }
        const opt = orderedOptions[focusedOption]
        if (opt) {
          handleOptionAction(opt.key)
        }
        return
      }

      if (key === 'Enter') {
        event.preventDefault()
        if (isRevealed) {
          handleNext()
          return
        }
        if (isExamMode) {
          const opt = orderedOptions[focusedOption]
          if (activeQuestion.type === 'single' && opt) {
            setDraftSingleOption(activeQuestion.id, opt.key)
            if (activeSession.currentIndex < activeSession.questionOrder.length - 1) {
              goToIndex(activeSession.currentIndex + 1)
            }
          } else if (draftKeys.length > 0) {
            handleNext()
          } else if (opt) {
            toggleDraftOption(activeQuestion.id, opt.key)
          }
          return
        }
        if (activeQuestion.type === 'multiple') {
          if (draftKeys.length > 0) {
            handleSubmitMulti()
          } else {
            const opt = orderedOptions[focusedOption]
            if (opt) {
              toggleDraftOption(activeQuestion.id, opt.key)
            }
          }
        } else {
          const opt = orderedOptions[focusedOption]
          if (opt) {
            handleOptionAction(opt.key)
          }
        }
        return
      }

      if (lower === 'u' || key === '0') {
        if (!isExamMode && !isRevealed) {
          event.preventDefault()
          handleUnknown()
        }
        return
      }

      if (lower === 'e' && isRevealed) {
        event.preventDefault()
        setExplanationOpen((v) => !v)
        return
      }

      if (lower === 'f') {
        event.preventDefault()
        toggleBookmark(activeQuestion.id)
        return
      }

      if (lower === 'n') {
        event.preventDefault()
        setNoteOpen(true)
        window.setTimeout(() => noteInputRef.current?.focus(), 0)
        return
      }

      if (lower === 'm' && isRevealed && answer) {
        event.preventDefault()
        handleToggleMistakeKeep()
        return
      }

      if (lower === 'g') {
        event.preventDefault()
        setSheetOpen((v) => !v)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  if (!session || !question || !summary) {
    return (
      <div className="center-screen">
        <div className="surface state-box">
          <h1>还没有进行中的练习</h1>
          <p>请先在控制台选择章节或模拟考 preset，再进入刷题界面。</p>
          <div className="state-actions">
            <Link className="btn btn-primary" to="/">
              前往控制台
            </Link>
            <Link className="btn btn-secondary" to="/mistakes">
              查看错题本
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const remainingSec =
    isExamMode && session.timeLimitSec
      ? Math.max(0, session.timeLimitSec - session.elapsedSec)
      : null

  const progressPct = ((session.currentIndex + 1) / session.questionOrder.length) * 100

  return (
    <div className="stack-md">
      <section className="surface" style={{ overflow: 'hidden' }}>
        <div className="practice-topbar">
          <div className="practice-title-group">
            <h1>{session.title}</h1>
            <span className="tag mono">
              {session.currentIndex + 1} / {session.questionOrder.length}
            </span>
            {isExamMode ? (
              <span className={remainingSec !== null && remainingSec < 180 ? 'tag tag-wrong mono' : 'tag tag-accent mono'}>
                <Clock size={12} />
                {isExamSubmitted
                  ? `用时 ${formatDuration(session.elapsedSec)}`
                  : remainingSec !== null
                    ? `剩余 ${formatDuration(remainingSec)}`
                    : formatDuration(session.elapsedSec)}
              </span>
            ) : null}
          </div>

          <div className="practice-stats">
            {isExamMode && !isExamSubmitted ? (
              <span>
                已填 <strong className="mono">{examDraftAnsweredCount}</strong>/{summary.total}
              </span>
            ) : (
              <>
                <span>
                  已答 <strong className="mono">{summary.answered}</strong>
                </span>
                <span>
                  正确 <strong className="mono">{summary.correct}</strong>
                </span>
                <span>
                  正确率 <strong className="mono">{summary.accuracy}%</strong>
                </span>
              </>
            )}

            <button
              className={sheetOpen ? 'btn btn-secondary btn-sm is-active' : 'btn btn-secondary btn-sm'}
              onClick={() => setSheetOpen((v) => !v)}
              type="button"
            >
              <Grid size={13} />
              <span>答题卡</span>
              <kbd>G</kbd>
            </button>

            {isExamMode && !isExamSubmitted ? (
              <button
                className={confirmSubmitExam ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm'}
                onClick={handleExamSubmitClick}
                type="button"
              >
                <Send size={13} />
                <span>{confirmSubmitExam ? '确认交卷判分' : '交卷'}</span>
              </button>
            ) : (
              <Link className="btn btn-secondary btn-sm" to="/results">
                结算
              </Link>
            )}
          </div>
        </div>

        <div className="thin-progress" aria-hidden="true">
          <div className="thin-progress-bar" style={{ width: `${progressPct}%` }} />
        </div>
      </section>

      <div className={sheetOpen ? 'practice-shell with-sheet' : 'practice-shell'}>
        <div className="stack-md">
          <section className="surface question-card">
            <div className="question-meta-row">
              <div className="question-tags">
                <span className={question.type === 'multiple' ? 'tag tag-accent' : 'tag'}>
                  {question.type === 'multiple' ? '多选 · 1.5 分' : '单选 · 0.5 分'}
                </span>
                <span className="tag">
                  第 {String(question.chapterId).padStart(2, '0')} 讲 · {question.chapterTitle}
                </span>
                <span className="tag mono">
                  原题 #{question.originalNumber}
                  {question.duplicateNumbers.length > 0
                    ? ` (同 #${question.duplicateNumbers.join(', #')})`
                    : ''}
                </span>
                {inMistakes ? <span className="tag tag-wrong">错题本</span> : null}
              </div>

              <div className="question-tools">
                <button
                  aria-label={bookmarked ? '取消收藏' : '收藏本题'}
                  className={bookmarked ? 'icon-btn is-active' : 'icon-btn'}
                  onClick={() => toggleBookmark(question.id)}
                  title="收藏本题 (F)"
                  type="button"
                >
                  <Star size={15} fill={bookmarked ? 'currentColor' : 'none'} />
                </button>
                <button
                  aria-label="单题笔记"
                  className={noteOpen || notes[question.id] ? 'icon-btn is-active' : 'icon-btn'}
                  onClick={() => {
                    setNoteOpen((v) => !v)
                    if (!noteOpen) {
                      window.setTimeout(() => noteInputRef.current?.focus(), 0)
                    }
                  }}
                  title="单题笔记 (N)"
                  type="button"
                >
                  <FileText size={15} />
                </button>
              </div>
            </div>

            <h2 className="question-prompt">{question.prompt}</h2>

            <div className="option-stack" role={question.type === 'multiple' ? 'group' : 'radiogroup'}>
              {orderedOptions.map((opt, idx) => {
                const judgment = getOptionJudgment(
                  opt.key,
                  question.answerKeys,
                  displaySelectedKeys,
                  isRevealed,
                  answer?.isUnknown ?? false,
                )
                const isFocused = focusedOption === idx && !isRevealed
                const statusLabel =
                  question.type === 'multiple' && judgment === 'missed' && !answer?.isUnknown
                    ? '漏选'
                    : JUDGMENT_LABELS[judgment]

                return (
                  <button
                    className={[
                      'option-row',
                      judgment !== 'idle' ? `is-${judgment}` : '',
                      isFocused ? 'is-focused' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    disabled={isRevealed}
                    key={opt.key}
                    onClick={() => {
                      setFocusedOption(idx)
                      handleOptionAction(opt.key)
                    }}
                    type="button"
                  >
                    <span className="option-badge">{opt.key}</span>
                    <span className="option-text">{opt.text}</span>
                    {statusLabel ? (
                      <span className="option-status-label">{statusLabel}</span>
                    ) : !isRevealed && session.optionOrders[question.id]?.[idx] !== (['A', 'B', 'C', 'D'][idx] as OptionKey) ? (
                      <kbd>{idx + 1}</kbd>
                    ) : null}
                  </button>
                )
              })}
            </div>

            <div className="action-bar">
              <div className="action-group">
                {!isRevealed && !isExamMode && question.type === 'multiple' ? (
                  <button
                    className="btn btn-primary"
                    disabled={draftKeys.length === 0}
                    onClick={handleSubmitMulti}
                    type="button"
                  >
                    <span>提交多选（已选 {draftKeys.length} 项）</span>
                    <kbd>Enter</kbd>
                  </button>
                ) : null}

                {!isRevealed && !isExamMode ? (
                  <button className="btn btn-ghost" onClick={handleUnknown} type="button">
                    <HelpCircle size={14} />
                    <span>不知道</span>
                    <kbd>U</kbd>
                  </button>
                ) : null}

                {isRevealed ? (
                  <button
                    className="btn btn-ghost"
                    onClick={() => setExplanationOpen((v) => !v)}
                    type="button"
                  >
                    {explanationOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    <span>{explanationOpen ? '收起解析' : '展开解析'}</span>
                    <kbd>E</kbd>
                  </button>
                ) : null}
              </div>

              <div className="action-group">
                <button
                  className="btn btn-secondary"
                  disabled={session.currentIndex === 0}
                  onClick={handlePrevious}
                  type="button"
                >
                  <ChevronLeft size={14} />
                  <span>上一题</span>
                </button>

                <button
                  className={isRevealed ? 'btn btn-primary' : 'btn btn-secondary'}
                  disabled={isExamMode && !isExamSubmitted && session.currentIndex === session.questionOrder.length - 1}
                  onClick={handleNext}
                  type="button"
                >
                  <span>
                    {session.currentIndex === session.questionOrder.length - 1
                      ? isExamMode && !isExamSubmitted
                        ? '已是末题'
                        : '查看结果'
                      : '下一题'}
                  </span>
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            {isRevealed && answer ? (
              <div className="verdict-box">
                <div className="verdict-header">
                  <div
                    className={[
                      'verdict-status',
                      answer.isUnknown
                        ? 'is-unknown'
                        : answer.isCorrect
                          ? 'is-correct'
                          : 'is-wrong',
                    ].join(' ')}
                  >
                    {answer.isUnknown ? (
                      <>
                        <AlertCircle size={16} />
                        <span>已标记为不知道（已加入错题本）</span>
                      </>
                    ) : answer.isCorrect ? (
                      <>
                        <CheckCircle2 size={16} />
                        <span>回答正确</span>
                      </>
                    ) : (
                      <>
                        <XCircle size={16} />
                        <span>回答错误（已加入错题本）</span>
                      </>
                    )}
                  </div>

                  <div className="verdict-answers">
                    标准答案 <strong className="mono">{question.answerKeys.join(' ')}</strong>
                    {' · '}你的选择{' '}
                    <strong className="mono">
                      {answer.isUnknown ? '未作答' : answer.selectedKeys.join(' ')}
                    </strong>
                  </div>
                </div>

                {explanationOpen ? (
                  <div className="explanation-box">
                    <p className="explanation-summary">{question.explanation.summary}</p>
                    <div className="explanation-options">
                      {(['A', 'B', 'C', 'D'] as OptionKey[]).map((key) => (
                        <div
                          className={
                            question.answerKeys.includes(key)
                              ? 'explanation-option-item is-answer'
                              : 'explanation-option-item'
                          }
                          key={key}
                        >
                          <span className="explanation-option-key">{key}.</span>
                          <span>{question.explanation.options[key]}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {isMistakeDrill || inMistakes ? (
                  <div className="mistake-control-bar">
                    <span>
                      {isMistakeDrill
                        ? '错题重练模式：由你决定是否移出错题本。'
                        : '此题当前在错题本中，掌握后可随时移出。'}
                    </span>
                    <button
                      className={inMistakes ? 'btn btn-secondary btn-sm' : 'btn btn-ghost btn-sm'}
                      onClick={handleToggleMistakeKeep}
                      type="button"
                    >
                      <Trash2 size={12} />
                      <span>{inMistakes ? '移出错题本' : '重新放回错题本'}</span>
                      <kbd>M</kbd>
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            {noteOpen ? (
              <div className="note-box">
                <label htmlFor="question-note-input">
                  <span>单题笔记（自动保存，按 Esc 退出编辑）</span>
                  {notes[question.id] ? (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setNote(question.id, '')}
                      type="button"
                    >
                      清空
                    </button>
                  ) : null}
                </label>
                <textarea
                  className="note-textarea"
                  id="question-note-input"
                  onChange={(e) => setNote(question.id, e.target.value)}
                  placeholder="记一句易混点、规律或助记口诀..."
                  ref={noteInputRef}
                  value={notes[question.id] ?? ''}
                />
              </div>
            ) : null}
          </section>

          <section className="surface kbd-hint-strip">
            <div className="kbd-hint-list">
              <span className="kbd-hint-item">
                <kbd>↑</kbd>
                <kbd>↓</kbd> 选选项
              </span>
              <span className="kbd-hint-item">
                <kbd>1</kbd>–<kbd>4</kbd> / <kbd>A</kbd>–<kbd>D</kbd> 直选
              </span>
              <span className="kbd-hint-item">
                <kbd>Space</kbd> {question.type === 'multiple' ? '勾选' : '确认/下题'}
              </span>
              <span className="kbd-hint-item">
                <kbd>Enter</kbd> {isRevealed ? '下一题' : '提交'}
              </span>
              <span className="kbd-hint-item">
                <kbd>←</kbd>
                <kbd>→</kbd> 切题
              </span>
              <span className="kbd-hint-item">
                <kbd>F</kbd> 收藏
              </span>
              <span className="kbd-hint-item">
                <kbd>N</kbd> 笔记
              </span>
            </div>

            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                restartSession()
              }}
              type="button"
            >
              <RotateCw size={12} />
              <span>重新洗牌</span>
            </button>
          </section>
        </div>

        {sheetOpen ? (
          <aside className="surface sheet-panel" aria-label="答题卡">
            <div className="sheet-header">
              <span>答题卡</span>
              <span className="mono" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                {isExamMode && !isExamSubmitted
                  ? `${examDraftAnsweredCount}/${session.questionOrder.length}`
                  : `${summary.answered}/${session.questionOrder.length}`}
              </span>
            </div>

            <div className="sheet-grid">
              {session.questionOrder.map((qid, idx) => {
                const ans = session.answers[qid]
                const hasDraft = (session.draftSelections[qid]?.length ?? 0) > 0
                const starred = isBookmarked(qid)
                let stateClass = ''
                if (ans) {
                  stateClass = ans.isCorrect ? 'is-correct' : 'is-wrong'
                } else if (hasDraft) {
                  stateClass = 'is-draft'
                }
                return (
                  <button
                    className={[
                      'sheet-cell',
                      stateClass,
                      idx === session.currentIndex ? 'is-current' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    key={qid}
                    onClick={() => goToIndex(idx)}
                    type="button"
                  >
                    {idx + 1}
                    {starred ? <span className="sheet-star-dot" /> : null}
                  </button>
                )
              })}
            </div>

            <div className="sheet-legend">
              <span>
                <i className="legend-dot" style={{ background: 'var(--correct)' }} />
                正确
              </span>
              <span>
                <i className="legend-dot" style={{ background: 'var(--wrong)' }} />
                错误
              </span>
              {isExamMode && !isExamSubmitted ? (
                <span>
                  <i className="legend-dot" style={{ background: 'var(--accent)' }} />
                  已填
                </span>
              ) : null}
              <span>
                <i className="legend-dot" style={{ background: 'var(--star)' }} />
                收藏
              </span>
            </div>
          </aside>
        ) : null}
      </div>
    </div>
  )
}
