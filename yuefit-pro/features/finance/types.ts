export type AdminContractRow = {
  id: string;
  student_id: string;
  status: string;
  created_at: string;
  content?: string | null;
  plan_id?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  amount_cents?: number;
  billing_day?: number | null;
};