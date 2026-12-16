'use client'

import { useState, type ReactNode } from 'react'
import { ChevronDown, Pencil, Trash2 } from 'lucide-react'

type ExpandableEntityCardProps = {
  title: string
  subtitle?: string
  badge?: ReactNode
  details: ReactNode
  onEdit?: () => void
  onDelete?: () => void
  defaultExpanded?: boolean
}

export default function ExpandableEntityCard({
  title,
  subtitle,
  badge,
  details,
  onEdit,
  onDelete,
  defaultExpanded = false,
}: ExpandableEntityCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded)

  return (
    <div className="rounded-2xl bg-surface border border-border overflow-hidden transition-colors hover:border-white/15">
      <div className="p-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex-1 min-w-0 text-left flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-text-primary truncate">
                {title}
              </span>
              {badge}
            </div>
            {subtitle && (
              <p className="text-xs text-text-secondary truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>

          <ChevronDown
            className={`w-4 h-4 text-text-secondary shrink-0 transition-transform duration-200 ${
              expanded ? 'rotate-180 text-accent' : ''
            }`}
          />
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Editar ${title}`}
              className="p-2 rounded-xl bg-background/70 hover:bg-surface-hover border border-border text-text-secondary hover:text-accent transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Excluir ${title}`}
              className="p-2 rounded-xl bg-background/70 hover:bg-red-500/15 border border-border text-text-secondary hover:text-red-400 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 pt-3 border-t border-border bg-background/40 text-xs text-text-secondary space-y-2">
          {details}
        </div>
      )}
    </div>
  )
}