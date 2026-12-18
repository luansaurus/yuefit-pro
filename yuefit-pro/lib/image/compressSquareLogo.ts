// Recorta a imagem em quadrado (centralizada) e comprime para JPEG. Somente client-side.
export async function compressSquareLogo(file: File, size = 512): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const minSide = Math.min(bitmap.width, bitmap.height)
  const sx = (bitmap.width - minSide) / 2
  const sy = (bitmap.height - minSide) / 2

  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponível')

  ctx.drawImage(bitmap, sx, sy, minSide, minSide, 0, 0, size, size)
  bitmap.close()

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Falha ao comprimir imagem'))),
      'image/jpeg',
      0.88
    )
  })
}
