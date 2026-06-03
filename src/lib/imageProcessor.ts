export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = reject
    img.src = url
  })
}

export function cropToSquareCanvas(img: HTMLImageElement, size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const srcSize = Math.min(img.naturalWidth, img.naturalHeight)
  const sx = (img.naturalWidth - srcSize) / 2
  const sy = (img.naturalHeight - srcSize) / 2

  ctx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, size, size)
  return canvas
}
