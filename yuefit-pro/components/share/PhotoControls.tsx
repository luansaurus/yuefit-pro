'use client'

import {
  Check,
  Image as ImageIcon,
  Loader2,
  Move,
  RefreshCw,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'

type PhotoControlsProps = {
  uploadingPhoto: boolean
  photoSavedFeedback: boolean
  photoZoom: number
  hasPhotoTransform: boolean
  onZoomChange: (zoom: number) => void
  onResetTransform: () => void
  onOpenCamera: () => void
  onOpenGallery: () => void
  onDeletePhoto: () => void
}

export default function PhotoControls({
  uploadingPhoto,
  photoSavedFeedback,
  photoZoom,
  hasPhotoTransform,
  onZoomChange,
  onResetTransform,
  onOpenCamera,
  onOpenGallery,
  onDeletePhoto,
}: PhotoControlsProps) {
  return (
    <div className="w-full space-y-2.5">
      {(uploadingPhoto || photoSavedFeedback) && (
        <p className="text-[11px] font-bold text-center flex items-center justify-center gap-1.5 text-accent">
          {uploadingPhoto ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Salvando foto no registro...
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5" /> Foto salva no registro privado!
            </>
          )}
        </p>
      )}

      {/* Barra de Zoom + Dica de Arrastar */}
      <div className="px-3 py-2 rounded-xl bg-surface border border-border/60 space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-bold text-text-secondary">
          <span className="flex items-center gap-1">
            <Move className="w-3 h-3 text-accent" /> Arraste a foto para enquadrar
          </span>
          {hasPhotoTransform && (
            <button
              type="button"
              onClick={onResetTransform}
              className="flex items-center gap-1 text-accent hover:underline"
            >
              <RotateCcw className="w-3 h-3" /> Resetar
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <ZoomOut className="w-3.5 h-3.5 text-text-secondary shrink-0" />
          <input
            type="range"
            min="1"
            max="2.5"
            step="0.05"
            value={photoZoom}
            onChange={(e) => onZoomChange(parseFloat(e.target.value))}
            className="w-full accent-[rgb(var(--theme-accent-rgb))] h-1.5 bg-background rounded-lg cursor-pointer"
          />
          <ZoomIn className="w-3.5 h-3.5 text-text-secondary shrink-0" />
        </div>
      </div>

      <div className="flex items-center gap-2 w-full">
        <button
          type="button"
          onClick={onOpenCamera}
          disabled={uploadingPhoto}
          className="flex-1 py-2 px-3 rounded-xl bg-surface border border-border/60 text-xs font-bold text-text-secondary hover:text-text-primary flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Nova Foto
        </button>
        <button
          type="button"
          onClick={onOpenGallery}
          disabled={uploadingPhoto}
          className="flex-1 py-2 px-3 rounded-xl bg-surface border border-border/60 text-xs font-bold text-text-secondary hover:text-text-primary flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
        >
          <ImageIcon className="w-3.5 h-3.5" /> Galeria
        </button>
        <button
          type="button"
          onClick={onDeletePhoto}
          disabled={uploadingPhoto}
          title="Remover foto salva"
          className="p-2 rounded-xl bg-surface border border-border/60 text-text-secondary hover:text-red-500 hover:border-red-500/40 transition-colors disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}