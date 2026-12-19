import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { QuizProvider } from './context/QuizContext'
import { useDataBanks } from './hooks/useDataBanks'
import { AboutPage } from './pages/AboutPage'
import { BankPage } from './pages/BankPage'
import { DashboardPage } from './pages/DashboardPage'
import { MatchingPage } from './pages/MatchingPage'
import { MistakesPage } from './pages/MistakesPage'
import { PracticePage } from './pages/PracticePage'
import { ResultsPage } from './pages/ResultsPage'
import './styles/app.css'

export default function App() {
  const { questionBank, scientistBank, loading, error, reload } = useDataBanks()

  if (loading) {
    return (
      <div className="center-screen">
        <div className="surface state-box">
          <h1>正在载入遗传学题库</h1>
          <p>读取 150 道选择题解析与 30 位科学家配伍数据...</p>
        </div>
      </div>
    )
  }

  if (error || !questionBank || !scientistBank) {
    return (
      <div className="center-screen">
        <div className="surface state-box">
          <h1>题库载入失败</h1>
          <p>{error ?? '未能获取到题库数据文件。'}</p>
          <div className="state-actions">
            <button className="btn btn-primary" onClick={reload} type="button">
              重新加载
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <QuizProvider questionBank={questionBank} scientistBank={scientistBank}>
      <AppShell>
        <Routes>
          <Route element={<DashboardPage />} path="/" />
          <Route element={<PracticePage />} path="/practice" />
          <Route element={<ResultsPage />} path="/results" />
          <Route element={<MistakesPage />} path="/mistakes" />
          <Route element={<MatchingPage />} path="/matching" />
          <Route element={<BankPage />} path="/bank" />
          <Route element={<AboutPage />} path="/about" />
          <Route element={<Navigate replace to="/" />} path="*" />
        </Routes>
      </AppShell>
    </QuizProvider>
  )
}
