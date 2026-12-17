'use client'

import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  FileSignature,
  Layers,
  Loader2,
  Square,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import type {
  AdminContractRow,
  AdminInvoiceRow,
  GymStudentOption,
} from '../AdminFinancialDashboard'
import {
  buildDueDateForMonth,
  formatMonthLabel,
  getActiveStudentContract,
  parseContractBilling,
} from './contractParser'

type BulkRow = {
  student: GymStudentOption
  selected: boolean
  hasContract: boolean
  alreadyBilled: boolean
  title: string
  amount: string
  dueDate: string
}

function formatBRL(value: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export default function BulkInvoicesModal({
  isOpen,
  onClose,
  gymId,
  students,
  contracts,
  existingInvoices,
  onCreatedBatch,
}: {
  isOpen: boolean
  onClose: () => void
  gymId: string
  students: GymStudentOption[]
  contracts: AdminContractRow[]
  existingInvoices: AdminInvoiceRow[]
  onCreatedBatch: (created: AdminInvoiceRow[]) => void
}) {
  const supabase = createClient()
  const toast = useToast()

  const [yearMonth, setYearMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })
  const [rows, setRows] = useState<BulkRow[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    const monthLabel = formatMonthLabel(yearMonth)

    const built: BulkRow[] = students.map((student) => {
      const activeContract = getActiveStudentContract(contracts, student.id)
      const parsed = parseContractBilling(activeContract)

      const alreadyBilled = existingInvoices.some(
        (inv) =>
          inv.student_id === student.id &&
          inv.status !== 'canceled' &&
          inv.due_date.startsWith(yearMonth)
      )

      const hasContract = Boolean(parsed?.amount)
      const dueDay = parsed?.dueDay || 10

      return {
        student,
        selected: hasContract && !alreadyBilled,
        hasContract,
        alreadyBilled,
        title: `${parsed?.planName || 'Mensalidade'} — ${monthLabel}`,
        amount: parsed?.amount
          ? parsed.amount.toFixed(2).replace('.', ',')
          : '',
        dueDate: buildDueDateForMonth(yearMonth, dueDay),
      }
    })

    setRows(built)
  }, [isOpen, yearMonth, students, contracts, existingInvoices])

  if (!isOpen) return null

  const selectedRows = rows.filter((r) => r.selected)
  const eligibleWithContractCount = rows.filter(
    (r) => r.hasContract && !r.alreadyBilled
  ).length

  const totalSelectedAmount = selectedRows.reduce((acc, r) => {
    const val = Number(r.amount.replace(',', '.').trim())
    return acc + (Number.isNaN(val) ? 0 : val)
  }, 0)

  function updateRow(studentId: string, patch: Partial<BulkRow>) {
    setRows((prev) =>
      prev.map((r) => (r.student.id === studentId ? { ...r, ...patch } : r))
    )
  }

  function handleSelectAllWithContract() {
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        selected: r.hasContract && !r.alreadyBilled,
      }))
    )
  }

  function handleUnselectAll() {
    setRows((prev) => prev.map((r) => ({ ...r, selected: false })))
  }

  async function handleConfirm() {
    if (selectedRows.length === 0) {
      toast.error('Selecione pelo menos um aluno para lançar.')
      return
    }

    const payloads = []
    for (const row of selectedRows) {
      const parsedAmount = Number(row.amount.replace(',', '.').trim())
      if (
        !row.title.trim() ||
        Number.isNaN(parsedAmount) ||
        parsedAmount <= 0 ||
        !row.dueDate
      ) {
        toast.error(
          `Preencha valor e vencimento válidos para ${row.student.name}.`
        )
        return
      }
      payloads.push({
        student_id: row.student.id,
        gym_id: gymId,
        title: row.title.trim(),
        amount: parsedAmount,
        due_date: row.dueDate,
        status: 'pending' as const,
      })
    }

    setSaving(true)
    const { data, error } = await supabase
      .from('invoices')
      .insert(payloads)
      .select(
        'id, student_id, title, amount, due_date, status, payment_method, paid_at, created_at'
      )
    setSaving(false)

    if (error || !data) {
      toast.error(
        'Erro ao lançar mensalidades em lote: ' + (error?.message || '')
      )
      return
    }

    const enriched: AdminInvoiceRow[] = (data as AdminInvoiceRow[]).map(
      (inv) => ({
        ...inv,
        student: students.find((s) => s.id === inv.student_id) || null,
      })
    )

    onCreatedBatch(enriched)
    toast.success(`${enriched.length} mensalidade(s) lançada(s) com sucesso!`)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-3xl rounded-t-[2rem] sm:rounded-[2rem] bg-surface border border-border overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 bg-background/50">
          <div className="min-w-0">
            <h2 className="text-base font-heading font-bold text-text-primary flex items-center gap-2">
              <Layers className="w-4 h-4 text-accent shrink-0" />
              Lançar Mensalidades em Lote
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Valores e datas preenchidos automaticamente pelos contratos ativos.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-2 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-bold text-text-secondary">
              Mês de referência:
              <input
                type="month"
                value={yearMonth}
                onChange={(e) => setYearMonth(e.target.value)}
                className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-text-primary outline-none focus:border-accent"
              />
            </label>

            <div className="text-xs text-text-secondary">
              Selecionados:{' '}
              <strong className="text-text-primary">{selectedRows.length}</strong>{' '}
              • Total:{' '}
              <strong className="text-accent">
                {formatBRL(totalSelectedAmount)}
              </strong>
            </div>
          </div>

          {/* Ações rápidas de seleção */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAllWithContract}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent/15 border border-accent/30 text-accent text-[11px] font-bold hover:bg-accent/25 transition cursor-pointer"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              Marcar todos com contrato ({eligibleWithContractCount})
            </button>

            {selectedRows.length > 0 && (
              <button
                type="button"
                onClick={handleUnselectAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background border border-border text-text-secondary hover:text-text-primary text-[11px] font-bold transition cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                Desmarcar todos
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {rows.map((row) => (
              <div
                key={row.student.id}
                className={`p-3.5 rounded-2xl border transition space-y-2.5 ${
                  row.selected
                    ? 'border-accent/40 bg-background/70'
                    : 'border-border bg-background/30 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                    <input
                      type="checkbox"
                      checked={row.selected}
                      onChange={(e) =>
                        updateRow(row.student.id, { selected: e.target.checked })
                      }
                      className="rounded accent-accent"
                    />
                    <span className="text-sm font-bold text-text-primary truncate">
                      {row.student.name}
                    </span>
                  </label>

                  <div className="flex items-center gap-1.5">
                    {row.alreadyBilled && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" />
                        Já lançada no mês
                      </span>
                    )}
                    {row.hasContract ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent/15 text-accent">
                        <FileSignature className="w-3 h-3" />
                        Do contrato
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                        <AlertTriangle className="w-3 h-3" />
                        Sem contrato
                      </span>
                    )}
                  </div>
                </div>

                {row.selected && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={row.title}
                      onChange={(e) =>
                        updateRow(row.student.id, { title: e.target.value })
                      }
                      placeholder="Descrição"
                      className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs outline-none focus:border-accent"
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.amount}
                      onChange={(e) =>
                        updateRow(row.student.id, { amount: e.target.value })
                      }
                      placeholder="Valor (ex: 80,00)"
                      className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs outline-none focus:border-accent"
                    />
                    <input
                      type="date"
                      value={row.dueDate}
                      onChange={(e) =>
                        updateRow(row.student.id, { dueDate: e.target.value })
                      }
                      className="rounded-xl border border-border bg-surface px-3 py-1.5 text-xs outline-none focus:border-accent"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 py-4 border-t border-border bg-background/50 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-4 py-2.5 rounded-full text-xs font-bold border border-border text-text-secondary hover:text-text-primary cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={saving || selectedRows.length === 0}
            onClick={handleConfirm}
            className="px-5 py-2.5 rounded-full bg-accent text-[#030407] font-black text-xs flex items-center gap-1.5 shadow-neon hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Layers className="w-4 h-4" />
            )}
            Lançar {selectedRows.length} Mensalidade(s)
          </button>
        </div>
      </div>
    </div>
  )
}