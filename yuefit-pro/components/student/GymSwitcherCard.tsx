'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeftRight,
  Building2,
  Check,
  Clock,
  Dumbbell,
  Info,
  Loader2,
  MapPin,
  Phone,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import {
  extractGymDetails,
  switchStudentGym,
  type StudentGymOption,
} from '@/lib/data/gymSwitcher'
import { switchProfile } from '@/lib/roles/actions'
import type { GymBusinessInfo } from '@/components/admin/types'
import { useToast } from '@/contexts/ToastContext'

type GymSwitcherCardProps = {
  userId: string
  currentSlug: string
  gymName: string
  businessInfo: GymBusinessInfo | null
  gyms: StudentGymOption[]
}

export default function GymSwitcherCard({
  userId,
  currentSlug,
  gymName,
  businessInfo,
  gyms,
}: GymSwitcherCardProps) {
  const router = useRouter()
  const supabase = createClient()
  const toast = useToast()

  const [modalOpen, setModalOpen] = useState(false)
  const [switchingId, setSwitchingId] = useState<string | null>(null)
  const [isPendingCookie, startCookieTransition] = useTransition()

  const allGyms: StudentGymOption[] =
    gyms.length > 0
      ? gyms
      : [
          {
            id: currentSlug,
            name: gymName,
            slug: currentSlug,
            business_info: businessInfo,
          },
        ]

  const [selectedGymSlug, setSelectedGymSlug] = useState<string>(currentSlug)

  const inspectedGym =
    allGyms.find((g) => g.slug === selectedGymSlug) ||
    allGyms.find((g) => g.slug === currentSlug) ||
    allGyms[0]

  const details = extractGymDetails(inspectedGym?.business_info || businessInfo)
  const isCurrentGym = inspectedGym?.slug === currentSlug

  const handleOpenModal = (targetSlug?: string) => {
    setSelectedGymSlug(targetSlug || currentSlug)
    setModalOpen(true)
  }

  const handleSelectGym = async (gym: StudentGymOption) => {
    if (gym.slug === currentSlug || switchingId || isPendingCookie) return
    setSwitchingId(gym.id)

    const { error } = await switchStudentGym(supabase, userId, gym.id)
    if (error) {
      toast.error('Erro ao trocar de academia: ' + error)
      setSwitchingId(null)
      return
    }

    toast.success(`Trocado para ${gym.name}`)
    setModalOpen(false)

    startCookieTransition(() => {
      void switchProfile('student', gym.slug).catch(() => {
        setSwitchingId(null)
        router.replace(`/${gym.slug}/student`)
        router.refresh()
      })
    })
  }

  return (
    <>
      <div className="mb-5 px-4 py-3 rounded-2xl bg-surface border border-border flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleOpenModal(currentSlug)}
          className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
        >
          <div className="w-8 h-8 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              Academia atual
            </span>
            <span className="block text-sm font-bold text-text-primary truncate group-hover:text-accent transition-colors">
              {gymName}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleOpenModal(currentSlug)}
            className="px-3 py-1.5 rounded-full text-xs font-bold bg-background/70 hover:bg-surface-hover border border-border text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            Info &amp; Aparelhos
          </button>

          {allGyms.length > 1 && (
            <button
              type="button"
              onClick={() => handleOpenModal(currentSlug)}
              className="px-3 py-1.5 rounded-full text-xs font-bold bg-accent/15 hover:bg-accent/25 text-accent flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Trocar
            </button>
          )}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full max-w-lg rounded-t-[2rem] sm:rounded-[2rem] bg-surface border border-border overflow-hidden max-h-[88vh] flex flex-col">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-background/50">
              <div>
                <h2 className="text-base font-heading font-bold text-text-primary">
                  Unidade e Informações
                </h2>
                <p className="text-xs text-text-secondary">
                  Selecione uma academia vinculada ou veja horários e aparelhos
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Fechar"
                className="p-2 rounded-full text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto flex-1">
              <div className="space-y-2">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                  Academias vinculadas ({allGyms.length})
                </span>

                {allGyms.map((gym) => {
                  const isSelected = gym.slug === inspectedGym?.slug
                  const isActiveHere = gym.slug === currentSlug
                  const isLoadingThis =
                    switchingId === gym.id ||
                    (isPendingCookie && switchingId === gym.id)

                  return (
                    <div
                      key={gym.id}
                      onClick={() => setSelectedGymSlug(gym.slug)}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-surface-hover border-accent/60'
                          : 'bg-background/50 border-border hover:border-white/15'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-text-primary truncate">
                            {gym.name}
                          </span>
                          {isActiveHere && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-accent/15 text-accent">
                              Atual
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-text-secondary">
                          /{gym.slug}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!isActiveHere && (
                          <button
                            type="button"
                            disabled={!!switchingId || isPendingCookie}
                            onClick={(e) => {
                              e.stopPropagation()
                              void handleSelectGym(gym)
                            }}
                            className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-accent text-[#030407] hover:brightness-110 disabled:opacity-60 flex items-center gap-1.5 cursor-pointer"
                          >
                            {isLoadingThis && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            )}
                            Acessar
                          </button>
                        )}
                        {isSelected && (
                          <Check className="w-4 h-4 text-accent" />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {inspectedGym && (
                <div className="rounded-2xl bg-background/60 border border-border p-4 space-y-4">
                  <div className="border-b border-border pb-2.5 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-accent">
                      {inspectedGym.name}
                    </span>
                    {!isCurrentGym && (
                      <span className="text-[11px] text-text-secondary">
                        Pré-visualização
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
                      <Clock className="w-3.5 h-3.5 text-accent shrink-0" />
                      Horário de funcionamento
                    </div>
                    <p className="text-xs text-text-secondary pl-5 leading-relaxed whitespace-pre-line">
                      {details.openingHours || 'Horário de funcionamento não cadastrado.'}
                    </p>
                  </div>

                  {(details.address || details.phone) && (
                    <div className="space-y-1.5 pl-5 text-xs text-text-secondary">
                      {details.address && (
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                          <span>{details.address}</span>
                        </div>
                      )}
                      {details.phone && (
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-accent shrink-0" />
                          <span>{details.phone}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
                      <Dumbbell className="w-3.5 h-3.5 text-accent shrink-0" />
                      Aparelhos e estrutura
                    </div>

                    {details.equipment.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pl-5">
                        {details.equipment.map((item) => (
                          <span
                            key={item}
                            className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface border border-border text-text-primary"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-text-secondary pl-5">
                        Nenhum aparelho cadastrado para esta unidade.
                      </p>
                    )}
                  </div>

                  {details.notes && (
                    <div className="space-y-1 pt-1 border-t border-border/70">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
                        <Info className="w-3.5 h-3.5 text-accent shrink-0" />
                        Observações
                      </div>
                      <p className="text-xs text-text-secondary pl-5 leading-relaxed whitespace-pre-line">
                        {details.notes}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}