import { Download, RotateCcw, Upload, X } from 'lucide-react'
import { useEffect, useState, type ChangeEvent } from 'react'
import { useQuiz } from '../context/QuizContext'

interface DataTransferModalProps {
  open: boolean
  onClose: () => void
}

export function DataTransferModal({ open, onClose }: DataTransferModalProps) {
  const {
    mistakes,
    bookmarks,
    stats,
    notes,
    scientistMasteredIds,
    exportUserData,
    importUserData,
    resetAllProgress,
  } = useQuiz()
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    if (!open) {
      setConfirmReset(false)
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

  function handleExport() {
    const content = exportUserData()
    const blob = new Blob([content], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `zju-genetics-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setStatusMessage('已导出当前设备的错题、收藏、笔记与学习进度。')
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) {
      return
    }
    try {
      const text = await file.text()
      const res = importUserData(text)
      setStatusMessage(
        `导入成功：合并 ${res.mistakes} 条错题、${res.bookmarks} 条收藏、${res.stats} 条作答记录。`,
      )
    } catch (err) {
      setStatusMessage(err instanceof Error ? `导入失败：${err.message}` : '导入失败：无效 JSON 文件。')
    }
  }

  function handleReset() {
    if (!confirmReset) {
      setConfirmReset(true)
      return
    }
    resetAllProgress()
    setConfirmReset(false)
    setStatusMessage('已清空全部本地学习记录。')
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        aria-labelledby="data-modal-title"
        aria-modal="true"
        className="modal-panel modal-panel-sm"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
      >
        <div className="modal-header">
          <div>
            <h2 id="data-modal-title">本地数据与备份</h2>
            <p className="modal-subtitle">所有记录保存在浏览器本地，换设备时可用 JSON 同步。</p>
          </div>
          <button aria-label="关闭" className="icon-btn" onClick={onClose} type="button">
            <X size={16} />
          </button>
        </div>

        <div className="data-summary-grid">
          <div className="mini-stat">
            <span className="mini-stat-label">已刷题数</span>
            <strong className="mono">{Object.keys(stats).length}</strong>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-label">错题本</span>
            <strong className="mono">{mistakes.length}</strong>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-label">收藏 / 笔记</span>
            <strong className="mono">
              {bookmarks.length} / {Object.keys(notes).length}
            </strong>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-label">配伍已掌握</span>
            <strong className="mono">{scientistMasteredIds.length}</strong>
          </div>
        </div>

        <div className="modal-actions-stack">
          <button className="btn btn-primary" onClick={handleExport} type="button">
            <Download size={15} />
            <span>导出 JSON 备份</span>
          </button>

          <label className="btn btn-secondary file-trigger">
            <Upload size={15} />
            <span>从 JSON 合并导入</span>
            <input accept="application/json" onChange={handleImport} type="file" />
          </label>

          <button
            className={confirmReset ? 'btn btn-danger' : 'btn btn-ghost'}
            onClick={handleReset}
            type="button"
          >
            <RotateCcw size={15} />
            <span>{confirmReset ? '再次点击确认清空全部记录' : '清空全部本地记录'}</span>
          </button>
        </div>

        {statusMessage ? <p className="modal-feedback">{statusMessage}</p> : null}
      </div>
    </div>
  )
}
