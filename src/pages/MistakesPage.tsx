import { Eye, EyeOff, FileText, Play, Star, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuiz } from '../context/QuizContext'
import type { OptionKey } from '../types'

type NotebookTab = 'mistakes' | 'bookmarks'

export function MistakesPage() {
  const {
    questionBank,
    questionMap,
    mistakes,
    bookmarks,
    notes,
    removeMistake,
    clearMistakes,
    toggleBookmark,
    startMistakesPractice,
    startBookmarksPractice,
    startSingleQuestionList,
  } = useQuiz()
  const navigate = useNavigate()

  const [tab, setTab] = useState<NotebookTab>('mistakes')
  const [chapterFilter, setChapterFilter] = useState<number>(0)
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({})
  const [confirmClear, setConfirmClear] = useState(false)

  const mistakeEntries = useMemo(() => {
    return mistakes
      .map((record) => ({ record, question: questionMap[record.questionId] }))
      .filter((item): item is { record: (typeof mistakes)[number]; question: NonNullable<(typeof questionMap)[string]> } =>
        Boolean(item.question),
      )
      .filter((item) => chapterFilter === 0 || item.question.chapterId === chapterFilter)
  }, [mistakes, questionMap, chapterFilter])

  const bookmarkEntries = useMemo(() => {
    const ids = Array.from(new Set([...bookmarks, ...Object.keys(notes)]))
    return ids
      .map((id) => questionMap[id])
      .filter((q): q is NonNullable<(typeof questionMap)[string]> => Boolean(q))
      .filter((q) => chapterFilter === 0 || q.chapterId === chapterFilter)
  }, [bookmarks, notes, questionMap, chapterFilter])

  function toggleReveal(id: string) {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  function handleStartMistakes() {
    const next = startMistakesPractice(chapterFilter > 0 ? [chapterFilter] : undefined)
    if (next) {
      navigate('/practice')
    }
  }

  function handleStartBookmarks() {
    if (chapterFilter > 0) {
      const ids = bookmarkEntries.map((q) => q.id)
      const next = startSingleQuestionList(ids, `第 ${chapterFilter} 讲收藏与笔记专项`)
      if (next) {
        navigate('/practice')
      }
      return
    }
    const next = startBookmarksPractice()
    if (next) {
      navigate('/practice')
    }
  }

  function handleClearMistakes() {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    clearMistakes()
    setConfirmClear(false)
  }

  return (
    <div className="stack-lg">
      <section className="dashboard-header">
        <div className="dashboard-title">
          <h1>错题本与收藏</h1>
          <p>
            默认隐藏标准答案，避免重练前剧透；需要复盘时可单题展开答案与逐项解析。
          </p>
        </div>

        <div className="quick-actions">
          {tab === 'mistakes' ? (
            <>
              <button
                className="btn btn-primary"
                disabled={mistakeEntries.length === 0}
                onClick={handleStartMistakes}
                type="button"
              >
                <Play size={14} />
                <span>重练当前错题（{mistakeEntries.length}）</span>
              </button>
              {mistakes.length > 0 ? (
                <button
                  className={confirmClear ? 'btn btn-danger' : 'btn btn-ghost'}
                  onClick={handleClearMistakes}
                  type="button"
                >
                  <Trash2 size={14} />
                  <span>{confirmClear ? '确认清空错题本' : '清空错题本'}</span>
                </button>
              ) : null}
            </>
          ) : (
            <button
              className="btn btn-primary"
              disabled={bookmarkEntries.length === 0}
              onClick={handleStartBookmarks}
              type="button"
            >
              <Play size={14} />
              <span>练习当前收藏（{bookmarkEntries.length}）</span>
            </button>
          )}
        </div>
      </section>

      <section className="surface filter-toolbar">
        <div className="segmented" style={{ width: 260 }}>
          <button
            className={tab === 'mistakes' ? 'segmented-btn is-active' : 'segmented-btn'}
            onClick={() => {
              setTab('mistakes')
              setConfirmClear(false)
            }}
            type="button"
          >
            错题本（{mistakes.length}）
          </button>
          <button
            className={tab === 'bookmarks' ? 'segmented-btn is-active' : 'segmented-btn'}
            onClick={() => setTab('bookmarks')}
            type="button"
          >
            收藏与笔记（{Array.from(new Set([...bookmarks, ...Object.keys(notes)])).length}）
          </button>
        </div>

        <select
          aria-label="按讲次筛选"
          className="select-control"
          onChange={(e) => setChapterFilter(Number(e.target.value))}
          value={chapterFilter}
        >
          <option value={0}>全部 15 讲</option>
          {questionBank.chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              第 {String(ch.id).padStart(2, '0')} 讲 · {ch.title}
            </option>
          ))}
        </select>
      </section>

      {tab === 'mistakes' ? (
        mistakeEntries.length === 0 ? (
          <div className="surface state-box" style={{ width: '100%' }}>
            <h2>{mistakes.length === 0 ? '错题本为空' : '该讲暂无错题'}</h2>
            <p>刷题时答错或选择“不知道”的题目会自动收录到这里。</p>
            <div className="state-actions">
              <Link className="btn btn-primary" to="/">
                去控制台开刷
              </Link>
            </div>
          </div>
        ) : (
          <section className="item-list">
            {mistakeEntries.map(({ record, question }) => {
              const revealed = Boolean(revealedIds[question.id])
              const noteText = notes[question.id]
              return (
                <article className="surface review-card" key={question.id}>
                  <div className="review-card-head">
                    <div className="question-tags">
                      <span className="tag tag-wrong mono">错 {record.wrongCount} 次</span>
                      <span className="tag">
                        第 {String(question.chapterId).padStart(2, '0')} 讲 · {question.chapterTitle}
                      </span>
                      <span className="tag mono">原题 #{question.originalNumber}</span>
                      <span className="tag">
                        上次选：
                        <strong className="mono">
                          {record.wasUnknown ? '不知道' : record.lastSelectedKeys.join(' ') || '无'}
                        </strong>
                      </span>
                    </div>

                    <div className="action-group">
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => toggleReveal(question.id)}
                        type="button"
                      >
                        {revealed ? <EyeOff size={13} /> : <Eye size={13} />}
                        <span>{revealed ? '隐藏答案' : '查看答案'}</span>
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => removeMistake(question.id)}
                        type="button"
                      >
                        <Trash2 size={13} />
                        <span>移出</span>
                      </button>
                    </div>
                  </div>

                  <p className="review-prompt">{question.prompt}</p>

                  <div className="review-options-grid">
                    {question.options.map((opt) => {
                      const isAns = revealed && question.answerKeys.includes(opt.key as OptionKey)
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

                  {revealed ? (
                    <div className="explanation-box">
                      <p className="explanation-summary">
                        <strong className="mono" style={{ marginRight: 8 }}>
                          答案：{question.answerKeys.join(' ')}
                        </strong>
                        {question.explanation.summary}
                      </p>
                      <div className="explanation-options">
                        {(['A', 'B', 'C', 'D'] as OptionKey[]).map((k) => (
                          <div
                            className={
                              question.answerKeys.includes(k)
                                ? 'explanation-option-item is-answer'
                                : 'explanation-option-item'
                            }
                            key={k}
                          >
                            <span className="explanation-option-key">{k}.</span>
                            <span>{question.explanation.options[k]}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {noteText ? (
                    <div className="modal-feedback" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <FileText size={13} />
                      <span>笔记：{noteText}</span>
                    </div>
                  ) : null}
                </article>
              )
            })}
          </section>
        )
      ) : bookmarkEntries.length === 0 ? (
        <div className="surface state-box" style={{ width: '100%' }}>
          <h2>还没有收藏或笔记</h2>
          <p>刷题时按 F 收藏疑难题，或按 N 记录自己的解题口诀。</p>
          <div className="state-actions">
            <Link className="btn btn-primary" to="/">
              去刷题
            </Link>
          </div>
        </div>
      ) : (
        <section className="item-list">
          {bookmarkEntries.map((question) => {
            const revealed = Boolean(revealedIds[question.id])
            const starred = bookmarks.includes(question.id)
            const noteText = notes[question.id]
            return (
              <article className="surface review-card" key={question.id}>
                <div className="review-card-head">
                  <div className="question-tags">
                    {starred ? (
                      <span className="tag tag-star">
                        <Star size={11} fill="currentColor" />
                        已收藏
                      </span>
                    ) : null}
                    <span className="tag">
                      第 {String(question.chapterId).padStart(2, '0')} 讲 · {question.chapterTitle}
                    </span>
                    <span className="tag mono">原题 #{question.originalNumber}</span>
                  </div>

                  <div className="action-group">
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => toggleReveal(question.id)}
                      type="button"
                    >
                      {revealed ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{revealed ? '隐藏答案' : '查看答案'}</span>
                    </button>
                    {starred ? (
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => toggleBookmark(question.id)}
                        type="button"
                      >
                        取消收藏
                      </button>
                    ) : null}
                  </div>
                </div>

                <p className="review-prompt">{question.prompt}</p>

                <div className="review-options-grid">
                  {question.options.map((opt) => {
                    const isAns = revealed && question.answerKeys.includes(opt.key as OptionKey)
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

                {revealed ? (
                  <div className="explanation-box">
                    <p className="explanation-summary">
                      <strong className="mono" style={{ marginRight: 8 }}>
                        答案：{question.answerKeys.join(' ')}
                      </strong>
                      {question.explanation.summary}
                    </p>
                  </div>
                ) : null}

                {noteText ? (
                  <div className="modal-feedback" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <FileText size={13} />
                    <span>笔记：{noteText}</span>
                  </div>
                ) : null}
              </article>
            )
          })}
        </section>
      )}
    </div>
  )
}
