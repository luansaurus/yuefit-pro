'use client'

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

type Measurement = {
  date: string
  weight: number
}

export default function WeightChart({ data }: { data: Measurement[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center text-center px-4 rounded-2xl bg-background/40 border border-dashed border-border">
        <p className="text-sm font-bold text-text-primary">Nenhuma medida registrada</p>
        <p className="text-xs text-text-secondary mt-1">
          Adicione seu primeiro registro para acompanhar a evolução.
        </p>
      </div>
    )
  }

  if (data.length === 1) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center text-center px-4 rounded-2xl bg-background/40 border border-dashed border-border">
        <span className="metric-numeral text-4xl text-accent mb-1">
          {data[0].weight} kg
        </span>
        <span className="text-xs font-bold text-text-primary">
          Primeiro registro salvo em {data[0].date}
        </span>
        <span className="text-[11px] text-text-secondary mt-1">
          Adicione mais uma pesagem para gerar o gráfico de evolução.
        </span>
      </div>
    )
  }

  return (
    <div className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="weightAccentFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--theme-accent)" stopOpacity={0.32} />
              <stop offset="95%" stopColor="var(--theme-accent)" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis
            dataKey="date"
            stroke="#94a3b8"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#94a3b8"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            domain={['dataMin - 2', 'dataMax + 2']}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'rgba(255,255,255,0.12)',
              borderRadius: '14px',
              color: '#fafafa',
              fontSize: '12px',
            }}
            itemStyle={{ color: 'var(--theme-accent)', fontWeight: 700 }}
            formatter={(value) => [`${value} kg`, 'Peso']}
          />
          <Area
            type="monotone"
            dataKey="weight"
            name="Peso"
            stroke="var(--theme-accent)"
            strokeWidth={3}
            fill="url(#weightAccentFill)"
            dot={{
              fill: 'var(--theme-bg)',
              stroke: 'var(--theme-accent)',
              strokeWidth: 2,
              r: 4,
            }}
            activeDot={{ r: 6, fill: 'var(--theme-accent)' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}