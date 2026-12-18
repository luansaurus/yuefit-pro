export type FinanceScope =
  | { type: 'gym'; gymId: string }
  | { type: 'trainer'; gymId: string; trainerId: string };