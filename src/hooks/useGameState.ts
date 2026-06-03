import { useReducer } from 'react'
import { Difficulty, Phase, PuzzlePiece } from '../types/puzzle'

interface GameState {
  phase: Phase
  difficulty: Difficulty
  pieces: PuzzlePiece[]
  hintCount: number
  sourceImage: HTMLImageElement | null
}

type Action =
  | { type: 'SET_IMAGE'; image: HTMLImageElement }
  | { type: 'SET_DIFFICULTY'; difficulty: Difficulty }
  | { type: 'START_GAME'; pieces: PuzzlePiece[] }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  // グループ全体をdx,dy移動
  | { type: 'GROUP_MOVE'; groupId: number; dx: number; dy: number }
  // 指定ピースIDをボードの正しい位置に固定
  | { type: 'GROUP_SNAP'; ids: number[] }
  // sourceGroupをtargetGroupに統合（alignDx/Dyを加算してIDを揃える）
  | { type: 'GROUP_MERGE'; sourceGroupId: number; targetGroupId: number; alignDx: number; alignDy: number }
  | { type: 'USE_HINT' }
  | { type: 'CLEAR' }
  | { type: 'RESET' }

const initial: GameState = {
  phase: 'start',
  difficulty: 'normal',
  pieces: [],
  hintCount: 0,
  sourceImage: null,
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'SET_IMAGE':
      return { ...state, sourceImage: action.image }
    case 'SET_DIFFICULTY':
      return { ...state, difficulty: action.difficulty }
    case 'START_GAME':
      return { ...state, phase: 'playing', pieces: action.pieces, hintCount: 0 }
    case 'PAUSE':
      return { ...state, phase: 'paused' }
    case 'RESUME':
      return { ...state, phase: 'playing' }

    case 'GROUP_MOVE':
      return {
        ...state,
        pieces: state.pieces.map(p =>
          p.groupId === action.groupId && !p.isPlaced
            ? { ...p, currentX: p.currentX + action.dx, currentY: p.currentY + action.dy }
            : p,
        ),
      }

    case 'GROUP_SNAP':
      return {
        ...state,
        pieces: state.pieces.map(p =>
          action.ids.includes(p.id)
            ? { ...p, currentX: p.correctX, currentY: p.correctY, isPlaced: true }
            : p,
        ),
      }

    case 'GROUP_MERGE':
      return {
        ...state,
        pieces: state.pieces.map(p =>
          p.groupId === action.sourceGroupId && !p.isPlaced
            ? {
                ...p,
                groupId: action.targetGroupId,
                currentX: p.currentX + action.alignDx,
                currentY: p.currentY + action.alignDy,
              }
            : p,
        ),
      }

    case 'USE_HINT':
      return { ...state, hintCount: state.hintCount + 1 }
    case 'CLEAR':
      return { ...state, phase: 'cleared' }
    case 'RESET':
      return { ...initial, sourceImage: state.sourceImage, difficulty: state.difficulty }
    default:
      return state
  }
}

export function useGameState() {
  const [state, dispatch] = useReducer(reducer, initial)
  return { state, dispatch }
}
