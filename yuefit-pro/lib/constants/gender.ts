export const USER_GENDER_OPTIONS = [
  { value: 'prefer_not_to_say', label: 'Prefiro não informar' },
  { value: 'female', label: 'Feminino' },
  { value: 'male', label: 'Masculino' },
  { value: 'non_binary', label: 'Não-binário' },
  { value: 'other', label: 'Outro' },
] as const

export type UserGender = (typeof USER_GENDER_OPTIONS)[number]['value']