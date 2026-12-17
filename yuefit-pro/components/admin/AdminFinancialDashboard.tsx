'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  FileSignature,
  Layers,
  Loader2,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Trash2,
  UserX,
  Wallet,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import Header from '@/components/Header'
import type { BillingPlanRow } from './types'
import NewInvoiceModal from './financial/NewInvoiceModal'
import NewContractModal from './financial/NewContractModal'
import BulkInvoicesModal from './financial/BulkInvoicesModal'

export type GymStudentOption = {
  id: string
  name: string
  email: string
  phone: string | null
  is_student?: boolean
  is_admin?: boolean
  is_personal?: boolean
  is_super_admin?: boolean
  status?: boolean
}

export type AdminInvoiceRow = {
  id: string
  student_id: string
  title: string
  amount: number
  due_date: string
  status: 'pending' | 'paid' | 'canceled'
  payment_method: 'pix' | 'credit_card' | 'debit_card' | 'cash' | 'other' | null
  paid_at: string | null
  created_at: string
  student?: {
    id: string
    name: string
    email: string
    phone: string | null
  } | null
}

export type AdminContractRow = {
  id: string
  student_id: string
  title: string
  content: string
  status: 'pending_signature' | 'signed' | 'canceled'
  signature_data_url: string | null
  signed_at: string | null
  content_hash: string | null
  created_at: string
  student?: {
    id: string
    name: string
    email: string
    phone: string | null
  } | null
}

const PAYMENT_LABELS: Record<string, string> = {
  pix: 'Pix',
  credit_card: 'Cartão de Crédito',
  debit_card: 'Cartão de Débito',
  cash: 'Dinheiro',
  other: 'Outro',
}

