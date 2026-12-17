'use client'

import { Plus, Search } from 'lucide-react'

type ActionToolbarProps = {
  newLabel?: string
  searchLabel?: string
  isSearchOpen: boolean
  onNewClick: () => void
  onSearchClick: () => void
  disableNew?: boolean
}

export default function ActionToolbar({
  newLabel = 'Novo',
  searchLabel = 'Pesquisar',
  isSearchOpen,
  onNewClick,
  onSearchClick,
  disableNew = false,
}: ActionToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={onNewClick}
        disabled={disableNew}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-black bg-accent text-[#030407] hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        {newLabel}
      </button>

      <button
        type="button"
        onClick={onSearchClick}
        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
          isSearchOpen
            ? 'bg-surface-hover border-accent/60 text-accent'
            : 'bg-surface border-border text-text-primary hover:border-white/20'
        }`}
      >
        <Search className="w-4 h-4" />
        {searchLabel}
      </button>
    </div>
  )
}