import 'server-only';

import { cookies } from 'next/headers';
import type {
  ActiveProfileCookie,
  AvailableProfile,
  ProfileRole,
} from './types';

const ACTIVE_PROFILE_COOKIE = 'yf_active';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

const VALID_ROLES: ReadonlySet<string> = new Set<ProfileRole>([
  'super_admin',
  'admin',
  'personal',
  'student',
]);

function isProfileRole(value: unknown): value is ProfileRole {
  return typeof value === 'string' && VALID_ROLES.has(value);
}

function parseActiveProfileCookie(raw: string): ActiveProfileCookie | null {
  try {
    const parsed: unknown = JSON.parse(raw);

    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }

    const record = parsed as Record<string, unknown>;
    const { role, slug } = record;

    if (!isProfileRole(role)) {
      return null;
    }

    if (role === 'super_admin') {
      if (slug !== null) {
        return null;
      }
      return { role, slug: null };
    }

    if (typeof slug !== 'string' || slug.trim().length === 0) {
      return null;
    }

    return { role, slug };
  } catch {
    return null;
  }
}

export async function setActiveProfile(params: {
  role: ProfileRole;
  slug: string | null;
}): Promise<void> {
  const cookieStore = await cookies();
  const payload: ActiveProfileCookie = {
    role: params.role,
    slug: params.role === 'super_admin' ? null : params.slug,
  };

  cookieStore.set(ACTIVE_PROFILE_COOKIE, JSON.stringify(payload), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ONE_YEAR_SECONDS,
  });
}

export async function getActiveProfileCookie(): Promise<ActiveProfileCookie | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(ACTIVE_PROFILE_COOKIE)?.value;

  if (!raw) {
    return null;
  }

  return parseActiveProfileCookie(raw);
}

export function resolveActiveProfile(
  profiles: AvailableProfile[],
  cookie: ActiveProfileCookie | null
): AvailableProfile | null {
  if (!cookie) {
    return null;
  }

  const matched = profiles.find(
    (profile) =>
      profile.role === cookie.role && profile.gymSlug === cookie.slug
  );

  return matched ?? null;
}