'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  HelpCircle,
  X,
  Library,
  Play,
  Users,
  HeartPulse,
  Sparkles,
  Share2,
  Calendar,
  ChevronDown,
} from 'lucide-react'

const HELP_TOPICS = [
  {
    icon: Library,
    title: 'Montar e compartilhar fichas',
    description:
      'Acesse a aba "Rotinas" no topo para criar sua ficha (ex: Treino A, B e C), definir os dias da semana e adicionar observações ou técnicas. No card da ficha, use o ícone de compartilhar para gerar um PNG escuro (WhatsApp) ou no modo Impressão (fundo branco com espaço para anotar cargas).',
  },
  {
    icon: Play,
    title: 'Registrar séries e replicar cargas',
    description:
      'Durante o treino, altere o peso na 1ª série e ele será replicado automaticamente para todas as séries seguintes. Precisa mudar uma série específica (como drop-set ou pirâmide)? Clique no ícone de lápis ao lado dela para destravar só aquela linha — ou no X para cancelar e voltar a acompanhar a 1ª.',
  },
  {
    icon: Users,
    title: 'Treino em Dupla (Espelhamento)',
    description:
      'Vincule seu parceiro na aba "Perfil". Ao ativar o Modo Dupla no treino, os campos do seu parceiro aparecem logo abaixo dos seus. Quando você finaliza, o histórico e o calendário de ambos são atualizados automaticamente.',
  },
  {
    icon: HeartPulse,
    title: 'Cardio ao final do treino',
    description:
      'Antes de clicar em "Finalizar Treino", ative o bloco "Adicionar Cardio?" no fim da tela, escolha a modalidade (Esteira, Bike, Escada, etc.) e informe os minutos. Ele fica salvo no histórico e aparece como selo no seu card de compartilhamento.',
  },
  {
    icon: Sparkles,
    title: 'Treino Livre (fora da ficha)',
    description:
      'Fez uma caminhada, corrida ou treino em casa que não está na rotina? Clique em "Registrar Treino Livre" no Dashboard ou na tela de iniciar treino para dar um nome à atividade, informar a duração e contar esse dia no seu calendário.',
  },
  {
    icon: Share2,
    title: 'Compartilhar resumo (Card, Sticker e Foto)',
    description:
      'No Histórico ou no Calendário de Consistência, clique no ícone de compartilhar do treino. Você pode baixar ou postar em 3 formatos: Card escuro, Sticker transparente (para colar nos Stories) ou Foto (abrindo a câmera na hora ou escolhendo da galeria com a moldura do YueFit).',
  },
  {
    icon: Calendar,
    title: 'Consistência e Progressão',
    description:
      'O calendário na tela inicial mostra sua frequência mensal. Já no Histórico, as setas verdes e vermelhas comparam cada série com o último treino daquele exercício para você saber na hora se evoluiu carga ou repetições.',
  },
]

export default function HelpButton() {
  const [showModal, setShowModal] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  useEffect(() => {
    setMounted(true)
  }, [])

  const modalContent = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={() => setShowModal(false)}
    >
      <div
        className="bg-surface border border-border/60 rounded-3xl max-w-lg w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="p-4 sm:p-5 border-b border-border/50 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent/10 border border-accent/20 text-accent flex items-center justify-center">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-heading font-extrabold text-base sm:text-lg text-text-primary leading-tight">
                Como usar o YueFit
              </h2>
              <p className="text-xs text-text-secondary">
                Guia rápido das principais funções
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowModal(false)}
            className="p-2 text-text-secondary hover:text-text-primary rounded-xl hover:bg-surface-hover transition-colors"
            title="Fechar ajuda"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lista de Tópicos */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
          {HELP_TOPICS.map((topic, index) => {
            const Icon = topic.icon
            const isOpen = openIndex === index

            return (
              <div
                key={index}
                className={`rounded-2xl border transition-colors overflow-hidden ${
                  isOpen
                    ? 'bg-background/80 border-accent/40'
                    : 'bg-background/40 border-border/50 hover:border-border'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left select-none"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isOpen
                          ? 'bg-accent/15 text-accent border border-accent/20'
                          : 'bg-surface text-text-secondary border border-border/50'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-sm text-text-primary truncate">
                      {topic.title}
                    </span>
                  </div>

                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-text-secondary transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-accent' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-0 pl-[3.75rem] text-xs sm:text-sm text-text-secondary leading-relaxed">
                    {topic.description}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Rodapé */}
        <div className="p-4 border-t border-border/50 shrink-0 bg-surface">
          <button
            type="button"
            onClick={() => setShowModal(false)}
            className="w-full py-3 bg-accent text-[#09090b] rounded-xl font-black text-sm hover:brightness-110 active:scale-[0.98] transition-all shadow-neon"
          >
            Entendi, bora treinar
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="p-2 rounded-xl text-text-secondary hover:bg-surface-hover hover:text-accent transition-colors"
        title="Ajuda"
      >
        <HelpCircle className="w-5 h-5" />
      </button>

      {showModal && mounted && createPortal(modalContent, document.body)}
    </>
  )
}