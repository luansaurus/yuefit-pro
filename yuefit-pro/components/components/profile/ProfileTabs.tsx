'use client'

import { useState } from 'react'
import { CalendarDays, Palette, TrendingUp } from 'lucide-react'
import WorkoutCalendar, { type CalendarSession } from '@/components/WorkoutCalendar'
import WeightChart from '@/components/WeightChart'
import AddMeasurementButton from '@/components/AddMeasurementButton'
import ThemePicker from '@/components/ThemePicker'

type ProfileTabId = 'frequency' | 'evolution' | 'themes'

type MeasurementPoint = {
  date: string
  weight: number
}

type ProfileTabsProps = {
  userId: string
  sessions: CalendarSession[]
  chartData: MeasurementPoint[]
}

const TABS: { id: ProfileTabId; label: string; icon: typeof CalendarDays }[] = [
  { id: 'frequency', label: 'Frequência', icon: CalendarDays },
  { id: 'evolution', label: 'Evolução', icon: TrendingUp },
  { id: 'themes', label: 'Temas', icon: Palette },
]

export default function ProfileTabs({
  userId,
  sessions,
  chartData,
}: ProfileTabsProps) {
  const [activeTab, setActiveTab] = useState<ProfileTabId>('frequency')

  return (
    <section className="space-y-5 animate-fade-in-up delay-150">
      {/* Seletor em pílulas */}
      <div
        role="tablist"
        aria-label="Seções do perfil"
        className="grid grid-cols-3 gap-1.5 p-1.5 rounded-full bg-surface border border-border"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2.5 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                isActive
                  ? 'bg-accent text-[#030407] shadow-neon'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Conteúdo da aba ativa */}
      {activeTab === 'frequency' && (
        <WorkoutCalendar sessions={sessions} title="Frequência mensal" />
      )}

      {activeTab === 'evolution' && (
        <div className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-accent" />
                Evolução de Peso
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Acompanhamento dos registros corporais
              </p>
            </div>
            <AddMeasurementButton userId={userId} />
          </div>

          <div className="h-[260px] w-full">
            <WeightChart data={chartData} />
          </div>
        </div>
      )}

      {activeTab === 'themes' && <ThemePicker />}
    </section>
  )
}