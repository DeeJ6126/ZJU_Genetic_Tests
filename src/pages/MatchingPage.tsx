import { Check, CheckCircle2, Eye, EyeOff, RotateCw, XCircle } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuiz } from '../context/QuizContext'
import { shouldIgnoreGlobalKey } from '../lib/keyboard'
import { shuffleArray } from '../lib/quizEngine'
import type { ScientistEntry } from '../types'

type PoolScope = 'exam' | 'all' | 'unmastered'
type ViewTab = 'drill' | 'list'

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']

export function MatchingPage() {
  const { scientistBank, scientistMasteredIds, toggleScientistMastered } = useQuiz()
  const [viewTab, setViewTab] = useState<ViewTab>('drill')
  const [scope, setScope] = useState<PoolScope>('exam')
  const [groupSize, setGroupSize] = useState<5 | 10>(5)
  const [hideAnswersInList, setHideAnswersInList] = useState(false)

  // Matching round state
  const [leftItems, setLeftItems] = useState<ScientistEntry[]>([])
  const [rightItems, setRightItems] = useState<ScientistEntry[]>([])
  const [pairs, setPairs] = useState<Record<string, string>>({}) // leftId -> rightId
  const [activeLeftId, setActiveLeftId] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  // Keyboard navigation state
  const [activeCol, setActiveCol] = useState<'left' | 'right'>('left')
  const [leftFocusIdx, setLeftFocusIdx] = useState(0)
  const [rightFocusIdx, setRightFocusIdx] = useState(0)

  const filteredPool = useMemo(() => {
    const masteredSet = new Set(scientistMasteredIds)
    return scientistBank.items.filter((item) => {
      if (scope === 'exam') {
        return item.tier === 'exam'
      }
      if (scope === 'unmastered') {
        return !masteredSet.has(item.id)
      }
      return true
    })
  }, [scientistBank.items, scope, scientistMasteredIds])

  const startNewRound = useCallback(
    (pool: ScientistEntry[], size: number) => {
      const picked = shuffleArray(pool).slice(0, Math.min(size, pool.length))
      setLeftItems(picked)
      setRightItems(shuffleArray(picked))
      setPairs({})
      setActiveLeftId(picked[0]?.id ?? null)
      setSubmitted(false)
      setActiveCol('left')
      setLeftFocusIdx(0)
      setRightFocusIdx(0)
    },
    [],
  )

  const filteredPoolRef = useRef(filteredPool)
  filteredPoolRef.current = filteredPool

  useEffect(() => {
    startNewRound(filteredPoolRef.current, groupSize)
  }, [scope, groupSize, startNewRound])

  const pairIndexByLeft = useMemo(() => {
    const map: Record<string, number> = {}
    leftItems.forEach((item, idx) => {
      if (pairs[item.id]) {
        map[item.id] = idx + 1
      }
    })
    return map
  }, [leftItems, pairs])

  const pairedLeftByRight = useMemo(() => {
    const map: Record<string, string> = {}
    for (const [lId, rId] of Object.entries(pairs)) {
      map[rId] = lId
    }
    return map
  }, [pairs])

  const pairedCount = Object.keys(pairs).length
  const allPaired = leftItems.length > 0 && pairedCount === leftItems.length

  const roundScore = useMemo(() => {
    if (!submitted) {
      return null
    }
    let correct = 0
    for (const item of leftItems) {
      if (pairs[item.id] === item.id) {
        correct += 1
      }
    }
    return { correct, total: leftItems.length }
  }, [submitted, leftItems, pairs])

  function handleSelectLeft(itemId: string, idx: number) {
    if (submitted) {
      return
    }
    setLeftFocusIdx(idx)
    setActiveLeftId(itemId)
    setActiveCol('right')
  }

  function handleSelectRight(rightId: string, idx: number) {
    if (submitted) {
      return
    }
    setRightFocusIdx(idx)
    if (!activeLeftId) {
      const firstUnpaired = leftItems.find((item) => !pairs[item.id])
      if (!firstUnpaired) {
        return
      }
      setActiveLeftId(firstUnpaired.id)
    }
    const targetLeft = activeLeftId ?? leftItems[0]?.id
    if (!targetLeft) {
      return
    }

    setPairs((prev) => {
      const next = { ...prev }
      // If rightId was already linked to another left item, unlink it first
      for (const [k, v] of Object.entries(next)) {
        if (v === rightId) {
          delete next[k]
        }
      }
      if (prev[targetLeft] === rightId) {
        delete next[targetLeft]
      } else {
        next[targetLeft] = rightId
      }
      return next
    })

    // Auto-advance active left item to next unpaired scientist
    const nextUnpairedIdx = leftItems.findIndex(
      (item) => item.id !== targetLeft && !pairs[item.id],
    )
    if (nextUnpairedIdx >= 0) {
      setActiveLeftId(leftItems[nextUnpairedIdx].id)
      setLeftFocusIdx(nextUnpairedIdx)
    }
  }

  function handleSubmitRound() {
    if (!leftItems.length || submitted) {
      return
    }
    setSubmitted(true)
    // Auto-mark newly mastered items that were matched correctly
    for (const item of leftItems) {
      if (pairs[item.id] === item.id && !scientistMasteredIds.includes(item.id)) {
        toggleScientistMastered(item.id)
      }
    }
  }

  // Keyboard support in drill mode
  useEffect(() => {
    if (viewTab !== 'drill' || !leftItems.length) {
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (shouldIgnoreGlobalKey(event)) {
        return
      }
      const key = event.key
      const upper = key.toUpperCase()

      if (submitted) {
        if (key === 'Enter' || key === ' ') {
          event.preventDefault()
          startNewRound(filteredPoolRef.current, groupSize)
        }
        return
      }

      if (key === 'ArrowLeft') {
        event.preventDefault()
        setActiveCol('left')
        return
      }
      if (key === 'ArrowRight') {
        event.preventDefault()
        setActiveCol('right')
        return
      }
      if (key === 'ArrowDown') {
        event.preventDefault()
        if (activeCol === 'left') {
          setLeftFocusIdx((i) => {
            const next = (i + 1) % leftItems.length
            setActiveLeftId(leftItems[next].id)
            return next
          })
        } else {
          setRightFocusIdx((i) => (i + 1) % rightItems.length)
        }
        return
      }
      if (key === 'ArrowUp') {
        event.preventDefault()
        if (activeCol === 'left') {
          setLeftFocusIdx((i) => {
            const next = (i - 1 + leftItems.length) % leftItems.length
            setActiveLeftId(leftItems[next].id)
            return next
          })
        } else {
          setRightFocusIdx((i) => (i - 1 + rightItems.length) % rightItems.length)
        }
        return
      }

      // Direct letter keys A..J pair active scientist with achievement A..J immediately
      const letterIdx = LETTERS.indexOf(upper)
      if (letterIdx >= 0 && letterIdx < rightItems.length) {
        event.preventDefault()
        handleSelectRight(rightItems[letterIdx].id, letterIdx)
        return
      }

      // Direct number keys 1..9, 0 select scientist 1..10 on the left
      if (key >= '0' && key <= '9') {
        const idx = key === '0' ? 9 : Number(key) - 1
        if (leftItems[idx]) {
          event.preventDefault()
          handleSelectLeft(leftItems[idx].id, idx)
        }
        return
      }

      if (key === ' ') {
        event.preventDefault()
        if (activeCol === 'left' && leftItems[leftFocusIdx]) {
          handleSelectLeft(leftItems[leftFocusIdx].id, leftFocusIdx)
        } else if (activeCol === 'right' && rightItems[rightFocusIdx]) {
          handleSelectRight(rightItems[rightFocusIdx].id, rightFocusIdx)
        }
        return
      }

      if (key === 'Enter') {
        event.preventDefault()
        if (allPaired) {
          handleSubmitRound()
        } else if (activeCol === 'left' && leftItems[leftFocusIdx]) {
          handleSelectLeft(leftItems[leftFocusIdx].id, leftFocusIdx)
        } else if (activeCol === 'right' && rightItems[rightFocusIdx]) {
          handleSelectRight(rightItems[rightFocusIdx].id, rightFocusIdx)
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <div className="stack-lg">
      <section className="dashboard-header">
        <div className="dashboard-title">
          <h1>科学家与经典成就配伍专项</h1>
          <p>
            期末固定 10 分配伍题（20-21 / 22-23 / 23-24 连续必考），收录 15 位历年真题必考科学家与 15 位教材拓展学者。
          </p>
        </div>

        <div className="quick-actions">
          <div className="segmented" style={{ width: 200 }}>
            <button
              className={viewTab === 'drill' ? 'segmented-btn is-active' : 'segmented-btn'}
              onClick={() => setViewTab('drill')}
              type="button"
            >
              配伍测验
            </button>
            <button
              className={viewTab === 'list' ? 'segmented-btn is-active' : 'segmented-btn'}
              onClick={() => setViewTab('list')}
              type="button"
            >
              速记一览
            </button>
          </div>
        </div>
      </section>

      <section className="surface filter-toolbar">
        <div className="action-group">
          <div className="segmented" style={{ width: 300 }}>
            <button
              className={scope === 'exam' ? 'segmented-btn is-active' : 'segmented-btn'}
              onClick={() => setScope('exam')}
              type="button"
            >
              历年真题（15）
            </button>
            <button
              className={scope === 'all' ? 'segmented-btn is-active' : 'segmented-btn'}
              onClick={() => setScope('all')}
              type="button"
            >
              全部拓展（30）
            </button>
            <button
              className={scope === 'unmastered' ? 'segmented-btn is-active' : 'segmented-btn'}
              onClick={() => setScope('unmastered')}
              type="button"
            >
              未掌握（{scientistBank.items.length - scientistMasteredIds.length}）
            </button>
          </div>

          {viewTab === 'drill' ? (
            <div className="segmented" style={{ width: 160 }}>
              <button
                className={groupSize === 5 ? 'segmented-btn is-active' : 'segmented-btn'}
                onClick={() => setGroupSize(5)}
                type="button"
              >
                5 题/组
              </button>
              <button
                className={groupSize === 10 ? 'segmented-btn is-active' : 'segmented-btn'}
                onClick={() => setGroupSize(10)}
                type="button"
              >
                10 题/组
              </button>
            </div>
          ) : (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setHideAnswersInList((v) => !v)}
              type="button"
            >
              {hideAnswersInList ? <Eye size={13} /> : <EyeOff size={13} />}
              <span>{hideAnswersInList ? '显示全部成就' : '遮住成就自测'}</span>
            </button>
          )}
        </div>

        {viewTab === 'drill' ? (
          <div className="action-group">
            {roundScore ? (
              <span className={roundScore.correct === roundScore.total ? 'tag tag-correct mono' : 'tag tag-accent mono'}>
                本组得分 {roundScore.correct} / {roundScore.total}
              </span>
            ) : (
              <span className="tag mono">
                已配对 {pairedCount} / {leftItems.length}
              </span>
            )}
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => startNewRound(filteredPool, groupSize)}
              type="button"
            >
              <RotateCw size={13} />
              <span>换一组</span>
            </button>
            {!submitted ? (
              <button
                className="btn btn-primary btn-sm"
                disabled={!allPaired}
                onClick={handleSubmitRound}
                type="button"
              >
                <span>提交判分</span>
                <kbd>Enter</kbd>
              </button>
            ) : null}
          </div>
        ) : (
          <span className="tag mono">
            已掌握 {scientistMasteredIds.length} / {scientistBank.items.length}
          </span>
        )}
      </section>

      {viewTab === 'drill' ? (
        leftItems.length === 0 ? (
          <div className="surface state-box" style={{ width: '100%' }}>
            <h2>当前范围已全部掌握</h2>
            <p>切换到“历年真题”或“全部拓展”可以继续随机抽题巩固。</p>
            <div className="state-actions">
              <button className="btn btn-primary" onClick={() => setScope('exam')} type="button">
                重练真题 15 位
              </button>
            </div>
          </div>
        ) : (
          <>
            <section className="matching-board">
              <div className="matching-column">
                <div className="matching-col-head">
                  <span>科学家（左栏 · 先选）</span>
                  <span className="mono">{activeCol === 'left' ? '当前焦点' : '← 切换'}</span>
                </div>
                {leftItems.map((item, idx) => {
                  const assignedRightId = pairs[item.id]
                  const rightIdx = assignedRightId
                    ? rightItems.findIndex((r) => r.id === assignedRightId)
                    : -1
                  const isActive = !submitted && activeLeftId === item.id
                  const isFocused = !submitted && activeCol === 'left' && leftFocusIdx === idx
                  const isCorrect = submitted && assignedRightId === item.id
                  const isWrong = submitted && assignedRightId !== item.id
                  return (
                    <button
                      className={[
                        'match-card',
                        isActive ? 'is-active' : '',
                        isFocused ? 'is-focused' : '',
                        !submitted && assignedRightId ? 'is-paired' : '',
                        isCorrect ? 'is-correct' : '',
                        isWrong ? 'is-wrong' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      key={item.id}
                      onClick={() => handleSelectLeft(item.id, idx)}
                      type="button"
                    >
                      <span className="option-badge">{idx + 1}</span>
                      <div>
                        <div className="match-title">{item.scientist}</div>
                        <div className="match-sub">
                          {item.chineseName}
                          {item.examYears.length > 0
                            ? ` · 考过：${item.examYears.join(', ')}`
                            : ''}
                        </div>
                        {submitted && isWrong ? (
                          <div className="match-sub" style={{ color: 'var(--correct)', marginTop: 4 }}>
                            正解：{item.achievement}
                          </div>
                        ) : null}
                      </div>
                      {rightIdx >= 0 ? (
                        <span className="tag tag-accent mono">{LETTERS[rightIdx]}</span>
                      ) : null}
                    </button>
                  )
                })}
              </div>

              <div className="matching-column">
                <div className="matching-col-head">
                  <span>代表成就 / 贡献（右栏 · 配对）</span>
                  <span className="mono">{activeCol === 'right' ? '当前焦点' : '→ 切换'}</span>
                </div>
                {rightItems.map((item, idx) => {
                  const linkedLeftId = pairedLeftByRight[item.id]
                  const linkedNum = linkedLeftId ? pairIndexByLeft[linkedLeftId] : undefined
                  const isFocused = !submitted && activeCol === 'right' && rightFocusIdx === idx
                  const isCorrect = submitted && linkedLeftId === item.id
                  const isWrong = submitted && linkedLeftId !== item.id
                  return (
                    <button
                      className={[
                        'match-card',
                        isFocused ? 'is-focused' : '',
                        !submitted && linkedLeftId ? 'is-paired' : '',
                        isCorrect ? 'is-correct' : '',
                        isWrong ? 'is-wrong' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      key={item.id}
                      onClick={() => handleSelectRight(item.id, idx)}
                      type="button"
                    >
                      <span className="option-badge">{LETTERS[idx]}</span>
                      <div>
                        <div className="match-title">{item.achievement}</div>
                        {submitted ? <div className="match-sub">{item.note}</div> : null}
                      </div>
                      {linkedNum ? (
                        <span className={isCorrect ? 'tag tag-correct mono' : isWrong ? 'tag tag-wrong mono' : 'tag tag-accent mono'}>
                          {isCorrect ? <CheckCircle2 size={11} /> : isWrong ? <XCircle size={11} /> : null}
                          #{linkedNum}
                        </span>
                      ) : null}
                    </button>
                  )
                })}
              </div>
            </section>

            <section className="surface kbd-hint-strip">
              <div className="kbd-hint-list">
                <span className="kbd-hint-item">
                  <kbd>←</kbd>
                  <kbd>→</kbd> 切换左/右栏
                </span>
                <span className="kbd-hint-item">
                  <kbd>↑</kbd>
                  <kbd>↓</kbd> 移动焦点
                </span>
                <span className="kbd-hint-item">
                  <kbd>1</kbd>–<kbd>{groupSize === 10 ? '0' : '5'}</kbd> 选科学家
                </span>
                <span className="kbd-hint-item">
                  <kbd>A</kbd>–<kbd>{groupSize === 10 ? 'J' : 'E'}</kbd> 直配成就
                </span>
                <span className="kbd-hint-item">
                  <kbd>Space</kbd> 选中/配对
                </span>
                <span className="kbd-hint-item">
                  <kbd>Enter</kbd> {submitted ? '下一组' : '配对/提交'}
                </span>
              </div>
              {submitted ? (
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => startNewRound(filteredPool, groupSize)}
                  type="button"
                >
                  <span>下一组</span>
                  <kbd>Enter</kbd>
                </button>
              ) : null}
            </section>
          </>
        )
      ) : (
        <section className="surface scientist-table">
          {filteredPool.map((item) => {
            const mastered = scientistMasteredIds.includes(item.id)
            return (
              <div className="scientist-row" key={item.id}>
                <div>
                  <div className="match-title">{item.scientist}</div>
                  <div className="match-sub">{item.chineseName}</div>
                  <div className="question-tags" style={{ marginTop: 6 }}>
                    {item.tier === 'exam' ? (
                      <span className="tag tag-accent mono">
                        真题 {item.examYears.join(' / ')}
                      </span>
                    ) : (
                      <span className="tag">教材与题库</span>
                    )}
                  </div>
                </div>

                <div>
                  <div
                    className="match-title"
                    style={
                      hideAnswersInList
                        ? { filter: 'blur(5px)', userSelect: 'none' }
                        : undefined
                    }
                  >
                    {item.achievement}
                  </div>
                  <div
                    className="match-sub"
                    style={
                      hideAnswersInList
                        ? { filter: 'blur(5px)', userSelect: 'none', marginTop: 4 }
                        : { marginTop: 4 }
                    }
                  >
                    {item.note}
                  </div>
                </div>

                <button
                  className={mastered ? 'btn btn-secondary btn-sm is-active' : 'btn btn-ghost btn-sm'}
                  onClick={() => toggleScientistMastered(item.id)}
                  type="button"
                >
                  <Check size={13} />
                  <span>{mastered ? '已掌握' : '标记掌握'}</span>
                </button>
              </div>
            )
          })}
        </section>
      )}
    </div>
  )
}
