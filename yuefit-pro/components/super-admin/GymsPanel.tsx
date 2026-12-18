'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronDown,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Power,
  Search,
  Sparkles,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/contexts/ToastContext';
import { switchProfile } from '@/lib/roles/actions';
import { setAiModuleEntitlement } from '@/lib/super-admin/entitlementActions';
import type { GymRow, MembershipRow, UserRow } from '@/components/admin/types';
import CrudFormModal from '@/components/ui/CrudFormModal';
import SettingToggle from '@/components/ui/SettingToggle';
import CreateGymForm from './CreateGymForm';
import EditGymForm from './EditGymForm';

export type AiEntitlementRow = {
  gym_id: string;
  user_id: string | null;
  enabled: boolean;
  expires_at: string | null;
};

type GymsPanelProps = {
  initialGyms: GymRow[];
  initialUsers: UserRow[];
  initialMemberships: MembershipRow[];
  initialEntitlements: AiEntitlementRow[];
};

function entitlementKey(gymId: string, userId: string | null): string {
  return `${gymId}:${userId ?? 'gym'}`;
}

function toDateInputValue(iso: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

export default function GymsPanel({
  initialGyms,
  initialUsers,
  initialMemberships,
  initialEntitlements,
}: GymsPanelProps) {
  const supabase = createClient();
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [gymSearch, setGymSearch] = useState('');
  const [gyms, setGyms] = useState<GymRow[]>(initialGyms);
  const [memberships, setMemberships] =
    useState<MembershipRow[]>(initialMemberships);
  const [entitlements, setEntitlements] =
    useState<AiEntitlementRow[]>(initialEntitlements);
  const [savingEntitlementKey, setSavingEntitlementKey] = useState<
    string | null
  >(null);

  const [expandedGymId, setExpandedGymId] = useState<string | null>(null);
  const [isCreateGymModalOpen, setIsCreateGymModalOpen] = useState(
    () => searchParams.get('action') === 'new-gym'
  );
  const [editingGym, setEditingGym] = useState<GymRow | null>(null);
  const [busyGymId, setBusyGymId] = useState<string | null>(null);
  const [switchingSlug, setSwitchingSlug] = useState<string | null>(null);
  const [isPendingSwitch, startSwitch] = useTransition();

  useEffect(() => {
    if (searchParams.get('action') === 'new-gym') {
      router.replace('/super-admin/academias', { scroll: false });
    }
  }, [searchParams, router]);

  const filteredGyms = useMemo(() => {
    const q = gymSearch.toLowerCase().trim();
    if (!q) return gyms;
    return gyms.filter(
      (g) =>
        g.name.toLowerCase().includes(q) || g.slug.toLowerCase().includes(q)
    );
  }, [gyms, gymSearch]);

  const userMap = useMemo(
    () => new Map(initialUsers.map((u) => [u.id, u])),
    [initialUsers]
  );

  function findEntitlement(
    gymId: string,
    userId: string | null
  ): AiEntitlementRow | undefined {
    return entitlements.find(
      (e) => e.gym_id === gymId && e.user_id === userId
    );
  }

  async function saveEntitlement(params: {
    gymId: string;
    userId: string | null;
    enabled: boolean;
    expiresAt: string | null;
  }) {
    const key = entitlementKey(params.gymId, params.userId);
    const previous = entitlements;

    // Atualização otimista
    setEntitlements((prev) => {
      const idx = prev.findIndex(
        (e) => e.gym_id === params.gymId && e.user_id === params.userId
      );
      const nextRow: AiEntitlementRow = {
        gym_id: params.gymId,
        user_id: params.userId,
        enabled: params.enabled,
        expires_at: params.expiresAt,
      };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = nextRow;
        return copy;
      }
      return [...prev, nextRow];
    });

    setSavingEntitlementKey(key);
    const res = await setAiModuleEntitlement(params);
    setSavingEntitlementKey(null);

    if (!res.ok) {
      setEntitlements(previous);
      toast.error(`Erro ao atualizar módulo de IA: ${res.error}`);
      return;
    }

    toast.success('Módulo de IA atualizado!');
  }

  function upsertMembershipState(updated: MembershipRow) {
    setMemberships((prev) => {
      const idx = prev.findIndex(
        (m) => m.gym_id === updated.gym_id && m.user_id === updated.user_id
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = updated;
        return copy;
      }
      return [...prev, updated];
    });
  }

  async function handleToggleGymActive(gym: GymRow) {
    setBusyGymId(gym.id);
    const nextActive = !gym.is_active;
    const { error } = await supabase
      .from('gyms')
      .update({ is_active: nextActive })
      .eq('id', gym.id);
    setBusyGymId(null);

    if (error) {
      toast.error('Erro ao atualizar status da academia.');
      return;
    }

    setGyms((prev) =>
      prev.map((g) => (g.id === gym.id ? { ...g, is_active: nextActive } : g))
    );
    toast.success(nextActive ? 'Academia ativada!' : 'Academia inativada!');
  }

  function handleEnterAsAdmin(slug: string) {
    setSwitchingSlug(slug);
    startSwitch(() => {
      void switchProfile('admin', slug);
    });
  }

  return (
    <>
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={gymSearch}
              onChange={(e) => setGymSearch(e.target.value)}
              placeholder="Pesquisar academia por nome ou slug..."
              className="w-full pl-9 pr-3 py-2.5 rounded-full border border-border bg-background text-xs outline-none focus:border-accent"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsCreateGymModalOpen(true)}
            className="shrink-0 px-4 py-2.5 rounded-full text-xs font-black bg-accent text-[#030407] shadow-neon hover:brightness-110 flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova
          </button>
        </div>

        {filteredGyms.length === 0 ? (
          <p className="text-xs text-text-secondary text-center py-8">
            Nenhuma academia encontrada.
          </p>
        ) : (
          <div className="space-y-2.5">
            {filteredGyms.map((gym) => {
              const isExpanded = expandedGymId === gym.id;
              const isBusy = busyGymId === gym.id;
              const isSwitchingThis =
                isPendingSwitch && switchingSlug === gym.slug;
              const gymMembers = memberships.filter((m) => m.gym_id === gym.id);
              const gymPersonals = gymMembers.filter(
                (m) => m.is_personal && m.status === 'active'
              );
              const gymAi = findEntitlement(gym.id, null);
              const gymAiEnabled = Boolean(gymAi?.enabled);
              const gymAiExpires = gymAi?.expires_at ?? null;
              const gymKey = entitlementKey(gym.id, null);

              return (
                <div
                  key={gym.id}
                  className={`rounded-2xl border bg-background/60 transition ${
                    gym.is_active
                      ? 'border-border'
                      : 'border-border/50 opacity-75'
                  }`}
                >
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {gym.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={gym.logo_url}
                          alt={gym.name}
                          className="w-10 h-10 rounded-xl object-cover border border-border shrink-0"
                        />
                      ) : (
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black text-[#030407] shrink-0"
                          style={{
                            backgroundColor: gym.primary_color || '#10b981',
                          }}
                        >
                          {gym.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold text-text-primary truncate">
                            {gym.name}
                          </p>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              gym.is_active
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-surface border border-border text-text-secondary'
                            }`}
                          >
                            {gym.is_active ? 'Ativa' : 'Inativa'}
                          </span>
                        </div>
                        <p className="text-[11px] text-text-secondary truncate mt-0.5">
                          /{gym.slug} • {gymMembers.length} membro(s)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingGym(gym)}
                        title="Editar academia"
                        className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-accent hover:border-accent/50 transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleGymActive(gym)}
                        title={
                          gym.is_active
                            ? 'Inativar academia'
                            : 'Ativar academia'
                        }
                        className={`p-2 rounded-xl border transition cursor-pointer disabled:opacity-50 ${
                          gym.is_active
                            ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                            : 'border-border bg-surface text-text-secondary hover:text-text-primary'
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Power className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGymId(isExpanded ? null : gym.id)
                        }
                        title="Ver detalhes e módulos"
                        className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-text-primary transition cursor-pointer"
                      >
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-4 pb-4 pt-3 border-t border-border/50 space-y-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-border text-[11px]">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{
                              backgroundColor: gym.primary_color || '#10b981',
                            }}
                          />
                          Cor primária: {gym.primary_color || 'Padrão'}
                        </span>

                        <button
                          type="button"
                          disabled={isPendingSwitch}
                          onClick={() => handleEnterAsAdmin(gym.slug)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-border hover:border-accent/50 text-[11px] font-bold text-text-primary transition cursor-pointer disabled:opacity-60"
                        >
                          {isSwitchingThis ? (
                            <Loader2 className="w-3 h-3 animate-spin text-accent" />
                          ) : (
                            <ExternalLink className="w-3 h-3 text-accent" />
                          )}
                          Entrar como admin
                        </button>
                      </div>

                      {/* Seção Módulos */}
                      <div className="space-y-3 pt-2 border-t border-border/50">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-accent" />
                          Módulos
                        </p>

                        <SettingToggle
                          label="Importar rotina com IA (academia inteira)"
                          description="Libera importação por foto/PDF/texto para todos os personais desta unidade"
                          checked={gymAiEnabled}
                          loading={savingEntitlementKey === gymKey}
                          onChange={(next) =>
                            void saveEntitlement({
                              gymId: gym.id,
                              userId: null,
                              enabled: next,
                              expiresAt: gymAiExpires,
                            })
                          }
                        />

                        <div className="flex flex-wrap items-center gap-2 pl-1">
                          <label className="text-[11px] text-text-secondary font-medium">
                            Vencimento opcional (academia):
                          </label>
                          <input
                            type="date"
                            value={toDateInputValue(gymAiExpires)}
                            disabled={savingEntitlementKey === gymKey}
                            onChange={(e) => {
                              const val = e.target.value;
                              const iso = val ? `${val}T23:59:59Z` : null;
                              void saveEntitlement({
                                gymId: gym.id,
                                userId: null,
                                enabled: gymAiEnabled,
                                expiresAt: iso,
                              });
                            }}
                            className="rounded-xl border border-border bg-surface px-2.5 py-1 text-xs text-text-primary outline-none focus:border-accent"
                          />
                        </div>

                        {gymPersonals.length > 0 && (
                          <div className="space-y-2 pt-2">
                            <p className="text-[11px] font-bold text-text-secondary">
                              IA individual por personal ({gymPersonals.length})
                            </p>

                            <div className="space-y-2">
                              {gymPersonals.map((member) => {
                                const personalUser = userMap.get(
                                  member.user_id
                                );
                                const pEnt = findEntitlement(
                                  gym.id,
                                  member.user_id
                                );
                                const pKey = entitlementKey(
                                  gym.id,
                                  member.user_id
                                );

                                return (
                                  <SettingToggle
                                    key={member.id}
                                    label={
                                      personalUser?.name ||
                                      personalUser?.email ||
                                      'Personal'
                                    }
                                    description="IA individual"
                                    checked={Boolean(pEnt?.enabled)}
                                    loading={savingEntitlementKey === pKey}
                                    onChange={(next) =>
                                      void saveEntitlement({
                                        gymId: gym.id,
                                        userId: member.user_id,
                                        enabled: next,
                                        expiresAt: pEnt?.expires_at ?? null,
                                      })
                                    }
                                  />
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <CrudFormModal
        isOpen={isCreateGymModalOpen}
        title="Nova Academia"
        subtitle="Cadastre uma nova unidade e vincule o responsável"
        onClose={() => setIsCreateGymModalOpen(false)}
        maxWidthClass="max-w-xl"
      >
        <CreateGymForm
          users={initialUsers}
          onCreated={(newGym, ownerMembership) => {
            setGyms((prev) => [newGym, ...prev]);
            if (ownerMembership) upsertMembershipState(ownerMembership);
            setIsCreateGymModalOpen(false);
          }}
        />
      </CrudFormModal>

      <CrudFormModal
        isOpen={Boolean(editingGym)}
        title={editingGym ? `Editar • ${editingGym.name}` : 'Editar Academia'}
        subtitle="Atualize dados, logo, cores e módulos da unidade"
        onClose={() => setEditingGym(null)}
        maxWidthClass="max-w-xl"
      >
        {editingGym && (
          <EditGymForm
            gym={editingGym}
            users={initialUsers}
            onUpdated={(updated) => {
              setGyms((prev) =>
                prev.map((g) => (g.id === updated.id ? updated : g))
              );
              setEditingGym(null);
            }}
            onOwnerMembershipUpdated={upsertMembershipState}
          />
        )}
      </CrudFormModal>
    </>
  );
}