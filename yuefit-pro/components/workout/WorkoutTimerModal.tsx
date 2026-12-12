'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Pause, Play, RotateCcw, Timer, Watch, X } from 'lucide-react'
import { useWakeLock } from '@/hooks/useWakeLock'

type Mode = 'timer' | 'stopwatch'

const PRESETS = [30, 45, 60, 90]

function formatDigital(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

type WorkoutTimerModalProps = {
  isOpen: boolean
  onClose: () => void
}

export default function WorkoutTimerModal({ isOpen, onClose }: WorkoutTimerModalProps) {
  const [mounted, setMounted] = useState(false)
  const [mode, setMode] = useState<Mode>('timer')
  const [targetSeconds, setTargetSeconds] = useState(60)
  const [customInput, setCustomInput] = useState('60')

  const [currentSeconds, setCurrentSeconds] = useState(60)
  const [isRunning, setIsRunning] = useState(false)
  const [goalReached, setGoalReached] = useState(false)

  const vibratedRef = useRef(false)
  useWakeLock(isOpen && isRunning)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  useEffect(() => {
    if (!isRunning) return

    const interval = setInterval(() => {
      setCurrentSeconds((prev) => {
        if (mode === 'timer') {
          if (prev <= 1) {
            setIsRunning(false)
            setGoalReached(true)
            if (!vibratedRef.current) {
              vibratedRef.current = true
              if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                navigator.vibrate([200, 100, 200])
              }
            }
            return 0
          }
          return prev - 1
        } else {
          const next = prev + 1
          if (targetSeconds > 0 && next >= targetSeconds && !vibratedRef.current) {
            vibratedRef.current = true
            setGoalReached(true)
            if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
              navigator.vibrate([200, 100, 200])
            }
          }
          return next
        }
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [isRunning, mode, targetSeconds])

  const switchMode = (nextMode: Mode) => {
    setIsRunning(false)
    setGoalReached(false)
    vibratedRef.current = false
    setMode(nextMode)
    setCurrentSeconds(nextMode === 'timer' ? targetSeconds : 0)
  }

  const applyTarget = (secs: number) => {
    const clamped = Math.max(5, Math.min(3600, secs))
    setIsRunning(false)
    setGoalReached(false)
    vibratedRef.current = false
    setTargetSeconds(clamped)
    setCustomInput(String(clamped))
    setCurrentSeconds(mode === 'timer' ? clamped : 0)
  }

  const handleReset = () => {
    setIsRunning(false)
    setGoalReached(false)
    vibratedRef.current = false
    setCurrentSeconds(mode === 'timer' ? targetSeconds : 0)
  }

  const handleToggleRun = () => {
    if (mode === 'timer' && currentSeconds === 0) {
      setCurrentSeconds(targetSeconds)
      setGoalReached(false)
      vibratedRef.current = false
    }
    setIsRunning((prev) => !prev)
  }

  if (!isOpen || !mounted) return null

  // Cálculo de proximidade da meta para cor e vibração
  const remaining =
    mode === 'timer' ? currentSeconds : Math.max(0, targetSeconds - currentSeconds)

  const isWarning = isRunning && remaining <= 10 && remaining > 5
  const isCritical =
    (isRunning && remaining <= 5 && remaining > 0) || (mode === 'timer' && goalReached)
  const isStopwatchDone = mode === 'stopwatch' && goalReached

  const displayColorClass = isStopwatchDone
    ? 'text-accent'
    : isCritical
      ? 'text-red-500 animate-timer-shake'
      : isWarning
        ? 'text-amber-400'
        : 'text-text-primary'

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-5 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Timer e Cronômetro"
    >
      <div
        className="w-full max-w-sm rounded-[2rem] bg-surface border border-white/10 p-6 shadow-2xl animate-fade-in-up space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary">
            {mode === 'timer' ? 'Timer Regressivo' : 'Cronômetro Progressivo'}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar timer"
            className="p-2 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Seletor de Modo */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-background border border-border">
          <button
            type="button"
            onClick={() => switchMode('timer')}
            className={`py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mode === 'timer'
                ? 'bg-secondary text-white'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Timer className={`w-3.5 h-3.5 ${mode === 'timer' ? 'text-accent' : ''}`} />
            Timer
          </button>
          <button
            type="button"
            onClick={() => switchMode('stopwatch')}
            className={`py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mode === 'stopwatch'
                ? 'bg-secondary text-white'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Watch className={`w-3.5 h-3.5 ${mode === 'stopwatch' ? 'text-accent' : ''}`} />
            Cronômetro
          </button>
        </div>

        {/* Display Digital */}
        <div className="rounded-3xl bg-background border border-border py-8 px-4 text-center">
          <div
            className={`font-mono tabular-nums font-black text-6xl sm:text-7xl tracking-[0.08em] transition-colors duration-200 select-none ${displayColorClass}`}
          >
            {formatDigital(currentSeconds)}
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary mt-3">
            {goalReached
              ? 'Tempo concluído!'
              : mode === 'timer'
                ? `Meta: ${targetSeconds}s`
                : `Alvo: ${formatDigital(targetSeconds)}`}
          </p>
        </div>

        {/* Presets + Tempo Customizado */}
        <div className="space-y-3">
          <div className="grid grid-cols-4 gap-2">
            {PRESETS.map((preset) => {
              const active = targetSeconds === preset
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => applyTarget(preset)}
                  className={`py-2 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-accent text-[#030407] border-accent shadow-neon'
                      : 'bg-background border-border text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {preset}s
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-text-secondary shrink-0">
              Tempo alvo (seg):
            </span>
            <input
              type="number"
              min="5"
              max="3600"
              value={customInput}
              onChange={(e) => {
                setCustomInput(e.target.value)
                const parsed = parseInt(e.target.value, 10)
                if (parsed >= 5) applyTarget(parsed)
              }}
              className="flex-1 px-3 py-2 bg-background border border-border rounded-xl text-center font-mono text-sm font-bold text-text-primary focus:border-accent outline-none"
            />
          </div>
        </div>

        {/* Controles */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reiniciar"
            className="p-4 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary active:scale-95 transition-all cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={handleToggleRun}
            className="flex-1 py-4 px-6 rounded-full bg-accent text-[#030407] font-black text-base flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] shadow-neon transition-all cursor-pointer"
          >
            {isRunning ? (
              <>
                <Pause className="w-5 h-5 fill-current" />
                Pausar
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" />
                {goalReached ? 'Repetir' : 'Iniciar'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )

  return createPortal(modalContent, document.body)
}