import { useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { FileSpreadsheet, Loader2 } from 'lucide-react'

interface Props {
  onFiles: (files: File[]) => void
  busy: boolean
  compact?: boolean
}

export default function ImportDropzone({ onFiles, busy, compact }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragging(false)
    const files = Array.from(e.dataTransfer.files).filter((f) => /\.(xlsx|xls)$/i.test(f.name))
    if (files.length) onFiles(files)
  }

  return (
    <section
      className={`dropzone ${dragging ? 'dragging' : ''} ${compact ? 'compact' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      aria-label="导入微信账单"
    >
      <FileSpreadsheet size={compact ? 28 : 48} aria-hidden="true" />
      <div className="dropzone-copy">
        <h2>{compact ? '导入更多账单' : '导入微信账单'}</h2>
        <p>拖入或选择微信支付导出的 XLSX 账单文件（可多选）。</p>
      </div>
      <button type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
        {busy ? (
          <>
            <Loader2 size={16} className="spin" /> 解析中…
          </>
        ) : (
          '选择账单文件'
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls"
        multiple
        hidden
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files) : []
          if (files.length) onFiles(files)
          e.target.value = ''
        }}
      />
    </section>
  )
}
