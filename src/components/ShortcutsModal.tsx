import { X } from 'lucide-react'
import { useEffect } from 'react'

interface ShortcutsModalProps {
  open: boolean
  onClose: () => void
}

const SHORTCUT_GROUPS = [
  {
    title: '刷题与模拟考',
    rows: [
      { keys: ['↑', '↓'], alt: ['W', 'S'], desc: '上下移动选项焦点' },
      { keys: ['Enter'], desc: '单选直接判题 / 多选提交 / 判题后切下一题' },
      { keys: ['Space'], desc: '单选判题并切题 / 多选勾选或取消当前项' },
      { keys: ['1', '4'], alt: ['A', 'D'], desc: '直达对应选项（单选直选 / 多选切换）' },
      { keys: ['←', '→'], alt: ['H', 'L'], desc: '上一题 / 下一题' },
      { keys: ['U'], alt: ['0'], desc: '不知道（直接看答案并收录错题本）' },
      { keys: ['E'], desc: '展开 / 折叠逐项解析' },
      { keys: ['F'], desc: '收藏 / 取消收藏当前题' },
      { keys: ['N'], desc: '展开并聚焦单题笔记输入框' },
      { keys: ['M'], desc: '错题重练时快速移出 / 保留错题本' },
      { keys: ['G'], desc: '打开 / 关闭答题卡面板' },
    ],
  },
  {
    title: '选章 / 配伍 / 检索',
    rows: [
      { keys: ['↑', '↓'], desc: '选章列表或科学家列表移动焦点' },
      { keys: ['1', '0'], alt: ['A', 'J'], desc: '配伍页按数字选科学家，按字母直接配对成就' },
      { keys: ['Enter'], desc: '开始本轮练习 / 确认提交' },
      { keys: ['/'], desc: '题库检索页聚焦搜索框' },
      { keys: ['?'], desc: '打开 / 关闭此快捷键说明' },
      { keys: ['Esc'], desc: '退出输入框焦点或关闭浮层' },
    ],
  },
]

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  useEffect(() => {
    if (!open) {
      return
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) {
    return null
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        aria-labelledby="shortcuts-modal-title"
        aria-modal="true"
        className="modal-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
      >
        <div className="modal-header">
          <div>
            <h2 id="shortcuts-modal-title">键盘快捷键</h2>
            <p className="modal-subtitle">输入框聚焦时自动暂停全局快捷键，按 Esc 返回键盘导航。</p>
          </div>
          <button aria-label="关闭" className="icon-btn" onClick={onClose} type="button">
            <X size={16} />
          </button>
        </div>

        <div className="shortcuts-grid">
          {SHORTCUT_GROUPS.map((group) => (
            <section className="shortcuts-section" key={group.title}>
              <h3>{group.title}</h3>
              <ul className="shortcuts-list">
                {group.rows.map((row) => (
                  <li className="shortcut-row" key={row.desc}>
                    <span className="shortcut-desc">{row.desc}</span>
                    <span className="shortcut-keys">
                      {row.keys.map((k) => (
                        <kbd key={k}>{k}</kbd>
                      ))}
                      {row.alt ? (
                        <>
                          <span className="shortcut-sep">/</span>
                          {row.alt.map((k) => (
                            <kbd key={k}>{k}</kbd>
                          ))}
                        </>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
