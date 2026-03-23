import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import SortableCard from './SortableCard'
import { addCard, updateColumn, deleteColumn } from './useFirestore'

export default function Column({ column, cards, allCards, boardId, onCardClick, columns }) {
  const [newCardTitle, setNewCardTitle] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(column.title)

  const {
    attributes,
    listeners,
    setNodeRef: setSortableRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column.id, data: { type: 'column', column } })

  const { setNodeRef: setDroppableRef } = useDroppable({
    id: `column-droppable-${column.id}`,
    data: { type: 'column', columnId: column.id },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  const cardIds = cards.map((c) => c.id)

  const handleAddCard = async () => {
    const trimmed = newCardTitle.trim()
    if (!trimmed) return
    await addCard(boardId, column.id, trimmed, allCards)
    setNewCardTitle('')
    setIsAdding(false)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleAddCard()
    if (e.key === 'Escape') {
      setIsAdding(false)
      setNewCardTitle('')
    }
  }

  const handleRename = () => {
    const trimmed = editTitle.trim()
    if (trimmed && trimmed !== column.title) {
      updateColumn(boardId, column.id, { title: trimmed })
    } else {
      setEditTitle(column.title)
    }
    setIsEditing(false)
  }

  const handleDeleteColumn = () => {
    if (cards.length > 0) {
      if (!confirm(`Delete "${column.title}" and its ${cards.length} card(s)?`)) return
    }
    deleteColumn(boardId, column.id)
  }

  return (
    <div
      ref={setSortableRef}
      style={style}
      className="flex flex-col w-72 shrink-0"
    >
      {/* Column header */}
      <div
        className="flex items-center justify-between mb-3 px-1 group"
        {...attributes}
        {...listeners}
      >
        {isEditing ? (
          <input
            className="text-[11px] font-semibold uppercase tracking-wider text-white/50 bg-transparent border-b border-white/20 outline-none py-0.5"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleRename()
              if (e.key === 'Escape') {
                setEditTitle(column.title)
                setIsEditing(false)
              }
            }}
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <h3
            className="text-[11px] font-semibold uppercase tracking-wider text-white/25 cursor-text"
            onDoubleClick={(e) => {
              e.stopPropagation()
              setIsEditing(true)
            }}
          >
            {column.title}
            <span className="ml-2 text-white/10 font-normal">{cards.length}</span>
          </h3>
        )}
        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation()
              setIsAdding(true)
            }}
            className="p-1 text-white/20 hover:text-white/50 rounded hover:bg-white/[0.06] transition-colors"
            title="Add card"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 2.5V11.5M2.5 7H11.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              handleDeleteColumn()
            }}
            className="p-1 text-white/20 hover:text-red-400 rounded hover:bg-white/[0.06] transition-colors"
            title="Delete column"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M4 4L10 10M10 4L4 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Card list */}
      <div
        ref={setDroppableRef}
        className="flex flex-col gap-1.5 flex-1 min-h-[40px] rounded-xl p-1"
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {cards.map((card) => (
            <SortableCard key={card.id} card={card} onClick={onCardClick} />
          ))}
        </SortableContext>
      </div>

      {/* Add card input */}
      {isAdding ? (
        <div className="mt-2 px-1">
          <input
            className="w-full text-sm bg-[#1e1e20] border border-white/[0.08] rounded-lg px-3 py-2 outline-none focus:border-white/[0.15] text-white/80 placeholder-white/20"
            placeholder="Card title..."
            value={newCardTitle}
            onChange={(e) => setNewCardTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              if (!newCardTitle.trim()) {
                setIsAdding(false)
                setNewCardTitle('')
              }
            }}
            autoFocus
          />
        </div>
      ) : (
        <button
          onClick={() => setIsAdding(true)}
          className="mt-2 mx-1 text-xs text-white/15 hover:text-white/40 text-left py-1.5 px-2 rounded-md hover:bg-white/[0.04] transition-colors"
        >
          + Add card
        </button>
      )}
    </div>
  )
}
