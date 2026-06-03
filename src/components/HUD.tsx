import { formatTime } from '../lib/scoreCalculator'

interface Props {
  elapsed: number
  score: number
  placed: number
  total: number
  paused: boolean
  showHint: boolean
  onPause: () => void
  onResume: () => void
  onHintToggle: () => void
}

export default function HUD({
  elapsed, score, placed, total, paused, showHint, onPause, onResume, onHintToggle,
}: Props) {
  return (
    <div className="flex items-center gap-4 px-4 py-2 bg-gray-900 border-b border-gray-700 text-sm flex-shrink-0 flex-wrap">
      <button
        onClick={paused ? onResume : onPause}
        className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded-lg text-white transition-colors"
      >
        {paused ? '▶ 再開' : '⏸ 一時停止'}
      </button>

      <span className="text-gray-300">
        <span className="text-gray-500">タイム </span>
        <span className="font-mono font-bold text-white">{formatTime(elapsed)}</span>
      </span>

      <span className="text-gray-300">
        <span className="text-gray-500">スコア </span>
        <span className="font-mono font-bold text-indigo-400">{score.toLocaleString()}</span>
      </span>

      <span className="text-gray-300 ml-auto text-xs">
        残り <span className="font-bold text-white">{total - placed}</span> / {total} P
      </span>

      {/* ヒントトグルボタン：ONのときハイライト */}
      <button
        onClick={onHintToggle}
        className={`px-3 py-1 rounded-lg font-medium transition-colors ${
          showHint
            ? 'bg-yellow-500 text-gray-900 hover:bg-yellow-400'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
        }`}
      >
        💡 ヒント{showHint ? ' ON' : ''}
      </button>
    </div>
  )
}
