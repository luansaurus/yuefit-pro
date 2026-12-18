export type TrainerStudentItem = {
  userId: string;
  name: string;
  email: string | null;
  phone: string | null;
  avatarUrl: string | null;
  trainerId: string | null;
  workoutsCount: number;
  lastWorkoutAt: string | null;
  planName?: string | null;
  scheduleDays?: string[];
  scheduleTime?: string | null;
};