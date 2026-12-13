'use client'

import { useEffect, useRef, useState } from 'react'
import { Building2, Camera, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'

async function compressSquareLogo(file: File, size = 512): Promise<Blob> {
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

export default function GymLogoUpload({
  gymId,
  gymName,
  initialLogoUrl,
  onUploaded,
}: {
  gymId: string
  gymName: string
  initialLogoUrl: string | null
  onUploaded: (newUrl: string) => void
}) {
  const supabase = createClient()
  const toast = useToast()
  const inputRef = useRef<HTMLInputElement>(null)

  const [logoUrl, setLogoUrl] = useState<string | null>(initialLogoUrl)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    setLogoUrl(initialLogoUrl)
  }, [initialLogoUrl])

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Selecione uma imagem válida.')
      return
    }

    setUploading(true)
    try {
      const blob = await compressSquareLogo(file)
      const filePath = `gyms/${gymId}/logo.jpg`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, blob, { contentType: 'image/jpeg', upsert: true })

      if (uploadError) throw uploadError

      const { data: publicData } = supabase.storage.from('avatars').getPublicUrl(filePath)
      const versionedUrl = `${publicData.publicUrl}?t=${Date.now()}`

      const { error: dbError } = await supabase
        .from('gyms')
        .update({ logo_url: versionedUrl })
        .eq('id', gymId)

      if (dbError) throw dbError

      setLogoUrl(versionedUrl)
      onUploaded(versionedUrl)
      toast.success('Logo da academia atualizada!')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao enviar logo'
      toast.error(msg)
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => !uploading && inputRef.current?.click()}
        disabled={uploading}
        className="group relative w-20 h-20 rounded-2xl border-2 border-border bg-background overflow-hidden flex items-center justify-center cursor-pointer"
        title="Alterar logo da academia"
      >
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt={gymName} className="w-full h-full object-cover" />
        ) : (
          <Building2 className="w-8 h-8 text-text-secondary" />
        )}

        <div
          className={`absolute inset-0 bg-black/55 flex items-center justify-center transition-opacity ${
            uploading ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          {uploading ? (
            <Loader2 className="w-5 h-5 text-accent animate-spin" />
          ) : (
            <Camera className="w-5 h-5 text-white" />
          )}
        </div>
      </button>

      <button
        type="button"
        onClick={() => !uploading && inputRef.current?.click()}
        disabled={uploading}
        className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-accent text-[#030407] border-2 border-surface flex items-center justify-center shadow-md cursor-pointer"
        aria-label="Enviar logo"
      >
        {uploading ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : (
          <Camera className="w-3 h-3 stroke-[2.5]" />
        )}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  )
}