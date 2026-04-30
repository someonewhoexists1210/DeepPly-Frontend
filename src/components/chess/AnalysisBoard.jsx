import { useEffect, useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import { Chessboard } from 'react-chessboard'

export default function AnalysisBoard({
  moves = [],
  moveIndex = 0,
  color=true,
  onMoveCountChange,
}) {
  const colorStr = (color) ? 'white' : 'black' 
  const [boardWidth, setBoardWidth] = useState(540)
  useEffect(() => {
    if (typeof onMoveCountChange === 'function') {
      onMoveCountChange(moves.length)
    }
  }, [moves.length, onMoveCountChange])

  useEffect(() => {
    const updateBoardWidth = () => {
      const width = window.innerWidth

      if (width < 640) {
        setBoardWidth(Math.max(280, width - 32))
        return
      }

      if (width < 1024) {
        setBoardWidth(420)
        return
      }

      setBoardWidth(540)
    }

    updateBoardWidth()
    window.addEventListener('resize', updateBoardWidth)

    return () => window.removeEventListener('resize', updateBoardWidth)
  }, [])

  const safeMoveIndex = useMemo(
    () => Math.min(Math.max(moveIndex, 0), moves.length),
    [moveIndex, moves.length],
  )

  const fen = useMemo(() => {
    const replay = new Chess()

    for (let index = 0; index < safeMoveIndex; index += 1) {
      replay.move(moves[index])
    }

    return replay.fen()
  }, [moves, safeMoveIndex])

  return (
    <div className="panel p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Board</p>
        <p className="text-sm text-slate-300">
          Move <span className="font-semibold text-white">{safeMoveIndex}</span> /{' '}
          {moves.length}
        </p>
      </div>

      <div className="mx-auto w-fit">
        <Chessboard
          id="deepply-analysis-board"
          position={fen}
          boardWidth={boardWidth}
          boardOrientation={colorStr}
          arePiecesDraggable={false}
        />
      </div>
    </div>
  )
}