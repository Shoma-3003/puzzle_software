import { useState } from 'react'
import { Difficulty, DIFFICULTY_CONFIG } from '../types/puzzle'
import { getRankingByDifficulty } from '../lib/ranking'
import { formatTime } from '../lib/scoreCalculator'

const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard', 'expert']

interface Props {
  onBack: () => void
}

export default function RankingScreen({ onBack }: Props) {
  const [tab, setTab] = useState<Difficulty>('normal')
  const entries = getRankingByDifficulty(tab)

  return (
    <div className="min-h-screen p-6 max-w-lg mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className="text-gray-400 hover:text-white transition-colors">
          ← 戻る
        </button>
        <h1 className="text-2xl font-bold text-white">ランキング</h1>
      </div>

      <div className="flex gap-2 mb-6">
        {DIFFICULTIES.map(d => (
          <button
            key={d}
            onClick={() => setTab(d)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors
              ${tab === d ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
          >
            {DIFFICULTY_CONFIG[d].label}
          </button>
        ))}
      </div>

      <div className="bg-gray-900 rounded-xl overflow-hidden border border-gray-700">
        {entries.length === 0 ? (
          <div className="text-center py-12 text-gray-500">まだ記録がありません</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700 text-xs text-gray-500">
                <th className="py-3 px-4 text-left">順位</th>
                <th className="py-3 px-4 text-left">名前</th>
                <th className="py-3 px-4 text-right">スコア</th>
                <th className="py-3 px-4 text-right">タイム</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e, i) => (
                <tr key={i} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                  <td className="py-3 px-4">
                    <span className={`font-bold ${i === 0 ? 'text-yellow-400' : i === 1 ? 'text-gray-300' : i === 2 ? 'text-amber-600' : 'text-gray-500'}`}>
                      {i + 1}位
                    </span>
                  </td>
                  <td className="py-3 px-4 text-white">{e.playerName}</td>
                  <td className="py-3 px-4 text-right text-indigo-400 font-mono font-bold">{e.score.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right text-gray-400 font-mono">{formatTime(e.clearTimeSeconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
