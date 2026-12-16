'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  FileSignature,
  Loader2,
  MessageCircle,
  Plus,
  Printer,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import Header from '@/components/Header'
import type { BillingPlanRow } from './types'
import { formatFrequencyLabel } from './GymPlansManager'

export type GymStudentOption = {
  id: string
  name: string
  email: string
  phone: string | null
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

function buildDefaultContractTemplate({
  studentName,
  studentEmail,
  gymName,
  planName,
  frequency,
  amount,
  dueDay,
}: {
  studentName: string
  studentEmail: string
  gymName: string
  planName: string
  frequency?: string
  amount: string
  dueDay: string
}) {
  const today = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  const freqClause = frequency ? ` (${frequency})` : ''

  return `CONTRATO DE PRESTAÇÃO DE SERVIÇOS — ${gymName.toUpperCase()}

CONTRATADA: ${gymName}
CONTRATANTE (ALUNO): ${studentName} (${studentEmail})

1. OBJETO
O presente contrato tem como objeto a prestação de serviços de academia e acompanhamento físico no plano "${planName}"${freqClause}.

2. VALOR E PAGAMENTO
Pela prestação dos serviços, o(a) CONTRATANTE pagará o valor de R$ ${amount || '0,00'}, com vencimento todo dia ${dueDay || '10'} de cada mês.

3. RESPONSABILIDADES E SAÚDE
O(a) CONTRATANTE declara estar apto(a) à prática de atividades físicas, comprometendo-se a informar eventuais restrições médicas ou lesões antes do início dos treinos.

4. VIGÊNCIA E CANCELAMENTO
Este contrato tem vigência indeterminada a partir da data de assinatura, podendo ser cancelado por qualquer das partes mediante aviso prévio de 15 (quinze) dias.

Data de emissão: ${today}.`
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

  const defaultMonthLabel = useMemo(() => {
    const month = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    return month.charAt(0).toUpperCase() + month.slice(1)
  }, [])

  const firstPlan = plans[0]

  const [activeTab, setActiveTab] = useState<'invoices' | 'contracts'>('invoices')
  const [invoices, setInvoices] = useState<AdminInvoiceRow[]>(initialInvoices)
  const [contracts, setContracts] = useState<AdminContractRow[]>(initialContracts)

  const [search, setSearch] = useState('')
  const [invoiceFilter, setInvoiceFilter] = useState<'all' | 'pending' | 'overdue' | 'paid'>('all')
  const [contractFilter, setContractFilter] = useState<'all' | 'pending_signature' | 'signed'>('all')

  // Nova cobrança
  const [showNewInvoice, setShowNewInvoice] = useState(false)
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || '')
  const [invoicePlanId, setInvoicePlanId] = useState(firstPlan?.id || '')
  const [title, setTitle] = useState(() =>
    firstPlan
      ? `${firstPlan.name} — ${defaultMonthLabel}`
      : `Mensalidade — ${defaultMonthLabel}`
  )
  const [amount, setAmount] = useState(() =>
    firstPlan ? Number(firstPlan.amount).toFixed(2).replace('.', ',') : ''
  )
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().split('T')[0])
  const [creating, setCreating] = useState(false)

  // Novo contrato
  const [showNewContract, setShowNewContract] = useState(false)
  const [contractStudentId, setContractStudentId] = useState(students[0]?.id || '')
  const [contractPlanId, setContractPlanId] = useState(firstPlan?.id || '')
  const [contractTitle, setContractTitle] = useState('Contrato de Prestação de Serviços')
  const [contractPlan, setContractPlan] = useState(firstPlan?.name || 'Plano Mensal')
  const [contractFrequency, setContractFrequency] = useState(
    firstPlan ? formatFrequencyLabel(firstPlan.days_per_week) : ''
  )
  const [contractAmount, setContractAmount] = useState(
    firstPlan ? Number(firstPlan.amount).toFixed(2).replace('.', ',') : '150,00'
  )
  const [contractDueDay, setContractDueDay] = useState('10')
  const [contractContent, setContractContent] = useState(() => {
    const first = students[0]
    return buildDefaultContractTemplate({
      studentName: first?.name || 'Aluno',
      studentEmail: first?.email || '',
      gymName,
      planName: firstPlan?.name || 'Plano Mensal',
      frequency: firstPlan ? formatFrequencyLabel(firstPlan.days_per_week) : undefined,
      amount: firstPlan ? Number(firstPlan.amount).toFixed(2).replace('.', ',') : '150,00',
      dueDay: '10',
    })
  })
  const [creatingContract, setCreatingContract] = useState(false)

  // Baixa / exclusão
  const [payingId, setPayingId] = useState<string | null>(null)
  const [selectedMethod, setSelectedMethod] = useState<'pix' | 'credit_card' | 'debit_card' | 'cash'>('pix')
  const [busyId, setBusyId] = useState<string | null>(null)

  const todayISO = new Date().toISOString().split('T')[0]
  const isOverdue = (inv: AdminInvoiceRow) => inv.status === 'pending' && inv.due_date < todayISO

  function handleSelectInvoicePlan(planId: string) {
    setInvoicePlanId(planId)
    const plan = plans.find((p) => p.id === planId)
    if (!plan) return
    setTitle(`${plan.name} — ${defaultMonthLabel}`)
    setAmount(Number(plan.amount).toFixed(2).replace('.', ','))
  }

  function updateContractTemplate(
    nextStudentId = contractStudentId,
    nextPlan = contractPlan,
    nextAmount = contractAmount,
    nextDueDay = contractDueDay,
    nextFreq = contractFrequency
  ) {
    const st = students.find((s) => s.id === nextStudentId)
    setContractContent(
      buildDefaultContractTemplate({
        studentName: st?.name || 'Aluno',
        studentEmail: st?.email || '',
        gymName,
        planName: nextPlan,
        frequency: nextFreq || undefined,
        amount: nextAmount,
        dueDay: nextDueDay,
      })
    )
  }

  function handleSelectContractPlan(planId: string) {
    setContractPlanId(planId)
    const plan = plans.find((p) => p.id === planId)
    if (!plan) return
    const formattedAmount = Number(plan.amount).toFixed(2).replace('.', ',')
    const freq = formatFrequencyLabel(plan.days_per_week)
    setContractPlan(plan.name)
    setContractAmount(formattedAmount)
    setContractFrequency(freq)
    updateContractTemplate(contractStudentId, plan.name, formattedAmount, contractDueDay, freq)
  }

  const kpis = useMemo(() => {
    const paid = invoices
      .filter((i) => i.status === 'paid')
      .reduce((acc, i) => acc + Number(i.amount), 0)
    const pending = invoices
      .filter((i) => i.status === 'pending' && !isOverdue(i))
      .reduce((acc, i) => acc + Number(i.amount), 0)
    const overdue = invoices
      .filter((i) => isOverdue(i))
      .reduce((acc, i) => acc + Number(i.amount), 0)
    const pendingContracts = contracts.filter((c) => c.status === 'pending_signature').length
    return { paid, pending, overdue, pendingContracts }
  }, [invoices, contracts, todayISO])

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase()
    return invoices.filter((inv) => {
      if (invoiceFilter === 'paid' && inv.status !== 'paid') return false
      if (invoiceFilter === 'overdue' && !isOverdue(inv)) return false
      if (invoiceFilter === 'pending' && (inv.status !== 'pending' || isOverdue(inv))) return false
      if (q) {
        const name = inv.student?.name?.toLowerCase() || ''
        const t = inv.title.toLowerCase()
        if (!name.includes(q) && !t.includes(q)) return false
      }
      return true
    })
  }, [invoices, invoiceFilter, search, todayISO])

  const filteredContracts = useMemo(() => {
    const q = search.trim().toLowerCase()
    return contracts.filter((c) => {
      if (contractFilter !== 'all' && c.status !== contractFilter) return false
      if (q) {
        const name = c.student?.name?.toLowerCase() || ''
        const t = c.title.toLowerCase()
        if (!name.includes(q) && !t.includes(q)) return false
      }
      return true
    })
  }, [contracts, contractFilter, search])

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault()
    const parsedAmount = Number(amount.replace(',', '.').trim())
    if (!selectedStudentId || !title.trim() || !parsedAmount || parsedAmount <= 0 || !dueDate) {
      toast.error('Selecione o aluno e preencha descrição, valor e vencimento.')
      return
    }

    setCreating(true)
    const { data, error } = await supabase
      .from('invoices')
      .insert({
        student_id: selectedStudentId,
        gym_id: gymId,
        title: title.trim(),
        amount: parsedAmount,
        due_date: dueDate,
        status: 'pending',
      })
      .select('id, student_id, title, amount, due_date, status, payment_method, paid_at, created_at')
      .single()

    setCreating(false)

    if (error || !data) {
      toast.error('Erro ao lançar cobrança: ' + (error?.message || ''))
      return
    }

    const studentObj = students.find((s) => s.id === selectedStudentId) || null
    setInvoices((prev) => [{ ...(data as AdminInvoiceRow), student: studentObj }, ...prev])
    setShowNewInvoice(false)
    toast.success('Cobrança lançada!')
  }

  async function handleCreateContract(e: React.FormEvent) {
    e.preventDefault()
    if (!contractStudentId || !contractTitle.trim() || !contractContent.trim()) {
      toast.error('Selecione o aluno e preencha título e texto do contrato.')
      return
    }

    setCreatingContract(true)
    const { data, error } = await supabase
      .from('student_contracts')
      .insert({
        student_id: contractStudentId,
        gym_id: gymId,
        title: contractTitle.trim(),
        content: contractContent.trim(),
        status: 'pending_signature',
      })
      .select('id, student_id, title, content, status, signature_data_url, signed_at, content_hash, created_at')
      .single()

    setCreatingContract(false)

    if (error || !data) {
      toast.error('Erro ao gerar contrato: ' + (error?.message || ''))
      return
    }

    const studentObj = students.find((s) => s.id === contractStudentId) || null
    setContracts((prev) => [{ ...(data as AdminContractRow), student: studentObj }, ...prev])
    setShowNewContract(false)
    setActiveTab('contracts')
    toast.success('Contrato gerado! Envie o link para o aluno assinar.')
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
          ? { ...inv, status: 'paid', payment_method: selectedMethod, paid_at: paidAt }
          : inv
      )
    )
    toast.success('Pagamento confirmado!')
  }

  async function handleDeleteInvoice(invoiceId: string) {
    setBusyId(invoiceId)
    const { error } = await supabase.from('invoices').delete().eq('id', invoiceId)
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
    const { error } = await supabase.from('student_contracts').delete().eq('id', contractId)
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
    if (typeof window === 'undefined') return `/${gymSlug}/student/contracts/${contractId}`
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
    const safeHash = contract.content_hash ? escapeHtml(contract.content_hash) : ''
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
              onClick={() => {
                setShowNewContract((prev) => !prev)
                setShowNewInvoice(false)
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface border border-border text-text-primary hover:border-accent/50 text-xs font-bold transition cursor-pointer"
            >
              {showNewContract ? <X className="w-3.5 h-3.5" /> : <FileSignature className="w-3.5 h-3.5 text-accent" />}
              {showNewContract ? 'Fechar' : 'Gerar Contrato'}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowNewInvoice((prev) => !prev)
                setShowNewContract(false)
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent text-[#030407] text-xs font-black shadow-neon hover:brightness-110 transition cursor-pointer"
            >
              {showNewInvoice ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {showNewInvoice ? 'Fechar' : 'Nova Cobrança'}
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
            <p className="text-xl font-heading font-extrabold mt-1">{formatBRL(kpis.paid)}</p>
          </div>

          <div className="rounded-2xl bg-surface border border-border p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              A Vencer
            </span>
            <p className="text-xl font-heading font-extrabold mt-1">{formatBRL(kpis.pending)}</p>
          </div>

          <div className="rounded-2xl bg-surface border border-border p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-red-400 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              Atrasado
            </span>
            <p className="text-xl font-heading font-extrabold mt-1">{formatBRL(kpis.overdue)}</p>
          </div>

          <div className="rounded-2xl bg-surface border border-border p-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-accent flex items-center gap-1">
              <FileSignature className="w-3.5 h-3.5" />
              Contratos Pend.
            </span>
            <p className="text-xl font-heading font-extrabold mt-1">{kpis.pendingContracts}</p>
          </div>
        </div>

        {/* Formulário rápido de Nova Cobrança */}
        {showNewInvoice && (
          <section className="rounded-[2rem] bg-surface border border-accent/40 p-5 sm:p-6 space-y-3.5 animate-fade-in-up">
            <h2 className="text-base font-heading font-bold flex items-center gap-2">
              <Wallet className="w-4 h-4 text-accent" />
              Lançar Cobrança para Aluno
            </h2>

            <form onSubmit={handleCreateInvoice} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  required
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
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
                  onChange={(e) => handleSelectInvoicePlan(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                >
                  <option value="">Plano personalizado (digitar valor)</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatBRL(Number(p.amount))} ({formatFrequencyLabel(p.days_per_week)})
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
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

                <button
                  type="submit"
                  disabled={creating}
                  className="w-full py-2.5 px-4 rounded-xl bg-accent text-[#030407] font-black text-xs flex items-center justify-center gap-1.5 shadow-neon hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
                >
                  {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Lançar Cobrança
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Formulário rápido de Novo Contrato */}
        {showNewContract && (
          <section className="rounded-[2rem] bg-surface border border-accent/40 p-5 sm:p-6 space-y-3.5 animate-fade-in-up">
            <h2 className="text-base font-heading font-bold flex items-center gap-2">
              <FileSignature className="w-4 h-4 text-accent" />
              Gerar Contrato para Aluno
            </h2>

            <form onSubmit={handleCreateContract} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  required
                  value={contractStudentId}
                  onChange={(e) => {
                    setContractStudentId(e.target.value)
                    updateContractTemplate(e.target.value, contractPlan, contractAmount, contractDueDay, contractFrequency)
                  }}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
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
                  onChange={(e) => handleSelectContractPlan(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent"
                >
                  <option value="">Plano personalizado</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatBRL(Number(p.amount))} ({formatFrequencyLabel(p.days_per_week)})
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
                    setContractPlan(e.target.value)
                    updateContractTemplate(contractStudentId, e.target.value, contractAmount, contractDueDay, contractFrequency)
                  }}
                  placeholder="Plano"
                  className="rounded-xl border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent"
                />
                <input
                  type="text"
                  value={contractAmount}
                  onChange={(e) => {
                    setContractAmount(e.target.value)
                    updateContractTemplate(contractStudentId, contractPlan, e.target.value, contractDueDay, contractFrequency)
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
                    setContractDueDay(e.target.value)
                    updateContractTemplate(contractStudentId, contractPlan, contractAmount, e.target.value, contractFrequency)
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

              <button
                type="submit"
                disabled={creatingContract}
                className="w-full py-2.5 rounded-full bg-accent text-[#030407] font-black text-xs flex items-center justify-center gap-1.5 shadow-neon hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
              >
                {creatingContract ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileSignature className="w-4 h-4" />
                )}
                Salvar e Gerar Link de Assinatura
              </button>
            </form>
          </section>
        )}

        {/* Abas + Busca */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-surface border border-border sm:w-72">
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
              Mensalidades ({invoices.length})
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
              Contratos ({contracts.length})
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

            {filteredInvoices.length === 0 ? (
              <p className="text-xs text-text-secondary text-center py-8">
                Nenhuma cobrança encontrada com esses filtros.
              </p>
            ) : (
              <div className="space-y-2.5">
                {filteredInvoices.map((inv) => {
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
                            onChange={(e) => setSelectedMethod(e.target.value as any)}
                            className="rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                          >
                            <option value="pix">Pix</option>
                            <option value="credit_card">Cartão de Crédito</option>
                            <option value="debit_card">Cartão de Débito</option>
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

            {filteredContracts.length === 0 ? (
              <p className="text-xs text-text-secondary text-center py-8">
                Nenhum contrato encontrado. Clique em &quot;Gerar Contrato&quot; acima para criar o primeiro.
              </p>
            ) : (
              <div className="space-y-2.5">
                {filteredContracts.map((c) => {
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
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}