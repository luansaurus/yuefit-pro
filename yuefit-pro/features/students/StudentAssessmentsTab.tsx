'use client';

import { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { formatDateBR } from '@/lib/format/date';
import WeightChart from '@/components/WeightChart';
import WorkoutCalendar, {
  type CalendarSession,
} from '@/components/WorkoutCalendar';
import AddAssessmentButton, {
  type AssessmentRow,
} from '@/components/trainer/AddAssessmentButton';

export default function StudentAssessmentsTab({
  studentId,
  trainerId,
  initialAssessments,
  sessions,
}: {
  studentId: string;
  trainerId: string;
  initialAssessments: AssessmentRow[];
  sessions: CalendarSession[];
}) {
  const [assessments, setAssessments] =
    useState<AssessmentRow[]>(initialAssessments);

  const chartData = assessments.map((m) => ({
    date: m.recorded_at ? formatDateBR(m.recorded_at).slice(0, 5) : '--',
    weight: Number(m.weight_kg),
  }));

  return (
    <div className="space-y-5 animate-fade-in-up">
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-accent" />
              Evolução &amp; Avaliações
            </h2>
            <p className="text-xs text-text-secondary">
              Histórico corporal e novas medidas do aluno
            </p>
          </div>
          <AddAssessmentButton
            userId={studentId}
            trainerId={trainerId}
            onCreated={(row) => setAssessments((prev) => [...prev, row])}
          />
        </div>

        <div className="h-[240px] w-full">
          <WeightChart data={chartData} />
        </div>

        {assessments.length > 0 && (
          <div className="pt-4 border-t border-border space-y-2">
            {[...assessments].reverse().map((a) => (
              <div
                key={a.id}
                className="p-3.5 rounded-2xl border border-border bg-background/60 flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-bold text-text-primary">
                  {Number(a.weight_kg)} kg
                  {a.body_fat_percentage ? ` • ${a.body_fat_percentage}% GC` : ''}
                </span>
                <span className="text-text-secondary">
                  {formatDateBR(a.recorded_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <WorkoutCalendar sessions={sessions} title="Frequência do aluno" />
    </div>
  );
}