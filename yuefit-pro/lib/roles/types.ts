export type ProfileRole = 'super_admin' | 'admin' | 'personal' | 'student';

export type AvailableProfile = {
  role: ProfileRole;
  gymId: string | null;
  gymSlug: string | null;
  gymName: string | null;
  gymLogoUrl: string | null;
};

export type ActiveProfileCookie = {
  role: ProfileRole;
  slug: string | null;
};