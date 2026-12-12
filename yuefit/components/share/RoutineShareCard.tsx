'use client'

import { Dumbbell } from 'lucide-react'
import { WEEK_DAYS } from '@/lib/constants'

const DAY_LABELS = WEEK_DAYS.map((d) => d.slice(0, 3))

export type RoutineShareDetails = {
  name: string
  workouts: {
    id: string
    name: string
    target_days: number[]
    exercises: {
      name: string
      target_sets: number
      target_reps: string
      technique: string | null
      notes: string | null
    }[]
  }[]
}

type RoutineShareCardProps = {
  cardRef: React.RefObject<HTMLDivElement | null>
  routine: RoutineShareDetails
  printMode: boolean
}

export default function RoutineShareCard({
  cardRef,
  routine,
  printMode,
}: RoutineShareCardProps) {
  return (
    <div
      ref={cardRef}
      className={`p-6 rounded-2xl border transition-colors ${
        printMode
          ? 'bg-white text-zinc-900 border-zinc-300'
          : 'bg-[#09090b] text-zinc-100 border-zinc-800'
      }`}
    >
      {/* Cabeçalho da Ficha na Imagem */}
      <div
        className={`pb-4 mb-5 border-b flex items-center justify-between ${
          printMode ? 'border-zinc-300' : 'border-zinc-800'
        }`}
      >
        <div>
          <p
            className={`text-[10px] font-bold uppercase tracking-[0.2em] mb-1 ${
              printMode ? 'text-zinc-500' : 'text-accent'
            }`}
          >
            YueFit • Ficha de Treino
          </p>
          <h2 className="text-2xl font-heading font-extrabold leading-tight">
            {routine.name}
          </h2>
        </div>
        <Dumbbell
          className={`w-8 h-8 shrink-0 ${printMode ? 'text-zinc-800' : 'text-accent'}`}
        />
      </div>

      {/* Lista de Treinos (A, B, C...) */}
      <div className="space-y-6">
        {routine.workouts.map((w) => (
          <div key={w.id} className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3
                className={`text-base font-heading font-bold uppercase tracking-wide ${
                  printMode ? 'text-zinc-900' : 'text-accent'
                }`}
              >
                {w.name}
              </h3>
              {w.target_days.length > 0 && (
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                    printMode
                      ? 'bg-zinc-100 text-zinc-700 border-zinc-300'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                  }`}
                >
                  {w.target_days.map((d) => DAY_LABELS[d]).join(' • ')}
                </span>
              )}
            </div>

            {/* Tabela de Exercícios */}
            <div
              className={`rounded-xl border overflow-hidden ${
                printMode ? 'border-zinc-300' : 'border-zinc-800'
              }`}
            >
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr
                    className={
                      printMode
                        ? 'bg-zinc-100 text-zinc-600 border-b border-zinc-300'
                        : 'bg-zinc-900/80 text-zinc-400 border-b border-zinc-800'
                    }
                  >
                    <th className="py-2 px-3 font-bold uppercase tracking-wider">Exercício</th>
                    <th className="py-2 px-3 font-bold uppercase tracking-wider text-center w-24">
                      Séries
                    </th>
                    {printMode && (
                      <th className="py-2 px-3 font-bold uppercase tracking-wider text-center w-28 border-l border-zinc-300">
                        Carga (Kg)
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody
                  className={`divide-y ${
                    printMode ? 'divide-zinc-200' : 'divide-zinc-800/80'
                  }`}
                >
                  {w.exercises.map((ex, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-sm leading-snug">
                          {ex.name}
                          {ex.technique && (
                            <span
                              className={`ml-2 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                                printMode
                                  ? 'bg-zinc-100 text-zinc-700 border-zinc-300'
                                  : 'bg-accent/10 text-accent border-accent/20'
                              }`}
                            >
                              {ex.technique}
                            </span>
                          )}
                        </div>
                        {ex.notes && (
                          <p
                            className={`text-[11px] italic mt-0.5 ${
                              printMode ? 'text-zinc-500' : 'text-zinc-400'
                            }`}
                          >
                            {ex.notes}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold whitespace-nowrap">
                        {ex.target_sets}x {ex.target_reps}
                      </td>
                      {printMode && (
                        <td className="py-2.5 px-3 border-l border-zinc-300">
                          <div className="h-4 border-b border-dashed border-zinc-400 w-full" />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}