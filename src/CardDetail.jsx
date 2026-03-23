import { useState, useRef } from 'react'
import { updateCard, deleteCard, uploadAttachment, removeAttachment } from './useFirestore'

const LABELS = [
  { name: 'Red', color: '#ef4444' },
  { name: 'Orange', color: '#f97316' },
  { name: 'Blue', color: '#3b82f6' },
  { name: 'Green', color: '#22c55e' },
  { name: 'Purple', color: '#a855f7' },
]

export default function CardDetail({ card, boardId, onClose }) {
  const [title, setTitle] = useState(card.title)
  const [notes, setNotes] = useState(card.notes || '')
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef(null)

  const save = (field, value) => {
    updateCard(boardId, card.id, { [field]: value })
  }

  const handleDelete = () => {
    deleteCard(boardId, card.id)
    onClose()
  }

  const handleFiles = async (files) => {
    if (!files.length) return
    setUploading(true)
    for (const file of files) {
      await uploadAttachment(boardId, card.id, file)
    }
    setUploading(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    handleFiles([...e.dataTransfer.files])
  }

  const handleRemoveAttachment = (attachment) => {
    removeAttachment(boardId, card.id, attachment)
  }

  const isImage = (type) => type?.startsWith('image/')

  const attachments = card.attachments || []

  const createdAt = card.createdAt?.toDate?.()
  const formattedDate = createdAt
    ? createdAt.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Just now'

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[3px]" />
      <div
        className="relative h-full w-full max-w-md bg-[#161618] shadow-2xl border-l border-white/[0.06] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        {/* Drag overlay */}
        {dragOver && (
          <div className="absolute inset-0 z-10 bg-indigo-500/10 border-2 border-dashed border-indigo-400/50 rounded-lg m-3 flex items-center justify-center pointer-events-none">
            <p className="text-indigo-400 text-sm font-medium">Drop files here</p>
          </div>
        )}

        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <span className="text-[10px] text-white/20 tracking-widest uppercase font-semibold">
              Card detail
            </span>
            <button
              onClick={onClose}
              className="text-white/20 hover:text-white/50 transition-colors p-1 rounded hover:bg-white/[0.06]"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </div>

          {/* Title */}
          <input
            className="w-full text-lg font-semibold text-white/90 border-0 outline-none bg-transparent placeholder-white/15 mb-1"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => save('title', title)}
            placeholder="Card title"
          />

          {/* Created date */}
          <p className="text-[11px] text-white/20 mb-6">{formattedDate}</p>

          {/* Label */}
          <div className="mb-6">
            <p className="text-[10px] text-white/30 font-semibold mb-2 uppercase tracking-widest">
              Label
            </p>
            <div className="flex gap-2">
              {LABELS.map((l) => (
                <button
                  key={l.color}
                  title={l.name}
                  onClick={() =>
                    save('label', card.label === l.color ? null : l.color)
                  }
                  className="w-5 h-5 rounded-full transition-all hover:scale-110"
                  style={{
                    backgroundColor: l.color,
                    boxShadow:
                      card.label === l.color
                        ? `0 0 0 2px #161618, 0 0 0 4px ${l.color}`
                        : 'none',
                    opacity: card.label === l.color ? 1 : 0.6,
                  }}
                />
              ))}
              {card.label && (
                <button
                  onClick={() => save('label', null)}
                  className="text-[11px] text-white/20 hover:text-white/40 ml-1"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="mb-6">
            <p className="text-[10px] text-white/30 font-semibold mb-2 uppercase tracking-widest">
              Notes
            </p>
            <textarea
              className="w-full min-h-[140px] text-[13px] text-white/60 bg-white/[0.03] rounded-xl border border-white/[0.06] p-3 outline-none focus:border-white/[0.12] focus:bg-white/[0.05] transition-colors resize-y placeholder-white/15"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={() => save('notes', notes)}
              placeholder="Add notes..."
            />
          </div>

          {/* Attachments */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] text-white/30 font-semibold uppercase tracking-widest">
                Attachments
              </p>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] text-white/20 hover:text-white/40 transition-colors"
              >
                + Add file
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => handleFiles([...e.target.files])}
              />
            </div>

            {uploading && (
              <p className="text-[11px] text-indigo-400/60 mb-2">Uploading...</p>
            )}

            {attachments.length === 0 && !uploading && (
              <div className="border border-dashed border-white/[0.06] rounded-xl p-4 text-center">
                <p className="text-[11px] text-white/15">
                  Drag & drop files here or click &quot;Add file&quot;
                </p>
              </div>
            )}

            {attachments.length > 0 && (
              <div className="flex flex-col gap-2">
                {attachments.map((att, i) => (
                  <div key={i} className="group flex items-center gap-3 bg-white/[0.03] rounded-lg border border-white/[0.06] p-2">
                    {isImage(att.type) ? (
                      <a href={att.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                        <img
                          src={att.url}
                          alt={att.name}
                          className="w-10 h-10 rounded object-cover"
                        />
                      </a>
                    ) : (
                      <div className="w-10 h-10 rounded bg-white/[0.06] flex items-center justify-center shrink-0">
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-white/25">
                          <path d="M9 1.5H4a1 1 0 00-1 1v11a1 1 0 001 1h8a1 1 0 001-1V5.5L9 1.5z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M9 1.5V5.5H13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[12px] text-white/50 hover:text-white/70 truncate block transition-colors"
                      >
                        {att.name}
                      </a>
                    </div>
                    <button
                      onClick={() => handleRemoveAttachment(att)}
                      className="opacity-0 group-hover:opacity-100 text-white/20 hover:text-red-400 p-1 transition-all"
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M3 3L9 9M9 3L3 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Delete */}
          <button
            onClick={handleDelete}
            className="text-[11px] text-red-400/40 hover:text-red-400 transition-colors"
          >
            Delete card
          </button>
        </div>
      </div>
    </div>
  )
}
