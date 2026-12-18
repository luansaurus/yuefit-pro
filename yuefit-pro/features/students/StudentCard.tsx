'use client';

import Link from 'next/link';
import {
  Activity,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Loader2,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Trash2,
  UserPlus,
} from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import { formatDateBR } from '@/lib/format/date';
import { whatsappUrl } from '@/lib/format/phone';
import { TRAINER_WEEK_DAYS } from '@/lib/data/trainerAvailability';
import type { TrainerStudentItem } from './types';

function formatScheduleLabel(
  days?: string[],
  time?: string | null
): string | null {
  const dayLabels = (days ?? [])
    .map((key) => TRAINER_WEEK_DAYS.find((d) => d.key === key)?.label || key)
    .filter(Boolean);

  if (dayLabels.length === 0 && !time) return null;
  if (dayLabels.length > 0 && time) return `${dayLabels.join(', ')} às ${time}`;
  if (dayLabels.length > 0) return dayLabels.join(', ');
  return `Horário: ${time}`;
}

type StudentCardProps = {
  student: TrainerStudentItem;
  gymSlug: string;
  isMine: boolean;
  isExpanded: boolean;
  isBusy: boolean;
  onToggleExpand: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onClaim: () => void;
};

export default function StudentCard({
  student,
  gymSlug,
  isMine,
  isExpanded,
  isBusy,
  onToggleExpand,
  onEdit,
  onDelete,
  onClaim,
}: StudentCardProps) {
  const scheduleLabel = formatScheduleLabel(
    student.scheduleDays,
    student.scheduleTime
  );
  const waHref = whatsappUrl(student.phone);
  const lastWorkoutLabel = student.lastWorkoutAt
    ? formatDateBR(student.lastWorkoutAt)
    : 'Sem treinos ainda';

  return (
    <div className="rounded-2xl border border-border bg-background/60 overflow-hidden transition-colors hover:border-white/15">
      <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onToggleExpand}
          className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
        >
          <UserAvatar
            avatarUrl={student.avatarUrl}
            userName={student.name}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-sm truncate">{student.name}</p>
            <p className="text-xs text-text-secondary truncate">
              {student.workoutsCount} treinos • Último: {lastWorkoutLabel}
            </p>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-text-secondary shrink-0 transition-transform duration-200 ${
              isExpanded ? 'rotate-180 text-accent' : ''
            }`}
          />
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-xl border border-border bg-surface text-emerald-400 hover:border-emerald-400/50 transition"
              title="Chamar no WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
            </a>
          )}

          <button
            type="button"
            onClick={onEdit}
            aria-label={`Editar ${student.name}`}
            title="Editar"
            className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-accent hover:border-accent/50 transition cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>

          {isMine && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Remover ${student.name} da carteira`}
              title="Remover da carteira"
              className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-red-400 hover:border-red-400/50 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          {isMine ? (
            <Link
              href={`/${gymSlug}/trainer/alunos/${student.userId}`}
              className="px-3 py-2 rounded-xl bg-accent text-[#030407] text-xs font-bold hover:brightness-110 transition flex items-center gap-1"
            >
              Ficha
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <button
              type="button"
              disabled={isBusy}
              onClick={onClaim}
              className="px-3 py-2 rounded-xl bg-accent text-[#030407] text-xs font-bold hover:brightness-110 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UserPlus className="w-3.5 h-3.5" />
              )}
              Assumir
            </button>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="px-4 pb-4 pt-3 border-t border-border bg-surface/50 text-xs text-text-secondary space-y-1.5">
          <p className="flex items-center gap-2">
            <CreditCard className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>
              Plano:{' '}
              <strong className="text-text-primary">
                {student.planName || 'Sem plano vinculado'}
              </strong>
            </span>
          </p>
          <p className="flex items-center gap-2">
            <CalendarClock className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>
              Dias e horário:{' '}
              <strong className="text-text-primary">
                {scheduleLabel || 'Não definido'}
              </strong>
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Mail className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>{student.email || 'E-mail não informado'}</span>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>{student.phone || 'Telefone não informado'}</span>
          </p>
          <p className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>
              Total de treinos: {student.workoutsCount} • Último:{' '}
              {lastWorkoutLabel}
            </span>
          </p>
        </div>
      )}
    </div>
  );
}