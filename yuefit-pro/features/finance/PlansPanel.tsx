'use client';

import { useState } from 'react';
import { Archive, Loader2, Pencil, Plus, RotateCcw } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/contexts/ToastContext';
import { formatBRL } from '@/lib/format/brl';
import type { BillingPlanEntity } from '@/lib/data/billing';
import type { FinanceScope } from '@/lib/data/financeScope';
import CrudFormModal from '@/components/ui/CrudFormModal';

function formatFrequencyLabel(daysPerWeek: number | null): string {
  if (!daysPerWeek) return 'Livre';
  return `${daysPerWeek}x / semana`;
}

type PlansPanelProps = {
  scope: FinanceScope;
  initialPlans: BillingPlanEntity[];
  title?: string;
  subtitle?: string;
  showFrequencyField?: boolean;
  extraFormFields?: React.ReactNode;
};

export default function PlansPanel({
  scope,
  initialPlans,
  title,
  subtitle,
  showFrequencyField = scope.type === 'trainer',
  extraFormFields,
}: PlansPanelProps) {
  const supabase = createClient();
  const toast = useToast();

  const [plans, setPlans] = useState<BillingPlanEntity[]>(() =>
    [...initialPlans].sort((a, b) => Number(a.amount) - Number(b.amount))
  );
  const [showArchived, setShowArchived] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<BillingPlanEntity | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Campos do formulário
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [billingCycleDays, setBillingCycleDays] = useState('30');
  const [daysPerWeek, setDaysPerWeek] = useState<string>('');
  const [description, setDescription] = useState('');

  const visiblePlans = showArchived
    ? plans
    : plans.filter((p) => p.is_active);
  const archivedCount = plans.filter((p) => !p.is_active).length;

  function openCreateModal() {
    setEditingPlan(null);
    setName('');
    setAmount('');
    setBillingCycleDays('30');
    setDaysPerWeek(scope.type === 'trainer' ? '3' : '');
    setDescription('');
    setIsModalOpen(true);
  }

  function openEditModal(plan: BillingPlanEntity) {
    setEditingPlan(plan);
    setName(plan.name);
    setAmount(String(plan.amount));
    setBillingCycleDays(String(plan.billing_cycle_days));
    setDaysPerWeek(plan.days_per_week ? String(plan.days_per_week) : '');
    setDescription(plan.description ?? '');
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingPlan(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount.replace(',', '.'));
    const numericCycle = Math.max(1, Number.parseInt(billingCycleDays, 10) || 30);
    const numericDays =
      showFrequencyField && daysPerWeek.trim() !== ''
        ? Math.min(7, Math.max(1, Number.parseInt(daysPerWeek, 10) || 1))
        : null;

    if (!name.trim() || Number.isNaN(numericAmount) || numericAmount < 0) {
      toast.error('Preencha nome e valor válidos.');
      return;
    }

    setSaving(true);

    if (editingPlan) {
      let query = supabase
        .from('billing_plans')
        .update({
          name: name.trim(),
          amount: numericAmount,
          billing_cycle_days: numericCycle,
          days_per_week: numericDays,
          description: description.trim() || null,
        })
        .eq('id', editingPlan.id)
        .eq('gym_id', scope.gymId);

      query =
        scope.type === 'trainer'
          ? query.eq('trainer_id', scope.trainerId)
          : query.is('trainer_id', null);

      const { data, error } = await query.select('*').single();
      setSaving(false);

      if (error || !data) {
        toast.error('Erro ao atualizar plano.');
        return;
      }

      setPlans((prev) =>
        prev
          .map((p) => (p.id === data.id ? data : p))
          .sort((a, b) => Number(a.amount) - Number(b.amount))
      );
      toast.success('Plano atualizado!');
      closeModal();
      return;
    }

    const { data, error } = await supabase
      .from('billing_plans')
      .insert({
        gym_id: scope.gymId,
        trainer_id: scope.type === 'trainer' ? scope.trainerId : null,
        name: name.trim(),
        amount: numericAmount,
        billing_cycle_days: numericCycle,
        days_per_week: numericDays,
        description: description.trim() || null,
        is_active: true,
      })
      .select('*')
      .single();

    setSaving(false);

    if (error || !data) {
      toast.error('Erro ao criar plano.');
      return;
    }

    setPlans((prev) =>
      [...prev, data].sort((a, b) => Number(a.amount) - Number(b.amount))
    );
    toast.success('Plano criado!');
    closeModal();
  }

  async function handleToggleArchive(plan: BillingPlanEntity) {
    setBusyId(plan.id);
    const nextActive = !plan.is_active;

    let query = supabase
      .from('billing_plans')
      .update({ is_active: nextActive })
      .eq('id', plan.id)
      .eq('gym_id', scope.gymId);

    query =
      scope.type === 'trainer'
        ? query.eq('trainer_id', scope.trainerId)
        : query.is('trainer_id', null);

    const { error } = await query;
    setBusyId(null);

    if (error) {
      toast.error('Erro ao atualizar status do plano.');
      return;
    }

    setPlans((prev) =>
      prev.map((p) =>
        p.id === plan.id ? { ...p, is_active: nextActive } : p
      )
    );
    toast.success(nextActive ? 'Plano reativado.' : 'Plano arquivado.');
  }

  const defaultTitle =
    scope.type === 'trainer' ? 'Meus Planos de Personal' : 'Planos da Academia';
  const defaultSubtitle =
    scope.type === 'trainer'
      ? 'Cadastre e organize seus pacotes de acompanhamento'
      : 'Planos disponíveis para contratos e mensalidades da unidade';

  return (
    <>
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-sm font-heading font-bold text-text-primary">
              {title ?? defaultTitle}
            </h2>
            <p className="text-xs text-text-secondary">
              {subtitle ?? defaultSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {archivedCount > 0 && (
              <button
                type="button"
                onClick={() => setShowArchived((prev) => !prev)}
                className="px-3 py-2 rounded-full border border-border bg-background text-xs font-bold text-text-secondary hover:text-text-primary transition cursor-pointer"
              >
                {showArchived
                  ? 'Ocultar arquivados'
                  : `Arquivados (${archivedCount})`}
              </button>
            )}

            <button
              type="button"
              onClick={openCreateModal}
              className="px-4 py-2.5 rounded-full bg-accent text-[#030407] text-xs font-black hover:brightness-110 transition flex items-center gap-1.5 cursor-pointer shadow-neon"
            >
              <Plus className="w-4 h-4" />
              Novo Plano
            </button>
          </div>
        </div>

        {visiblePlans.length === 0 ? (
          <p className="text-xs text-text-secondary text-center py-8">
            Nenhum plano cadastrado ainda. Clique em &ldquo;Novo Plano&rdquo; para começar.
          </p>
        ) : (
          <div className="space-y-2.5">
            {visiblePlans.map((plan) => {
              const isBusy = busyId === plan.id;

              return (
                <div
                  key={plan.id}
                  className={`p-4 rounded-2xl border bg-background/60 flex items-center justify-between gap-3 text-xs transition ${
                    plan.is_active
                      ? 'border-border'
                      : 'border-border/50 opacity-70'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-text-primary truncate">
                        {plan.name}
                      </p>
                      {(showFrequencyField || plan.days_per_week) && (
                        <span className="px-2 py-0.5 rounded-full bg-accent/15 text-accent text-[10px] font-bold">
                          {formatFrequencyLabel(plan.days_per_week)}
                        </span>
                      )}
                      {!plan.is_active && (
                        <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-[10px] font-bold text-text-secondary">
                          Arquivado
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">
                      A cada {plan.billing_cycle_days} dias
                      {plan.description ? ` • ${plan.description}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-sm font-heading font-extrabold text-accent mr-1.5">
                      {formatBRL(plan.amount)}
                    </span>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditModal(plan)}
                      title="Editar plano"
                      aria-label={`Editar ${plan.name}`}
                      className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-accent hover:border-accent/50 transition cursor-pointer disabled:opacity-50"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleArchive(plan)}
                      title={
                        plan.is_active ? 'Arquivar plano' : 'Reativar plano'
                      }
                      aria-label={
                        plan.is_active
                          ? `Arquivar ${plan.name}`
                          : `Reativar ${plan.name}`
                      }
                      className={`p-2 rounded-xl border transition cursor-pointer disabled:opacity-50 ${
                        plan.is_active
                          ? 'border-border bg-surface text-text-secondary hover:text-amber-400 hover:border-amber-400/40'
                          : 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : plan.is_active ? (
                        <Archive className="w-3.5 h-3.5" />
                      ) : (
                        <RotateCcw className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <CrudFormModal
        isOpen={isModalOpen}
        title={editingPlan ? `Editar • ${editingPlan.name}` : 'Novo Plano'}
        subtitle={
          scope.type === 'trainer'
            ? 'Configure valor, ciclo e frequência semanal'
            : 'Configure valor, ciclo de cobrança e descrição'
        }
        onClose={closeModal}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-text-secondary">
              Nome do plano
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                scope.type === 'trainer'
                  ? 'Ex.: Personal 3x Semana'
                  : 'Ex.: Plano Mensal'
              }
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-text-primary outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-secondary">
                Valor (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="150.00"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-text-primary outline-none focus:border-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-secondary">
                Ciclo (dias)
              </label>
              <input
                type="number"
                min="1"
                required
                value={billingCycleDays}
                onChange={(e) => setBillingCycleDays(e.target.value)}
                placeholder="30"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-text-primary outline-none focus:border-accent"
              />
            </div>
          </div>

          {showFrequencyField && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-text-secondary">
                Frequência semanal (dias/semana)
              </label>
              <select
                value={daysPerWeek}
                onChange={(e) => setDaysPerWeek(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-text-primary outline-none focus:border-accent"
              >
                <option value="">Livre / não especificado</option>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <option key={d} value={String(d)}>
                    {d}x por semana
                  </option>
                ))}
              </select>
            </div>
          )}

          {extraFormFields}

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-text-secondary">
              Descrição (opcional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalhes inclusos no plano..."
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-text-primary outline-none focus:border-accent resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-full border border-border text-xs font-bold text-text-secondary hover:text-text-primary cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-full bg-accent text-[#030407] text-xs font-black shadow-neon hover:brightness-110 transition cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {editingPlan ? 'Salvar alterações' : 'Criar plano'}
            </button>
          </div>
        </form>
      </CrudFormModal>
    </>
  );
}