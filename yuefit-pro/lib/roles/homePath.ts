import type { AvailableProfile } from './types';

export function getHomePath(p: AvailableProfile): string {
  if (p.role === 'super_admin') {
    return '/super-admin';
  }

  if (!p.gymSlug) {
    return '/hub';
  }

  switch (p.role) {
    case 'admin':
      return `/${p.gymSlug}/admin`;
    case 'personal':
      return `/${p.gymSlug}/trainer`;
    case 'student':
      return `/${p.gymSlug}/student`;
  }
}