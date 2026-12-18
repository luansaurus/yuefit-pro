import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import {
  Building2,
  ChevronRight,
  Dumbbell,
  LogOut,
  ShieldCheck,
  User,
  UserCog,
} from 'lucide-react';
import Logo from '@/components/Logo';
import { createClient } from '@/lib/supabase/server';
import {
  getActiveProfileCookie,
  resolveActiveProfile,
} from '@/lib/roles/activeProfile';
import { switchProfile } from '@/lib/roles/actions';
import { getAvailableProfiles } from '@/lib/roles/getAvailableProfiles';
import { getHomePath } from '@/lib/roles/homePath';
import type { AvailableProfile, ProfileRole } from '@/lib/roles/types';

export const instant = false;

const ROLE_META: Record<
  Exclude<ProfileRole, 'super_admin'>,
  { label: string; description: string; icon: typeof User }
> = {
  admin: {
    label: 'Administrador',
    description: 'Gestão da academia, membros e configurações',
    icon: UserCog,
  },
  personal: {
    label: 'Personal Trainer',
    description: 'Gestão de alunos, treinos e acompanhamento',
    icon: Dumbbell,
  },
  student: {
    label: 'Aluno',
    description: 'Seus treinos, histórico e evolução',
    icon: User,
  },
};

type GymGroup = {
  gymId: string;
  gymSlug: string;
  gymName: string;
  gymLogoUrl: string | null;
  profiles: AvailableProfile[];
};

async function handleSignOut() {
  'use server';
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}

