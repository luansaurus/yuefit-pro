'use client'

import { useState } from 'react'
import {
  AtSign,
  CalendarOff,
  Clock,
  Dumbbell,
  Globe,
  Loader2,
  MapPin,
  MessageCircle,
  Plus,
  Save,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import type { GymBusinessInfo, GymClosure, GymRow, OpeningHoursSlot } from './types'

const DEFAULT_AMENITIES = [
  'Musculação',
  'Cardio',
  'Funcional / Cross',
  'Avaliação Física',
  'Ar-condicionado',
  'Estacionamento',
  'Vestiário com Chuveiro',
  'Armários',
  'Wi-Fi Grátis',
  'Acessibilidade',
]

const SUGGESTED_EQUIPMENT = [
  'Leg Press 45°',
  'Hack Machine',
  'Cadeira Extensora',
  'Mesa Flexora',
  'Smith Machine',
  'Rack de Agachamento',
  'Cross Over',
  'Polia Alta / Puxador',
  'Remada Cavalinho',
  'Supino Articulado',
  'Peck Deck / Voador',
  'Esteiras',
  'Bicicletas Ergométricas',
  'Elíptico',
]

const HOURS_ROWS: {
  key: keyof NonNullable<GymBusinessInfo['hours']>
  label: string
  defaultOpen: string
  defaultClose: string
}[] = [
  { key: 'weekdays', label: 'Segunda a Sexta', defaultOpen: '06:00', defaultClose: '22:00' },
  { key: 'saturday', label: 'Sábado', defaultOpen: '08:00', defaultClose: '14:00' },
  { key: 'sunday', label: 'Domingo', defaultOpen: '08:00', defaultClose: '12:00' },
  { key: 'holidays', label: 'Feriados (padrão)', defaultOpen: '08:00', defaultClose: '12:00' },
]

function formatDateBR(dateStr: string) {
  const [y, m, d] = dateStr.split('-')
  return `${d}/${m}/${y}`
}

function getTodayBrazilISO() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date())
}

