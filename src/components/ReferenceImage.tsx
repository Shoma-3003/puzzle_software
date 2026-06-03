import { useState } from 'react'

interface Props {
  image: HTMLImageElement
}

export default function ReferenceImage({ image }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [visible, setVisible] = useState(true)

  return (
    <div className="w-44 flex-shrink-0 flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>元の写真</span>
        <button onClick={() => setVisible(v => !v)} className="hover:text-white">
          {visible ? '非表示' : '表示'}
        </button>
      </div>

      {visible && (
        <>
          <img
            src={image.src}
            alt="reference"
            className="w-full rounded-lg cursor-pointer border border-gray-700 hover:border-indigo-500 transition-colors"
            onClick={() => setExpanded(true)}
          />
          <p className="text-xs text-gray-500 text-center">クリックで拡大</p>
        </>
      )}

      {expanded && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-8"
          onClick={() => setExpanded(false)}
        >
          <img
            src={image.src}
            alt="reference large"
            className="max-w-full max-h-full rounded-xl shadow-2xl"
          />
        </div>
      )}
    </div>
  )
}
