'use client'

import { Activity, BarChart3, Clock, Users } from 'lucide-react'

export type AccessLogRow = {
  id: string
  user_id: string
  gym_id: string | null
  event_type: string
  created_at: string
  users: { name: string; email: string | null } | null
  gyms: { name: string } | null
}

export default function AnalyticsTab({ logs }: { logs: AccessLogRow[] }) {
  // Ranking de quem mais acessou
  const countsMap = new Map<
    string,
    { name: string; email: string; count: number; lastAccess: string }
  >()

  for (const log of logs) {
    const existing = countsMap.get(log.user_id)
    if (existing) {
      existing.count += 1
    } else {
      countsMap.set(log.user_id, {
        name: log.users?.name || 'Usuário',
        email: log.users?.email || '',
        count: 1,
        lastAccess: log.created_at,
      })
    }
  }

  const ranking = Array.from(countsMap.values()).sort((a, b) => b.count - a.count)

  return (
    <div className="space-y-5">
      {/* Ranking de acessos */}
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-accent" />
            Mais Ativos
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Total de acessos registrados por usuário
          </p>
        </div>

        {ranking.length === 0 ? (
          <p className="text-xs text-text-secondary py-6 text-center">
            Nenhum acesso registrado ainda.
          </p>
        ) : (
          <div className="space-y-2.5">
            {ranking.slice(0, 10).map((item, idx) => (
              <div
                key={item.email + idx}
                className="p-3.5 rounded-2xl border border-border bg-background/60 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-accent/15 text-accent font-bold text-xs flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{item.name}</p>
                    <p className="text-xs text-text-secondary truncate">{item.email}</p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="metric-numeral text-lg text-accent leading-none">
                    {item.count}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-text-secondary">
                    acessos
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Histórico recente */}
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-heading font-bold text-text-primary flex items-center gap-2">
            <Clock className="w-5 h-5 text-accent" />
            Acessos Recentes
          </h2>
          <p className="text-xs text-text-secondary mt-0.5">
            Últimas entradas no sistema
          </p>
        </div>

        {logs.length === 0 ? (
          <p className="text-xs text-text-secondary py-6 text-center">
            Sem histórico recente.
          </p>
        ) : (
          <div className="space-y-2">
            {logs.slice(0, 20).map((log) => (
              <div
                key={log.id}
                className="px-3.5 py-2.5 rounded-xl border border-border bg-background/50 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5 text-accent shrink-0" />
                  <span className="font-semibold truncate">
                    {log.users?.name || 'Usuário'}
                  </span>
                  {log.gyms?.name && (
                    <span className="text-text-secondary truncate">
                      • {log.gyms.name}
                    </span>
                  )}
                </div>
                <span className="text-text-secondary shrink-0">
                  {new Date(log.created_at).toLocaleString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}