'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Dumbbell, FolderPlus, Scale, X } from 'lucide-react'
import { useOptionalGym } from '@/contexts/GymContext'

type QuickActionSheetProps = {
  isOpen: boolean
  onClose: () => void
  onOpenWeightModal: () => void
}

export default function QuickActionSheet({
  isOpen,
  onClose,
  onOpenWeightModal,
}: QuickActionSheetProps) {
  const gymCtx = useOptionalGym()

  const linkActions = [
    {
      href: gymCtx ? gymCtx.gymPath('/student/workout/free') : '/workout/free',
      title: 'Treino Livre',
      description: 'Registrar sessão avulsa sem ficha',
      icon: Dumbbell,
      iconBg: 'bg-accent text-[#030407]',
    },
    {
      href: gymCtx ? gymCtx.gymPath('/student/routines/new') : '/routines/new',
      title: 'Nova Ficha',
      description: 'Criar manualmente ou importar com IA',
      icon: FolderPlus,
      iconBg: 'bg-secondary text-white',
    },
  ]

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center pb-28 md:pb-0 px-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Menu de ações rápidas"
    >
      <div
        className="w-full max-w-sm rounded-[2rem] bg-surface border border-white/10 p-3.5 space-y-2 shadow-2xl animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-2.5 pt-1 pb-1.5 flex items-center justify-between">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary">
            Ação rápida
          </p>
          <button
            type="button"
            onClick={onClose}
            className="hidden md:flex p-1.5 rounded-full bg-surface-hover text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
            aria-label="Fechar ações rápidas"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {linkActions.map((action) => {
          const Icon = action.icon
          return (
            <Link
              key={action.href}
              href={action.href}
              onClick={onClose}
              className="group flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-hover/70 hover:bg-surface-hover border border-border hover:border-white/15 transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${action.iconBg}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-heading font-bold text-text-primary truncate">
                    {action.title}
                  </p>
                  <p className="text-[11px] text-text-secondary truncate">
                    {action.description}
                  </p>
                </div>
              </div>

              <ArrowUpRight className="w-4 h-4 text-text-secondary group-hover:text-accent transition-colors shrink-0" />
            </Link>
          )
        })}

        <button
          type="button"
          onClick={onOpenWeightModal}
          className="w-full text-left group flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-hover/70 hover:bg-surface-hover border border-border hover:border-white/15 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white/10 text-accent flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-heading font-bold text-text-primary truncate">
                Registrar Peso
              </p>
              <p className="text-[11px] text-text-secondary truncate">
                Lançar peso atual sem sair da tela
              </p>
            </div>
          </div>

          <ArrowUpRight className="w-4 h-4 text-text-secondary group-hover:text-accent transition-colors shrink-0" />
        </button>
      </div>
    </div>
  )
}