'use client';

import { useState } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import { updateGymSettings } from '@/lib/data/gymSettingsActions';

export default function AutoBlockCard({
  gymId,
  initialDays,
}: {
  gymId: string;
  initialDays: number;
}) {
  const toast = useToast();
  const [days, setDays] = useState(initialDays > 0 ? String(initialDays) : '');
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numeric = days.trim() === '' ? 0 : Math.max(0, Number.parseInt(days, 10) || 0);
    setSaving(true);
    const res = await updateGymSettings(gymId, {
      auto_block_overdue_days: numeric,
    });
    setSaving(false);

    if (!res.ok) {
      toast.error(res.error);
      return;
    }

    setDays(res.settings.auto_block_overdue_days > 0 ? String(res.settings.auto_block_overdue_days) : '');
    toast.success(
      res.settings.auto_block_overdue_days > 0
        ? `Bloqueio automático definido para ${res.settings.auto_block_overdue_days} dia(s).`
        : 'Bloqueio automático desativado.'
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="rounded-[2rem] bg-surface border border-border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in-up"
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-heading font-bold text-text-primary">
            Bloqueio automático
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Bloqueia o acesso do aluno após N dias de atraso na mensalidade. Deixe 0 ou vazio para desligar.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <input
          type="number"
          min={0}
          max={365}
          value={days}
          onChange={(e) => setDays(e.target.value)}
          placeholder="0"
          aria-label="Bloquear aluno após N dias de atraso"
          className="w-20 rounded-xl border border-border bg-background px-3 py-2 text-sm text-center text-text-primary outline-none focus:border-accent"
        />
        <span className="text-xs text-text-secondary">dias</span>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-full bg-accent text-[#030407] text-xs font-black hover:brightness-110 transition cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
        >
          {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Salvar
        </button>
      </div>
    </form>
  );
}