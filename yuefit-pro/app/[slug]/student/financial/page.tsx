import { redirect, notFound } from 'next/navigation'
import { connection } from 'next/server'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileSignature,
  Wallet,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getGymBySlug } from '@/lib/data/gym'
import Header from '@/components/Header'

export const instant = false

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

export default async function StudentFinancialPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  await connection()
  const { slug } = await params

  const gym = await getGymBySlug(slug)
  if (!gym) notFound()

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect(`/${slug}/login`)

  const [{ data: invoices }, { data: contracts }] = await Promise.all([
    supabase
      .from('invoices')
      .select('id, title, amount, due_date, status, payment_method, paid_at')
      .eq('student_id', user.id)
      .order('due_date', { ascending: false }),
    supabase
      .from('student_contracts')
      .select('id, title, status, signed_at, created_at')
      .eq('student_id', user.id)
      .order('created_at', { ascending: false }),
  ])

  const invoiceList = invoices || []
  const contractList = contracts || []
  const todayISO = new Date().toISOString().split('T')[0]

  return (
    <div className="min-h-screen pb-28 md:pb-12 bg-background text-text-primary">
      <Header />

      <main className="max-w-xl mx-auto px-5 mt-6 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href={`/${slug}/student`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-text-secondary hover:text-text-primary transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao Início
          </Link>
        </div>

        <div>
          <h1 className="font-display-dramatic text-4xl text-text-primary">
            Financeiro &amp; Contratos
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Acompanhe suas mensalidades e consulte ou assine seus contratos.
          </p>
        </div>

        {/* CONTRATOS */}
        <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-3.5">
          <h2 className="text-base font-heading font-bold flex items-center gap-2">
            <FileSignature className="w-4 h-4 text-accent" />
            Meus Contratos ({contractList.length})
          </h2>

          {contractList.length === 0 ? (
            <p className="text-xs text-text-secondary text-center py-4">
              Nenhum contrato disponível no momento.
            </p>
          ) : (
            <div className="space-y-2.5">
              {contractList.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-2xl border border-border bg-background/60 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-semibold truncate">{c.title}</p>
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
                    <p className="text-[11px] text-text-secondary mt-0.5">
                      {c.status === 'signed' && c.signed_at
                        ? `Assinado em ${new Date(c.signed_at).toLocaleDateString('pt-BR')}`
                        : `Emitido em ${new Date(c.created_at).toLocaleDateString('pt-BR')}`}
                    </p>
                  </div>

                  <Link
                    href={`/${slug}/student/contracts/${c.id}`}
                    className={`px-3.5 py-2 rounded-full text-xs font-black shrink-0 transition ${
                      c.status === 'pending_signature'
                        ? 'bg-accent text-[#030407] shadow-neon hover:brightness-110'
                        : 'bg-surface border border-border text-text-primary hover:border-accent/40'
                    }`}
                  >
                    {c.status === 'pending_signature' ? 'Assinar' : 'Ver'}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* MENSALIDADES / COBRANÇAS */}
        <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-3.5">
          <h2 className="text-base font-heading font-bold flex items-center gap-2">
            <Wallet className="w-4 h-4 text-accent" />
            Mensalidades ({invoiceList.length})
          </h2>

          {invoiceList.length === 0 ? (
            <p className="text-xs text-text-secondary text-center py-4">
              Nenhuma cobrança registrada até o momento.
            </p>
          ) : (
            <div className="space-y-2.5">
              {invoiceList.map((inv) => {
                const overdue = inv.status === 'pending' && inv.due_date < todayISO
                return (
                  <div
                    key={inv.id}
                    className="p-3.5 rounded-2xl border border-border bg-background/60 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-semibold truncate">{inv.title}</p>
                        {inv.status === 'paid' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                            <CheckCircle2 className="w-3 h-3" />
                            Pago
                          </span>
                        ) : overdue ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-500/15 text-red-400">
                            <AlertCircle className="w-3 h-3" />
                            Atrasado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                            <Clock className="w-3 h-3" />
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

                    <p className="text-sm font-heading font-extrabold text-text-primary shrink-0">
                      {formatBRL(Number(inv.amount))}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}