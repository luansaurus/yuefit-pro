'use client'

import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react'

type ConfirmDeleteModalProps = {
  isOpen: boolean
  title?: string
  itemName?: string
  description?: string
  confirmLabel?: string
  isDeleting?: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
}

export default function ConfirmDeleteModal({
  isOpen,
  title = 'Confirmar exclusão',
  itemName,
  description = 'Essa ação não poderá ser desfeita.',
  confirmLabel = 'Excluir',
  isDeleting = false,
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[2rem] bg-surface border border-border overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              aria-label="Fechar"
              className="p-1.5 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <h3 className="text-base font-heading font-bold text-text-primary">
              {title}
            </h3>
            {itemName && (
              <p className="text-sm font-bold text-text-primary mt-1 break-words">
                “{itemName}”
              </p>
            )}
            <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
              {description}
            </p>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="px-4 py-2.5 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={isDeleting}
              className="px-4 py-2.5 rounded-full text-xs font-bold bg-red-500 hover:bg-red-600 text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isDeleting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}