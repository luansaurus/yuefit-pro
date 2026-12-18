'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Copy,
  FileSignature,
  MessageCircle,
  Printer,
  Search,
  Trash2,
  UserX,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/contexts/ToastContext';
import { formatDateBR } from '@/lib/format/date';
import { whatsappUrl } from '@/lib/format/phone';
import type { BillingPlanEntity, ScopedStudentOption } from '@/lib/data/billing';
import type { ContractWithStudent } from '@/lib/data/contracts';
import type { FinanceScope } from '@/lib/data/financeScope';
import ConfirmDeleteModal from '@/components/ui/ConfirmDeleteModal';
import NewContractModal from '@/components/admin/financial/NewContractModal';
import { printContract } from './contracts/printContract';

type ContractsPanelProps = {
  scope: FinanceScope;
  gymSlug: string;
  providerName: string;
  students: ScopedStudentOption[];
  plans: BillingPlanEntity[];
  initialContracts: ContractWithStudent[];
  lockedStudentId?: string | null;
};

export default function ContractsPanel({
  scope,
  gymSlug,
  providerName,
  students,
  plans,
  initialContracts,
  lockedStudentId = null,
}: ContractsPanelProps) {
  const supabase = createClient();
  const toast = useToast();

  const [contracts, setContracts] =
    useState<ContractWithStudent[]>(initialContracts);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<
    'all' | 'pending_signature' | 'signed' | 'without_contract'
  >('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [preselectedStudentId, setPreselectedStudentId] = useState<
    string | null
  >(lockedStudentId);
  const [deletingTarget, setDeletingTarget] =
    useState<ContractWithStudent | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const studentsWithoutContract = useMemo(() => {
    if (lockedStudentId) return [];
    const withContract = new Set(
      contracts
        .filter((c) => c.status !== 'canceled')
        .map((c) => c.student_id)
    );
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (withContract.has(s.id)) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
      );
    });
  }, [students, contracts, search, lockedStudentId]);

  const filteredContracts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contracts.filter((c) => {
      if (
        filter !== 'all' &&
        filter !== 'without_contract' &&
        c.status !== filter
      ) {
        return false;
      }
      if (q) {
        const name = c.student?.name?.toLowerCase() || '';
        const t = c.title.toLowerCase();
        if (!name.includes(q) && !t.includes(q)) return false;
      }
      return true;
    });
  }, [contracts, filter, search]);

  function getSignUrl(contractId: string) {
    if (typeof window === 'undefined') {
      return `/${gymSlug}/student/contracts/${contractId}`;
    }
    return `${window.location.origin}/${gymSlug}/student/contracts/${contractId}`;
  }

  async function handleCopyLink(contractId: string) {
    await navigator.clipboard.writeText(getSignUrl(contractId));
    toast.success('Link de assinatura copiado!');
  }

  async function handleConfirmDelete() {
    if (!deletingTarget) return;
    setIsDeleting(true);
    const { error } = await supabase
      .from('student_contracts')
      .delete()
      .eq('id', deletingTarget.id);
    setIsDeleting(false);

    if (error) {
      toast.error('Erro ao excluir contrato.');
      return;
    }

    setContracts((prev) => prev.filter((c) => c.id !== deletingTarget.id));
    setDeletingTarget(null);
    toast.success('Contrato removido.');
  }

  const showContractsList = filter !== 'without_contract';
  const showWithoutList =
    !lockedStudentId && (filter === 'without_contract' || filter === 'all');

  return (
    <>
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!lockedStudentId ? (
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por aluno ou título..."
                className="w-full rounded-full border border-border bg-background pl-9 pr-4 py-2 text-xs outline-none focus:border-accent"
              />
            </div>
          ) : (
            <div>
              <h2 className="text-base font-heading font-bold text-text-primary flex items-center gap-2">
                <FileSignature className="w-4 h-4 text-accent" />
                Contratos
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Gere e acompanhe a assinatura eletrônica do aluno
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setPreselectedStudentId(lockedStudentId);
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent text-[#030407] text-xs font-black shadow-neon hover:brightness-110 transition cursor-pointer"
          >
            <FileSignature className="w-3.5 h-3.5" />
            Gerar Contrato
          </button>
        </div>

        {!lockedStudentId && (
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'pending_signature', label: 'Aguardando Assinatura' },
                { id: 'signed', label: 'Assinados' },
                {
                  id: 'without_contract',
                  label: `Sem Contrato (${studentsWithoutContract.length})`,
                },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                  filter === f.id
                    ? 'bg-accent/20 text-accent border border-accent/40'
                    : 'bg-background border border-border text-text-secondary hover:text-text-primary'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {(!showContractsList || filteredContracts.length === 0) &&
        (!showWithoutList || studentsWithoutContract.length === 0) ? (
          <p className="text-xs text-text-secondary text-center py-8">
            Nenhum contrato encontrado.
          </p>
        ) : (
          <div className="space-y-2.5">
            {showContractsList &&
              filteredContracts.map((c) => {
                const firstName = (c.student?.name || 'Aluno').split(' ')[0];
                const waUrl = whatsappUrl(
                  c.student?.phone,
                  `Olá, ${firstName}! Aqui é da *${providerName}*. Segue o link para você ler e assinar o seu *${c.title}*:\n${getSignUrl(c.id)}`
                );

                return (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl border border-border bg-background/60 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {!lockedStudentId ? (
                            <Link
                              href={`/${gymSlug}/trainer/students/${c.student_id}`}
                              className="text-sm font-bold text-text-primary hover:text-accent transition truncate"
                            >
                              {c.student?.name || 'Aluno'}
                            </Link>
                          ) : (
                            <p className="text-sm font-bold text-text-primary truncate">
                              {c.title}
                            </p>
                          )}

                          {c.status === 'signed' ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                              <CheckCircle2 className="w-3 h-3" />
                              Assinado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                              <Clock className="w-3 h-3" />
                              Pendente
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-text-secondary mt-0.5">
                          {!lockedStudentId ? `${c.title} • ` : ''}
                          {c.status === 'signed' && c.signed_at
                            ? `Assinado em ${formatDateBR(c.signed_at)}`
                            : `Emitido em ${formatDateBR(c.created_at)}`}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDeletingTarget(c)}
                        className="p-1.5 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer shrink-0"
                        title="Excluir contrato"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/50">
                      <button
                        type="button"
                        onClick={() => printContract(gymSlug, c.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface border border-border text-[11px] font-bold text-text-secondary hover:text-text-primary transition cursor-pointer"
                      >
                        <Printer className="w-3 h-3" />
                        PDF / Imprimir
                      </button>

                      {c.status === 'pending_signature' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCopyLink(c.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-accent/15 border border-accent/30 text-accent text-[11px] font-bold hover:bg-accent/25 transition cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            Copiar Link
                          </button>

                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold hover:bg-emerald-500/25 transition"
                            >
                              <MessageCircle className="w-3 h-3" />
                              WhatsApp
                            </a>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}

            {showWithoutList &&
              studentsWithoutContract.map((st) => (
                <div
                  key={`no-contract-${st.id}`}
                  className="p-4 rounded-2xl border border-dashed border-border bg-background/40 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-text-primary truncate">
                        {st.name}
                      </p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                        <UserX className="w-3 h-3" />
                        Sem Contrato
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
                      setIsModalOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-full bg-accent text-[#030407] text-xs font-black hover:brightness-110 transition flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <FileSignature className="w-3.5 h-3.5" />
                    Gerar
                  </button>
                </div>
              ))}
          </div>
        )}
      </section>

      <NewContractModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        scope={scope}
        providerName={providerName}
        students={students}
        plans={plans}
        preselectedStudentId={preselectedStudentId}
        onCreated={(created) => setContracts((prev) => [created, ...prev])}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(deletingTarget)}
        title="Excluir contrato"
        itemName={deletingTarget?.title}
        isDeleting={isDeleting}
        onClose={() => setDeletingTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}