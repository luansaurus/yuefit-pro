'use client'

import { useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  FileSignature,
  Loader2,
  MessageCircle,
  Plus,
  Printer,
  Trash2,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'

export type ContractRow = {
  id: string
  title: string
  content: string
  status: 'pending_signature' | 'signed' | 'canceled'
  signature_data_url: string | null
  signed_at: string | null
  content_hash: string | null
  created_at: string
}

function buildDefaultTemplate({
  studentName,
  studentEmail,
  providerName,
  planName,
  amount,
  dueDay,
}: {
  studentName: string
  studentEmail: string
  providerName: string
  planName: string
  amount: string
  dueDay: string
}) {
  const today = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  return `CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE TREINAMENTO FÍSICO

CONTRATADA: ${providerName}
CONTRATANTE (ALUNO): ${studentName} (${studentEmail})

1. OBJETO
O presente contrato tem como objeto a prestação de serviços de acompanhamento e prescrição de treinos físicos no plano "${planName}".

2. VALOR E PAGAMENTO
Pela prestação dos serviços, o(a) CONTRATANTE pagará o valor mensal de R$ ${amount || '0,00'}, com vencimento todo dia ${dueDay || '10'} de cada mês.

3. RESPONSABILIDADES E SAÚDE
O(a) CONTRATANTE declara estar apto(a) à prática de atividades físicas, comprometendo-se a informar eventuais restrições médicas ou lesões antes do início dos treinos.

4. VIGÊNCIA E CANCELAMENTO
Este contrato tem vigência indeterminada a partir da data de assinatura, podendo ser cancelado por qualquer das partes mediante aviso prévio de 15 (quinze) dias.

Data de emissão: ${today}.`
}

export default function StudentContractsSection({
  gymId,
  gymSlug,
  gymName,
  trainerId,
  studentId,
  studentName,
  studentEmail,
  studentPhone,
  initialContracts,
}: {
  gymId?: string | null
  gymSlug: string
  gymName?: string
  trainerId?: string | null
  studentId: string
  studentName: string
  studentEmail: string
  studentPhone: string | null
  initialContracts: ContractRow[]
}) {
  const supabase = createClient()
  const toast = useToast()

  const [contracts, setContracts] = useState<ContractRow[]>(initialContracts)
  const [showCreate, setShowCreate] = useState(false)
  const [viewing, setViewing] = useState<ContractRow | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [title, setTitle] = useState('Contrato de Prestação de Serviços')
  const [planName, setPlanName] = useState('Plano Mensal')
  const [amount, setAmount] = useState('150,00')
  const [dueDay, setDueDay] = useState('10')
  const [content, setContent] = useState(() =>
    buildDefaultTemplate({
      studentName,
      studentEmail,
      providerName: gymName || 'Personal Trainer',
      planName: 'Plano Mensal',
      amount: '150,00',
      dueDay: '10',
    })
  )

  function regenerateTemplate(nextPlan = planName, nextAmount = amount, nextDueDay = dueDay) {
    setContent(
      buildDefaultTemplate({
        studentName,
        studentEmail,
        providerName: gymName || 'Personal Trainer',
        planName: nextPlan,
        amount: nextAmount,
        dueDay: nextDueDay,
      })
    )
  }

  function getSignUrl(contractId: string) {
    if (typeof window === 'undefined') return `/${gymSlug}/student/contracts/${contractId}`
    return `${window.location.origin}/${gymSlug}/student/contracts/${contractId}`
  }

  async function handleCreateContract(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !content.trim()) {
      toast.error('Preencha o título e o texto do contrato.')
      return
    }

    setSaving(true)
    const { data, error } = await supabase
      .from('student_contracts')
      .insert({
        student_id: studentId,
        gym_id: gymId || null,
        trainer_id: trainerId || null,
        title: title.trim(),
        content: content.trim(),
        status: 'pending_signature',
      })
      .select('id, title, content, status, signature_data_url, signed_at, content_hash, created_at')
      .single()

    setSaving(false)

    if (error || !data) {
      toast.error('Erro ao gerar contrato: ' + (error?.message || ''))
      return
    }

    setContracts((prev) => [data as ContractRow, ...prev])
    setShowCreate(false)
    toast.success('Contrato gerado! Envie o link para o aluno assinar.')
  }

  async function handleDelete(contractId: string) {
    setDeletingId(contractId)
    const { error } = await supabase.from('student_contracts').delete().eq('id', contractId)
    setDeletingId(null)

    if (error) {
      toast.error('Erro ao excluir contrato.')
      return
    }

    setContracts((prev) => prev.filter((c) => c.id !== contractId))
    if (viewing?.id === contractId) setViewing(null)
    toast.success('Contrato removido.')
  }

  async function handleCopyLink(contractId: string) {
    await navigator.clipboard.writeText(getSignUrl(contractId))
    toast.success('Link de assinatura copiado!')
  }

  function buildWhatsAppUrl(contract: ContractRow) {
    if (!studentPhone) return null
    const digits = studentPhone.replace(/\D/g, '')
    const phone = digits.startsWith('55') ? digits : `55${digits}`
    const firstName = studentName.split(' ')[0]
    const url = getSignUrl(contract.id)
    const msg = `Olá, ${firstName}! Segue o link para você ler e assinar o seu *${contract.title}*:\n${url}`
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
  }

  function handlePrintContract(contract: ContractRow) {
    const win = window.open('', '_blank', 'width=800,height=900')
    if (!win) return
    win.document.write(`
      <html>
        <head>
          <title>${contract.title} - ${studentName}</title>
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
          <h1>${contract.title}</h1>
          <pre>${contract.content.replace(/</g, '&lt;')}</pre>
          ${
            contract.status === 'signed' && contract.signature_data_url
              ? `<div class="sig">
                  <img src="${contract.signature_data_url}" alt="Assinatura" />
                  <p class="meta">Assinado eletronicamente por ${studentName} em ${new Date(contract.signed_at!).toLocaleString('pt-BR')}</p>
                  ${contract.content_hash ? `<p class="meta">Hash SHA-256: ${contract.content_hash}</p>` : ''}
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
    <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-heading font-bold text-text-primary flex items-center gap-2">
            <FileSignature className="w-4 h-4 text-accent" />
            Contratos
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Gere e acompanhe a assinatura eletrônica do aluno
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-accent text-[#030407] text-xs font-black shadow-neon hover:brightness-110 transition cursor-pointer shrink-0"
        >
          {showCreate ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {showCreate ? 'Fechar' : 'Gerar Contrato'}
        </button>
      </div>

      {/* Formulário de Geração */}
      {showCreate && (
        <form
          onSubmit={handleCreateContract}
          className="p-4 rounded-2xl border border-accent/30 bg-background/70 space-y-3 animate-fade-in-up"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título do contrato"
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm outline-none focus:border-accent"
          />

          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={planName}
              onChange={(e) => {
                setPlanName(e.target.value)
                regenerateTemplate(e.target.value, amount, dueDay)
              }}
              placeholder="Plano"
              className="rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
            />
            <input
              type="text"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value)
                regenerateTemplate(planName, e.target.value, dueDay)
              }}
              placeholder="Valor (ex: 150,00)"
              className="rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
            />
            <input
              type="number"
              min={1}
              max={31}
              value={dueDay}
              onChange={(e) => {
                setDueDay(e.target.value)
                regenerateTemplate(planName, amount, e.target.value)
              }}
              placeholder="Dia venc."
              className="rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
            />
          </div>

          <textarea
            rows={9}
            required
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs leading-relaxed outline-none focus:border-accent resize-y"
          />

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-full bg-accent text-[#030407] font-black text-xs flex items-center justify-center gap-1.5 shadow-neon hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSignature className="w-4 h-4" />}
            Salvar e Gerar Link de Assinatura
          </button>
        </form>
      )}

      {/* Lista de Contratos */}
      {contracts.length === 0 ? (
        <p className="text-xs text-text-secondary text-center py-4">
          Nenhum contrato gerado para este aluno ainda.
        </p>
      ) : (
        <div className="space-y-2.5">
          {contracts.map((c) => {
            const waUrl = buildWhatsAppUrl(c)
            return (
              <div
                key={c.id}
                className="p-3.5 rounded-2xl border border-border bg-background/60 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-semibold text-text-primary truncate">{c.title}</p>
                      {c.status === 'signed' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" />
                          Assinado
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                          <Clock className="w-3 h-3" />
                          Aguardando Assinatura
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-text-secondary mt-0.5">
                      {c.status === 'signed' && c.signed_at
                        ? `Assinado em ${new Date(c.signed_at).toLocaleString('pt-BR')}`
                        : `Emitido em ${new Date(c.created_at).toLocaleDateString('pt-BR')}`}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === c.id}
                    onClick={() => handleDelete(c.id)}
                    className="p-1.5 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer shrink-0"
                    title="Excluir contrato"
                  >
                    {deletingId === c.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/50">
                  <button
                    type="button"
                    onClick={() => setViewing(c)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface border border-border text-[11px] font-bold text-text-primary hover:border-accent/40 transition cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                    Ver
                  </button>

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
            )
          })}
        </div>
      )}

      {/* Modal de Visualização do Contrato */}
      {viewing && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setViewing(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-surface border border-white/10 rounded-[2rem] p-5 sm:p-6 w-full max-w-lg max-h-[85vh] overflow-y-auto space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-heading font-bold">{viewing.title}</h3>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="p-2 rounded-full bg-surface-hover text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-text-secondary leading-relaxed bg-background/70 border border-border rounded-2xl p-4">
              {viewing.content}
            </pre>

            {viewing.status === 'signed' && viewing.signature_data_url && (
              <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Assinatura Eletrônica Registrada
                </p>
                <img
                  src={viewing.signature_data_url}
                  alt="Assinatura do aluno"
                  className="max-h-24 bg-white rounded-xl p-2"
                />
                <p className="text-[11px] text-text-secondary">
                  Assinado em {new Date(viewing.signed_at!).toLocaleString('pt-BR')}
                </p>
                {viewing.content_hash && (
                  <p className="text-[10px] font-mono text-text-secondary/80 break-all">
                    SHA-256: {viewing.content_hash}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}