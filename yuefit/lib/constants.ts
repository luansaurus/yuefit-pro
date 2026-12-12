export const TECHNIQUES = [
  'Padrão',
  'Até a falha',
  'Drop Set',
  'Rest-Pause',
  'Pirâmide',
  'Bi-set',
] as const

export type Technique = (typeof TECHNIQUES)[number]

export const WEEK_DAYS = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
] as const

export const WEEK_DAYS_SHORT = [
  { value: 0, label: 'D' },
  { value: 1, label: 'S' },
  { value: 2, label: 'T' },
  { value: 3, label: 'Q' },
  { value: 4, label: 'Q' },
  { value: 5, label: 'S' },
  { value: 6, label: 'S' },
] as const

export const CARDIO_OPTIONS = [
  'Esteira',
  'Bike',
  'Escada',
  'Elíptico',
  'Caminhada',
  'Corrida',
] as const

export const APP_TIMEZONE = 'America/Sao_Paulo'