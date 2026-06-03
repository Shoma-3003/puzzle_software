import { useEffect, useRef, useCallback } from 'react'
import { PuzzlePiece } from '../types/puzzle'
import { GeneratedPuzzle, BOARD_SIZE, CANVAS_W, CANVAS_H, TRAY_W, TRAY_A_H } from '../lib/puzzleGenerator'

// ボードスナップ: 正しい位置の10%以内
const BOARD_SNAP = 0.10
// グループスナップ（ピース同士の連結）: 18%以内
const GROUP_SNAP = 0.18

interface Props {
  puzzle: GeneratedPuzzle
  pieces: PuzzlePiece[]
  sourceImage: HTMLImageElement
  showHint: boolean
  onGroupMove: (groupId: number, dx: number, dy: number) => void
  onGroupSnap: (ids: number[]) => void
  onGroupMerge: (sourceGroupId: number, targetGroupId: number, alignDx: number, alignDy: number) => void
  onCleared: () => void
}

interface InitPos {
  x: number; y: number
  correctX: number; correctY: number
  row: number; col: number
}

interface DraggingState {
  groupId: number
  anchorId: number
  anchorOffsetX: number
  anchorOffsetY: number
  anchorInitX: number
  anchorInitY: number
  lastMouseX: number
  lastMouseY: number
  initPositions: Map<number, InitPos>
}

