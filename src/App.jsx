import { useState } from 'react'
import Board from './Board'
import { useBoards, addBoard, deleteBoard } from './useFirestore'

export default function App() {
  const { boards, loading } = useBoards()
  const [activeBoardId, setActiveBoardId] = useState('work')

  const handleAddBoard = async () => {
    const name = prompt('Board name:')
    if (!name?.trim()) return
    const id = await addBoard(name.trim(), boards)
    setActiveBoardId(id)
  }

  const handleDeleteBoard = (e, boardId) => {
    e.stopPropagation()
    const board = boards.find((b) => b.id === boardId)
    if (!confirm(`Delete board "${board?.name}" and all its data?`)) return
    deleteBoard(boardId)
    if (activeBoardId === boardId) {
      const remaining = boards.filter((b) => b.id !== boardId)
      setActiveBoardId(remaining[0]?.id || 'work')
    }
  }

  // Ensure activeBoardId exists
  const activeBoard = boards.find((b) => b.id === activeBoardId) || boards[0]
  const currentBoardId = activeBoard?.id || 'work'

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#0f0f10]">
        <p className="text-sm text-neutral-500">Loading...</p>
      </div>
    )
  }

  return (
    <div className="h-screen flex bg-[#0f0f10]">
      {/* Sidebar */}
      <aside className="w-52 shrink-0 flex flex-col border-r border-white/[0.06] bg-[#141415]">
        {/* Logo */}
        <div className="px-4 pt-4 pb-3 flex items-center gap-2">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="text-indigo-400">
            <rect x="1" y="1" width="6" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
            <rect x="11" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
            <rect x="11" y="11" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
          </svg>
          <span className="text-[13px] font-semibold text-white/90 tracking-tight">Kanban</span>
        </div>

        {/* Board list */}
        <div className="px-2 flex-1">
          <p className="px-2 pt-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-white/25">
            Boards
          </p>
          <nav className="flex flex-col gap-0.5">
            {boards.map((board) => (
              <button
                key={board.id}
                onClick={() => setActiveBoardId(board.id)}
                className={`group flex items-center justify-between w-full px-2.5 py-1.5 rounded-md text-[13px] transition-all ${
                  currentBoardId === board.id
                    ? 'bg-white/[0.08] text-white font-medium'
                    : 'text-white/40 hover:text-white/70 hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${
                    currentBoardId === board.id ? 'bg-indigo-400' : 'bg-white/20'
                  }`} />
                  {board.name}
                </div>
                {boards.length > 1 && (
                  <span
                    onClick={(e) => handleDeleteBoard(e, board.id)}
                    className="opacity-0 group-hover:opacity-100 text-white/20 hover:text-red-400 transition-all p-0.5"
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M2.5 2.5L7.5 7.5M7.5 2.5L2.5 7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </span>
                )}
              </button>
            ))}
          </nav>

          {/* Add board */}
          <button
            onClick={handleAddBoard}
            className="mt-1 w-full px-2.5 py-1.5 rounded-md text-[12px] text-white/20 hover:text-white/50 hover:bg-white/[0.04] text-left transition-colors"
          >
            + New board
          </button>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-white/[0.06]">
          <p className="text-[10px] text-white/15">Personal · No sharing</p>
        </div>
      </aside>

      {/* Main area */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Board header */}
        <header className="px-6 py-3 border-b border-white/[0.06] flex items-center">
          <h1 className="text-[15px] font-semibold text-white/90">{activeBoard?.name}</h1>
        </header>

        {/* Board content */}
        <Board key={currentBoardId} boardId={currentBoardId} />
      </main>
    </div>
  )
}
