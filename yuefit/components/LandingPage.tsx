'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Dumbbell,
  Flame,
  Globe,
  HeartPulse,
  Pause,
  Play,
  Printer,
  Share2,
  Smartphone,
  Timer,
  TrendingUp,
  Users,
} from 'lucide-react'
import Logo from './Logo'

type Lang = 'pt' | 'en'
type DemoTab = 'workout' | 'timer'

const CONTENT = {
  pt: {
    login: 'Entrar',
    ctaHeader: 'Abrir App',
    eyebrow: 'PWA • TREINO NA PALMA DA MÃO',
    heroLine1: 'Menos planilha.',
    heroLine2: 'Mais carga',
    heroLine3: 'na barra.',
    heroSubtitle:
      'Feito para usar com uma mão entre uma série e outra. Registre cargas sozinho ou em dupla, acompanhe sua progressão real e cronometre o descanso sem sair da tela.',
    heroPrimaryCta: 'Começar grátis',
    heroSecondaryCta: 'Explorar recursos',
    stats: [
      { value: '100%', label: 'Gratuito e sem anúncios' },
      { value: 'PWA', label: 'Instala direto no celular' },
      { value: '1v1', label: 'Modo Dupla espelhado' },
    ],
    demo: {
      liveLabel: 'Teste ao vivo',
      tabWorkout: 'Séries',
      tabTimer: 'Timer',
      workoutName: 'Treino A — Peito & Tríceps',
      exercise: 'Supino Inclinado Halter',
      duoToggle: 'Dupla',
      you: 'Você',
      partner: 'Dupla',
      progression: '+2.5kg vs último',
      tapHint: 'Toque nas séries para testar',
      timerLabel: 'Prancha / Descanso',
      timerStart: 'Iniciar',
      timerPause: 'Pausar',
      cardioSummary: 'Esteira • 20 min • 2.8 km',
    },
    sectionLabel: 'POR DENTRO DO YUEFIT',
    sectionTitle: 'Cada detalhe pensado para o chão da academia.',
    bento: {
      duoTag: '01 • MODO DUPLA',
      duoTitle: 'Treina junto? Registra junto.',
      duoDesc:
        'Ative o modo dupla com um toque na barra inferior. As séries do seu parceiro ficam lado a lado e aparecem automaticamente no histórico dele.',
      progTag: '02 • PROGRESSÃO REAL',
      progTitle: 'Saiba na hora se evoluiu.',
      progDesc:
        'Sem caçar anotação antiga no bloco de notas. O app compara cada série com a sessão anterior e destaca onde você subiu peso ou reps.',
      streakTag: '03 • CONSISTÊNCIA',
      streakTitle: 'Seu ritmo, semana a semana.',
      streakDesc:
        'Calendário mensal limpo para bater o olho na sua sequência e inspecionar qualquer treino passado.',
      shareTag: '04 • COMPARTILHAMENTO',
      shareTitle: 'Treino pago vira card em segundos.',
      shareDesc:
        'Gere cards escuros ou stickers transparentes estilo Strava para os Stories, ou exporte sua ficha inteira em PNG para imprimir.',
      sharePills: ['Card Stories', 'Sticker PNG', 'Modo Impressão'],
      timerTag: '05 • TIMER & CARDIO',
      timerTitle: 'Cronômetro digital e cardio com distância.',
      timerDesc:
        'Timer regressivo ou cronômetro progressivo com alerta visual nos últimos segundos, tela sempre acesa e registro opcional de km no cardio.',
    },
    finalEyebrow: 'PRONTO PARA O PRÓXIMO TREINO?',
    finalTitle: 'Monte sua ficha em minutos e leve o YueFit para a academia hoje.',
    finalCta: 'Criar conta gratuita',
    finalNote: 'Sem cartão. Funciona no iPhone, Android e PC.',
    footerTagline: 'Feito para quem leva o treino a sério.',
  },
  en: {
    login: 'Log in',
    ctaHeader: 'Open App',
    eyebrow: 'PWA • BUILT FOR THE GYM FLOOR',
    heroLine1: 'Ditch the notes.',
    heroLine2: 'Add more weight',
    heroLine3: 'to the bar.',
    heroSubtitle:
      'Designed for one-handed use between sets. Log lifts solo or with a partner, track real progressive overload, and time your rest without leaving the screen.',
    heroPrimaryCta: 'Start for free',
    heroSecondaryCta: 'Explore features',
    stats: [
      { value: '100%', label: 'Free, zero ads' },
      { value: 'PWA', label: 'Installs right on mobile' },
      { value: '1v1', label: 'Mirrored Duo Mode' },
    ],
    demo: {
      liveLabel: 'Interactive preview',
      tabWorkout: 'Sets',
      tabTimer: 'Timer',
      workoutName: 'Workout A — Chest & Triceps',
      exercise: 'Incline Dumbbell Press',
      duoToggle: 'Duo',
      you: 'You',
      partner: 'Partner',
      progression: '+2.5kg vs last',
      tapHint: 'Tap sets to interact',
      timerLabel: 'Plank / Rest',
      timerStart: 'Start',
      timerPause: 'Pause',
      cardioSummary: 'Treadmill • 20 min • 2.8 km',
    },
    sectionLabel: 'INSIDE YUEFIT',
    sectionTitle: 'Every detail engineered for the gym floor.',
    bento: {
      duoTag: '01 • DUO MODE',
      duoTitle: 'Train together, log together.',
      duoDesc:
        'Toggle Duo Mode from the bottom bar. Your partner’s sets sit side by side and sync automatically to their workout history.',
      progTag: '02 • PROGRESSIVE OVERLOAD',
      progTitle: 'Know instantly if you leveled up.',
      progDesc:
        'No more scrolling through messy notes. Every set compares against your last session and highlights weight or rep gains.',
      streakTag: '03 • CONSISTENCY',
      streakTitle: 'Your rhythm, week by week.',
      streakDesc:
        'A clean monthly calendar to glance at your streak and inspect any past session in one tap.',
      shareTag: '04 • SHAREABLE',
      shareTitle: 'Turn finished sessions into cards.',
      shareDesc:
        'Generate dark cards or transparent Stories stickers right after finishing, or export your full routine as a printable PNG.',
      sharePills: ['Stories Card', 'PNG Sticker', 'Print Mode'],
      timerTag: '05 • TIMER & CARDIO',
      timerTitle: 'Digital timer & cardio distance.',
      timerDesc:
        'Countdown or stopwatch with visual proximity alerts, screen wake lock, and optional distance tracking for cardio.',
    },
    finalEyebrow: 'READY FOR YOUR NEXT SESSION?',
    finalTitle: 'Build your routine in minutes and take YueFit to the gym today.',
    finalCta: 'Create free account',
    finalNote: 'No card required. Works on iPhone, Android & desktop.',
    footerTagline: 'Built for people who take training seriously.',
  },
}

