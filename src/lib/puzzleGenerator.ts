import { EdgeShape, PieceEdges, PuzzlePiece } from '../types/puzzle'

const TAB_SIZE = 0.3

// ── レイアウト定数 ─────────────────────────────────────────────
export const BOARD_SIZE = 700   // パズルボードの一辺（px）
export const TRAY_W    = 550    // トレイ幅（ボード右側）
export const TRAY_A_H  = 350    // トレイA 高さ（右上）
export const CANVAS_W  = BOARD_SIZE + TRAY_W  // = 1250
export const CANVAS_H  = BOARD_SIZE            // = 700

function addEdgeToPath(
  path: Path2D,
  x1: number, y1: number,
  x2: number, y2: number,
  shape: EdgeShape,
  direction: 'h' | 'v',
) {
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  const len = direction === 'h' ? Math.abs(x2 - x1) : Math.abs(y2 - y1)
  const bump = len * TAB_SIZE * (shape === 'tab' ? 1 : -1)

  if (shape === 'flat') {
    path.lineTo(x2, y2)
    return
  }

  if (direction === 'h') {
    path.lineTo(mx - len * 0.2, y1)
    path.bezierCurveTo(
      mx - len * 0.2, y1 - bump,
      mx + len * 0.2, y1 - bump,
      mx + len * 0.2, y1,
    )
  } else {
    path.lineTo(x1, my - len * 0.2)
    path.bezierCurveTo(
      x1 - bump, my - len * 0.2,
      x1 - bump, my + len * 0.2,
      x1, my + len * 0.2,
    )
  }
  path.lineTo(x2, y2)
}

export function buildPiecePath(pieceW: number, pieceH: number, edges: PieceEdges): Path2D {
  const path = new Path2D()
  path.moveTo(0, 0)
  addEdgeToPath(path, 0, 0, pieceW, 0, edges.top, 'h')
  addEdgeToPath(path, pieceW, 0, pieceW, pieceH, edges.right, 'v')
  const bottomShape: EdgeShape = edges.bottom === 'flat' ? 'flat' : edges.bottom === 'tab' ? 'blank' : 'tab'
  addEdgeToPath(path, pieceW, pieceH, 0, pieceH, bottomShape, 'h')
  const leftShape: EdgeShape = edges.left === 'flat' ? 'flat' : edges.left === 'tab' ? 'blank' : 'tab'
  addEdgeToPath(path, 0, pieceH, 0, 0, leftShape, 'v')
  path.closePath()
  return path
}

function randEdge(): EdgeShape {
  return Math.random() < 0.5 ? 'tab' : 'blank'
}

// 'flat' を受け取ったときは必ず 'flat' を返す（バグ修正）
function opposite(e: EdgeShape): EdgeShape {
  if (e === 'flat') return 'flat'
  return e === 'tab' ? 'blank' : 'tab'
}

export interface GeneratedPuzzle {
  pieces: PuzzlePiece[]
  pieceW: number
  pieceH: number
  paths: Path2D[]
  cols: number
  rows: number
}

export function generatePuzzle(
  cols: number,
  rows: number,
  boardW: number,
  boardH: number,
): GeneratedPuzzle {
  const pieceW = boardW / cols
  const pieceH = boardH / rows

  // 外周は必ず flat（r=0/rows → 上下辺、c=0/cols → 左右辺）
  const hEdges: EdgeShape[][] = Array.from({ length: rows + 1 }, (_, r) =>
    Array.from({ length: cols }, () =>
      r === 0 || r === rows ? ('flat' as EdgeShape) : randEdge(),
    ),
  )
  const vEdges: EdgeShape[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols + 1 }, (_, c) =>
      c === 0 || c === cols ? ('flat' as EdgeShape) : randEdge(),
    ),
  )

  // ── トレイA（右上）の配置Y幅 ──────────────────────────────────
  // ピースがトレイA内に収まるよう yRange を計算（最低5px）
  const trayXMin = BOARD_SIZE + 10
  const trayXMax = CANVAS_W - pieceW - 10
  const trayAYMax = TRAY_A_H - pieceH - 10
  const yRange = Math.max(5, trayAYMax)

  const pieces: PuzzlePiece[] = []
  const paths: Path2D[] = []

  let id = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const edges: PieceEdges = {
        top:    hEdges[r][c],
        bottom: opposite(hEdges[r + 1][c]),   // opposite('flat') → 'flat' になる
        left:   vEdges[r][c],
        right:  opposite(vEdges[r][c + 1]),   // 同上
      }

      const correctX = c * pieceW
      const correctY = r * pieceH

      // 全ピースをトレイA（右上エリア）に初期配置
      const currentX = trayXMin + Math.random() * Math.max(5, trayXMax - trayXMin)
      const currentY = 10 + Math.random() * yRange

      pieces.push({
        id,
        row: r,
        col: c,
        currentX,
        currentY,
        correctX,
        correctY,
        isPlaced: false,
        groupId: id,
        edges,
      })

      paths.push(buildPiecePath(pieceW, pieceH, edges))
      id++
    }
  }

  return { pieces, pieceW, pieceH, paths, cols, rows }
}
