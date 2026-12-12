'use client'

import { Clock, Dumbbell, Flame, HeartPulse, Layers, Users } from 'lucide-react'

export type ShareMode = 'card' | 'sticker' | 'photo'

export type SessionSummary = {
  workoutName: string
  dateLabel: string
  durationMin: number
  totalSets: number
  totalExercises: number
  isDuo: boolean
  cardioType: string | null
  cardioMinutes: number | null
}

type SessionShareCardProps = {
  cardRef: React.RefObject<HTMLDivElement | null>
  summary: SessionSummary
  mode: ShareMode
  photoDataUrl: string | null
  photoPos: { x: number; y: number }
  photoZoom: number
  isDragging: boolean
  siteUrl: string
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void
  onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void
  onPointerUp: () => void
}

export default function SessionShareCard({
  cardRef,
  summary,
  mode,
  photoDataUrl,
  photoPos,
  photoZoom,
  isDragging,
  siteUrl,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: SessionShareCardProps) {
  const isSticker = mode === 'sticker'
  const isPhoto = mode === 'photo'

  return (
    <div
      ref={cardRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={`w-full rounded-[1.75rem] relative overflow-hidden ${
        isPhoto
          ? 'aspect-[4/5] p-5 flex flex-col justify-between bg-[#09090b] text-white border-2 border-accent/60 shadow-[0_0_30px_-10px_rgba(var(--theme-accent-rgb),0.5)] touch-none select-none cursor-grab active:cursor-grabbing'
          : isSticker
            ? 'p-5 bg-transparent text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]'
            : 'p-5 bg-[#09090b] text-white border border-zinc-800 shadow-2xl'
      }`}
    >
      {/* Fundo Foto + Degradês */}
      {isPhoto && photoDataUrl && (
        <>
          <img
            src={photoDataUrl}
            alt="Foto do treino"
            draggable={false}
            style={{
              transform: `translate(${photoPos.x}px, ${photoPos.y}px) scale(${photoZoom})`,
            }}
            className={`absolute inset-0 w-full h-full object-cover select-none pointer-events-none ${
              isDragging ? '' : 'transition-transform duration-75'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/15 to-black/90 pointer-events-none" />
        </>
      )}

      {/* Glow apenas no modo Card */}
      {mode === 'card' && (
        <div className="absolute -top-16 -right-16 w-44 h-44 bg-accent/20 rounded-full blur-3xl pointer-events-none" />
      )}

      {/* Topo */}
      <div className="relative z-10 flex items-center justify-between pointer-events-none">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-accent">
          <Flame className="w-3.5 h-3.5 fill-current" /> Treino Pago
        </span>
        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
          {summary.dateLabel}
        </span>
      </div>

      {/* Bloco Inferior */}
      <div
        className={`relative z-10 flex flex-col gap-3.5 pointer-events-none ${
          isPhoto ? 'mt-auto' : 'mt-4'
        }`}
      >
        <div>
          <h2 className="text-xl font-heading font-black tracking-tight leading-snug text-white">
            {summary.workoutName}
          </h2>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            {summary.isDuo && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-accent/20 text-accent border border-accent/30">
                <Users className="w-2.5 h-2.5" /> Em Dupla
              </span>
            )}
            {summary.cardioType && summary.cardioMinutes && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-white/10 text-zinc-100 border border-white/20">
                <HeartPulse className="w-2.5 h-2.5 text-accent" /> {summary.cardioType} •{' '}
                {summary.cardioMinutes}m
              </span>
            )}
          </div>
        </div>

        {/* 3 Métricas */}
        <div className="grid grid-cols-3 gap-2">
          <div
            className={`p-2.5 rounded-xl text-center ${
              isSticker || isPhoto
                ? 'bg-black/50 backdrop-blur-md border border-white/15'
                : 'bg-zinc-900/80 border border-zinc-800'
            }`}
          >
            <Clock className="w-3.5 h-3.5 text-accent mx-auto mb-1" />
            <p className="text-base font-heading font-black leading-none">{summary.durationMin}m</p>
            <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-300 mt-1">
              Tempo
            </p>
          </div>

          <div
            className={`p-2.5 rounded-xl text-center ${
              isSticker || isPhoto
                ? 'bg-black/50 backdrop-blur-md border border-white/15'
                : 'bg-zinc-900/80 border border-zinc-800'
            }`}
          >
            <Dumbbell className="w-3.5 h-3.5 text-accent mx-auto mb-1" />
            <p className="text-base font-heading font-black leading-none">
              {summary.totalExercises}
            </p>
            <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-300 mt-1">
              Exercícios
            </p>
          </div>

          <div
            className={`p-2.5 rounded-xl text-center ${
              isSticker || isPhoto
                ? 'bg-black/50 backdrop-blur-md border border-white/15'
                : 'bg-zinc-900/80 border border-zinc-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-accent mx-auto mb-1" />
            <p className="text-base font-heading font-black leading-none">{summary.totalSets}</p>
            <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-300 mt-1">
              Séries
            </p>
          </div>
        </div>

        {/* Rodapé com Marca + Link */}
        <div className="pt-2.5 border-t border-white/15 flex items-center justify-between">
          <span className="text-xs font-heading font-black tracking-widest uppercase text-white">
            Yue<span className="text-accent">Fit</span>
          </span>
          <span className="text-[10px] font-bold text-zinc-300 tracking-wide">{siteUrl}</span>
        </div>
      </div>
    </div>
  )
}