import { toPng } from 'html-to-image'

type ExportPngOptions = {
  backgroundColor?: string
  pixelRatio?: number
  cacheBust?: boolean
  doublePass?: boolean
}

export async function exportElementToPng(
  element: HTMLElement | null,
  options: ExportPngOptions = {}
): Promise<string | null> {
  if (!element) return null

  const {
    backgroundColor,
    pixelRatio = 2,
    cacheBust = true,
    doublePass = false,
  } = options

  const pngOptions = {
    cacheBust,
    pixelRatio,
    backgroundColor,
  }

  if (doublePass) {
    // Primeira passada garante que o Safari/iOS carregue a imagem embutida no SVG
    await toPng(element, pngOptions)
  }

  return await toPng(element, pngOptions)
}

export async function downloadDataUrl(dataUrl: string, filename: string): Promise<void> {
  const res = await fetch(dataUrl)
  const blob = await res.blob()
  const blobUrl = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = blobUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000)
}

export async function shareOrDownloadPng({
  dataUrl,
  filename,
  title,
  text,
}: {
  dataUrl: string
  filename: string
  title: string
  text: string
}): Promise<void> {
  const res = await fetch(dataUrl)
  const blob = await res.blob()
  const file = new File([blob], filename, { type: 'image/png' })

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({
      title,
      text,
      files: [file],
    })
  } else {
    await downloadDataUrl(dataUrl, filename)
  }
}

// Redimensiona e comprime a imagem para ~150KB antes de subir ao Supabase
export async function compressImageToBlob(sourceDataUrl: string, maxDim = 1080): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      let { width, height } = img
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width)
          width = maxDim
        } else {
          width = Math.round((width * maxDim) / height)
          height = maxDim
        }
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) return reject(new Error('Canvas indisponível'))
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Erro ao comprimir'))),
        'image/jpeg',
        0.82
      )
    }
    img.onerror = reject
    img.src = sourceDataUrl
  })
}

// Converte a URL assinada do Supabase em base64 para evitar bloqueio de CORS no html-to-image mobile
export async function urlToDataUrl(url: string): Promise<string> {
  const res = await fetch(url)
  const blob = await res.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () =>
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('Falha ao converter imagem'))
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}