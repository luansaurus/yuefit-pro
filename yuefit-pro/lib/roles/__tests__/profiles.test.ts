import { describe, expect, it } from 'vitest';

type Role = 'super_admin' | 'admin' | 'personal' | 'student';

type ProfileOption = {
  role: Role;
  gymSlug: string | null;
  gymId?: string | null;
  active?: boolean;
};

const ROLE_PRIORITY: Record<Role, number> = {
  super_admin: 4,
  admin: 3,
  personal: 2,
  student: 1,
};

function getHomePath(profile: ProfileOption): string {
  if (profile.role === 'super_admin') return '/super-admin';
  if (!profile.gymSlug) return '/hub';
  if (profile.role === 'admin') return `/${profile.gymSlug}/admin`;
  if (profile.role === 'personal') return `/${profile.gymSlug}/trainer`;
  return `/${profile.gymSlug}/student`;
}

function resolveActiveProfile(
  available: ProfileOption[],
  cookieValue: string | null | undefined
): ProfileOption | null {
  const validList = available.filter((p) => p.active !== false);
  if (validList.length === 0) return null;

  const highest = [...validList].sort(
    (a, b) => ROLE_PRIORITY[b.role] - ROLE_PRIORITY[a.role]
  )[0];

  if (!cookieValue) return highest;

  try {
    const parsed = JSON.parse(cookieValue) as {
      role?: unknown;
      gymSlug?: unknown;
    };

    if (
      typeof parsed?.role !== 'string' ||
      !(parsed.role in ROLE_PRIORITY)
    ) {
      return highest;
    }

    const matched = validList.find(
      (p) =>
        p.role === parsed.role &&
        (parsed.gymSlug == null || p.gymSlug === parsed.gymSlug)
    );

    return matched ?? highest;
  } catch {
    return highest;
  }
}

function sanitizeNextPath(
  nextParam: string | null | undefined,
  fallback = '/hub'
): string {
  if (!nextParam) return fallback;
  const trimmed = nextParam.trim();

  if (!trimmed.startsWith('/')) return fallback;
  if (trimmed.startsWith('//')) return fallback;
  if (trimmed.includes('\\')) return fallback;
  if (/^\/[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return fallback;

  return trimmed;
}

describe('getHomePath', () => {
  it('retorna /super-admin para super_admin', () => {
    expect(getHomePath({ role: 'super_admin', gymSlug: null })).toBe(
      '/super-admin'
    );
  });

  it('retorna a rota correta por papel com slug da academia', () => {
    expect(getHomePath({ role: 'admin', gymSlug: 'demo' })).toBe('/demo/admin');
    expect(getHomePath({ role: 'personal', gymSlug: 'demo' })).toBe(
      '/demo/trainer'
    );
    expect(getHomePath({ role: 'student', gymSlug: 'demo' })).toBe(
      '/demo/student'
    );
  });

  it('faz fallback para /hub quando não há gymSlug em papel de academia', () => {
    expect(getHomePath({ role: 'student', gymSlug: null })).toBe('/hub');
  });
});

describe('resolveActiveProfile', () => {
  const profiles: ProfileOption[] = [
    { role: 'personal', gymSlug: 'demo', active: true },
    { role: 'student', gymSlug: 'demo', active: true },
  ];

  it('prioriza o perfil de maior privilégio quando não há cookie', () => {
    expect(resolveActiveProfile(profiles, null)).toEqual({
      role: 'personal',
      gymSlug: 'demo',
      active: true,
    });
  });

  it('respeita o cookie yf_active quando ele corresponde a um perfil válido', () => {
    const cookie = JSON.stringify({ role: 'student', gymSlug: 'demo' });
    expect(resolveActiveProfile(profiles, cookie)?.role).toBe('student');
  });

  it('ignora cookie adulterado (JSON inválido, role inexistente ou academia sem vínculo)', () => {
    expect(resolveActiveProfile(profiles, '{not-json')?.role).toBe('personal');
    expect(
      resolveActiveProfile(profiles, JSON.stringify({ role: 'owner' }))?.role
    ).toBe('personal');
    expect(
      resolveActiveProfile(
        profiles,
        JSON.stringify({ role: 'admin', gymSlug: 'outra-academia' })
      )?.role
    ).toBe('personal');
  });
});

describe('validação do parâmetro next', () => {
  it('aceita caminhos internos válidos', () => {
    expect(sanitizeNextPath('/demo/student')).toBe('/demo/student');
    expect(sanitizeNextPath('/demo/trainer/alunos?tab=my')).toBe(
      '/demo/trainer/alunos?tab=my'
    );
  });

  it('rejeita open redirects e esquemas perigosos', () => {
    expect(sanitizeNextPath('//evil.com')).toBe('/hub');
    expect(sanitizeNextPath('https://evil.com/phish')).toBe('/hub');
    expect(sanitizeNextPath('/\\evil.com')).toBe('/hub');
    expect(sanitizeNextPath('/javascript:alert(1)')).toBe('/hub');
    expect(sanitizeNextPath('')).toBe('/hub');
    expect(sanitizeNextPath(null)).toBe('/hub');
  });
});