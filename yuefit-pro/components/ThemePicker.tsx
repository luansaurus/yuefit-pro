'use client'

import { useRouter } from 'next/navigation'
import { Check, Palette } from 'lucide-react'
import { useEffect, useState } from 'react'

type ThemeOption = {
  id: string
  name: string
  bg: string
  secondary: string
  accent: string
}

const THEMES: ThemeOption[] = [
  { id: 'cyber-volt', name: 'Cyber Volt', bg: '#030407', secondary: '#1558c9', accent: '#d4ff24' },
  { id: 'ultraviolet', name: 'Ultraviolet', bg: '#06040a', secondary: '#6d28d9', accent: '#e2ff3b' },
  { id: 'crimson-pulse', name: 'Crimson Pulse', bg: '#070405', secondary: '#be123c', accent: '#ff6b35' },
  { id: 'oceanic-mint', name: 'Oceanic Mint', bg: '#030709', secondary: '#0284c7', accent: '#2ef2b6' },
  { id: 'stealth-gold', name: 'Stealth Gold', bg: '#060606', secondary: '#3f3f46', accent: '#f5c451' },
  { id: 'toxic-emerald', name: 'Toxic Emerald', bg: '#030806', secondary: '#047857', accent: '#a3e635' },
  { id: 'hyper-magenta', name: 'Hyper Magenta', bg: '#080308', secondary: '#9d174d', accent: '#ff2e93' },
  { id: 'arctic-frost', name: 'Arctic Frost', bg: '#03060a', secondary: '#1e40af', accent: '#38bdf8' },
  { id: 'volcanic-amber', name: 'Volcanic Amber', bg: '#080503', secondary: '#9a3412', accent: '#facc15' },
  { id: 'solar-indigo', name: 'Solar Indigo', bg: '#04050c', secondary: '#3730a3', accent: '#bef264' },
  { id: 'plasma-coral', name: 'Plasma Coral', bg: '#080405', secondary: '#9f1239', accent: '#fb7185' },
  { id: 'matrix-cobalt', name: 'Matrix Cobalt', bg: '#030608', secondary: '#1d4ed8', accent: '#4ade80' },
  { id: 'royal-lime', name: 'Royal Lime', bg: '#06040b', secondary: '#5b21b6', accent: '#a3e635' },
  { id: 'copper-cyan', name: 'Copper Cyan', bg: '#070504', secondary: '#7c2d12', accent: '#22d3ee' },
  { id: 'midnight-rose', name: 'Midnight Rose', bg: '#080306', secondary: '#831843', accent: '#f472b6' },
]

export default function ThemePicker() {
  const router = useRouter()
  const [currentTheme, setCurrentTheme] = useState('cyber-volt')

  useEffect(() => {
    const themeCookie = document.cookie
      .split('; ')
      .find((row) => row.startsWith('yuefit-theme='))
    if (themeCookie) {
      const value = themeCookie.split('=')[1]
      setCurrentTheme(value === 'neon-green' ? 'cyber-volt' : value)
    }
  }, [])

  const changeTheme = (themeId: string) => {
    document.cookie = `yuefit-theme=${themeId}; path=/; max-age=31536000`
    document.documentElement.setAttribute('data-theme', themeId)
    setCurrentTheme(themeId)
    router.refresh()
  }

  return (
    <div className="glass p-6 rounded-3xl">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <Palette className="w-5 h-5 text-accent" />
          <h3 className="text-lg font-heading font-bold text-text-primary">Paleta de Cores</h3>
        </div>
        <span className="text-xs font-bold text-text-secondary">{THEMES.length} temas</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {THEMES.map((theme) => {
          const isActive = currentTheme === theme.id
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => changeTheme(theme.id)}
              className={`flex items-center justify-between p-3 rounded-2xl border transition-all text-left ${
                isActive
                  ? 'border-accent/60 bg-surface-hover'
                  : 'border-border bg-surface/60 hover:bg-surface-hover'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-8 h-8 rounded-full overflow-hidden flex border border-white/15 shrink-0"
                  style={{ backgroundColor: theme.bg }}
                >
                  <span className="w-1/2 h-full" style={{ backgroundColor: theme.secondary }} />
                  <span className="w-1/2 h-full" style={{ backgroundColor: theme.accent }} />
                </div>
                <span className="text-xs font-bold text-text-primary truncate">{theme.name}</span>
              </div>

              {isActive && (
                <span className="w-5 h-5 rounded-full bg-accent text-[#030407] flex items-center justify-center shrink-0 ml-2">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}