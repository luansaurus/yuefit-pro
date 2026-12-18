'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Layers,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  UserX,
  Wallet,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/contexts/ToastContext';
import { formatBRL } from '@/lib/format/brl';
import { formatDateBR } from '@/lib/format/date';
import { whatsappUrl } from '@/lib/format/phone';
import type { BillingPlanEntity, ScopedStudentOption } from '@/lib/data/billing';
import type { ContractWithStudent } from '@/lib/data/contracts';
import type { FinanceScope } from '@/lib/data/financeScope';
import type { InvoiceWithStudent } from '@/lib/data/invoices';
import ConfirmDeleteModal from '@/components/ui/ConfirmDeleteModal';
import BulkInvoicesModal from '@/components/admin/financial/BulkInvoicesModal';
import NewInvoiceModal from '@/components/admin/financial/NewInvoiceModal';

const PAYMENT_LABELS: Record<string, string> = {
  pix: 'Pix',
  credit_card: 'Cartão de Crédito',
  debit_card: 'Cartão de Débito',
  cash: 'Dinheiro',
  other: 'Outro',
};

type InvoicesPanelProps = {
  scope: FinanceScope;
  gymSlug: string;
  providerName: string;
  students: ScopedStudentOption[];
  plans: BillingPlanEntity[];
  contracts: ContractWithStudent[];
  initialInvoices: InvoiceWithStudent[];
  lockedStudentId?: string | null;
};

