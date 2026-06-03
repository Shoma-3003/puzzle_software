import { useRef, useState } from 'react'
import { Difficulty, DIFFICULTY_CONFIG } from '../types/puzzle'
import { loadImageFromFile } from '../lib/imageProcessor'

interface Props {
  onStart: (image: HTMLImageElement, difficulty: Difficulty) => void
  onRanking: () => void
}

const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard', 'expert']

export default function StartScreen({ onStart, onRanking }: Props) {
  const [difficulty, setDifficulty] = useState<Difficulty>('normal')
  const [preview, setPreview] = useState<string | null>(null)
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFile(file: File) {
    setError(null)
    if (!file.type.startsWith('image/')) {
      setError('画像ファイルを選択してください')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('ファイルサイズは10MB以下にしてください')
      return
    }
    const img = await loadImageFromFile(file)
    if (img.naturalWidth < 300 || img.naturalHeight < 300) {
      setError('画像は300×300px以上が必要です')
      return
    }
    setImage(img)
    setPreview(img.src.startsWith('blob:') ? URL.createObjectURL(file) : img.src)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-gray-900 rounded-2xl p-8 shadow-2xl border border-gray-700">
        <h1 className="text-3xl font-bold text-center mb-8 text-indigo-400">写真パズル</h1>

        {/* Upload area */}
        <div
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors mb-6
            ${dragging ? 'border-indigo-400 bg-indigo-900/20' : 'border-gray-600 hover:border-gray-400'}
            ${preview ? 'p-2' : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          {preview ? (
            <img src={preview} alt="preview" className="w-full h-48 object-cover rounded-lg" />
          ) : (
            <>
              <div className="text-5xl mb-3">🖼️</div>
              <p className="text-gray-400">写真をここにドロップ</p>
              <p className="text-gray-500 text-sm mt-1">または クリックして選択</p>
              <p className="text-gray-600 text-xs mt-2">JPEG / PNG / WebP・10MB以下・300px以上</p>
            </>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleChange}
        />

        {error && <p className="text-red-400 text-sm mb-4 text-center">{error}</p>}

        {/* Difficulty */}
        <div className="mb-6">
          <p className="text-gray-400 text-sm mb-2">難易度</p>
          <div className="grid grid-cols-4 gap-2">
            {DIFFICULTIES.map(d => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={`py-2 rounded-lg text-sm font-medium transition-colors
                  ${difficulty === d
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
              >
                {DIFFICULTY_CONFIG[d].label}
                <span className="block text-xs opacity-70">
                  {DIFFICULTY_CONFIG[d].cols * DIFFICULTY_CONFIG[d].rows}P
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Buttons */}
        <button
          disabled={!image}
          onClick={() => image && onStart(image, difficulty)}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 disabled:text-gray-500
            text-white font-bold rounded-xl transition-colors mb-3"
        >
          ゲームスタート
        </button>
        <button
          onClick={onRanking}
          className="w-full py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl transition-colors text-sm"
        >
          ランキングを見る
        </button>
      </div>
    </div>
  )
}