export default async function HubPage() {
  await connection();

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login');
  }

  const [profiles, activeCookie] = await Promise.all([
    getAvailableProfiles(user.id),
    getActiveProfileCookie(),
  ]);

  // Convidado que ainda não concluiu o cadastro: vai direto criar a senha na academia do convite
  if (profiles.length === 0) {
    const { data: pending } = await supabase
      .from('users')
      .select('onboarding_completed')
      .eq('id', user.id)
      .maybeSingle();
    const inviteSlug = user.user_metadata?.invite_gym_slug;
    if (
      pending &&
      !pending.onboarding_completed &&
      typeof inviteSlug === 'string' &&
      /^[a-z0-9-]+$/i.test(inviteSlug)
    ) {
      redirect(`/${inviteSlug}/onboarding?invite=1`);
    }
  }

  if (profiles.length === 1) {
    redirect(getHomePath(profiles[0]));
  }

  const lastUsed = resolveActiveProfile(profiles, activeCookie);

  const superAdminProfile = profiles.find((p) => p.role === 'super_admin');
  const gymProfiles = profiles.filter((p) => p.role !== 'super_admin');

  const gymGroupsMap = new Map<string, GymGroup>();
  for (const profile of gymProfiles) {
    if (!profile.gymId || !profile.gymSlug || !profile.gymName) {
      continue;
    }

    const existing = gymGroupsMap.get(profile.gymId);
    if (existing) {
      existing.profiles.push(profile);
    } else {
      gymGroupsMap.set(profile.gymId, {
        gymId: profile.gymId,
        gymSlug: profile.gymSlug,
        gymName: profile.gymName,
        gymLogoUrl: profile.gymLogoUrl,
        profiles: [profile],
      });
    }
  }

  const gymGroups = Array.from(gymGroupsMap.values());

  const isLastUsed = (profile: AvailableProfile): boolean =>
    lastUsed !== null &&
    lastUsed.role === profile.role &&
    lastUsed.gymSlug === profile.gymSlug;

  return (
    <div className="min-h-screen bg-background text-text-primary flex flex-col">
      <header className="w-full border-b border-border bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background">
              <Logo className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">YueFit Pro</span>
          </div>

          <form action={handleSignOut}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-medium text-text-secondary transition hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sair</span>
            </button>
          </form>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-10 sm:px-6">
        {profiles.length === 0 ? (
          <div className="mx-auto my-auto flex max-w-md flex-col items-center rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
              <Building2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-semibold text-text-primary">
              Você ainda não participa de nenhuma academia
            </h1>
            <p className="mt-2 text-sm text-text-secondary">
              Peça um convite ao administrador da sua academia ou entre com outra conta.
            </p>
            <form action={handleSignOut} className="mt-6 w-full">
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-[#030407] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sair</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                Para onde você quer ir?
              </h1>
              <p className="mt-1.5 text-sm text-text-secondary">
                Escolha o perfil que deseja acessar agora.
              </p>
            </div>

            {superAdminProfile && (
              <section aria-labelledby="super-admin-heading" className="space-y-3">
                <h2
                  id="super-admin-heading"
                  className="text-xs font-semibold uppercase tracking-wider text-text-secondary"
                >
                  Administração global
                </h2>

                <form action={switchProfile.bind(null, 'super_admin', null)}>
                  <button
                    type="submit"
                    className="group flex w-full items-center justify-between gap-4 rounded-2xl border-2 border-accent bg-surface p-5 text-left transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-[#030407]">
                        <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-semibold text-text-primary">
                            Super Admin
                          </span>
                          {isLastUsed(superAdminProfile) && (
                            <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-medium text-accent">
                              Último usado
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-sm text-text-secondary">
                          Painel global de academias, usuários e plataforma
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-text-secondary transition group-hover:translate-x-0.5 group-hover:text-text-primary"
                      aria-hidden="true"
                    />
                  </button>
                </form>
              </section>
            )}

            {gymGroups.length > 0 && (
              <section aria-labelledby="gyms-heading" className="space-y-6">
                <h2
                  id="gyms-heading"
                  className="text-xs font-semibold uppercase tracking-wider text-text-secondary"
                >
                  Suas academias
                </h2>

                <div className="space-y-6">
                  {gymGroups.map((group) => (
                    <div
                      key={group.gymId}
                      className="space-y-4 rounded-2xl border border-border bg-surface p-5"
                    >
                      <div className="flex items-center gap-3 border-b border-border pb-3">
                        {group.gymLogoUrl ? (
                          <img
                            src={group.gymLogoUrl}
                            alt={`Logo da ${group.gymName}`}
                            className="h-10 w-10 rounded-xl border border-border object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                            <Building2 className="h-5 w-5" aria-hidden="true" />
                          </div>
                        )}
                        <div>
                          <h3 className="text-base font-semibold text-text-primary">
                            {group.gymName}
                          </h3>
                          <p className="text-xs text-text-secondary">
                            /{group.gymSlug}
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {group.profiles.map((profile) => {
                          if (profile.role === 'super_admin') {
                            return null;
                          }

                          const meta = ROLE_META[profile.role];
                          const Icon = meta.icon;
                          const active = isLastUsed(profile);

                          return (
                            <form
                              key={`${group.gymId}-${profile.role}`}
                              action={switchProfile.bind(
                                null,
                                profile.role,
                                profile.gymSlug
                              )}
                            >
                              <button
                                type="submit"
                                className="group flex h-full w-full flex-col justify-between rounded-2xl border border-border bg-background/60 p-4 text-left transition hover:border-accent hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface cursor-pointer"
                              >
                                <div className="space-y-2.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 text-accent">
                                      <Icon className="h-5 w-5" aria-hidden="true" />
                                    </div>
                                    {active && (
                                      <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-medium text-accent">
                                        Último usado
                                      </span>
                                    )}
                                  </div>
                                  <div>
                                    <p className="font-semibold text-text-primary">
                                      {meta.label}
                                    </p>
                                    <p className="mt-0.5 text-xs text-text-secondary">
                                      {meta.description}
                                    </p>
                                  </div>
                                </div>

                                <div className="mt-4 flex items-center gap-1 text-xs font-medium text-accent">
                                  <span>Acessar</span>
                                  <ChevronRight
                                    className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                                    aria-hidden="true"
                                  />
                                </div>
                              </button>
                            </form>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}