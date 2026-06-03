import { Difficulty, DIFFICULTY_CONFIG } from '../types/puzzle'

export function calcScore(
  pieceCount: number,
  difficulty: Difficulty,
  elapsedSec: number,
  hintCount: number,
): number {
  const base = pieceCount * 100
  const diffMult = DIFFICULTY_CONFIG[difficulty].multiplier
  const timeBonus = Math.max(0.5, 1.0 - elapsedSec / (pieceCount * 10))
  const hintPenalty = Math.pow(0.9, hintCount)
  return Math.floor(base * diffMult * timeBonus * hintPenalty)
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
