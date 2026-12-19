import { AlertCircle, CheckCircle2, Play, RotateCw, XCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuiz } from '../context/QuizContext'
import { computeSessionSummary, formatDuration } from '../lib/quizEngine'
import type { OptionKey } from '../types'

type ReviewFilter = 'all' | 'wrong' | 'correct'

export function ResultsPage() {
  const {
    session,
    questionMap,
    restartSession,
    startSingleQuestionList,
    clearSession,
  } = useQuiz()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<ReviewFilter>('wrong')

  const summary = useMemo(() => {
    if (!session) {
      return null
    }
    return computeSessionSummary(session, questionMap)
  }, [session, questionMap])

  const reviewItems = useMemo(() => {
    if (!session) {
      return []
    }
    return session.questionOrder
      .map((id, idx) => ({
        index: idx + 1,
        question: questionMap[id],
        answer: session.answers[id],
      }))
      .filter((item) => Boolean(item.question))
  }, [session, questionMap])

  const wrongIds = useMemo(
    () =>
      reviewItems
        .filter((item) => !item.answer || !item.answer.isCorrect)
        .map((item) => item.question.id),
    [reviewItems],
  )

  const filteredItems = useMemo(() => {
    if (filter === 'all') {
      return reviewItems
    }
    if (filter === 'wrong') {
      return reviewItems.filter((item) => !item.answer || !item.answer.isCorrect)
    }
    return reviewItems.filter((item) => Boolean(item.answer?.isCorrect))
  }, [reviewItems, filter])

  if (!session || !summary) {
    return (
      <div className="center-screen">
        <div className="surface state-box">
          <h1>暂无本轮结算数据</h1>
          <p>开始一轮刷题或模拟考后，可在这里查看正确率与错题复盘。</p>
          <div className="state-actions">
            <Link className="btn btn-primary" to="/">
              返回控制台
            </Link>
          </div>
        </div>
      </div>
    )
  }

  function handleRetryWrong() {
    const next = startSingleQuestionList(wrongIds, `${session?.title ?? '本轮'} · 错题重练`)
    if (next) {
      navigate('/practice')
    }
  }

  function handleRestart() {
    const next = restartSession()
    if (next) {
      navigate('/practice')
    }
  }

  return (
    <div className="stack-lg">
      <section className="dashboard-header">
        <div className="dashboard-title">
          <h1>{session.title} · 结算复盘</h1>
          <p>
            共 {summary.total} 题，已作答 {summary.answered} 题，用时{' '}
            {formatDuration(session.elapsedSec)}。所有答错及未答题目已自动沉淀至错题本。
          </p>
        </div>

        <div className="quick-actions">
          {wrongIds.length > 0 ? (
            <button className="btn btn-primary" onClick={handleRetryWrong} type="button">
              <Play size={14} />
              <span>重练本轮错题（{wrongIds.length}）</span>
            </button>
          ) : null}
          <button className="btn btn-secondary" onClick={handleRestart} type="button">
            <RotateCw size={14} />
            <span>重新乱序刷一遍</span>
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => {
              clearSession()
              navigate('/')
            }}
            type="button"
          >
            返回控制台
          </button>
        </div>
      </section>

      <section className="metrics-strip">
        <div className="surface metric-tile">
          <div className="metric-head">
            <span>正确率</span>
            <CheckCircle2 size={14} />
          </div>
          <div className="metric-value mono">{summary.accuracy}%</div>
          <div className="metric-sub">
            答对 {summary.correct} / 已答 {summary.answered}
          </div>
        </div>

        <div className="surface metric-tile">
          <div className="metric-head">
            <span>仿真卷面分</span>
          </div>
          <div className="metric-value mono">
            {summary.earnedScore} / {summary.totalScore}
          </div>
          <div className="metric-sub">单选 0.5 分 · 多选 1.5 分</div>
        </div>

        <div className="surface metric-tile">
          <div className="metric-head">
            <span>错误 / 未答</span>
            <XCircle size={14} />
          </div>
          <div className="metric-value mono">
            {summary.incorrect} / {summary.unanswered}
          </div>
          <div className="metric-sub">可一键发起本轮错题重练</div>
        </div>

        <div className="surface metric-tile">
          <div className="metric-head">
            <span>总用时</span>
            <AlertCircle size={14} />
          </div>
          <div className="metric-value mono">{formatDuration(session.elapsedSec)}</div>
          <div className="metric-sub">共 {summary.total} 题</div>
        </div>
      </section>

      <section className="surface filter-toolbar">
        <div className="segmented" style={{ width: 280 }}>
          <button
            className={filter === 'wrong' ? 'segmented-btn is-active' : 'segmented-btn'}
            onClick={() => setFilter('wrong')}
            type="button"
          >
            错题与未答（{wrongIds.length}）
          </button>
          <button
            className={filter === 'correct' ? 'segmented-btn is-active' : 'segmented-btn'}
            onClick={() => setFilter('correct')}
            type="button"
          >
            答对（{summary.correct}）
          </button>
          <button
            className={filter === 'all' ? 'segmented-btn is-active' : 'segmented-btn'}
            onClick={() => setFilter('all')}
            type="button"
          >
            全部（{summary.total}）
          </button>
        </div>

        <Link className="btn btn-secondary btn-sm" to="/practice">
          回到做题页
        </Link>
      </section>

      <section className="item-list">
        {filteredItems.length === 0 ? (
          <div className="surface state-box" style={{ width: '100%' }}>
            <h2>当前筛选下没有题目</h2>
            <p>本轮表现很稳，切换标签可查看其他题目。</p>
          </div>
        ) : (
          filteredItems.map(({ index, question, answer }) => {
            const isCorrect = Boolean(answer?.isCorrect)
            const picked = answer?.selectedKeys ?? []
            return (
              <article className="surface review-card" key={question.id}>
                <div className="review-card-head">
                  <div className="question-tags">
                    <span className="tag mono">#{index}</span>
                    <span className={isCorrect ? 'tag tag-correct' : 'tag tag-wrong'}>
                      {isCorrect ? '正确' : answer?.isUnknown ? '不知道' : answer ? '错误' : '未作答'}
                    </span>
                    <span className="tag">
                      第 {String(question.chapterId).padStart(2, '0')} 讲 · {question.chapterTitle}
                    </span>
                    <span className="tag mono">原题 #{question.originalNumber}</span>
                  </div>
                  <div className="verdict-answers" style={{ fontSize: 12 }}>
                    答案 <strong className="mono">{question.answerKeys.join(' ')}</strong>
                    {' · '}你选 <strong className="mono">{picked.length ? picked.join(' ') : '无'}</strong>
                  </div>
                </div>

                <p className="review-prompt">{question.prompt}</p>

                <div className="review-options-grid">
                  {question.options.map((opt) => {
                    const isAns = question.answerKeys.includes(opt.key as OptionKey)
                    const isWrongPick = picked.includes(opt.key as OptionKey) && !isAns
                    return (
                      <div
                        className={[
                          'review-option',
                          isAns ? 'is-answer' : '',
                          isWrongPick ? 'is-wrong-pick' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        key={opt.key}
                      >
                        <strong className="mono">{opt.key}.</strong> {opt.text}
                      </div>
                    )
                  })}
                </div>

                <div className="explanation-box">
                  <p className="explanation-summary">{question.explanation.summary}</p>
                </div>
              </article>
            )
          })
        )}
      </section>
    </div>
  )
}
