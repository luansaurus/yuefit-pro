'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import UserAvatar from '@/components/UserAvatar'

type ProfileAvatarUploadProps = {
  userId: string
  userName: string
  initialAvatarUrl: string | null
}

async function compressSquareAvatar(file: File, size = 512): Promise<Blob> {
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
      0.86
    )
  })
}

export default function ProfileAvatarUpload({
  userId,
  userName,
  initialAvatarUrl,
}: ProfileAvatarUploadProps) {
  const router = useRouter()
  const toast = useToast()
  const supabase = createClient()
  const inputRef = useRef<HTMLInputElement>(null)

  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    setAvatarUrl(initialAvatarUrl)
  }, [initialAvatarUrl])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Selecione um arquivo de imagem válido.')
      return
    }

    setUploading(true)

    try {
      const compressedBlob = await compressSquareAvatar(file)
      const filePath = `${userId}/avatar.jpg`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, compressedBlob, {
          contentType: 'image/jpeg',
          upsert: true,
        })

      if (uploadError) throw uploadError

      const { data: publicData } = supabase.storage.from('avatars').getPublicUrl(filePath)
      const versionedUrl = `${publicData.publicUrl}?t=${Date.now()}`

      const { error: profileError } = await supabase
        .from('users')
        .update({ avatar_url: versionedUrl } as never)
        .eq('id', userId)

      if (profileError) throw profileError

      setAvatarUrl(versionedUrl)
      toast.success('Foto de perfil atualizada!')
      router.refresh()
    } catch (err) {
      console.error('Erro ao enviar avatar:', err)
      const message =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message: unknown }).message)
            : 'Erro desconhecido'
      toast.error(`Falha ao enviar foto: ${message}`)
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
        aria-label="Alterar foto de perfil"
        title="Alterar foto de perfil"
        className="group relative rounded-full cursor-pointer disabled:cursor-wait"
      >
        <UserAvatar avatarUrl={avatarUrl} userName={userName} size="lg" />

        <div
          className={`absolute inset-0 rounded-full bg-black/55 flex items-center justify-center transition-opacity ${
            uploading ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          {uploading ? (
            <Loader2 className="w-6 h-6 text-accent animate-spin" />
          ) : (
            <Camera className="w-5 h-5 text-white" />
          )}
        </div>
      </button>

      <button
        type="button"
        onClick={() => !uploading && inputRef.current?.click()}
        disabled={uploading}
        aria-label="Enviar nova foto"
        className="absolute -bottom-0.5 -right-0.5 w-8 h-8 rounded-full bg-accent text-[#030407] border-2 border-surface flex items-center justify-center shadow-md hover:brightness-110 active:scale-95 transition-all cursor-pointer"
      >
        {uploading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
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