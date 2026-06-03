export type Phase = 'start' | 'playing' | 'paused' | 'cleared'
export type Difficulty = 'easy' | 'normal' | 'hard' | 'expert'
export type EdgeShape = 'tab' | 'blank' | 'flat'

export const DIFFICULTY_CONFIG: Record<Difficulty, { label: string; cols: number; rows: number; multiplier: number }> = {
  easy:    { label: 'イージー',     cols: 10, rows: 5,  multiplier: 1.0 },
  normal:  { label: 'ノーマル',     cols: 10, rows: 10, multiplier: 1.5 },
  hard:    { label: 'ハード',       cols: 15, rows: 10, multiplier: 2.5 },
  expert:  { label: 'エキスパート', cols: 20, rows: 10, multiplier: 4.0 },
}

export interface PieceEdges {
  top: EdgeShape
  right: EdgeShape
  bottom: EdgeShape
  left: EdgeShape
}

export interface PuzzlePiece {
  id: number
  row: number
  col: number
  currentX: number
  currentY: number
  correctX: number
  correctY: number
  isPlaced: boolean
  groupId: number   // 同じgroupIdのピースはひとかたまりとして移動する
  edges: PieceEdges
}

export interface RankingEntry {
  playerName: string
  score: number
  clearTimeSeconds: number
  difficulty: Difficulty
  date: string
}

export type RankingData = Partial<Record<Difficulty, RankingEntry[]>>
