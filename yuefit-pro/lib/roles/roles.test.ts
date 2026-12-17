import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { resolveActiveProfile } from './activeProfile';
import { getHomePath } from './homePath';
import type { AvailableProfile } from './types';

const sampleProfiles: AvailableProfile[] = [
  {
    role: 'personal',
    gymId: 'gym-1',
    gymSlug: 'iron-house',
    gymName: 'Iron House',
    gymLogoUrl: null,
  },
  {
    role: 'student',
    gymId: 'gym-1',
    gymSlug: 'iron-house',
    gymName: 'Iron House',
    gymLogoUrl: null,
  },
];

describe('resolveActiveProfile', () => {
  it('retorna o perfil quando o cookie corresponde a um perfil disponível', () => {
    const resolved = resolveActiveProfile(sampleProfiles, {
      role: 'personal',
      slug: 'iron-house',
    });

    expect(resolved).toEqual(sampleProfiles[0]);
  });

  it('ignora cookie forjado para papel que o usuário não possui', () => {
    const resolved = resolveActiveProfile(sampleProfiles, {
      role: 'admin',
      slug: 'iron-house',
    });

    expect(resolved).toBeNull();
  });

  it('ignora cookie forjado para super_admin quando o usuário não é super_admin', () => {
    const resolved = resolveActiveProfile(sampleProfiles, {
      role: 'super_admin',
      slug: null,
    });

    expect(resolved).toBeNull();
  });

  it('ignora cookie forjado para academia em que o usuário não tem vínculo', () => {
    const resolved = resolveActiveProfile(sampleProfiles, {
      role: 'personal',
      slug: 'outra-academia',
    });

    expect(resolved).toBeNull();
  });

  it('retorna null quando o cookie é null', () => {
    expect(resolveActiveProfile(sampleProfiles, null)).toBeNull();
  });
});

describe('getHomePath', () => {
  it('retorna /super-admin para super_admin', () => {
    expect(
      getHomePath({
        role: 'super_admin',
        gymId: null,
        gymSlug: null,
        gymName: null,
        gymLogoUrl: null,
      })
    ).toBe('/super-admin');
  });

  it('retorna /{slug}/admin para admin', () => {
    expect(
      getHomePath({
        role: 'admin',
        gymId: 'gym-1',
        gymSlug: 'iron-house',
        gymName: 'Iron House',
        gymLogoUrl: null,
      })
    ).toBe('/iron-house/admin');
  });

  it('retorna /{slug}/trainer para personal', () => {
    expect(getHomePath(sampleProfiles[0])).toBe('/iron-house/trainer');
  });

  it('retorna /{slug}/student para student', () => {
    expect(getHomePath(sampleProfiles[1])).toBe('/iron-house/student');
  });
});