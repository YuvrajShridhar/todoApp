import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

export default function SortableCard({ card, onClick }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id, data: { type: 'card', card } })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onClick(card)}
      className="group bg-[#1a1a1c] rounded-xl border border-white/[0.06] px-3 py-2.5 cursor-grab active:cursor-grabbing hover:border-white/[0.12] hover:bg-[#1e1e20] transition-all select-none"
    >
      <div className="flex items-start gap-2">
        {card.label && (
          <span
            className="mt-1.5 w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: card.label }}
          />
        )}
        <div className="flex-1 min-w-0">
          <span className="text-[13px] text-white/70 leading-snug">{card.title}</span>
          {card.attachments?.length > 0 && (
            <div className="flex items-center gap-1 mt-1.5">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-white/20">
                <path d="M6.5 3L3.5 6a2.12 2.12 0 003 3l4-4a2.83 2.83 0 00-4-4L2 5.5a1.41 1.41 0 002 2L7.5 4" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="text-[10px] text-white/20">{card.attachments.length}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
