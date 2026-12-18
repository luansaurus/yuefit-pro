import type { AdminContractRow } from '@/features/finance/types';

export type ParsedContractBilling = {
  contractId: string
  contractStatus: AdminContractRow['status']
  planName: string | null
  amount: number | null
  dueDay: number | null
}

export function getActiveStudentContract(
  contracts: AdminContractRow[],
  studentId: string
): AdminContractRow | null {
  const valid = contracts.filter(
    (c) => c.student_id === studentId && c.status !== 'canceled'
  )
  if (valid.length === 0) return null

  // Prioriza contrato assinado; em empate, o mais recente
  return [...valid].sort((a, b) => {
    if (a.status === 'signed' && b.status !== 'signed') return -1
    if (b.status === 'signed' && a.status !== 'signed') return 1
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })[0]
}

export function parseContractBilling(
  contract: AdminContractRow | null
): ParsedContractBilling | null {
  if (!contract) return null

  const text = contract.content || ''

  // Ex: no plano "Plano 5x"
  const planMatch = text.match(/plano\s+"([^"]+)"/i)
  const planName = planMatch?.[1]?.trim() || null

  // Ex: valor de R$ 80,00 ou R$ 1.250,00
  const amountMatch = text.match(/R\$\s*([\d.]+(?:,\d{1,2})?|\d+(?:\.\d{1,2})?)/i)
  let amount: number | null = null
  if (amountMatch?.[1]) {
    const raw = amountMatch[1].trim()
    const normalized = raw.includes(',')
      ? raw.replace(/\./g, '').replace(',', '.')
      : raw
    const parsed = Number(normalized)
    if (!Number.isNaN(parsed) && parsed > 0) {
      amount = parsed
    }
  }

  // Ex: vencimento todo dia 10 de cada mês
  const dueDayMatch =
    text.match(/vencimento[^.\n]*?dia\s+(\d{1,2})/i) ||
    text.match(/todo\s+dia\s+(\d{1,2})/i)
  let dueDay: number | null = null
  if (dueDayMatch?.[1]) {
    const parsedDay = Number(dueDayMatch[1])
    if (parsedDay >= 1 && parsedDay <= 31) {
      dueDay = parsedDay
    }
  }

  return {
    contractId: contract.id,
    contractStatus: contract.status,
    planName,
    amount,
    dueDay,
  }
}

export function buildDueDateForMonth(yearMonth: string, dueDay: number): string {
  const [yearStr = '1970', monthStr = '01'] = yearMonth.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  const lastDayOfMonth = new Date(year, month, 0).getDate()
  const clampedDay = Math.min(Math.max(1, dueDay), lastDayOfMonth)
  return `${yearStr}-${monthStr}-${String(clampedDay).padStart(2, '0')}`
}

export function formatMonthLabel(yearMonth: string): string {
  const [yearStr, monthStr] = yearMonth.split('-')
  const date = new Date(Number(yearStr), Number(monthStr) - 1, 1)
  const label = date.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  })
  return label.charAt(0).toUpperCase() + label.slice(1)
}