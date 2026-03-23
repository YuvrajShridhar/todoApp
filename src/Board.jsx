import { useState, useMemo } from 'react'
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  horizontalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import Column from './Column'
import CardDetail from './CardDetail'
import { useColumns, useCards, reorderCards, reorderColumns, addColumn } from './useFirestore'

export default function Board({ boardId }) {
  const { columns, loading } = useColumns(boardId)
  const cards = useCards(boardId)
  const [activeCard, setActiveCard] = useState(null)
  const [activeColumn, setActiveColumn] = useState(null)
  const [selectedCard, setSelectedCard] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

  const columnIds = useMemo(() => columns.map((c) => c.id), [columns])

  const getCardsForColumn = (colId) =>
    cards.filter((c) => c.columnId === colId).sort((a, b) => a.order - b.order)

  const findColumnOfCard = (cardId) => {
    const card = cards.find((c) => c.id === cardId)
    return card?.columnId
  }

  const handleDragStart = (event) => {
    const { active } = event
    const type = active.data.current?.type

    if (type === 'card') {
      setActiveCard(active.data.current.card)
    } else if (type === 'column') {
      setActiveColumn(active.data.current.column)
    }
  }

  const handleDragOver = (event) => {
    const { active, over } = event
    if (!over || active.data.current?.type !== 'card') return

    const activeId = active.id
    const overId = over.id
    const activeColId = findColumnOfCard(activeId)

    let overColId
    if (over.data.current?.type === 'card') {
      overColId = findColumnOfCard(overId)
    } else if (over.data.current?.type === 'column') {
      overColId = over.data.current.columnId
    } else {
      return
    }

    if (!activeColId || !overColId || activeColId === overColId) return

    // Move card to new column — assign it at the end for now, dragEnd refines position
    const targetCards = getCardsForColumn(overColId)
    const maxOrder = targetCards.length > 0 ? Math.max(...targetCards.map((c) => c.order)) + 1 : 0

    reorderCards(boardId, [{ id: activeId, columnId: overColId, order: maxOrder }])
  }

  const handleDragEnd = (event) => {
    const { active, over } = event
    setActiveCard(null)
    setActiveColumn(null)

    if (!over) return

    const type = active.data.current?.type

    if (type === 'column') {
      if (active.id !== over.id) {
        const oldIdx = columns.findIndex((c) => c.id === active.id)
        // over could be a column or a droppable — find column index
        let newIdx = columns.findIndex((c) => c.id === over.id)
        if (newIdx === -1) return
        const reordered = arrayMove(columns, oldIdx, newIdx)
        const updates = reordered.map((c, i) => ({ id: c.id, order: i }))
        reorderColumns(boardId, updates)
      }
      return
    }

    if (type === 'card') {
      const activeId = active.id
      let overColId
      let overCardId = null

      if (over.data.current?.type === 'card') {
        overColId = findColumnOfCard(over.id)
        overCardId = over.id
      } else if (over.data.current?.type === 'column') {
        overColId = over.data.current.columnId
      } else {
        overColId = findColumnOfCard(activeId)
      }

      if (!overColId) return

      const colCards = cards
        .filter((c) => c.columnId === overColId)
        .sort((a, b) => a.order - b.order)

      const activeIdx = colCards.findIndex((c) => c.id === activeId)
      let newIdx = overCardId ? colCards.findIndex((c) => c.id === overCardId) : colCards.length - 1
      if (newIdx === -1) newIdx = colCards.length - 1

      if (activeIdx === newIdx) return

      const reordered = arrayMove(colCards, activeIdx, newIdx)
      const updates = reordered.map((c, i) => ({ id: c.id, columnId: overColId, order: i }))
      reorderCards(boardId, updates)
    }
  }

  const handleAddColumn = () => {
    const title = prompt('Column name:')
    if (title?.trim()) {
      addColumn(boardId, title.trim(), columns)
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-sm text-white/20">Loading board...</p>
      </div>
    )
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="flex-1 flex gap-5 p-5 overflow-x-auto items-start">
          <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
            {columns.map((col) => (
              <Column
                key={col.id}
                column={col}
                cards={getCardsForColumn(col.id)}
                allCards={cards}
                boardId={boardId}
                columns={columns}
                onCardClick={setSelectedCard}
              />
            ))}
          </SortableContext>

          {/* Add column button */}
          <button
            onClick={handleAddColumn}
            className="shrink-0 w-72 py-3 text-sm text-white/15 hover:text-white/40 border border-dashed border-white/[0.08] hover:border-white/[0.15] rounded-xl transition-colors"
          >
            + Add column
          </button>
        </div>

        <DragOverlay>
          {activeCard && (
            <div className="bg-[#1e1e20] rounded-xl border border-white/[0.1] shadow-2xl px-3 py-2.5 w-72 rotate-2">
              <div className="flex items-start gap-2">
                {activeCard.label && (
                  <span className="mt-1 w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: activeCard.label }} />
                )}
                <span className="text-sm text-white/80">{activeCard.title}</span>
              </div>
            </div>
          )}
          {activeColumn && (
            <div className="bg-[#1a1a1c] rounded-xl border border-white/[0.08] shadow-2xl p-4 w-72 rotate-1 opacity-80">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white/30">
                {activeColumn.title}
              </h3>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {selectedCard && (
        <CardDetail
          card={selectedCard}
          boardId={boardId}
          onClose={() => setSelectedCard(null)}
        />
      )}
    </>
  )
}
