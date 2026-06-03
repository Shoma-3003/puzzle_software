import { useState } from 'react'
import { Difficulty, DIFFICULTY_CONFIG } from './types/puzzle'
import { useGameState } from './hooks/useGameState'
import { useTimer } from './hooks/useTimer'
import { generatePuzzle, GeneratedPuzzle, BOARD_SIZE } from './lib/puzzleGenerator'
import { cropToSquareCanvas } from './lib/imageProcessor'
import { calcScore } from './lib/scoreCalculator'
import StartScreen from './components/StartScreen'
import PuzzleCanvas from './components/PuzzleCanvas'
import HUD from './components/HUD'
import ReferenceImage from './components/ReferenceImage'
import ClearModal from './components/ClearModal'
import RankingScreen from './components/RankingScreen'

type Screen = 'start' | 'game' | 'ranking'

export default function App() {
  const { state, dispatch } = useGameState()
  const { elapsed, reset: resetTimer } = useTimer(state.phase === 'playing')
  const [screen, setScreen] = useState<Screen>('start')
  const [puzzle, setPuzzle] = useState<GeneratedPuzzle | null>(null)
  const [croppedImage, setCroppedImage] = useState<HTMLImageElement | null>(null)
  const [showHint, setShowHint] = useState(false)

  function handleStart(image: HTMLImageElement, difficulty: Difficulty) {
    dispatch({ type: 'SET_DIFFICULTY', difficulty })
    dispatch({ type: 'SET_IMAGE', image })

    const canvas = cropToSquareCanvas(image, BOARD_SIZE)
    const cropped = new Image()
    cropped.src = canvas.toDataURL()
    cropped.onload = () => {
      setCroppedImage(cropped)
      const cfg = DIFFICULTY_CONFIG[difficulty]
      const gen = generatePuzzle(cfg.cols, cfg.rows, BOARD_SIZE, BOARD_SIZE)
      setPuzzle(gen)
      resetTimer()
      setShowHint(false)
      dispatch({ type: 'START_GAME', pieces: gen.pieces })
      setScreen('game')
    }
  }

  function handlePlayAgain() {
    if (!croppedImage) return
    const cfg = DIFFICULTY_CONFIG[state.difficulty]
    const gen = generatePuzzle(cfg.cols, cfg.rows, BOARD_SIZE, BOARD_SIZE)
    setPuzzle(gen)
    resetTimer()
    setShowHint(false)
    dispatch({ type: 'START_GAME', pieces: gen.pieces })
  }

  function handleNewPhoto() {
    dispatch({ type: 'RESET' })
    setPuzzle(null)
    setCroppedImage(null)
    setShowHint(false)
    setScreen('start')
  }

  function handleChangeDifficulty() {
    dispatch({ type: 'RESET' })
    setPuzzle(null)
    setShowHint(false)
    setScreen('start')
  }

  // ヒントはトグル式：ONにした時だけカウント加算
  function handleHintToggle() {
    if (!showHint) {
      dispatch({ type: 'USE_HINT' })
    }
    setShowHint(h => !h)
  }

  const score = puzzle
    ? calcScore(puzzle.pieces.length, state.difficulty, elapsed, state.hintCount)
    : 0

  const placed = state.pieces.filter(p => p.isPlaced).length

  if (screen === 'ranking') {
    return <RankingScreen onBack={() => setScreen(state.phase === 'cleared' ? 'game' : 'start')} />
  }

  if (screen === 'start') {
    return <StartScreen onStart={handleStart} onRanking={() => setScreen('ranking')} />
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {puzzle && croppedImage && (
        <>
          <HUD
            elapsed={elapsed}
            score={score}
            placed={placed}
            total={state.pieces.length}
            paused={state.phase === 'paused'}
            showHint={showHint}
            onPause={() => dispatch({ type: 'PAUSE' })}
            onResume={() => dispatch({ type: 'RESUME' })}
            onHintToggle={handleHintToggle}
          />

          {state.phase === 'paused' && (
            <div className="flex-1 flex items-center justify-center text-gray-500 text-xl">
              ⏸ 一時停止中
            </div>
          )}

          {state.phase !== 'paused' && (
            <div className="flex-1 flex gap-3 p-3 overflow-hidden min-h-0">
              <div className="flex-1 min-w-0">
                <PuzzleCanvas
                  puzzle={puzzle}
                  pieces={state.pieces}
                  sourceImage={croppedImage}
                  showHint={showHint}
                  onGroupMove={(groupId, dx, dy) =>
                    dispatch({ type: 'GROUP_MOVE', groupId, dx, dy })
                  }
                  onGroupSnap={(ids) =>
                    dispatch({ type: 'GROUP_SNAP', ids })
                  }
                  onGroupMerge={(sourceGroupId, targetGroupId, alignDx, alignDy) =>
                    dispatch({ type: 'GROUP_MERGE', sourceGroupId, targetGroupId, alignDx, alignDy })
                  }
                  onCleared={() => dispatch({ type: 'CLEAR' })}
                />
              </div>
              <ReferenceImage image={croppedImage} />
            </div>
          )}

          {state.phase === 'cleared' && (
            <ClearModal
              score={score}
              elapsed={elapsed}
              difficulty={state.difficulty}
              onPlayAgain={handlePlayAgain}
              onNewPhoto={handleNewPhoto}
              onChangeDifficulty={handleChangeDifficulty}
              onRanking={() => setScreen('ranking')}
            />
          )}
        </>
      )}
    </div>
  )
}
