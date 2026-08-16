import { useState } from 'react'
import { MoreVertical, Trash2, X } from 'lucide-react'

interface Props {
  onClear: () => void
}

export default function DataManagementMenu({ onClear }: Props) {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)

  return (
    <div className="dm-menu">
      <button
        type="button"
        className="icon-button"
        aria-label="数据管理"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v)
          setConfirming(false)
        }}
      >
        <MoreVertical size={18} />
      </button>
      {open && (
        <div className="dm-popover" role="menu">
          {!confirming ? (
            <button
              type="button"
              role="menuitem"
              className="dm-danger"
              onClick={() => setConfirming(true)}
            >
              <Trash2 size={16} /> 清空本地数据
            </button>
          ) : (
            <div className="dm-confirm">
              <p>确定清空所有账单数据？此操作不可撤销。</p>
              <div className="dm-confirm-actions">
                <button type="button" className="btn-secondary" onClick={() => setConfirming(false)}>
                  取消
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => {
                    onClear()
                    setOpen(false)
                    setConfirming(false)
                  }}
                >
                  确认清空
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {open && <button type="button" className="dm-backdrop" aria-label="关闭" onClick={() => setOpen(false)}><X size={0} /></button>}
    </div>
  )
}