export default function PuzzleCanvas({
  puzzle, pieces, sourceImage, showHint,
  onGroupMove, onGroupSnap, onGroupMerge, onCleared,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dragging = useRef<DraggingState | null>(null)
  const piecesRef = useRef(pieces)
  piecesRef.current = pieces

  const { pieceW, pieceH } = puzzle
  const boardSnapThX = pieceW * BOARD_SNAP
  const boardSnapThY = pieceH * BOARD_SNAP
  const groupSnapThX = pieceW * GROUP_SNAP
  const groupSnapThY = pieceH * GROUP_SNAP

  // ─── Canvas描画 ───────────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)

    // ── ボードエリア（左側）──
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE)
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1
    ctx.strokeRect(0, 0, BOARD_SIZE, BOARD_SIZE)

    // ヒント: ボード上に半透明オーバーレイ
    if (showHint) {
      ctx.globalAlpha = 0.4
      ctx.drawImage(sourceImage, 0, 0)   // 自然サイズ(BOARD_SIZE×BOARD_SIZE)で描画
      ctx.globalAlpha = 1
    }

    // ── トレイA（右上）──
    const trayBH = CANVAS_H - TRAY_A_H
    ctx.fillStyle = '#1a2744'
    ctx.fillRect(BOARD_SIZE, 0, TRAY_W, TRAY_A_H)
    ctx.strokeStyle = '#2d4a7a'
    ctx.lineWidth = 1.5
    ctx.strokeRect(BOARD_SIZE, 0, TRAY_W, TRAY_A_H)
    ctx.fillStyle = '#7c9fd4'
    ctx.font = 'bold 14px sans-serif'
    ctx.fillText('トレイ A（保管）', BOARD_SIZE + 14, 22)

    // ── トレイB（右下）──
    ctx.fillStyle = '#1a3326'
    ctx.fillRect(BOARD_SIZE, TRAY_A_H, TRAY_W, trayBH)
    ctx.strokeStyle = '#2d7a52'
    ctx.lineWidth = 1.5
    ctx.strokeRect(BOARD_SIZE, TRAY_A_H, TRAY_W, trayBH)
    ctx.fillStyle = '#7cd4a8'
    ctx.font = 'bold 14px sans-serif'
    ctx.fillText('トレイ B（仕分けステージ）', BOARD_SIZE + 14, TRAY_A_H + 22)

    // ── ピース描画（配置済み→未配置→ドラッグ中の順）──
    const current = piecesRef.current
    const sorted = [...current].sort((a, b) => {
      const aZ = dragging.current?.groupId === a.groupId && !a.isPlaced ? 2 : a.isPlaced ? 0 : 1
      const bZ = dragging.current?.groupId === b.groupId && !b.isPlaced ? 2 : b.isPlaced ? 0 : 1
      return aZ - bZ
    })

    for (const piece of sorted) {
      const path = puzzle.paths[piece.id]
      ctx.save()
      ctx.translate(piece.currentX, piece.currentY)

      if (!piece.isPlaced) {
        ctx.shadowColor = 'rgba(0,0,0,0.6)'
        ctx.shadowBlur = 8
        ctx.shadowOffsetX = 3
        ctx.shadowOffsetY = 3
      }

      ctx.clip(path)
      ctx.shadowColor = 'transparent'

      // ── 修正: ピーススライスではなく全体画像をオフセット描画 ──
      // タブ部分（ピース境界外）も正しい画像が表示され、組み上がり時に隙間が生じない
      ctx.drawImage(sourceImage, -piece.col * pieceW, -piece.row * pieceH)

      ctx.strokeStyle = piece.isPlaced ? 'rgba(99,102,241,0.6)' : 'rgba(255,255,255,0.35)'
      ctx.lineWidth = 1.5
      ctx.stroke(path)
      ctx.restore()
    }
  }, [puzzle, sourceImage, showHint, pieceW, pieceH])

  useEffect(() => { draw() }, [pieces, showHint, draw])

  useEffect(() => {
    if (pieces.length > 0 && pieces.every(p => p.isPlaced)) onCleared()
  }, [pieces, onCleared])

  // ─── 座標変換 ─────────────────────────────────────────────────
  function getPos(e: React.MouseEvent | React.TouchEvent): { x: number; y: number } {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / rect.width
    const scaleY = canvas.height / rect.height
    const src = 'touches' in e ? e.touches[0] : e
    return {
      x: (src.clientX - rect.left) * scaleX,
      y: (src.clientY - rect.top) * scaleY,
    }
  }

  function hitTest(mx: number, my: number): PuzzlePiece | null {
    const current = piecesRef.current
    for (let i = current.length - 1; i >= 0; i--) {
      const p = current[i]
      if (p.isPlaced) continue
      const lx = mx - p.currentX
      const ly = my - p.currentY
      if (lx >= 0 && lx <= pieceW && ly >= 0 && ly <= pieceH) return p
    }
    return null
  }

  // ─── マウスイベント ───────────────────────────────────────────
  function onMouseDown(e: React.MouseEvent) {
    const { x, y } = getPos(e)
    const piece = hitTest(x, y)
    if (!piece) return

    const groupId = piece.groupId
    const groupPieces = piecesRef.current.filter(p => p.groupId === groupId && !p.isPlaced)

    const initPositions = new Map<number, InitPos>()
    groupPieces.forEach(p => {
      initPositions.set(p.id, {
        x: p.currentX, y: p.currentY,
        correctX: p.correctX, correctY: p.correctY,
        row: p.row, col: p.col,
      })
    })

    dragging.current = {
      groupId,
      anchorId: piece.id,
      anchorOffsetX: x - piece.currentX,
      anchorOffsetY: y - piece.currentY,
      anchorInitX: piece.currentX,
      anchorInitY: piece.currentY,
      lastMouseX: x,
      lastMouseY: y,
      initPositions,
    }
  }

  function onMouseMove(e: React.MouseEvent) {
    if (!dragging.current) return
    const { x, y } = getPos(e)
    const dx = x - dragging.current.lastMouseX
    const dy = y - dragging.current.lastMouseY
    dragging.current.lastMouseX = x
    dragging.current.lastMouseY = y
    if (dx !== 0 || dy !== 0) {
      onGroupMove(dragging.current.groupId, dx, dy)
    }
  }

  function onMouseUp() {
    if (!dragging.current) return
    const d = dragging.current
    dragging.current = null

    // ref の実座標から最終位置を計算（React state の遅延に依存しない）
    const actualAnchorX = d.lastMouseX - d.anchorOffsetX
    const actualAnchorY = d.lastMouseY - d.anchorOffsetY
    const totalDx = actualAnchorX - d.anchorInitX
    const totalDy = actualAnchorY - d.anchorInitY
    const anchorInit = d.initPositions.get(d.anchorId)!

    // ── 1. ボードスナップ判定 ──────────────────────────────────
    if (
      Math.abs(actualAnchorX - anchorInit.correctX) < boardSnapThX &&
      Math.abs(actualAnchorY - anchorInit.correctY) < boardSnapThY
    ) {
      onGroupSnap(Array.from(d.initPositions.keys()))
      return
    }

    // ── 2. ピース連結スナップ判定 ──────────────────────────────
    const allPieces = piecesRef.current
    const byPos = new Map<string, PuzzlePiece>()
    allPieces.forEach(p => byPos.set(`${p.row},${p.col}`, p))

    const DIRS = [
      { dr: -1, dc: 0 }, { dr: 1, dc: 0 },
      { dr: 0, dc: -1 }, { dr: 0, dc: 1 },
    ]

    for (const [, init] of d.initPositions) {
      const actualX = init.x + totalDx
      const actualY = init.y + totalDy

      for (const dir of DIRS) {
        const neighbor = byPos.get(`${init.row + dir.dr},${init.col + dir.dc}`)
        if (!neighbor || neighbor.isPlaced || neighbor.groupId === d.groupId) continue

        const expectedRelX = neighbor.correctX - init.correctX
        const expectedRelY = neighbor.correctY - init.correctY
        const diffX = Math.abs((neighbor.currentX - actualX) - expectedRelX)
        const diffY = Math.abs((neighbor.currentY - actualY) - expectedRelY)

        if (diffX < groupSnapThX && diffY < groupSnapThY) {
          const alignDx = (neighbor.currentX - expectedRelX) - actualX
          const alignDy = (neighbor.currentY - expectedRelY) - actualY

          // 連結先がボード上の正位置 → まとめてボードスナップ
          const neighborAtBoard =
            Math.abs(neighbor.currentX - neighbor.correctX) < boardSnapThX &&
            Math.abs(neighbor.currentY - neighbor.correctY) < boardSnapThY

          if (neighborAtBoard) {
            const sourceIds = allPieces.filter(p => p.groupId === d.groupId).map(p => p.id)
            const targetIds = allPieces.filter(p => p.groupId === neighbor.groupId).map(p => p.id)
            onGroupMerge(d.groupId, neighbor.groupId, alignDx, alignDy)
            onGroupSnap([...sourceIds, ...targetIds])
          } else {
            onGroupMerge(d.groupId, neighbor.groupId, alignDx, alignDy)
          }
          return
        }
      }
    }
  }

  return (
    // width-based でスケール: 横幅いっぱいに広げ、高さは比率で自動決定
    <div style={{ width: '100%' }}>
      <div style={{ width: '100%', aspectRatio: `${CANVAS_W} / ${CANVAS_H}` }}>
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          style={{ width: '100%', height: '100%', display: 'block', cursor: 'grab' }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        />
      </div>
    </div>
  )
}
