'use client';

import { useEffect, useMemo, useState } from 'react';
import { DollarSign, FileSignature, Loader2, Plus, Wallet } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/contexts/ToastContext';
import { formatBRL } from '@/lib/format/brl';
import type { BillingPlanEntity, ScopedStudentOption } from '@/lib/data/billing';
import type { ContractWithStudent } from '@/lib/data/contracts';
import type { FinanceScope } from '@/lib/data/financeScope';
import type { InvoiceWithStudent } from '@/lib/data/invoices';
import CrudFormModal from '@/components/ui/CrudFormModal';
import {
  buildDueDateForMonth,
  formatMonthLabel,
  getActiveStudentContract,
  parseContractBilling,
} from './contractParser';

function formatFrequencyLabel(daysPerWeek: number | null): string {
  if (!daysPerWeek) return 'Livre';
  return `${daysPerWeek}x/sem`;
}

export default function NewInvoiceModal({
  isOpen,
  onClose,
  scope,
  students,
  plans,
  contracts = [],
  preselectedStudentId,
  onCreated,
}: {
  isOpen: boolean;
  onClose: () => void;
  scope: FinanceScope;
  students: ScopedStudentOption[];
  plans: BillingPlanEntity[];
  contracts?: ContractWithStudent[];
  preselectedStudentId?: string | null;
  onCreated: (invoice: InvoiceWithStudent) => void;
}) {
  const supabase = createClient();
  const toast = useToast();

  const currentYearMonth = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const defaultMonthLabel = useMemo(
    () => formatMonthLabel(currentYearMonth),
    [currentYearMonth]
  );

  const activePlans = useMemo(
    () => plans.filter((p) => p.is_active),
    [plans]
  );

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [invoicePlanId, setInvoicePlanId] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [filledFromContract, setFilledFromContract] = useState(false);
  const [creating, setCreating] = useState(false);

  const isStudentLocked = Boolean(preselectedStudentId);

  function applyStudentDefaults(studentId: string) {
    const activeContract = getActiveStudentContract(
      contracts as Parameters<typeof getActiveStudentContract>[0],
      studentId
    );
    const parsed = parseContractBilling(activeContract);

    if (parsed && (parsed.amount || parsed.dueDay)) {
      const matchedPlan = parsed.planName
        ? activePlans.find(
            (p) => p.name.toLowerCase() === parsed.planName?.toLowerCase()
          )
        : undefined;

      setInvoicePlanId(matchedPlan?.id || '');
      setTitle(
        `${parsed.planName || matchedPlan?.name || 'Mensalidade'} — ${defaultMonthLabel}`
      );
      setAmount(
        parsed.amount ? parsed.amount.toFixed(2).replace('.', ',') : ''
      );
      setDueDate(
        parsed.dueDay
          ? buildDueDateForMonth(currentYearMonth, parsed.dueDay)
          : new Date().toISOString().split('T')[0]
      );
      setFilledFromContract(true);
      return;
    }

    const first = activePlans[0];
    setInvoicePlanId(first?.id || '');
    setTitle(
      first
        ? `${first.name} — ${defaultMonthLabel}`
        : `Mensalidade — ${defaultMonthLabel}`
    );
    setAmount(first ? Number(first.amount).toFixed(2).replace('.', ',') : '');
    setDueDate(new Date().toISOString().split('T')[0]);
    setFilledFromContract(false);
  }

  useEffect(() => {
    if (!isOpen) return;
    const initialStudentId = preselectedStudentId || students[0]?.id || '';
    setSelectedStudentId(initialStudentId);
    applyStudentDefaults(initialStudentId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, preselectedStudentId]);

  function handleChangeStudent(studentId: string) {
    setSelectedStudentId(studentId);
    applyStudentDefaults(studentId);
  }

  function handleSelectPlan(planId: string) {
    setInvoicePlanId(planId);
    const plan = activePlans.find((p) => p.id === planId);
    if (!plan) return;
    setTitle(`${plan.name} — ${defaultMonthLabel}`);
    setAmount(Number(plan.amount).toFixed(2).replace('.', ','));
    setFilledFromContract(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsedAmount = Number(amount.replace(',', '.').trim());

    if (
      !selectedStudentId ||
      !title.trim() ||
      Number.isNaN(parsedAmount) ||
      parsedAmount <= 0 ||
      !dueDate
    ) {
      toast.error('Selecione o aluno e preencha descrição, valor e vencimento.');
      return;
    }

    setCreating(true);
    const { data, error } = await supabase
      .from('invoices')
      .insert({
        student_id: selectedStudentId,
        gym_id: scope.gymId,
        trainer_id: scope.type === 'trainer' ? scope.trainerId : null,
        title: title.trim(),
        amount: parsedAmount,
        due_date: dueDate,
        status: 'pending',
      })
      .select('*')
      .single();

    setCreating(false);

    if (error || !data) {
      toast.error('Erro ao lançar cobrança: ' + (error?.message || ''));
      return;
    }

    const studentObj = students.find((s) => s.id === selectedStudentId) || null;
    onCreated({
      ...data,
      student: studentObj
        ? {
            id: studentObj.id,
            name: studentObj.name,
            email: studentObj.email,
            phone: studentObj.phone,
          }
        : null,
    });
    toast.success('Cobrança lançada!');
    onClose();
  }

  return (
    <CrudFormModal
      isOpen={isOpen}
      title="Lançar Cobrança para Aluno"
      subtitle="Defina plano, valor e data de vencimento"
      onClose={onClose}
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {filledFromContract && (
          <div className="px-3.5 py-2.5 rounded-xl bg-accent/10 border border-accent/30 text-xs text-accent flex items-center gap-2">
            <FileSignature className="w-4 h-4 shrink-0" />
            <span>
              Valor e vencimento preenchidos automaticamente pelo contrato do aluno.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <select
            required
            disabled={isStudentLocked}
            value={selectedStudentId}
            onChange={(e) => handleChangeStudent(e.target.value)}
            className={`w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent ${
              isStudentLocked ? 'opacity-70 cursor-not-allowed' : ''
            }`}
          >
            <option value="">Selecione o aluno...</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.email})
              </option>
            ))}
          </select>

          <select
            value={invoicePlanId}
            onChange={(e) => handleSelectPlan(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          >
            <option value="">Plano personalizado (digitar valor)</option>
            {activePlans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatBRL(p.amount)} ({formatFrequencyLabel(p.days_per_week)})
              </option>
            ))}
          </select>
        </div>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Descrição (ex: Mensalidade Dezembro)"
          className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="relative">
            <DollarSign className="w-3.5 h-3.5 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              inputMode="decimal"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Valor (ex: 150,00)"
              className="w-full rounded-xl border border-border bg-background pl-8 pr-3 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>

          <input
            type="date"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={creating}
            className="px-5 py-2.5 rounded-full bg-accent text-[#030407] font-black text-xs flex items-center justify-center gap-1.5 shadow-neon hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
          >
            {creating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <Wallet className="w-3.5 h-3.5 hidden" />
            Lançar Cobrança
          </button>
        </div>
      </form>
    </CrudFormModal>
  );
}