export default function GymBusinessInfoForm({
  gym,
  onUpdated,
}: {
  gym: GymRow
  onUpdated: (updated: GymRow) => void
}) {
  const supabase = createClient()
  const toast = useToast()

  const initial = (gym.business_info || {}) as GymBusinessInfo

  const [address, setAddress] = useState(initial.address || '')
  const [whatsapp, setWhatsapp] = useState(initial.whatsapp || '')
  const [instagram, setInstagram] = useState(initial.instagram || '')
  const [facebook, setFacebook] = useState(initial.facebook || '')
  const [website, setWebsite] = useState(initial.website || '')

  const [hours, setHours] = useState<NonNullable<GymBusinessInfo['hours']>>({
    weekdays: initial.hours?.weekdays || { closed: false, open: '06:00', close: '22:00' },
    saturday: initial.hours?.saturday || { closed: false, open: '08:00', close: '14:00' },
    sunday: initial.hours?.sunday || { closed: true, open: '08:00', close: '12:00' },
    holidays: initial.hours?.holidays || { closed: true, open: '08:00', close: '12:00' },
  })

  // Feriados / Recessos / Avisos especiais
  const [closures, setClosures] = useState<GymClosure[]>(initial.closures || [])
  const [closureTitle, setClosureTitle] = useState('')
  const [closureStart, setClosureStart] = useState('')
  const [closureEnd, setClosureEnd] = useState('')
  const [closureIsClosed, setClosureIsClosed] = useState(true)
  const [closureOpen, setClosureOpen] = useState('08:00')
  const [closureClose, setClosureClose] = useState('12:00')
  const [closureMessage, setClosureMessage] = useState('')

  const [amenities, setAmenities] = useState<string[]>(initial.amenities || [])
  const [equipment, setEquipment] = useState<string[]>(initial.equipment || [])
  const [newEquipment, setNewEquipment] = useState('')
  const [saving, setSaving] = useState(false)

  const todayISO = getTodayBrazilISO()

  function updateSlot(
    key: keyof NonNullable<GymBusinessInfo['hours']>,
    patch: Partial<OpeningHoursSlot>
  ) {
    setHours((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }))
  }

  function handleAddClosure() {
    if (!closureTitle.trim() || !closureStart) {
      toast.error('Informe o motivo e a data de início do feriado ou recesso.')
      return
    }
    if (closureEnd && closureEnd < closureStart) {
      toast.error('A data de término não pode ser anterior à data de início.')
      return
    }

    const item: GymClosure = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      title: closureTitle.trim(),
      start_date: closureStart,
      end_date: closureEnd && closureEnd !== closureStart ? closureEnd : undefined,
      is_closed: closureIsClosed,
      open: closureIsClosed ? undefined : closureOpen,
      close: closureIsClosed ? undefined : closureClose,
      message: closureMessage.trim() || undefined,
    }

    setClosures((prev) =>
      [...prev, item].sort((a, b) => a.start_date.localeCompare(b.start_date))
    )
    setClosureTitle('')
    setClosureStart('')
    setClosureEnd('')
    setClosureIsClosed(true)
    setClosureMessage('')
    toast.success('Aviso adicionado! Clique em "Salvar Informações da Academia" para publicar.')
  }

  function handleRemoveClosure(id: string) {
    setClosures((prev) => prev.filter((c) => c.id !== id))
  }

  function toggleAmenity(item: string) {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    )
  }

  function addEquipmentItem(raw: string) {
    const clean = raw.trim()
    if (!clean) return
    if (equipment.some((e) => e.toLowerCase() === clean.toLowerCase())) return
    setEquipment((prev) => [...prev, clean])
    setNewEquipment('')
  }

  function removeEquipmentItem(item: string) {
    setEquipment((prev) => prev.filter((e) => e !== item))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)

    const payload: GymBusinessInfo = {
      address: address.trim() || undefined,
      whatsapp: whatsapp.trim() || undefined,
      instagram: instagram.trim() || undefined,
      facebook: facebook.trim() || undefined,
      website: website.trim() || undefined,
      hours,
      closures,
      amenities,
      equipment,
    }

    const { error } = await supabase
      .from('gyms')
      .update({ business_info: payload })
      .eq('id', gym.id)

    setSaving(false)

    if (error) {
      toast.error('Erro ao salvar informações: ' + error.message)
      return
    }

    onUpdated({ ...gym, business_info: payload })
    toast.success('Informações da academia salvas!')
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* Horário de Funcionamento */}
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-heading font-bold flex items-center gap-2">
            <Clock className="w-4 h-4 text-accent" />
            Horário de Funcionamento
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Defina os horários regulares de abertura e fechamento da academia.
          </p>
        </div>

        <div className="space-y-2.5">
          {HOURS_ROWS.map((row) => {
            const slot = hours[row.key] || {
              closed: false,
              open: row.defaultOpen,
              close: row.defaultClose,
            }
            return (
              <div
                key={row.key}
                className="p-3 rounded-2xl border border-border bg-background/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="flex items-center justify-between sm:justify-start gap-3">
                  <span className="text-xs font-bold text-text-primary w-36">
                    {row.label}
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-text-secondary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(slot.closed)}
                      onChange={(e) => updateSlot(row.key, { closed: e.target.checked })}
                      className="accent-accent"
                    />
                    Fechado
                  </label>
                </div>

                {!slot.closed ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={slot.open || row.defaultOpen}
                      onChange={(e) => updateSlot(row.key, { open: e.target.value })}
                      className="rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                    />
                    <span className="text-xs text-text-secondary">às</span>
                    <input
                      type="time"
                      value={slot.close || row.defaultClose}
                      onChange={(e) => updateSlot(row.key, { close: e.target.value })}
                      className="rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                    />
                  </div>
                ) : (
                  <span className="text-xs text-text-secondary italic">Sem atendimento</span>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Feriados, Recessos e Expediente Especial */}
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-heading font-bold flex items-center gap-2">
            <CalendarOff className="w-4 h-4 text-accent" />
            Feriados, Recessos e Dias Sem Expediente
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Os avisos cadastrados aparecem automaticamente no dashboard do aluno quando estiverem próximos (até 15 dias antes).
          </p>
        </div>

        {/* Mini-formulário de inclusão */}
        <div className="p-4 rounded-2xl border border-border bg-background/60 space-y-3">
          <input
            type="text"
            value={closureTitle}
            onChange={(e) => setClosureTitle(e.target.value)}
            placeholder="Motivo (ex: Feriado de Natal, Recesso de Fim de Ano, Manutenção)"
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm outline-none focus:border-accent"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                Data de início
              </label>
              <input
                type="date"
                value={closureStart}
                onChange={(e) => setClosureStart(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                Data de término (opcional)
              </label>
              <input
                type="date"
                min={closureStart || undefined}
                value={closureEnd}
                onChange={(e) => setClosureEnd(e.target.value)}
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-xs outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setClosureIsClosed(true)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  closureIsClosed
                    ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                    : 'bg-surface border border-border text-text-secondary'
                }`}
              >
                Sem expediente (fechado)
              </button>
              <button
                type="button"
                onClick={() => setClosureIsClosed(false)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  !closureIsClosed
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                    : 'bg-surface border border-border text-text-secondary'
                }`}
              >
                Horário especial
              </button>
            </div>

            {!closureIsClosed && (
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={closureOpen}
                  onChange={(e) => setClosureOpen(e.target.value)}
                  className="rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                />
                <span className="text-xs text-text-secondary">às</span>
                <input
                  type="time"
                  value={closureClose}
                  onChange={(e) => setClosureClose(e.target.value)}
                  className="rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                />
              </div>
            )}
          </div>

          <input
            type="text"
            value={closureMessage}
            onChange={(e) => setClosureMessage(e.target.value)}
            placeholder="Aviso extra para o aluno (opcional — ex: Retornamos normalmente na segunda-feira!)"
            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-xs outline-none focus:border-accent"
          />

          <button
            type="button"
            onClick={handleAddClosure}
            className="w-full py-2 px-4 rounded-xl bg-accent/15 border border-accent/30 text-accent text-xs font-bold hover:bg-accent/25 transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Adicionar Feriado / Recesso
          </button>
        </div>

        {/* Lista de datas cadastradas */}
        {closures.length > 0 && (
          <div className="space-y-2">
            {closures.map((item) => {
              const end = item.end_date || item.start_date
              const isPast = end < todayISO
              const isToday = item.start_date <= todayISO && end >= todayISO

              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border bg-background/60 flex items-start justify-between gap-3 ${
                    isPast ? 'border-border/50 opacity-55' : 'border-border'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-bold text-text-primary">{item.title}</p>
                      {item.is_closed ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 text-[10px] font-bold uppercase">
                          Fechado
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[10px] font-bold uppercase">
                          {item.open} às {item.close}
                        </span>
                      )}
                      {isToday && (
                        <span className="px-2 py-0.5 rounded-full bg-accent/20 text-accent text-[10px] font-bold uppercase">
                          Hoje
                        </span>
                      )}
                      {isPast && (
                        <span className="px-2 py-0.5 rounded-full bg-surface border border-border text-text-secondary text-[10px] font-bold uppercase">
                          Encerrado
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-text-secondary">
                      {item.end_date && item.end_date !== item.start_date
                        ? `De ${formatDateBR(item.start_date)} até ${formatDateBR(item.end_date)}`
                        : `Dia ${formatDateBR(item.start_date)}`}
                    </p>

                    {item.message && (
                      <p className="text-xs text-text-secondary/90 italic">{item.message}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveClosure(item.id)}
                    className="p-1.5 rounded-lg text-text-secondary hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer shrink-0"
                    title="Remover aviso"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Endereço & Redes Sociais */}
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-3.5">
        <div>
          <h2 className="text-base font-heading font-bold flex items-center gap-2">
            <Share2 className="w-4 h-4 text-accent" />
            Endereço &amp; Redes Sociais
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Campos opcionais para divulgação e contato dos alunos.
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="relative">
            <MapPin className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Endereço completo (Rua, número, bairro, cidade)"
              className="w-full rounded-xl border border-border bg-background pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="relative">
              <MessageCircle className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="WhatsApp (ex: (44) 99999-9999)"
                className="w-full rounded-xl border border-border bg-background pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>

            <div className="relative">
              <AtSign className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="Instagram (ex: @suaacademia)"
                className="w-full rounded-xl border border-border bg-background pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>

            <div className="relative">
              <Share2 className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                placeholder="Facebook (link ou @pagina)"
                className="w-full rounded-xl border border-border bg-background pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>

            <div className="relative">
              <Globe className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="Site oficial (https://...)"
                className="w-full rounded-xl border border-border bg-background pl-10 pr-3.5 py-2.5 text-sm outline-none focus:border-accent"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Estrutura & Comodidades */}
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-3.5">
        <div>
          <h2 className="text-base font-heading font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent" />
            Estrutura &amp; Comodidades
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Selecione o que a academia oferece aos alunos.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {DEFAULT_AMENITIES.map((item) => {
            const active = amenities.includes(item)
            return (
              <button
                key={item}
                type="button"
                onClick={() => toggleAmenity(item)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-accent text-[#030407] shadow-neon'
                    : 'bg-background border border-border text-text-secondary hover:text-text-primary'
                }`}
              >
                {item}
              </button>
            )
          })}
        </div>
      </section>

      {/* Aparelhos Disponíveis */}
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-3.5">
        <div>
          <h2 className="text-base font-heading font-bold flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-accent" />
            Aparelhos Disponíveis ({equipment.length})
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Liste os equipamentos da academia — útil para os alunos e personais na montagem de fichas.
          </p>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newEquipment}
            onChange={(e) => setNewEquipment(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addEquipmentItem(newEquipment)
              }
            }}
            placeholder="Adicionar aparelho (ex: Cadeira Abdutora)"
            className="flex-1 rounded-xl border border-border bg-background px-3.5 py-2 text-sm outline-none focus:border-accent"
          />
          <button
            type="button"
            onClick={() => addEquipmentItem(newEquipment)}
            className="px-4 py-2 rounded-xl bg-accent/15 border border-accent/30 text-accent text-xs font-bold hover:bg-accent/25 transition inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Adicionar
          </button>
        </div>

        <div className="space-y-1.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
            Sugestões rápidas
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_EQUIPMENT.filter(
              (sug) => !equipment.some((e) => e.toLowerCase() === sug.toLowerCase())
            ).map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => addEquipmentItem(sug)}
                className="px-2.5 py-1 rounded-full bg-background border border-dashed border-border text-[11px] text-text-secondary hover:border-accent/50 hover:text-text-primary transition cursor-pointer"
              >
                + {sug}
              </button>
            ))}
          </div>
        </div>

        {equipment.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border/60">
            {equipment.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-accent/40 text-xs font-semibold text-text-primary"
              >
                {item}
                <button
                  type="button"
                  onClick={() => removeEquipmentItem(item)}
                  className="text-text-secondary hover:text-red-400 cursor-pointer"
                  title="Remover"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      <button
        type="submit"
        disabled={saving}
        className="w-full py-3.5 rounded-full bg-accent text-[#030407] font-black text-sm flex items-center justify-center gap-2 shadow-neon hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Salvar Informações da Academia
      </button>
    </form>
  )
}