function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-7'
      } ${className}`}
    >
      {children}
    </div>
  )
}

export default function LandingPage() {
  const [lang, setLang] = useState<Lang>('pt')
  const [demoTab, setDemoTab] = useState<DemoTab>('workout')
  const [demoDuo, setDemoDuo] = useState(true)
  const [completedSets, setCompletedSets] = useState<number[]>([0, 1])
  const [timerSec, setTimerSec] = useState(12)
  const [timerRunning, setTimerRunning] = useState(false)

  const t = CONTENT[lang]

  useEffect(() => {
    if (!timerRunning) return
    const id = setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [timerRunning])

  const toggleDemoSet = (idx: number) => {
    setCompletedSets((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    )
  }

  const demoSets = [
    { weight: '30', reps: '12', pWeight: '22', pReps: '12' },
    { weight: '32', reps: '10', pWeight: '24', pReps: '10' },
    { weight: '32', reps: '10', pWeight: '24', pReps: '10' },
  ]

  const timerColor =
    timerSec === 0
      ? 'text-red-500'
      : timerRunning && timerSec <= 5
        ? 'text-red-500 animate-timer-shake'
        : timerRunning && timerSec <= 10
          ? 'text-amber-400'
          : 'text-text-primary'

  return (
    <div className="min-h-screen bg-background text-text-primary relative overflow-x-clip selection:bg-accent/30 selection:text-accent">
      {/* Grade técnica sutil no topo */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[520px] opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'linear-gradient(to bottom, black 20%, transparent 100%)',
        }}
      />

      {/* Header */}
      <header className="sticky top-0 z-30 h-18 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-full flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <Logo className="w-8 h-8 group-hover:scale-105 transition-transform duration-300" />
            <span className="font-heading font-extrabold text-xl tracking-[-0.04em] uppercase">
              <span className="text-text-primary">Yue</span>
              <span className="text-accent">Fit</span>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setLang(lang === 'pt' ? 'en' : 'pt')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-border text-xs font-bold text-text-secondary hover:text-text-primary hover:border-white/20 active:scale-95 transition-all cursor-pointer"
              title={lang === 'pt' ? 'Switch to English' : 'Mudar para Português'}
            >
              <Globe className="w-3.5 h-3.5 text-accent" />
              <span>{lang === 'pt' ? 'EN' : 'PT'}</span>
            </button>

            <Link
              href="/login"
              className="px-3.5 py-2 text-xs sm:text-sm font-bold text-text-secondary hover:text-text-primary transition-colors"
            >
              {t.login}
            </Link>

            <Link
              href="/login"
              className="px-4 py-2 bg-accent text-[#030407] rounded-full text-xs sm:text-sm font-black hover:brightness-110 active:scale-95 transition-all shadow-neon"
            >
              {t.ctaHeader}
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8">
        {/* Hero Assimétrico */}
        <section className="pt-12 pb-16 sm:pt-20 sm:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Coluna Esquerda: Editorial */}
          <div className="lg:col-span-7 space-y-6">
            <Reveal>
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-text-secondary">
                <span className="w-2 h-2 rounded-full bg-accent shadow-neon" />
                {t.eyebrow}
              </div>
            </Reveal>

            <Reveal delay={80}>
              <h1 className="font-display-dramatic text-5xl sm:text-6xl lg:text-[4.25rem] tracking-tight leading-[0.98] text-text-primary">
                <span className="block text-text-secondary/70">{t.heroLine1}</span>
                <span className="block text-accent">{t.heroLine2}</span>
                <span className="block">{t.heroLine3}</span>
              </h1>
            </Reveal>

            <Reveal delay={160}>
              <p className="text-sm sm:text-lg text-text-secondary max-w-xl leading-relaxed">
                {t.heroSubtitle}
              </p>
            </Reveal>

            <Reveal delay={220}>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/login"
                  className="px-7 py-4 bg-accent text-[#030407] rounded-full font-black text-sm sm:text-base flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all shadow-neon"
                >
                  {t.heroPrimaryCta}
                  <ArrowRight className="w-4 h-4 stroke-[2.6]" />
                </Link>
                <a
                  href="#recursos"
                  className="px-7 py-4 bg-surface border border-border text-text-primary rounded-full font-bold text-sm sm:text-base flex items-center justify-center gap-2 hover:bg-surface-hover hover:border-white/20 active:scale-[0.98] transition-all"
                >
                  {t.heroSecondaryCta}
                  <ArrowUpRight className="w-4 h-4 text-text-secondary" />
                </a>
              </div>
            </Reveal>

            {/* Métricas secas em linha */}
            <Reveal delay={280}>
              <div className="pt-6 mt-2 border-t border-border grid grid-cols-3 gap-4 max-w-lg">
                {t.stats.map((item, idx) => (
                  <div key={idx}>
                    <p className="metric-numeral text-xl sm:text-2xl font-black text-text-primary">
                      {item.value}
                    </p>
                    <p className="text-[11px] sm:text-xs text-text-secondary mt-0.5 leading-snug">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>

          {/* Coluna Direita: Mini-App Interativo */}
          <div className="lg:col-span-5">
            <Reveal delay={180}>
              <div className="relative rounded-[2.25rem] bg-surface border border-white/10 p-5 shadow-2xl overflow-hidden">
                <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-secondary/25 blur-3xl pointer-events-none" />

                {/* Barra superior do mockup */}
                <div className="relative z-10 flex items-center justify-between gap-2 pb-4 border-b border-border">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-accent animate-pulse shrink-0" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-text-secondary truncate">
                      {t.demo.liveLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 p-1 rounded-full bg-background border border-border shrink-0">
                    <button
                      type="button"
                      onClick={() => setDemoTab('workout')}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                        demoTab === 'workout'
                          ? 'bg-secondary text-white'
                          : 'text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {t.demo.tabWorkout}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDemoTab('timer')}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                        demoTab === 'timer'
                          ? 'bg-secondary text-white'
                          : 'text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {t.demo.tabTimer}
                    </button>
                  </div>
                </div>

                {/* Conteúdo do Mini-App */}
                <div className="relative z-10 pt-4 min-h-[300px] flex flex-col justify-between">
                  {demoTab === 'workout' ? (
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-secondary">
                            {t.demo.workoutName}
                          </p>
                          <h3 className="font-heading font-bold text-base text-text-primary mt-0.5">
                            {t.demo.exercise}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => setDemoDuo((prev) => !prev)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all active:scale-95 cursor-pointer shrink-0 ${
                            demoDuo
                              ? 'bg-secondary border-white/15 text-accent'
                              : 'bg-background border-border text-text-secondary'
                          }`}
                        >
                          <Users className="w-3 h-3" />
                          {t.demo.duoToggle}
                        </button>
                      </div>

                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-bold">
                        <TrendingUp className="w-3 h-3" />
                        {t.demo.progression}
                      </div>

                      {/* Séries clicáveis */}
                      <div className="space-y-2">
                        {demoSets.map((s, idx) => {
                          const done = completedSets.includes(idx)
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => toggleDemoSet(idx)}
                              className={`w-full rounded-2xl border p-2.5 flex items-center justify-between gap-2 transition-all duration-200 cursor-pointer text-left ${
                                done
                                  ? 'bg-background/90 border-accent/40'
                                  : 'bg-background/40 border-border hover:border-white/20'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black transition-colors ${
                                    done
                                      ? 'bg-accent text-[#030407]'
                                      : 'bg-surface border border-border text-text-secondary'
                                  }`}
                                >
                                  {done ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : idx + 1}
                                </span>

                                <div>
                                  <span className="text-[9px] uppercase font-bold tracking-wider text-text-secondary block">
                                    {t.demo.you}
                                  </span>
                                  <span className="metric-numeral text-xs font-bold text-text-primary">
                                    {s.weight}kg × {s.reps}
                                  </span>
                                </div>
                              </div>

                              <div
                                className={`overflow-hidden transition-all duration-300 ${
                                  demoDuo ? 'max-w-[120px] opacity-100' : 'max-w-0 opacity-0'
                                }`}
                              >
                                <div className="pl-3 border-l border-border text-right whitespace-nowrap">
                                  <span className="text-[9px] uppercase font-bold tracking-wider text-accent block">
                                    {t.demo.partner}
                                  </span>
                                  <span className="metric-numeral text-xs font-bold text-accent">
                                    {s.pWeight}kg × {s.pReps}
                                  </span>
                                </div>
                              </div>
                            </button>
                          )
                        })}
                      </div>

                      {/* Resumo Cardio */}
                      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-secondary/20 border border-secondary/40 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-bold text-text-primary">
                          <HeartPulse className="w-3.5 h-3.5 text-accent" />
                          Cardio
                        </span>
                        <span className="metric-numeral text-[11px] text-accent">
                          {t.demo.cardioSummary}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-4 space-y-5">
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-text-secondary">
                        {t.demo.timerLabel}
                      </span>

                      <div
                        className={`font-mono tabular-nums font-black text-6xl tracking-[0.08em] transition-colors ${timerColor}`}
                      >
                        00:{String(timerSec).padStart(2, '0')}
                      </div>

                      <div className="flex items-center gap-2">
                        {[12, 30, 60].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => {
                              setTimerRunning(false)
                              setTimerSec(sec)
                            }}
                            className={`px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                              timerSec === sec
                                ? 'bg-accent text-[#030407] border-accent'
                                : 'bg-background border-border text-text-secondary hover:text-text-primary'
                            }`}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (timerSec === 0) setTimerSec(12)
                          setTimerRunning((prev) => !prev)
                        }}
                        className="w-full py-3 rounded-full bg-accent text-[#030407] font-black text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] shadow-neon transition-all cursor-pointer"
                      >
                        {timerRunning ? (
                          <>
                            <Pause className="w-4 h-4 fill-current" />
                            {t.demo.timerPause}
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 fill-current" />
                            {t.demo.timerStart}
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  <p className="text-[11px] text-text-secondary/70 text-center pt-4">
                    {t.demo.tapHint}
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Bento Grid Assimétrico */}
        <section id="recursos" className="py-16 sm:py-24 border-t border-border">
          <Reveal>
            <div className="max-w-2xl mb-12">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent mb-3">
                {t.sectionLabel}
              </p>
              <h2 className="font-display-dramatic text-3xl sm:text-5xl text-text-primary leading-[1.04]">
                {t.sectionTitle}
              </h2>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Card 1: Modo Dupla (7 cols) */}
            <Reveal className="md:col-span-7">
              <div className="h-full rounded-[2rem] bg-surface border border-border hover:border-white/15 p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors">
                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                    {t.bento.duoTag}
                  </span>
                  <h3 className="font-heading font-bold text-xl sm:text-2xl text-text-primary">
                    {t.bento.duoTitle}
                  </h3>
                  <p className="text-sm text-text-secondary leading-relaxed max-w-md">
                    {t.bento.duoDesc}
                  </p>
                </div>

                {/* Mini artefato visual */}
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <div className="rounded-2xl bg-background border border-border p-3.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                      {t.demo.you}
                    </span>
                    <p className="metric-numeral text-lg font-black text-text-primary mt-1">
                      80kg <span className="text-xs text-text-secondary">× 10</span>
                    </p>
                  </div>
                  <div className="rounded-2xl bg-secondary/20 border border-secondary/50 p-3.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-accent flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {t.demo.partner}
                    </span>
                    <p className="metric-numeral text-lg font-black text-accent mt-1">
                      60kg <span className="text-xs text-accent/70">× 12</span>
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Card 2: Progressão (5 cols) */}
            <Reveal delay={80} className="md:col-span-5">
              <div className="h-full rounded-[2rem] bg-surface border border-border hover:border-white/15 p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors">
                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                    {t.bento.progTag}
                  </span>
                  <h3 className="font-heading font-bold text-xl sm:text-2xl text-text-primary">
                    {t.bento.progTitle}
                  </h3>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {t.bento.progDesc}
                  </p>
                </div>

                <div className="rounded-2xl bg-background border border-border p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-text-primary">Remada Curvada</p>
                    <p className="metric-numeral text-xs text-text-secondary mt-0.5">
                      50kg → 55kg
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold">
                    <TrendingUp className="w-3.5 h-3.5" />
                    +10%
                  </span>
                </div>
              </div>
            </Reveal>

            {/* Card 3: Consistência (5 cols) */}
            <Reveal delay={60} className="md:col-span-5">
              <div className="h-full rounded-[2rem] bg-surface border border-border hover:border-white/15 p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors">
                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                    {t.bento.streakTag}
                  </span>
                  <h3 className="font-heading font-bold text-xl sm:text-2xl text-text-primary">
                    {t.bento.streakTitle}
                  </h3>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {t.bento.streakDesc}
                  </p>
                </div>

                {/* Mini strip semanal */}
                <div className="grid grid-cols-7 gap-1.5">
                  {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((day, idx) => {
                    const active = idx < 5 && idx !== 2
                    return (
                      <div
                        key={idx}
                        className={`rounded-xl py-2.5 flex flex-col items-center gap-1 border ${
                          active
                            ? 'bg-accent/15 border-accent/40 text-accent'
                            : 'bg-background border-border text-text-secondary/50'
                        }`}
                      >
                        <span className="text-[10px] font-bold">{day}</span>
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            active ? 'bg-accent' : 'bg-white/10'
                          }`}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            </Reveal>

            {/* Card 4: Compartilhamento (7 cols) */}
            <Reveal delay={120} className="md:col-span-7">
              <div className="h-full rounded-[2rem] bg-surface border border-border hover:border-white/15 p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors">
                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                    {t.bento.shareTag}
                  </span>
                  <h3 className="font-heading font-bold text-xl sm:text-2xl text-text-primary">
                    {t.bento.shareTitle}
                  </h3>
                  <p className="text-sm text-text-secondary leading-relaxed max-w-lg">
                    {t.bento.shareDesc}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-background border border-border text-xs font-bold text-text-primary">
                    <Share2 className="w-3.5 h-3.5 text-accent" />
                    {t.bento.sharePills[0]}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-background border border-border text-xs font-bold text-text-primary">
                    <Flame className="w-3.5 h-3.5 text-accent" />
                    {t.bento.sharePills[1]}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-background border border-border text-xs font-bold text-text-primary">
                    <Printer className="w-3.5 h-3.5 text-accent" />
                    {t.bento.sharePills[2]}
                  </span>
                </div>
              </div>
            </Reveal>

            {/* Card 5: Timer & Cardio (12 cols - faixa horizontal) */}
            <Reveal delay={80} className="md:col-span-12">
              <div className="rounded-[2rem] bg-surface border border-border hover:border-white/15 p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6 transition-colors">
                <div className="space-y-2 max-w-xl">
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                    {t.bento.timerTag}
                  </span>
                  <h3 className="font-heading font-bold text-xl sm:text-2xl text-text-primary">
                    {t.bento.timerTitle}
                  </h3>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {t.bento.timerDesc}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="rounded-2xl bg-background border border-border px-4 py-3 flex items-center gap-2.5">
                    <Timer className="w-5 h-5 text-accent" />
                    <span className="font-mono font-black text-xl tracking-wider text-text-primary">
                      01:00
                    </span>
                  </div>
                  <div className="rounded-2xl bg-background border border-border px-4 py-3 flex items-center gap-2.5">
                    <HeartPulse className="w-5 h-5 text-accent" />
                    <span className="metric-numeral text-sm font-bold text-text-primary">
                      5.0 km
                    </span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* CTA Final Editorial */}
        <section className="py-16 sm:py-24 border-t border-border">
          <Reveal>
            <div className="relative rounded-[2.25rem] bg-surface border border-secondary/60 p-8 sm:p-12 overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-secondary/25 blur-3xl pointer-events-none" />

              <div className="relative z-10 max-w-xl space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
                  {t.finalEyebrow}
                </p>
                <h2 className="font-display-dramatic text-3xl sm:text-4xl text-text-primary leading-[1.06]">
                  {t.finalTitle}
                </h2>
                <p className="text-xs sm:text-sm text-text-secondary inline-flex items-center gap-1.5 pt-1">
                  <Smartphone className="w-4 h-4 text-accent" />
                  {t.finalNote}
                </p>
              </div>

              <div className="relative z-10 shrink-0">
                <Link
                  href="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 bg-accent text-[#030407] rounded-full font-black text-sm sm:text-base hover:brightness-110 active:scale-[0.98] transition-all shadow-neon"
                >
                  <Dumbbell className="w-4 h-4 stroke-[2.5]" />
                  {t.finalCta}
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-secondary">
          <div className="flex items-center gap-2">
            <Logo className="w-5 h-5" />
            <span className="font-heading font-extrabold text-sm tracking-[-0.04em] uppercase">
              <span className="text-text-primary">Yue</span>
              <span className="text-accent">Fit</span>
            </span>
          </div>
          <p>{t.footerTagline}</p>
        </div>
      </footer>
    </div>
  )
}