'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2, Eraser, FileSignature, Loader2, Printer } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import type { ContractRow } from '@/components/trainer/StudentContractsSection'

async function sha256(text: string) {
  const data = new TextEncoder().encode(text)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export default function ContractSignView({
  gymSlug,
  studentName,
  initialContract,
}: {
  gymSlug: string
  studentName: string
  initialContract: ContractRow
}) {
  const supabase = createClient()
  const toast = useToast()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const [contract, setContract] = useState<ContractRow>(initialContract)
  const [drawing, setDrawing] = useState(false)
  const [hasDrawn, setHasDrawn] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [signing, setSigning] = useState(false)

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.setPointerCapture(e.pointerId)
    const ctx = canvas.getContext('2d')!
    const { x, y } = getPoint(e)
    ctx.strokeStyle = '#111827'
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(x, y)
    setDrawing(true)
    setHasDrawn(true)
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing || !canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')!
    const { x, y } = getPoint(e)
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  function handlePointerUp() {
    setDrawing(false)
  }

  function clearCanvas() {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    setHasDrawn(false)
  }

  async function handleSign() {
    if (!hasDrawn || !accepted || !canvasRef.current) {
      toast.error('Desenhe sua assinatura e marque o aceite dos termos.')
      return
    }

    setSigning(true)
    try {
      const signatureDataUrl = canvasRef.current.toDataURL('image/png')
      const signedAt = new Date().toISOString()
      const contentHash = await sha256(`${contract.id}|${contract.content}|${signedAt}`)

      const { error } = await supabase
        .from('student_contracts')
        .update({
          status: 'signed',
          signature_data_url: signatureDataUrl,
          signed_at: signedAt,
          signed_user_agent: navigator.userAgent,
          content_hash: contentHash,
        })
        .eq('id', contract.id)

      if (error) throw error

      setContract((prev) => ({
        ...prev,
        status: 'signed',
        signature_data_url: signatureDataUrl,
        signed_at: signedAt,
        content_hash: contentHash,
      }))
      toast.success('Contrato assinado com sucesso!')
    } catch (err: any) {
      toast.error('Erro ao assinar: ' + (err?.message || ''))
    } finally {
      setSigning(false)
    }
  }

  return (
    <div className="min-h-screen pb-16 bg-background text-text-primary">
      <main className="max-w-2xl mx-auto px-5 pt-6 space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href={`/${gymSlug}/student`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-text-secondary hover:text-text-primary transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar ao Início
          </Link>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-border text-xs font-bold text-text-secondary hover:text-text-primary transition cursor-pointer print:hidden"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir / PDF
          </button>
        </div>

        <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-heading font-bold">{contract.title}</h1>
              <p className="text-xs text-text-secondary mt-1">Aluno: {studentName}</p>
            </div>
            {contract.status === 'signed' && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Assinado
              </span>
            )}
          </div>

          <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-text-primary/90 leading-relaxed bg-background/70 border border-border rounded-2xl p-4 sm:p-5">
            {contract.content}
          </pre>

          {contract.status === 'signed' && contract.signature_data_url ? (
            <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 space-y-2">
              <p className="text-xs font-bold text-emerald-400">
                Assinado eletronicamente em{' '}
                {new Date(contract.signed_at!).toLocaleString('pt-BR')}
              </p>
              <img
                src={contract.signature_data_url}
                alt="Assinatura"
                className="max-h-24 bg-white rounded-xl p-2"
              />
              {contract.content_hash && (
                <p className="text-[10px] font-mono text-text-secondary break-all">
                  Hash SHA-256: {contract.content_hash}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4 pt-2 border-t border-border print:hidden">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                  Assine no quadro abaixo
                </label>
                <button
                  type="button"
                  onClick={clearCanvas}
                  className="inline-flex items-center gap-1 text-xs font-bold text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Limpar
                </button>
              </div>

              <canvas
                ref={canvasRef}
                width={600}
                height={180}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className="w-full h-40 bg-white rounded-2xl border-2 border-dashed border-border touch-none cursor-crosshair"
              />

              <label className="flex items-start gap-2.5 text-xs text-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => setAccepted(e.target.checked)}
                  className="mt-0.5 accent-accent"
                />
                <span>
                  Declaro que li e concordo integralmente com os termos deste contrato, validando minha assinatura eletrônica.
                </span>
              </label>

              <button
                type="button"
                disabled={signing || !hasDrawn || !accepted}
                onClick={handleSign}
                className="w-full py-3.5 rounded-full bg-accent text-[#030407] font-black text-sm flex items-center justify-center gap-2 shadow-neon hover:brightness-110 disabled:opacity-50 transition cursor-pointer"
              >
                {signing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileSignature className="w-4 h-4" />
                )}
                Assinar Contrato
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}