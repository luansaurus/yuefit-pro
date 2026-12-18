'use client';

import { usePathname } from 'next/navigation';
import { ClipboardList } from 'lucide-react';
import SectionTabs from '@/components/ui/SectionTabs';

type TrainerAlunosHeaderProps = {
  slug: string;
  gymName: string;
};

export default function TrainerAlunosHeader({
  slug,
  gymName,
}: TrainerAlunosHeaderProps) {
  const pathname = usePathname();
  const base = `/${slug}/trainer/alunos`;

  const isTopLevelTab =
    pathname === base ||
    pathname === `${base}/rotinas-em-lote` ||
    pathname === `${base}/agenda`;

  if (!isTopLevelTab) {
    return null;
  }

  return (
    <>
      <section className="rounded-[2rem] bg-surface border border-border overflow-hidden animate-fade-in-up">
        <div className="relative bg-secondary/90 px-6 pt-6 pb-7 overflow-hidden">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-accent/20 blur-3xl pointer-events-none" />
          <div className="relative z-10 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-1">
              <ClipboardList className="w-3.5 h-3.5 text-accent" />
              Área do Personal
            </span>
            <h1 className="font-display-dramatic text-3xl sm:text-4xl text-white truncate">
              {gymName}
            </h1>
          </div>
        </div>
      </section>

      <SectionTabs
        ariaLabel="Seções de alunos"
        tabs={[
          {
            label: 'Alunos',
            href: base,
            icon: 'users',
            exact: true,
          },
          {
            label: 'Rotinas em lote',
            href: `${base}/rotinas-em-lote`,
            icon: 'dumbbell',
          },
          {
            label: 'Agenda',
            href: `${base}/agenda`,
            icon: 'info',
          },
        ]}
      />
    </>
  );
}