function formatBRL(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

function formatDateBR(dateStr: string) {
  const [y, m, d] = dateStr.split('-')
  return `${d}/${m}/${y}`
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export default function AdminFinancialDashboard({
  gymId,
  gymSlug,
  gymName,
  students,
  plans = [],
  initialInvoices,
  initialContracts,
}: {
  gymId: string
  gymSlug: string
  gymName: string
  students: GymStudentOption[]
  plans?: BillingPlanRow[]
  initialInvoices: AdminInvoiceRow[]
  initialContracts: AdminContractRow[]
}) {
  const supabase = createClient()
  const toast = useToast()

  // Garante somente alunos puros e ativos (exclui super_admin, admin, personal e inativos)
  const onlyStudents = useMemo(
    () =>
      students.filter((s) => {
        if (s.is_super_admin) return false
        if (s.is_admin) return false
        if (s.is_personal) return false
        if (s.status === false) return false
        if (typeof s.is_student === 'boolean') return s.is_student
        return true
      }),
    [students]
  )

  const onlyStudentIds = useMemo(
    () => new Set(onlyStudents.map((s) => s.id)),
    [onlyStudents]
  )

  // Garante apenas planos da academia nos selects do financeiro
  const academyPlans = useMemo(
    () =>
      plans.filter(
        (p) => !(p as BillingPlanRow & { trainer_id?: string | null }).trainer_id
      ),
    [plans]
  )

  const [activeTab, setActiveTab] = useState<'invoices' | 'contracts'>('invoices')
  const [invoices, setInvoices] = useState<AdminInvoiceRow[]>(initialInvoices)
  const [contracts, setContracts] = useState<AdminContractRow[]>(initialContracts)

  const [search, setSearch] = useState('')
  const [invoiceFilter, setInvoiceFilter] = useState<
    'all' | 'pending' | 'overdue' | 'paid' | 'without_invoice'
  >('all')
  const [contractFilter, setContractFilter] = useState<
    'all' | 'pending_signature' | 'signed' | 'without_contract'
  >('all')

  // Modais
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false)
  const [invoiceStudentId, setInvoiceStudentId] = useState<string | null>(null)

  const [isContractModalOpen, setIsContractModalOpen] = useState(false)
  const [contractStudentId, setContractStudentId] = useState<string | null>(null)

  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false)

  // Baixa / exclusão
  const [payingId, setPayingId] = useState<string | null>(null)
  const [selectedMethod, setSelectedMethod] = useState<
    'pix' | 'credit_card' | 'debit_card' | 'cash'
  >('pix')
  const [busyId, setBusyId] = useState<string | null>(null)

  const todayISO = new Date().toISOString().split('T')[0]
  const isOverdue = (inv: AdminInvoiceRow) =>
    inv.status === 'pending' && inv.due_date < todayISO

  // Somente mensalidades/contratos de alunos puros e ativos
  const studentInvoices = useMemo(
    () => invoices.filter((i) => onlyStudentIds.has(i.student_id)),
    [invoices, onlyStudentIds]
  )

  const studentContracts = useMemo(
    () => contracts.filter((c) => onlyStudentIds.has(c.student_id)),
    [contracts, onlyStudentIds]
  )

  // Alunos ativos SEM mensalidade cadastrada (ignora canceladas)
  const studentsWithoutInvoice = useMemo(() => {
    const withInvoiceIds = new Set(
      studentInvoices
        .filter((i) => i.status !== 'canceled')
        .map((i) => i.student_id)
    )
    const q = search.trim().toLowerCase()
    return onlyStudents.filter((s) => {
      if (withInvoiceIds.has(s.id)) return false
      if (!q) return true
      return (
        s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
      )
    })
  }, [onlyStudents, studentInvoices, search])

  // Alunos ativos SEM contrato cadastrado (ignora cancelados)
  const studentsWithoutContract = useMemo(() => {
    const withContractIds = new Set(
      studentContracts
        .filter((c) => c.status !== 'canceled')
        .map((c) => c.student_id)
    )
    const q = search.trim().toLowerCase()
    return onlyStudents.filter((s) => {
      if (withContractIds.has(s.id)) return false
      if (!q) return true
      return (
        s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
      )
    })
  }, [onlyStudents, studentContracts, search])

  const kpis = useMemo(() => {
    const paid = studentInvoices
      .filter((i) => i.status === 'paid')
      .reduce((acc, i) => acc + Number(i.amount), 0)
    const pending = studentInvoices
      .filter((i) => i.status === 'pending' && !isOverdue(i))
      .reduce((acc, i) => acc + Number(i.amount), 0)
    const overdue = studentInvoices
      .filter((i) => isOverdue(i))
      .reduce((acc, i) => acc + Number(i.amount), 0)

    const awaitingSignature = studentContracts.filter(
      (c) => c.status === 'pending_signature'
    ).length

    const withActiveContractIds = new Set(
      studentContracts
        .filter((c) => c.status !== 'canceled')
        .map((c) => c.student_id)
    )
    const withoutContractCount = onlyStudents.filter(
      (s) => !withActiveContractIds.has(s.id)
    ).length

    const pendingContracts = awaitingSignature + withoutContractCount

    return { paid, pending, overdue, pendingContracts }
  }, [onlyStudents, studentInvoices, studentContracts, todayISO])

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase()
    return studentInvoices.filter((inv) => {
      if (invoiceFilter === 'paid' && inv.status !== 'paid') return false
      if (invoiceFilter === 'overdue' && !isOverdue(inv)) return false
      if (
        invoiceFilter === 'pending' &&
        (inv.status !== 'pending' || isOverdue(inv))
      ) {
        return false
      }
      if (q) {
        const name = inv.student?.name?.toLowerCase() || ''
        const t = inv.title.toLowerCase()
        if (!name.includes(q) && !t.includes(q)) return false
      }
      return true
    })
  }, [studentInvoices, invoiceFilter, search, todayISO])

  const filteredContracts = useMemo(() => {
    const q = search.trim().toLowerCase()
    return studentContracts.filter((c) => {
      if (
        contractFilter !== 'all' &&
        contractFilter !== 'without_contract' &&
        c.status !== contractFilter
      ) {
        return false
      }
      if (q) {
        const name = c.student?.name?.toLowerCase() || ''
        const t = c.title.toLowerCase()
        if (!name.includes(q) && !t.includes(q)) return false
      }
      return true
    })
  }, [studentContracts, contractFilter, search])

  function openNewInvoiceModal(studentId: string | null = null) {
    setInvoiceStudentId(studentId)
    setIsInvoiceModalOpen(true)
  }

  function openNewContractModal(studentId: string | null = null) {
    setContractStudentId(studentId)
    setIsContractModalOpen(true)
  }

  async function handleMarkPaid(invoiceId: string) {
    setBusyId(invoiceId)
    const paidAt = new Date().toISOString()

    const { error } = await supabase
      .from('invoices')
      .update({
        status: 'paid',
        payment_method: selectedMethod,
        paid_at: paidAt,
      })
      .eq('id', invoiceId)

    setBusyId(null)
    setPayingId(null)

    if (error) {
      toast.error('Erro ao confirmar pagamento.')
      return
    }

    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId
          ? {
              ...inv,
              status: 'paid',
              payment_method: selectedMethod,
              paid_at: paidAt,
            }
          : inv
      )
    )
    toast.success('Pagamento confirmado!')
  }

  async function handleDeleteInvoice(invoiceId: string) {
    setBusyId(invoiceId)
    const { error } = await supabase
      .from('invoices')
      .delete()
      .eq('id', invoiceId)
    setBusyId(null)

    if (error) {
      toast.error('Erro ao excluir cobrança.')
      return
    }

    setInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId))
    toast.success('Cobrança removida.')
  }

  async function handleDeleteContract(contractId: string) {
    setBusyId(contractId)
    const { error } = await supabase
      .from('student_contracts')
      .delete()
      .eq('id', contractId)
    setBusyId(null)

    if (error) {
      toast.error('Erro ao excluir contrato.')
      return
    }

    setContracts((prev) => prev.filter((c) => c.id !== contractId))
    toast.success('Contrato removido.')
  }

  function buildWhatsAppChargeUrl(inv: AdminInvoiceRow) {
    const phoneRaw = inv.student?.phone
    if (!phoneRaw) return null
    const digits = phoneRaw.replace(/\D/g, '')
    const phone = digits.startsWith('55') ? digits : `55${digits}`
    const firstName = (inv.student?.name || 'Aluno').split(' ')[0]
    const msg = `Olá, ${firstName}! Aqui é da *${gymName}*. Passando para lembrar da cobrança *${inv.title}* no valor de *${formatBRL(Number(inv.amount))}* com vencimento em *${formatDateBR(inv.due_date)}*.`
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
  }

  function getSignUrl(contractId: string) {
    if (typeof window === 'undefined')
      return `/${gymSlug}/student/contracts/${contractId}`
    return `${window.location.origin}/${gymSlug}/student/contracts/${contractId}`
  }

  function buildWhatsAppContractUrl(contract: AdminContractRow) {
    const phoneRaw = contract.student?.phone
    if (!phoneRaw) return null
    const digits = phoneRaw.replace(/\D/g, '')
    const phone = digits.startsWith('55') ? digits : `55${digits}`
    const firstName = (contract.student?.name || 'Aluno').split(' ')[0]
    const url = getSignUrl(contract.id)
    const msg = `Olá, ${firstName}! Aqui é da *${gymName}*. Segue o link para você ler e assinar o seu *${contract.title}*:\n${url}`
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
  }

  async function handleCopyContractLink(contractId: string) {
    await navigator.clipboard.writeText(getSignUrl(contractId))
    toast.success('Link de assinatura copiado!')
  }

  function handlePrintContract(contract: AdminContractRow) {
    const win = window.open('', '_blank', 'width=800,height=900')
    if (!win) return
    const safeTitle = escapeHtml(contract.title)
    const safeName = escapeHtml(contract.student?.name || 'Aluno')
    const safeContent = escapeHtml(contract.content)
    const safeHash = contract.content_hash
      ? escapeHtml(contract.content_hash)
      : ''
    const validSig =
      contract.signature_data_url &&
      contract.signature_data_url.startsWith('data:image/png;base64,')
        ? contract.signature_data_url
        : null

    win.document.write(`
      <html>
        <head>
          <title>${safeTitle} - ${safeName}</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 40px; color: #111; line-height: 1.6; }
            h1 { font-size: 20px; margin-bottom: 16px; }
            pre { white-space: pre-wrap; font-family: inherit; font-size: 14px; }
            .sig { margin-top: 32px; padding-top: 16px; border-top: 1px solid #ccc; }
            .sig img { max-height: 90px; display: block; margin-bottom: 8px; }
            .meta { font-size: 11px; color: #555; }
          </style>
        </head>
        <body>
          <h1>${safeTitle}</h1>
          <pre>${safeContent}</pre>
          ${
            contract.status === 'signed' && validSig
              ? `<div class="sig">
                  <img src="${validSig}" alt="Assinatura" />
                  <p class="meta">Assinado eletronicamente por ${safeName} em ${escapeHtml(new Date(contract.signed_at!).toLocaleString('pt-BR'))}</p>
                  ${safeHash ? `<p class="meta">Hash SHA-256: ${safeHash}</p>` : ''}
                </div>`
              : `<div class="sig"><p class="meta">Status: Aguardando assinatura do aluno.</p></div>`
          }
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `)
    win.document.close()
  }

  const showInvoicesList = invoiceFilter !== 'without_invoice'
  const showWithoutInvoiceList =
    invoiceFilter === 'without_invoice' || invoiceFilter === 'all'

  const showContractsList = contractFilter !== 'without_contract'
  const showWithoutContractList =
    contractFilter === 'without_contract' || contractFilter === 'all'

  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background text-text-primary">
      <Header />

      <main className="max-w-4xl mx-auto px-5 pt-6 space-y-6">
        {/* Topo */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/${gymSlug}/admin`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-text-secondary hover:text-text-primary transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao Painel Admin
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openNewContractModal(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface border border-border text-text-primary hover:border-accent/50 text-xs font-bold transition cursor-pointer"
            >
              <FileSignature className="w-3.5 h-3.5 text-accent" />
              Gerar Contrato
            </button>

            <button
              type="button"
              onClick={() => setIsBulkModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface border border-border text-text-primary hover:border-accent/50 text-xs font-bold transition cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-accent" />
              Lançar em Lote
            </button>

            <button
              type="button"
              onClick={() => openNewInvoiceModal(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent text-[#030407] text-xs font-black shadow-neon hover:brightness-110 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Nova Cobrança
            </button>
          </div>
        </div>

        <div>
          <h1 className="font-display-dramatic text-4xl text-text-primary">
            Financeiro da Academia
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Controle todas as mensalidades e contratos dos alunos de {gymName}.
          </p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-surface border border-border p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Recebido
            </span>
            <p className="text-xl font-heading font-extrabold mt-1">
              {formatBRL(kpis.paid)}
            </p>
          </div>

          <div className="rounded-2xl bg-surface border border-border p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              A Vencer
            </span>
            <p className="text-xl font-heading font-extrabold mt-1">
              {formatBRL(kpis.pending)}
            </p>
          </div>

          <div className="rounded-2xl bg-surface border border-border p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-red-400 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              Atrasado
            </span>
            <p className="text-xl font-heading font-extrabold mt-1">
              {formatBRL(kpis.overdue)}
            </p>
          </div>

          <div className="rounded-2xl bg-surface border border-border p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-accent flex items-center gap-1">
              <FileSignature className="w-3.5 h-3.5" />
              Contratos Pend.
            </span>
            <p className="text-xl font-heading font-extrabold mt-1">
              {kpis.pendingContracts}
            </p>
          </div>
        </div>

        {/* Abas + Busca */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-surface border border-border sm:w-80">
            <button
              type="button"
              onClick={() => setActiveTab('invoices')}
              className={`py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                activeTab === 'invoices'
                  ? 'bg-accent text-[#030407] shadow-neon'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              Mensalidades ({studentInvoices.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('contracts')}
              className={`py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                activeTab === 'contracts'
                  ? 'bg-accent text-[#030407] shadow-neon'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <FileSignature className="w-3.5 h-3.5" />
              Contratos ({studentContracts.length})
            </button>
          </div>

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por aluno ou título..."
              className="w-full rounded-full border border-border bg-surface pl-9 pr-4 py-2 text-xs outline-none focus:border-accent"
            />
          </div>
        </div>

        {/* ABA MENSALIDADES */}
        {activeTab === 'invoices' && (
          <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'Todas' },
                  { id: 'pending', label: 'A Vencer' },
                  { id: 'overdue', label: 'Atrasadas' },
                  { id: 'paid', label: 'Pagas' },
                  {
                    id: 'without_invoice',
                    label: `Sem Mensalidade (${studentsWithoutInvoice.length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setInvoiceFilter(f.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                    invoiceFilter === f.id
                      ? 'bg-accent/20 text-accent border border-accent/40'
                      : 'bg-background border border-border text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {(!showInvoicesList || filteredInvoices.length === 0) &&
            (!showWithoutInvoiceList || studentsWithoutInvoice.length === 0) ? (
              <p className="text-xs text-text-secondary text-center py-8">
                {invoiceFilter === 'without_invoice'
                  ? 'Todos os alunos ativos já possuem mensalidade cadastrada!'
                  : 'Nenhuma cobrança encontrada com esses filtros.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {showInvoicesList &&
                  filteredInvoices.map((inv) => {
                    const overdue = isOverdue(inv)
                    const waUrl = buildWhatsAppChargeUrl(inv)

                    return (
                      <div
                        key={inv.id}
                        className="p-4 rounded-2xl border border-border bg-background/60 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Link
                                href={`/${gymSlug}/trainer/students/${inv.student_id}`}
                                className="text-sm font-bold text-text-primary hover:text-accent transition truncate"
                              >
                                {inv.student?.name || 'Aluno'}
                              </Link>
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
                              {inv.title} • Venc: {formatDateBR(inv.due_date)}
                              {inv.status === 'paid' && inv.payment_method
                                ? ` • ${PAYMENT_LABELS[inv.payment_method] || inv.payment_method}`
                                : ''}
                            </p>
                          </div>

                          <p className="text-sm font-heading font-extrabold text-text-primary shrink-0">
                            {formatBRL(Number(inv.amount))}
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
                            disabled={busyId === inv.id}
                            onClick={() => handleDeleteInvoice(inv.id)}
                            className="p-1.5 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                            title="Excluir cobrança"
                          >
                            {busyId === inv.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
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
                              <option value="credit_card">
                                Cartão de Crédito
                              </option>
                              <option value="debit_card">
                                Cartão de Débito
                              </option>
                              <option value="cash">Dinheiro</option>
                            </select>

                            <button
                              type="button"
                              disabled={busyId === inv.id}
                              onClick={() => handleMarkPaid(inv.id)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-500 text-[#030407] font-bold text-xs cursor-pointer disabled:opacity-50"
                            >
                              {busyId === inv.id ? 'Salvando...' : 'Salvar Baixa'}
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
                    )
                  })}

                {showWithoutInvoiceList &&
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
                        onClick={() => openNewInvoiceModal(st.id)}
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
        )}

        {/* ABA CONTRATOS */}
        {activeTab === 'contracts' && (
          <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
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
                  onClick={() => setContractFilter(f.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                    contractFilter === f.id
                      ? 'bg-accent/20 text-accent border border-accent/40'
                      : 'bg-background border border-border text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {(!showContractsList || filteredContracts.length === 0) &&
            (!showWithoutContractList || studentsWithoutContract.length === 0) ? (
              <p className="text-xs text-text-secondary text-center py-8">
                {contractFilter === 'without_contract'
                  ? 'Todos os alunos ativos já possuem contrato gerado!'
                  : 'Nenhum contrato encontrado. Clique em "Gerar Contrato" acima para criar o primeiro.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {showContractsList &&
                  filteredContracts.map((c) => {
                    const waUrl = buildWhatsAppContractUrl(c)
                    return (
                      <div
                        key={c.id}
                        className="p-4 rounded-2xl border border-border bg-background/60 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Link
                                href={`/${gymSlug}/trainer/students/${c.student_id}`}
                                className="text-sm font-bold text-text-primary hover:text-accent transition truncate"
                              >
                                {c.student?.name || 'Aluno'}
                              </Link>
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
                              {c.title} •{' '}
                              {c.status === 'signed' && c.signed_at
                                ? `Assinado em ${new Date(c.signed_at).toLocaleDateString('pt-BR')}`
                                : `Emitido em ${new Date(c.created_at).toLocaleDateString('pt-BR')}`}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={busyId === c.id}
                            onClick={() => handleDeleteContract(c.id)}
                            className="p-1.5 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer shrink-0"
                            title="Excluir contrato"
                          >
                            {busyId === c.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/50">
                          <button
                            type="button"
                            onClick={() => handlePrintContract(c)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface border border-border text-[11px] font-bold text-text-secondary hover:text-text-primary transition cursor-pointer"
                          >
                            <Printer className="w-3 h-3" />
                            PDF / Imprimir
                          </button>

                          {c.status === 'pending_signature' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleCopyContractLink(c.id)}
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
                    )
                  })}

                {showWithoutContractList &&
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
                        onClick={() => openNewContractModal(st.id)}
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
        )}
      </main>

      {/* Modal: Nova Cobrança */}
      <NewInvoiceModal
        isOpen={isInvoiceModalOpen}
        onClose={() => {
          setIsInvoiceModalOpen(false)
          setInvoiceStudentId(null)
        }}
        gymId={gymId}
        students={onlyStudents}
        plans={academyPlans}
        contracts={studentContracts}
        preselectedStudentId={invoiceStudentId}
        onCreated={(created) => {
          setInvoices((prev) => [created, ...prev])
          setActiveTab('invoices')
        }}
      />

      {/* Modal: Novo Contrato */}
      <NewContractModal
        isOpen={isContractModalOpen}
        onClose={() => {
          setIsContractModalOpen(false)
          setContractStudentId(null)
        }}
        gymId={gymId}
        gymName={gymName}
        students={onlyStudents}
        plans={academyPlans}
        preselectedStudentId={contractStudentId}
        onCreated={(created) => {
          setContracts((prev) => [created, ...prev])
          setActiveTab('contracts')
        }}
      />

      {/* Modal: Lançar Mensalidades em Lote */}
      <BulkInvoicesModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        gymId={gymId}
        students={onlyStudents}
        contracts={studentContracts}
        existingInvoices={studentInvoices}
        onCreatedBatch={(createdList) => {
          setInvoices((prev) => [...createdList, ...prev])
          setActiveTab('invoices')
        }}
      />
    </div>
  )
}