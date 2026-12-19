import { Eye, EyeOff, Play, Search, Star } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuiz } from '../context/QuizContext'
import { shouldIgnoreGlobalKey } from '../lib/keyboard'
import type { OptionKey, TypeFilter } from '../types'

export function BankPage() {
  const {
    questionBank,
    mistakes,
    bookmarks,
    toggleBookmark,
    startSingleQuestionList,
  } = useQuiz()
  const navigate = useNavigate()

  const [query, setQuery] = useState('')
  const [chapterId, setChapterId] = useState(0)
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [showAnswers, setShowAnswers] = useState(true)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const mistakeSet = useMemo(() => new Set(mistakes.map((m) => m.questionId)), [mistakes])
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks])

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase()
    return questionBank.questions.filter((item) => {
      if (chapterId > 0 && item.chapterId !== chapterId) {
        return false
      }
      if (typeFilter !== 'all' && item.type !== typeFilter) {
        return false
      }
      if (!qLower) {
        return true
      }
      const haystack = [
        `#${item.originalNumber}`,
        item.chapterTitle,
        item.prompt,
        ...item.options.map((o) => o.text),
        item.explanation.summary,
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(qLower)
    })
  }, [questionBank.questions, query, chapterId, typeFilter])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && document.activeElement === inputRef.current) {
        inputRef.current?.blur()
        return
      }
      if (shouldIgnoreGlobalKey(event)) {
        return
      }
      if (event.key === '/') {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  function handlePracticeFiltered() {
    if (!filtered.length) {
      return
    }
    const label = query.trim()
      ? `检索刷题：“${query.trim()}”`
      : chapterId > 0
        ? `第 ${chapterId} 讲顺序刷题`
        : '筛选题库练习'
    const next = startSingleQuestionList(
      filtered.map((q) => q.id),
      label,
      'sequential',
    )
    if (next) {
      navigate('/practice')
    }
  }

  return (
    <div className="stack-lg">
      <section className="dashboard-header">
        <div className="dashboard-title">
          <h1>题库检索与背题模式</h1>
          <p>
            按关键词、原题号或讲次即时检索全部 {questionBank.totalQuestions} 道独立题，支持直接背题或将筛选结果导入刷题。
          </p>
        </div>

        <div className="quick-actions">
          <button
            className="btn btn-secondary"
            onClick={() => setShowAnswers((v) => !v)}
            type="button"
          >
            {showAnswers ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{showAnswers ? '隐藏答案自测' : '显示答案与解析'}</span>
          </button>
          <button
            className="btn btn-primary"
            disabled={filtered.length === 0}
            onClick={handlePracticeFiltered}
            type="button"
          >
            <Play size={14} />
            <span>刷当前筛选（{filtered.length}）</span>
          </button>
        </div>
      </section>

      <section className="surface filter-toolbar">
        <div className="search-field">
          <Search size={14} />
          <input
            aria-label="检索题干、选项、解析或题号"
            className="search-input"
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索关键词、术语、科学家或 #题号..."
            ref={inputRef}
            type="text"
            value={query}
          />
          <span className="search-kbd">
            <kbd>/</kbd>
          </span>
        </div>

        <select
          aria-label="筛选讲次"
          className="select-control"
          onChange={(e) => setChapterId(Number(e.target.value))}
          value={chapterId}
        >
          <option value={0}>全部 15 讲</option>
          {questionBank.chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              第 {String(ch.id).padStart(2, '0')} 讲 · {ch.title}（{ch.questionCount}）
            </option>
          ))}
        </select>

        <div className="segmented" style={{ width: 196 }}>
          <button
            className={typeFilter === 'all' ? 'segmented-btn is-active' : 'segmented-btn'}
            onClick={() => setTypeFilter('all')}
            type="button"
          >
            全部
          </button>
          <button
            className={typeFilter === 'single' ? 'segmented-btn is-active' : 'segmented-btn'}
            onClick={() => setTypeFilter('single')}
            type="button"
          >
            单选
          </button>
          <button
            className={typeFilter === 'multiple' ? 'segmented-btn is-active' : 'segmented-btn'}
            onClick={() => setTypeFilter('multiple')}
            type="button"
          >
            多选
          </button>
        </div>
      </section>

      <section className="item-list">
        {filtered.length === 0 ? (
          <div className="surface state-box" style={{ width: '100%' }}>
            <h2>没有匹配的题目</h2>
            <p>尝试换个关键词或清空章节过滤条件。</p>
          </div>
        ) : (
          filtered.map((item) => {
            const starred = bookmarkSet.has(item.id)
            const inMistake = mistakeSet.has(item.id)
            return (
              <article className="surface review-card" key={item.id}>
                <div className="review-card-head">
                  <div className="question-tags">
                    <span className="tag mono">#{item.originalNumber}</span>
                    <span className={item.type === 'multiple' ? 'tag tag-accent' : 'tag'}>
                      {item.type === 'multiple' ? '多选' : '单选'}
                    </span>
                    <span className="tag">
                      第 {String(item.chapterId).padStart(2, '0')} 讲 · {item.chapterTitle}
                    </span>
                    {inMistake ? <span className="tag tag-wrong">错题</span> : null}
                  </div>

                  <button
                    aria-label={starred ? '取消收藏' : '收藏'}
                    className={starred ? 'icon-btn is-active' : 'icon-btn'}
                    onClick={() => toggleBookmark(item.id)}
                    type="button"
                  >
                    <Star size={14} fill={starred ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <p className="review-prompt">{item.prompt}</p>

                <div className="review-options-grid">
                  {item.options.map((opt) => {
                    const isAns = showAnswers && item.answerKeys.includes(opt.key as OptionKey)
                    return (
                      <div
                        className={isAns ? 'review-option is-answer' : 'review-option'}
                        key={opt.key}
                      >
                        <strong className="mono">{opt.key}.</strong> {opt.text}
                      </div>
                    )
                  })}
                </div>

                {showAnswers ? (
                  <div className="explanation-box">
                    <p className="explanation-summary">
                      <strong className="mono" style={{ marginRight: 8 }}>
                        答案：{item.answerKeys.join(' ')}
                      </strong>
                      {item.explanation.summary}
                    </p>
                    <div className="explanation-options">
                      {(['A', 'B', 'C', 'D'] as OptionKey[]).map((k) => (
                        <div
                          className={
                            item.answerKeys.includes(k)
                              ? 'explanation-option-item is-answer'
                              : 'explanation-option-item'
                          }
                          key={k}
                        >
                          <span className="explanation-option-key">{k}.</span>
                          <span>{item.explanation.options[k]}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </article>
            )
          })
        )}
      </section>
    </div>
  )
}
