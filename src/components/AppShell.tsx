import {
  AlertCircle,
  BookOpen,
  Database,
  Dna,
  Github,
  Info,
  Keyboard,
  LayoutGrid,
  Moon,
  Play,
  Search,
  Sun,
  Users,
} from 'lucide-react'
import { useEffect, useState, type PropsWithChildren } from 'react'
import { NavLink } from 'react-router-dom'
import { useQuiz } from '../context/QuizContext'
import { hasModifierKey, isTypingTarget } from '../lib/keyboard'
import { DataTransferModal } from './DataTransferModal'
import { ShortcutsModal } from './ShortcutsModal'

export function AppShell({ children }: PropsWithChildren) {
  const { session, mistakes, preferences, toggleTheme } = useQuiz()
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [dataOpen, setDataOpen] = useState(false)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (hasModifierKey(event) || isTypingTarget(event.target) || dataOpen) {
        return
      }
      if (event.key === '?' || (event.shiftKey && event.key === '/')) {
        event.preventDefault()
        setShortcutsOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dataOpen])

  return (
    <div className="app-root">
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink className="brand" to="/">
            <span className="brand-icon" aria-hidden="true">
              <Dna size={15} />
            </span>
            <span className="brand-name">ZJU 遗传学题库</span>
          </NavLink>

          <nav aria-label="主导航" className="primary-nav">
            <NavLink className={navClass} end to="/">
              <LayoutGrid size={14} />
              <span>控制台</span>
            </NavLink>
            <NavLink className={navClass} to="/practice">
              <Play size={14} />
              <span>刷题</span>
              {session ? (
                <span className="nav-badge mono">
                  {session.currentIndex + 1}/{session.questionOrder.length}
                </span>
              ) : null}
            </NavLink>
            <NavLink className={navClass} to="/mistakes">
              <AlertCircle size={14} />
              <span>错题与收藏</span>
              {mistakes.length > 0 ? (
                <span className="nav-badge mono">{mistakes.length}</span>
              ) : null}
            </NavLink>
            <NavLink className={navClass} to="/matching">
              <Users size={14} />
              <span>科学家配伍</span>
            </NavLink>
            <NavLink className={navClass} to="/bank">
              <Search size={14} />
              <span>检索背题</span>
            </NavLink>
            <NavLink className={navClass} to="/about">
              <Info size={14} />
              <span>关于</span>
            </NavLink>
          </nav>

          <div className="topbar-actions">
            <button
              aria-label="数据导入导出"
              className="icon-btn"
              onClick={() => setDataOpen(true)}
              title="数据备份与导入导出"
              type="button"
            >
              <Database size={15} />
            </button>
            <button
              aria-label="键盘快捷键"
              className="icon-btn"
              onClick={() => setShortcutsOpen(true)}
              title="快捷键说明 (?)"
              type="button"
            >
              <Keyboard size={15} />
            </button>
            <button
              aria-label={preferences.theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
              className="icon-btn"
              onClick={toggleTheme}
              title={preferences.theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
              type="button"
            >
              {preferences.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </header>

      <main className="main-container">{children}</main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span className="footer-note">
            <BookOpen size={13} />
            <span>ZJU 遗传学及实验 · 由生科院开设</span>
          </span>
          <div className="footer-actions">
            <button
              className="footer-kbd-trigger"
              onClick={() => setShortcutsOpen(true)}
              type="button"
            >
              <span>全程键盘操作</span>
              <kbd>?</kbd>
            </button>
            <a
              className="footer-kbd-trigger"
              href="https://github.com/DeeJ6126/ZJU_Genetic_Tests"
              rel="noreferrer"
              target="_blank"
            >
              <Github size={13} />
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </footer>

      <ShortcutsModal onClose={() => setShortcutsOpen(false)} open={shortcutsOpen} />
      <DataTransferModal onClose={() => setDataOpen(false)} open={dataOpen} />
    </div>
  )
}

function navClass({ isActive }: { isActive: boolean }): string {
  return isActive ? 'nav-item is-active' : 'nav-item'
}
