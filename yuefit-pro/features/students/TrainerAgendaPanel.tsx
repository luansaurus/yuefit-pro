'use client';

import { useState } from 'react';
import { CalendarClock, Clock } from 'lucide-react';
import { TRAINER_WEEK_DAYS } from '@/lib/data/trainerAvailability';
import type { TrainerStudentItem } from './types';

export default function TrainerAgendaPanel({
  students,
}: {
  students: TrainerStudentItem[];
}) {
  const [selectedDay, setSelectedDay] = useState<string>('all');

  const scheduled = students.filter(
    (s) => (s.scheduleDays && s.scheduleDays.length > 0) || s.scheduleTime
  );

  const filtered =
    selectedDay === 'all'
      ? scheduled
      : scheduled.filter((s) => s.scheduleDays?.includes(selectedDay));

  return (
    <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
      <div>
        <h2 className="text-sm font-heading font-bold text-text-primary flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-accent" />
          Agenda da Semana
        </h2>
        <p className="text-xs text-text-secondary mt-0.5">
          Horários configurados nos seus alunos ativos
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedDay('all')}
          className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
            selectedDay === 'all'
              ? 'bg-accent text-[#030407]'
              : 'bg-background border border-border text-text-secondary hover:text-text-primary'
          }`}
        >
          Todos ({scheduled.length})
        </button>
        {TRAINER_WEEK_DAYS.map((day) => (
          <button
            key={day.key}
            type="button"
            onClick={() => setSelectedDay(day.key)}
            className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
              selectedDay === day.key
                ? 'bg-accent text-[#030407]'
                : 'bg-background border border-border text-text-secondary hover:text-text-primary'
            }`}
          >
            {day.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="text-xs text-text-secondary text-center py-8">
          Nenhum aluno agendado para este filtro.
        </p>
      ) : (
        <div className="space-y-2.5">
          {filtered
            .sort((a, b) =>
              (a.scheduleTime || '99:99').localeCompare(
                b.scheduleTime || '99:99'
              )
            )
            .map((student) => (
              <div
                key={student.userId}
                className="p-3.5 rounded-2xl border border-border bg-background/60 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-text-primary truncate">
                    {student.name}
                  </p>
                  <p className="text-[11px] text-text-secondary mt-0.5">
                    {(student.scheduleDays ?? [])
                      .map(
                        (k) =>
                          TRAINER_WEEK_DAYS.find((d) => d.key === k)?.label || k
                      )
                      .join(', ') || 'Dias não definidos'}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent/15 text-accent font-bold shrink-0">
                  <Clock className="w-3 h-3" />
                  {student.scheduleTime || '--:--'}
                </span>
              </div>
            ))}
        </div>
      )}
    </section>
  );
}