export default function InvoicesPanel({
  scope,
  gymSlug,
  providerName,
  students,
  plans,
  contracts,
  initialInvoices,
  lockedStudentId = null,
}: InvoicesPanelProps) {
  const router = useRouter();
  const supabase = createClient();
  const toast = useToast();

  const [invoices, setInvoices] =
    useState<InvoiceWithStudent[]>(initialInvoices);
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'pending' | 'overdue' | 'paid' | 'without_invoice'
  >('all');

  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [preselectedStudentId, setPreselectedStudentId] = useState<
    string | null
  >(lockedStudentId);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  const [payingId, setPayingId] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<
    'pix' | 'credit_card' | 'debit_card' | 'cash'
  >('pix');

  const [deletingTarget, setDeletingTarget] =
    useState<InvoiceWithStudent | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const todayISO = new Date().toISOString().split('T')[0];

  const isOverdue = useCallback(
    (inv: InvoiceWithStudent) =>
      inv.status === 'pending' && inv.due_date < todayISO,
    [todayISO]
  );

  const studentsWithoutInvoice = useMemo(() => {
    if (lockedStudentId) return [];
    const withInvoice = new Set(
      invoices
        .filter((i) => i.status !== 'canceled')
        .map((i) => i.student_id)
    );
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (withInvoice.has(s.id)) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
      );
    });
  }, [students, invoices, search, lockedStudentId]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (monthFilter && !inv.due_date.startsWith(monthFilter)) return false;
      if (statusFilter === 'paid' && inv.status !== 'paid') return false;
      if (statusFilter === 'overdue' && !isOverdue(inv)) return false;
      if (
        statusFilter === 'pending' &&
        (inv.status !== 'pending' || isOverdue(inv))
      ) {
        return false;
      }
      if (q) {
        const name = inv.student?.name?.toLowerCase() || '';
        const t = inv.title.toLowerCase();
        if (!name.includes(q) && !t.includes(q)) return false;
      }
      return true;
    });
  }, [invoices, statusFilter, monthFilter, search, isOverdue]);

  async function handleMarkPaid(invoiceId: string) {
    const previousInvoice = invoices.find((inv) => inv.id === invoiceId);
    if (!previousInvoice) return;

    const paidAt = new Date().toISOString();
    const method = selectedMethod;

    // Atualização otimista: reflete na UI imediatamente
    setPayingId(null);
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId
          ? {
              ...inv,
              status: 'paid',
              payment_method: method,
              paid_at: paidAt,
            }
          : inv
      )
    );

    const { error } = await supabase
      .from('invoices')
      .update({
        status: 'paid',
        payment_method: method,
        paid_at: paidAt,
      })
      .eq('id', invoiceId);

    if (error) {
      // Rollback caso o banco recuse
      setInvoices((prev) =>
        prev.map((inv) => (inv.id === invoiceId ? previousInvoice : inv))
      );
      toast.error('Erro ao confirmar pagamento.');
      return;
    }

    toast.success('Pagamento confirmado!');
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deletingTarget) return;
    setIsDeleting(true);
    const { error } = await supabase
      .from('invoices')
      .delete()
      .eq('id', deletingTarget.id);
    setIsDeleting(false);

    if (error) {
      toast.error('Erro ao excluir cobrança.');
      return;
    }

    setInvoices((prev) => prev.filter((inv) => inv.id !== deletingTarget.id));
    setDeletingTarget(null);
    toast.success('Cobrança removida.');
    router.refresh();
  }

  const showInvoicesList = statusFilter !== 'without_invoice';
  const showWithoutList =
    !lockedStudentId &&
    (statusFilter === 'without_invoice' || statusFilter === 'all');

  return (
    <>
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!lockedStudentId ? (
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar por aluno ou título..."
                  className="w-full rounded-full border border-border bg-background pl-9 pr-4 py-2 text-xs outline-none focus:border-accent"
                />
              </div>

              <input
                type="month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                aria-label="Filtrar por mês"
                className="rounded-full border border-border bg-background px-3 py-2 text-xs text-text-primary outline-none focus:border-accent"
              />
            </div>
          ) : (
            <div>
              <h2 className="text-base font-heading font-bold text-text-primary flex items-center gap-2">
                <Wallet className="w-4 h-4 text-accent" />
                Mensalidades
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Histórico de cobranças e baixas do aluno
              </p>
            </div>
          )}

          <div className="flex items-center gap-2">
            {!lockedStudentId && (
              <button
                type="button"
                onClick={() => setIsBulkModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-background border border-border text-text-primary hover:border-accent/50 text-xs font-bold transition cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-accent" />
                Em Lote
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setPreselectedStudentId(lockedStudentId);
                setIsNewModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent text-[#030407] text-xs font-black shadow-neon hover:brightness-110 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Nova Cobrança
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'Todas' },
              { id: 'pending', label: 'A Vencer' },
              { id: 'overdue', label: 'Atrasadas' },
              { id: 'paid', label: 'Pagas' },
              ...(!lockedStudentId
                ? [
                    {
                      id: 'without_invoice' as const,
                      label: `Sem Mensalidade (${studentsWithoutInvoice.length})`,
                    },
                  ]
                : []),
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                statusFilter === f.id
                  ? 'bg-accent/20 text-accent border border-accent/40'
                  : 'bg-background border border-border text-text-secondary hover:text-text-primary'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {(!showInvoicesList || filteredInvoices.length === 0) &&
        (!showWithoutList || studentsWithoutInvoice.length === 0) ? (
          <p className="text-xs text-text-secondary text-center py-8">
            Nenhuma cobrança encontrada com esses filtros.
          </p>
        ) : (
          <div className="space-y-2.5">
            {showInvoicesList &&
              filteredInvoices.map((inv) => {
                const overdue = isOverdue(inv);
                const firstName = (inv.student?.name || 'Aluno').split(' ')[0];
                const waUrl = whatsappUrl(
                  inv.student?.phone,
                  `Olá, ${firstName}! Aqui é da *${providerName}*. Passando para lembrar da cobrança *${inv.title}* no valor de *${formatBRL(inv.amount)}* com vencimento em *${formatDateBR(inv.due_date)}*.`
                );

                return (
                  <div
                    key={inv.id}
                    className="p-4 rounded-2xl border border-border bg-background/60 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {!lockedStudentId ? (
                            <Link
                              href={`/${gymSlug}/trainer/students/${inv.student_id}`}
                              className="text-sm font-bold text-text-primary hover:text-accent transition truncate"
                            >
                              {inv.student?.name || 'Aluno'}
                            </Link>
                          ) : (
                            <p className="text-sm font-bold text-text-primary truncate">
                              {inv.title}
                            </p>
                          )}

                          {inv.status === 'paid' ? (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                              Pago
                            </span>
                          ) : overdue ? (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-500/15 text-red-400">
                              Atrasado
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                              Pendente
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-text-secondary mt-0.5">
                          {!lockedStudentId ? `${inv.title} • ` : ''}
                          Venc: {formatDateBR(inv.due_date)}
                          {inv.status === 'paid' && inv.payment_method
                            ? ` • ${PAYMENT_LABELS[inv.payment_method] || inv.payment_method}`
                            : ''}
                        </p>
                      </div>

                      <p className="text-sm font-heading font-extrabold text-text-primary shrink-0">
                        {formatBRL(inv.amount)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {inv.status === 'pending' && payingId !== inv.id && (
                          <button
                            type="button"
                            onClick={() => setPayingId(inv.id)}
                            className="px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold hover:bg-emerald-500/25 transition cursor-pointer"
                          >
                            Confirmar Pagamento
                          </button>
                        )}

                        {inv.status === 'pending' && waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface border border-border text-text-secondary hover:text-emerald-400 hover:border-emerald-500/30 text-[11px] font-bold transition"
                          >
                            <MessageCircle className="w-3 h-3" />
                            Cobrar no WhatsApp
                          </a>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setDeletingTarget(inv)}
                        className="p-1.5 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                        title="Excluir cobrança"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {payingId === inv.id && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
                        <select
                          value={selectedMethod}
                          onChange={(e) =>
                            setSelectedMethod(
                              e.target.value as
                                | 'pix'
                                | 'credit_card'
                                | 'debit_card'
                                | 'cash'
                            )
                          }
                          className="rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                        >
                          <option value="pix">Pix</option>
                          <option value="credit_card">Cartão de Crédito</option>
                          <option value="debit_card">Cartão de Débito</option>
                          <option value="cash">Dinheiro</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleMarkPaid(inv.id)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500 text-[#030407] font-bold text-xs cursor-pointer"
                        >
                          Salvar Baixa
                        </button>

                        <button
                          type="button"
                          onClick={() => setPayingId(null)}
                          className="px-2.5 py-1.5 rounded-xl text-xs text-text-secondary hover:text-text-primary cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

            {showWithoutList &&
              studentsWithoutInvoice.map((st) => (
                <div
                  key={`no-inv-${st.id}`}
                  className="p-4 rounded-2xl border border-dashed border-border bg-background/40 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-text-primary truncate">
                        {st.name}
                      </p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                        <UserX className="w-3 h-3" />
                        Sem Mensalidade
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary truncate mt-0.5">
                      {st.email}
                      {st.phone ? ` • ${st.phone}` : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPreselectedStudentId(st.id);
                      setIsNewModalOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-full bg-accent text-[#030407] text-xs font-black hover:brightness-110 transition flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Lançar
                  </button>
                </div>
              ))}
          </div>
        )}
      </section>

      <NewInvoiceModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        scope={scope}
        students={students}
        plans={plans}
        contracts={contracts}
        preselectedStudentId={preselectedStudentId}
        onCreated={(created) => {
          setInvoices((prev) => [created, ...prev]);
          router.refresh();
        }}
      />

      {!lockedStudentId && (
        <BulkInvoicesModal
          isOpen={isBulkModalOpen}
          onClose={() => setIsBulkModalOpen(false)}
          scope={scope}
          students={students}
          contracts={contracts}
          existingInvoices={invoices}
          onCreatedBatch={(batch) => {
            setInvoices((prev) => [...batch, ...prev]);
            router.refresh();
          }}
        />
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(deletingTarget)}
        title="Excluir cobrança"
        itemName={deletingTarget?.title}
        isDeleting={isDeleting}
        onClose={() => setDeletingTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}