'use client';

import { useEffect, useMemo, useState } from 'react';
import { FileSignature, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/contexts/ToastContext';
import { formatBRL } from '@/lib/format/brl';
import type { BillingPlanEntity, ScopedStudentOption } from '@/lib/data/billing';
import type { ContractWithStudent } from '@/lib/data/contracts';
import type { FinanceScope } from '@/lib/data/financeScope';
import CrudFormModal from '@/components/ui/CrudFormModal';

function formatFrequencyLabel(daysPerWeek: number | null): string {
  if (!daysPerWeek) return '';
  return `${daysPerWeek}x por semana`;
}

function buildDefaultContractTemplate({
  studentName,
  studentEmail,
  providerName,
  planName,
  frequency,
  amount,
  dueDay,
}: {
  studentName: string;
  studentEmail: string;
  providerName: string;
  planName: string;
  frequency?: string;
  amount: string;
  dueDay: string;
}) {
  const today = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const freqClause = frequency ? ` (${frequency})` : '';

  return `CONTRATO DE PRESTAÇÃO DE SERVIÇOS — ${providerName.toUpperCase()}

CONTRATADA: ${providerName}
CONTRATANTE (ALUNO): ${studentName} (${studentEmail})

1. OBJETO
O presente contrato tem como objeto a prestação de serviços de academia e acompanhamento físico no plano "${planName}"${freqClause}.

2. VALOR E PAGAMENTO
Pela prestação dos serviços, o(a) CONTRATANTE pagará o valor de R$ ${amount || '0,00'}, com vencimento todo dia ${dueDay || '10'} de cada mês.

3. RESPONSABILIDADES E SAÚDE
O(a) CONTRATANTE declara estar apto(a) à prática de atividades físicas, comprometendo-se a informar eventuais restrições médicas ou lesões antes do início dos treinos.

4. VIGÊNCIA E CANCELAMENTO
Este contrato tem vigência indeterminada a partir da data de assinatura, podendo ser cancelado por qualquer das partes mediante aviso prévio de 15 (quinze) dias.

Data de emissão: ${today}.`;
}

export default function NewContractModal({
  isOpen,
  onClose,
  scope,
  providerName,
  students,
  plans,
  preselectedStudentId,
  onCreated,
}: {
  isOpen: boolean;
  onClose: () => void;
  scope: FinanceScope;
  providerName: string;
  students: ScopedStudentOption[];
  plans: BillingPlanEntity[];
  preselectedStudentId?: string | null;
  onCreated: (contract: ContractWithStudent) => void;
}) {
  const supabase = createClient();
  const toast = useToast();

  const activePlans = useMemo(
    () => plans.filter((p) => p.is_active),
    [plans]
  );

  const [contractStudentId, setContractStudentId] = useState('');
  const [contractPlanId, setContractPlanId] = useState('');
  const [contractTitle, setContractTitle] = useState(
    'Contrato de Prestação de Serviços'
  );
  const [contractPlan, setContractPlan] = useState('Plano Mensal');
  const [contractFrequency, setContractFrequency] = useState('');
  const [contractAmount, setContractAmount] = useState('150,00');
  const [contractDueDay, setContractDueDay] = useState('10');
  const [contractContent, setContractContent] = useState('');
  const [creating, setCreating] = useState(false);

  const isStudentLocked = Boolean(preselectedStudentId);

  function updateTemplate(
    nextStudentId: string,
    nextPlan: string,
    nextAmount: string,
    nextDueDay: string,
    nextFreq: string
  ) {
    const st = students.find((s) => s.id === nextStudentId);
    setContractContent(
      buildDefaultContractTemplate({
        studentName: st?.name || 'Aluno',
        studentEmail: st?.email || '',
        providerName,
        planName: nextPlan,
        frequency: nextFreq || undefined,
        amount: nextAmount,
        dueDay: nextDueDay,
      })
    );
  }

  useEffect(() => {
    if (!isOpen) return;
    const targetStudentId = preselectedStudentId || students[0]?.id || '';
    const first = activePlans[0];
    const initialPlanName = first?.name || 'Plano Mensal';
    const initialAmount = first
      ? Number(first.amount).toFixed(2).replace('.', ',')
      : '150,00';
    const initialFreq = first ? formatFrequencyLabel(first.days_per_week) : '';

    setContractStudentId(targetStudentId);
    setContractTitle('Contrato de Prestação de Serviços');
    setContractDueDay('10');
    setContractPlanId(first?.id || '');
    setContractPlan(initialPlanName);
    setContractAmount(initialAmount);
    setContractFrequency(initialFreq);
    updateTemplate(
      targetStudentId,
      initialPlanName,
      initialAmount,
      '10',
      initialFreq
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, preselectedStudentId]);

  function handleSelectPlan(planId: string) {
    setContractPlanId(planId);
    const plan = activePlans.find((p) => p.id === planId);
    if (!plan) return;
    const formattedAmount = Number(plan.amount).toFixed(2).replace('.', ',');
    const freq = formatFrequencyLabel(plan.days_per_week);
    setContractPlan(plan.name);
    setContractAmount(formattedAmount);
    setContractFrequency(freq);
    updateTemplate(
      contractStudentId,
      plan.name,
      formattedAmount,
      contractDueDay,
      freq
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!contractStudentId || !contractTitle.trim() || !contractContent.trim()) {
      toast.error('Selecione o aluno e preencha título e texto do contrato.');
      return;
    }

    setCreating(true);
    const { data, error } = await supabase
      .from('student_contracts')
      .insert({
        student_id: contractStudentId,
        gym_id: scope.gymId,
        trainer_id: scope.type === 'trainer' ? scope.trainerId : null,
        billing_plan_id: contractPlanId || null,
        title: contractTitle.trim(),
        content: contractContent.trim(),
        status: 'pending_signature',
      })
      .select('*')
      .single();

    setCreating(false);

    if (error || !data) {
      toast.error('Erro ao gerar contrato: ' + (error?.message || ''));
      return;
    }

    const studentObj = students.find((s) => s.id === contractStudentId) || null;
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
    toast.success('Contrato gerado! Envie o link para o aluno assinar.');
    onClose();
  }

  return (
    <CrudFormModal
      isOpen={isOpen}
      title="Gerar Contrato para Aluno"
      subtitle="Personalize os termos e gere o link de assinatura eletrônica"
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <select
            required
            disabled={isStudentLocked}
            value={contractStudentId}
            onChange={(e) => {
              setContractStudentId(e.target.value);
              updateTemplate(
                e.target.value,
                contractPlan,
                contractAmount,
                contractDueDay,
                contractFrequency
              );
            }}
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
            value={contractPlanId}
            onChange={(e) => handleSelectPlan(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
          >
            <option value="">Plano personalizado</option>
            {activePlans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatBRL(p.amount)}
              </option>
            ))}
          </select>
        </div>

        <input
          type="text"
          required
          value={contractTitle}
          onChange={(e) => setContractTitle(e.target.value)}
          placeholder="Título do contrato"
          className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
        />

        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            value={contractPlan}
            onChange={(e) => {
              setContractPlan(e.target.value);
              updateTemplate(
                contractStudentId,
                e.target.value,
                contractAmount,
                contractDueDay,
                contractFrequency
              );
            }}
            placeholder="Plano"
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
          />
          <input
            type="text"
            value={contractAmount}
            onChange={(e) => {
              setContractAmount(e.target.value);
              updateTemplate(
                contractStudentId,
                contractPlan,
                e.target.value,
                contractDueDay,
                contractFrequency
              );
            }}
            placeholder="Valor (ex: 150,00)"
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
          />
          <input
            type="number"
            min={1}
            max={31}
            value={contractDueDay}
            onChange={(e) => {
              setContractDueDay(e.target.value);
              updateTemplate(
                contractStudentId,
                contractPlan,
                contractAmount,
                e.target.value,
                contractFrequency
              );
            }}
            placeholder="Dia venc."
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
          />
        </div>

        <textarea
          rows={8}
          required
          value={contractContent}
          onChange={(e) => setContractContent(e.target.value)}
          className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs leading-relaxed outline-none focus:border-accent resize-y"
        />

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
              <FileSignature className="w-4 h-4" />
            )}
            Salvar e Gerar Link de Assinatura
          </button>
        </div>
      </form>
    </CrudFormModal>
  );
}