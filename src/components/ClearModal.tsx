import { useState } from 'react'
import { Difficulty } from '../types/puzzle'
import { formatTime } from '../lib/scoreCalculator'
import { saveRankingEntry } from '../lib/ranking'

interface Props {
  score: number
  elapsed: number
  difficulty: Difficulty
  onPlayAgain: () => void
  onNewPhoto: () => void
  onChangeDifficulty: () => void
  onRanking: () => void
}

export default function ClearModal({ score, elapsed, difficulty, onPlayAgain, onNewPhoto, onChangeDifficulty, onRanking }: Props) {
  const [name, setName] = useState('')
  const [rank, setRank] = useState<number | null>(null)
  const [saved, setSaved] = useState(false)

  function handleSave() {
    if (!name.trim()) return
    const entry = {
      playerName: name.trim(),
      score,
      clearTimeSeconds: elapsed,
      difficulty,
      date: new Date().toISOString(),
    }
    const r = saveRankingEntry(entry)
    setRank(r)
    setSaved(true)
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl p-8 w-full max-w-sm shadow-2xl text-center">
        <div className="text-5xl mb-4">🎉</div>
        <h2 className="text-2xl font-bold text-white mb-6">パズルクリア！</h2>

        <div className="space-y-2 mb-6 text-gray-300">
          <div className="flex justify-between">
            <span className="text-gray-500">クリアタイム</span>
            <span className="font-mono font-bold text-white">{formatTime(elapsed)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">スコア</span>
            <span className="font-bold text-indigo-400 text-lg">{score.toLocaleString()}</span>
          </div>
          {rank && (
            <div className="flex justify-between">
              <span className="text-gray-500">ランキング</span>
              <span className="font-bold text-yellow-400">{rank}位</span>
            </div>
          )}
        </div>

        {!saved ? (
          <div className="mb-6">
            <input
              type="text"
              placeholder="プレイヤー名を入力"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              maxLength={20}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-500 mb-2 outline-none focus:border-indigo-500"
            />
            <button
              onClick={handleSave}
              disabled={!name.trim()}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded-lg transition-colors"
            >
              記録を保存
            </button>
          </div>
        ) : (
          <div className="mb-6 text-green-400 font-medium">記録を保存しました！</div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button onClick={onPlayAgain} className="py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-sm">
            もう一度
          </button>
          <button onClick={onNewPhoto} className="py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-sm">
            別の写真
          </button>
          <button onClick={onChangeDifficulty} className="py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-sm">
            難易度変更
          </button>
          <button onClick={onRanking} className="py-2 bg-indigo-700 hover:bg-indigo-600 text-white rounded-lg transition-colors text-sm">
            ランキング
          </button>
        </div>
      </div>
    </div>
  )
}
