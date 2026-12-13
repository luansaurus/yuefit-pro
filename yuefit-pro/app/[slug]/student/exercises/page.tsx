'use client'

import { useState, useEffect } from 'react'
import { ArrowLeft, Plus, Search, Trash2, Loader2, Dumbbell } from 'lucide-react'
import Link from 'next/link'
import { useToast } from '@/contexts/ToastContext'
import { createClient } from '@/lib/supabase/client'

type DBExercise = {
  id: string
  name: string
  muscle_group: string | null
}

const MUSCLE_GROUPS = ['Peito', 'Costas', 'Pernas', 'Ombros', 'Bíceps', 'Tríceps', 'Abdômen', 'Panturrilhas', 'Cardio', 'Outros']

export default function ExercisesCatalogPage() {
  const [exercises, setExercises] = useState<DBExercise[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const toast = useToast()
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newGroup, setNewGroup] = useState(MUSCLE_GROUPS[0])
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  async function fetchExercises() {
    const { data } = await supabase.from('exercises').select('id, name, muscle_group').order('name')
    if (data) setExercises(data)
    setLoading(false)
  }

  
  useEffect(() => {
    fetchExercises()
  }, [])

  

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    setSaving(true)

    const { error } = await supabase.from('exercises').insert({
      name: newName.trim(),
      muscle_group: newGroup
    })

    if (!error) {
      setNewName('')
      setIsModalOpen(false)
      fetchExercises()
    } else {
      toast.error('Erro ao salvar exercício.')
    }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja realmente excluir este exercício do banco?')) return
    await supabase.from('exercises').delete().eq('id', id)
    fetchExercises()
  }

  const filteredExercises = exercises.filter(ex => ex.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="min-h-screen bg-background text-text-primary pb-24 relative overflow-hidden">
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] bg-accent/5 blur-[120px] rounded-full pointer-events-none z-0 mix-blend-screen" />

      <header className="bg-background/80 backdrop-blur-xl border-b border-border/50 sticky top-0 z-50 px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-text-secondary hover:text-accent transition-colors">
          <ArrowLeft className="w-5 h-5" />
          <span className="font-bold text-sm">Dashboard</span>
        </Link>
        <h1 className="font-heading font-extrabold text-lg tracking-wide uppercase">Catálogo</h1>
        <div className="w-16"></div>
      </header>

      <main className="max-w-3xl mx-auto px-6 mt-8 relative z-10">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-3xl font-heading font-extrabold text-gradient">Exercícios</h2>
            <p className="text-sm text-text-secondary mt-1">Gerencie a sua base de dados ({exercises.length})</p>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-accent/10 text-accent border border-accent/20 px-5 py-2.5 rounded-full font-bold text-sm hover:bg-accent hover:text-[#09090b] transition-all shadow-neon"
          >
            <Plus className="w-4 h-4" /> Novo
          </button>
        </div>

        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-secondary/50" />
          <input 
            type="text"
            placeholder="Buscar no catálogo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-surface border border-border rounded-2xl pl-12 pr-4 py-4 text-text-primary focus:border-accent outline-none font-medium transition-colors"
          />
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-accent" /></div>
        ) : (
          <div className="space-y-3">
            {filteredExercises.map(ex => (
              <div key={ex.id} className="glass p-4 rounded-2xl flex justify-between items-center border border-border/50 hover:border-accent/30 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-surface-hover flex items-center justify-center border border-border/50 text-text-secondary">
                    <Dumbbell className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-text-primary">{ex.name}</p>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-accent/80">{ex.muscle_group || 'Geral'}</p>
                  </div>
                </div>
                <button onClick={() => handleDelete(ex.id)} className="p-2 text-text-secondary/50 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {filteredExercises.length === 0 && (
              <p className="text-center text-text-secondary py-10">Nenhum exercício encontrado.</p>
            )}
          </div>
        )}

        {/* MODAL DE NOVO EXERCÍCIO */}
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in-up">
            <form onSubmit={handleSave} className="glass w-full max-w-sm rounded-[2rem] p-6 border border-accent/20 shadow-2xl">
              <h3 className="text-xl font-heading font-bold text-text-primary mb-6">Novo Exercício</h3>
              
              <label className="text-xs text-text-secondary uppercase tracking-widest font-bold mb-2 block">Nome</label>
              <input 
                type="text" required autoFocus
                value={newName} onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex: Supino Reto"
                className="w-full bg-background border border-border rounded-xl px-4 py-3 text-text-primary focus:border-accent outline-none font-bold mb-5 transition-colors"
              />

              <label className="text-xs text-text-secondary uppercase tracking-widest font-bold mb-2 block">Grupo Muscular</label>
              <select 
                value={newGroup} onChange={(e) => setNewGroup(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-4 py-3 text-text-primary focus:border-accent outline-none font-bold mb-8 transition-colors appearance-none"
              >
                {MUSCLE_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
              </select>

              <div className="flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 rounded-xl border border-border/50 text-text-secondary font-bold hover:bg-surface-hover transition-colors">
                  Cancelar
                </button>
                <button type="submit" disabled={saving || !newName.trim()} className="flex-1 py-3 bg-accent text-[#09090b] rounded-xl font-bold flex justify-center items-center hover:brightness-110 disabled:opacity-50 transition-all shadow-neon">
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}