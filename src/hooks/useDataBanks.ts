import { useCallback, useEffect, useState } from 'react'
import type { QuestionBank, ScientistBank } from '../types'

interface DataState {
  questionBank: QuestionBank | null
  scientistBank: ScientistBank | null
  loading: boolean
  error: string | null
  reload: () => void
}

export function useDataBanks(): DataState {
  const [questionBank, setQuestionBank] = useState<QuestionBank | null>(null)
  const [scientistBank, setScientistBank] = useState<ScientistBank | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  const reload = useCallback(() => {
    setAttempt((n) => n + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const base = import.meta.env.BASE_URL || '/'
        const [qRes, sRes] = await Promise.all([
          fetch(`${base}data/question-bank.json`),
          fetch(`${base}data/scientists.json`),
        ])
        if (!qRes.ok) {
          throw new Error(`选择题库加载失败（HTTP ${qRes.status}）`)
        }
        if (!sRes.ok) {
          throw new Error(`科学家配伍题库加载失败（HTTP ${sRes.status}）`)
        }
        const [qJson, sJson] = (await Promise.all([qRes.json(), sRes.json()])) as [
          QuestionBank,
          ScientistBank,
        ]
        if (!cancelled) {
          setQuestionBank(qJson)
          setScientistBank(sJson)
          setLoading(false)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : '未知加载错误')
          setLoading(false)
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [attempt])

  return { questionBank, scientistBank, loading, error, reload }
}
