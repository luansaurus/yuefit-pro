'use client'

import { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  Loader2,
  MessageCircle,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'

export type InvoiceRow = {
  id: string
  title: string
  amount: number
  due_date: string
  status: 'pending' | 'paid' | 'canceled'
  payment_method: 'pix' | 'credit_card' | 'debit_card' | 'cash' | 'other' | null
  paid_at: string | null
  notes: string | null
  created_at: string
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

export default function StudentFinancialTab({
  gymId,
  trainerId,
  studentId,
  studentName,
  studentPhone,
  initialInvoices,
}: {
  gymId?: string | null
  trainerId?: string | null
  studentId: string
  studentName: string
  studentPhone: string | null
  initialInvoices: InvoiceRow[]
}) {
  const supabase = createClient()
  const toast = useToast()

  const [invoices, setInvoices] = useState<InvoiceRow[]>(initialInvoices)
  const [title, setTitle] = useState(() => {
    const month = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    return `Mensalidade — ${month.charAt(0).toUpperCase() + month.slice(1)}`
  })
  const [amount, setAmount] = useState('')
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().split('T')[0])
  const [creating, setCreating] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [payingId, setPayingId] = useState<string | null>(null)
  const [selectedMethod, setSelectedMethod] = useState<'pix' | 'credit_card' | 'debit_card' | 'cash'>('pix')

  const todayISO = new Date().toISOString().split('T')[0]

  const isOverdue = (inv: InvoiceRow) => inv.status === 'pending' && inv.due_date < todayISO

  const totalPaid = invoices
    .filter((i) => i.status === 'paid')
    .reduce((acc, i) => acc + Number(i.amount), 0)

  const totalPending = invoices
    .filter((i) => i.status === 'pending' && !isOverdue(i))
    .reduce((acc, i) => acc + Number(i.amount), 0)

  const totalOverdue = invoices
    .filter((i) => isOverdue(i))
    .reduce((acc, i) => acc + Number(i.amount), 0)

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault()
    const parsedAmount = Number(amount.replace(',', '.').trim())
    if (!title.trim() || !parsedAmount || parsedAmount <= 0 || !dueDate) {
      toast.error('Preencha descrição, valor válido e vencimento.')
      return
    }

    setCreating(true)
    const { data, error } = await supabase
      .from('invoices')
      .insert({
        student_id: studentId,
        gym_id: gymId || null,
        trainer_id: trainerId || null,
        title: title.trim(),
        amount: parsedAmount,
        due_date: dueDate,
        status: 'pending',
      })
      .select('id, title, amount, due_date, status, payment_method, paid_at, notes, created_at')
      .single()

    setCreating(false)

    if (error || !data) {
      toast.error('Erro ao criar cobrança: ' + (error?.message || ''))
      return
    }

    setInvoices((prev) => [data as InvoiceRow, ...prev])
    setAmount('')
    toast.success('Cobrança lançada!')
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
      toast.error('Erro ao remover cobrança.')
      return
    }

    setInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId))
    toast.success('Cobrança removida.')
  }

  function buildWhatsAppChargeUrl(inv: InvoiceRow) {
    if (!studentPhone) return null
    const digits = studentPhone.replace(/\D/g, '')
    const phone = digits.startsWith('55') ? digits : `55${digits}`
    const firstName = studentName.split(' ')[0]
    const msg = `Olá, ${firstName}! Tudo bem? Passando para lembrar da cobrança *${inv.title}* no valor de *${formatBRL(Number(inv.amount))}* com vencimento em *${formatDateBR(inv.due_date)}*. Qualquer dúvida, estou à disposição!`
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
  }

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* KPIs */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl bg-surface border border-border p-3.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            Pago
          </span>
          <p className="text-base sm:text-lg font-heading font-extrabold text-text-primary mt-1">
            {formatBRL(totalPaid)}
          </p>
        </div>

        <div className="rounded-2xl bg-surface border border-border p-3.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            A Vencer
          </span>
          <p className="text-base sm:text-lg font-heading font-extrabold text-text-primary mt-1">
            {formatBRL(totalPending)}
          </p>
        </div>

        <div className="rounded-2xl bg-surface border border-border p-3.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-red-400 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            Atrasado
          </span>
          <p className="text-base sm:text-lg font-heading font-extrabold text-text-primary mt-1">
            {formatBRL(totalOverdue)}
          </p>
        </div>
      </div>

      {/* Lançar Nova Cobrança */}
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-3.5">
        <h2 className="text-base font-heading font-bold text-text-primary flex items-center gap-2">
          <Wallet className="w-4 h-4 text-accent" />
          Nova Cobrança
        </h2>

        <form onSubmit={handleCreateInvoice} className="space-y-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Mensalidade Dezembro / Consultoria"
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
              Lançar
            </button>
          </div>
        </form>
      </section>

      {/* Lista de Cobranças */}
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
          Histórico Financeiro ({invoices.length})
        </h3>

        {invoices.length === 0 ? (
          <p className="text-xs text-text-secondary text-center py-6">
            Nenhuma cobrança registrada para este aluno ainda.
          </p>
        ) : (
          <div className="space-y-2.5">
            {invoices.map((inv) => {
              const overdue = isOverdue(inv)
              const waUrl = buildWhatsAppChargeUrl(inv)

              return (
                <div
                  key={inv.id}
                  className="p-3.5 rounded-2xl border border-border bg-background/60 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-semibold text-text-primary truncate">
                          {inv.title}
                        </p>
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

                      <p className="text-[11px] text-text-secondary mt-0.5">
                        Vencimento: {formatDateBR(inv.due_date)}
                        {inv.status === 'paid' && inv.payment_method
                          ? ` • ${PAYMENT_LABELS[inv.payment_method] || inv.payment_method}`
                          : ''}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-sm font-heading font-extrabold text-text-primary">
                        {formatBRL(Number(inv.amount))}
                      </p>
                    </div>
                  </div>

                  {/* Ações da cobrança */}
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

                  {/* Seletor rápido de método ao confirmar pagamento */}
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
    </div>
  )
}