'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Search,
  Shield,
  UserPlus,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';
import {
  searchSuperAdminUsers,
  type PaginatedUsersResult,
} from '@/lib/super-admin/actions';
import type { GymRow, MembershipRow, UserRow } from '@/components/admin/types';
import CreateUserForm from '@/components/admin/CreateUserForm';
import CrudFormModal from '@/components/ui/CrudFormModal';
import EditUserPanel from './EditUserPanel';

type UsersPanelProps = {
  initialData: PaginatedUsersResult;
  gyms: GymRow[];
};

export default function UsersPanel({ initialData, gyms }: UsersPanelProps) {
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [queryInput, setQueryInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(initialData.page);
  const [totalPages, setTotalPages] = useState(initialData.totalPages);
  const [totalCount, setTotalCount] = useState(initialData.totalCount);

  const [users, setUsers] = useState<UserRow[]>(initialData.users);
  const [memberships, setMemberships] = useState<MembershipRow[]>(
    initialData.memberships
  );

  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const editingUser = users.find((u) => u.id === editingUserId) || null;

  useEffect(() => {
    if (searchParams.get('action') === 'new-user') {
      setIsCreateUserModalOpen(true);
      router.replace('/super-admin/usuarios', { scroll: false });
    }
  }, [searchParams, router]);

  function loadPage(nextQuery: string, nextPage: number) {
    startTransition(async () => {
      try {
        const res = await searchSuperAdminUsers({
          query: nextQuery,
          page: nextPage,
        });
        setUsers(res.users);
        setMemberships(res.memberships);
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotalCount(res.totalCount);
        setAppliedQuery(nextQuery);
      } catch {
        toast.error('Erro ao buscar usuários.');
      }
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    loadPage(queryInput, 1);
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

  return (
    <>
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4 animate-fade-in-up">
        <div className="flex items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Buscar por nome ou e-mail..."
                className="w-full pl-9 pr-3 py-2.5 rounded-full border border-border bg-background text-xs outline-none focus:border-accent"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="shrink-0 px-3.5 py-2.5 rounded-full text-xs font-bold border border-border bg-background text-text-primary hover:border-accent/50 transition cursor-pointer disabled:opacity-60"
            >
              {isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                'Buscar'
              )}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setIsCreateUserModalOpen(true)}
            className="shrink-0 px-4 py-2.5 rounded-full text-xs font-black bg-accent text-[#030407] shadow-neon hover:brightness-110 flex items-center gap-1.5 transition cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Novo
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px] text-text-secondary px-1">
          <span>
            {totalCount} usuário(s) encontrado(s)
            {appliedQuery ? ` para "${appliedQuery}"` : ''}
          </span>
          <span>
            Página {page} de {totalPages}
          </span>
        </div>

        {users.length === 0 ? (
          <p className="text-xs text-text-secondary text-center py-8">
            Nenhum usuário encontrado.
          </p>
        ) : (
          <div className="space-y-2.5">
            {users.map((u) => {
              const isExpanded = expandedUserId === u.id;
              const userMemberships = memberships.filter(
                (m) => m.user_id === u.id
              );

              return (
                <div
                  key={u.id}
                  className="rounded-2xl border border-border bg-background/60 transition"
                >
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-text-primary truncate">
                          {u.name}
                        </p>
                        {u.status === false && (
                          <span className="inline-flex items-center text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-500/15 text-red-400">
                            Inativo
                          </span>
                        )}
                        {u.is_super_admin && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-accent/15 text-accent">
                            <Shield className="w-3 h-3" />
                            Super Admin
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-text-secondary truncate mt-0.5">
                        {u.email || 'Sem e-mail'}
                        {u.phone ? ` • ${u.phone}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingUserId(u.id)}
                        title="Editar usuário e permissões"
                        className="p-2 rounded-xl border border-border bg-surface text-text-secondary hover:text-accent hover:border-accent/50 transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedUserId(isExpanded ? null : u.id)
                        }
                        title="Ver vínculos"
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
                    <div className="px-4 pb-4 pt-3 border-t border-border/50 space-y-2 text-xs">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                        Academias vinculadas ({userMemberships.length})
                      </p>

                      {userMemberships.length === 0 ? (
                        <p className="text-text-secondary">
                          Sem vínculo com academias.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {userMemberships.map((m) => {
                            const gym = gyms.find((g) => g.id === m.gym_id);
                            const roles = [
                              m.is_admin && 'Admin',
                              m.is_personal && 'Personal',
                              m.is_student && 'Aluno',
                            ].filter(Boolean);

                            return (
                              <div
                                key={m.id}
                                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface border border-border"
                              >
                                <span className="font-semibold text-text-primary truncate">
                                  {gym?.name || 'Academia'}
                                </span>
                                <span className="text-[11px] text-accent font-bold shrink-0">
                                  {roles.join(' • ') || 'Sem papel'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-border">
            <button
              type="button"
              disabled={page <= 1 || isPending}
              onClick={() => loadPage(appliedQuery, page - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-background text-xs font-bold text-text-primary hover:border-accent/50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Anterior
            </button>

            <span className="text-xs text-text-secondary font-medium">
              {page} / {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || isPending}
              onClick={() => loadPage(appliedQuery, page + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-background text-xs font-bold text-text-primary hover:border-accent/50 disabled:opacity-40 cursor-pointer"
            >
              Próxima
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>

      <CrudFormModal
        isOpen={isCreateUserModalOpen}
        title="Novo Usuário"
        subtitle="Cadastre nome, e-mail e acesso sem vincular planos ou valores"
        onClose={() => setIsCreateUserModalOpen(false)}
        maxWidthClass="max-w-xl"
      >
        <CreateUserForm
          gymId={null}
          gyms={gyms}
          onCreated={(newUser, newMembership, meta) => {
            setUsers((prev) =>
              prev.some((u) => u.id === newUser.id)
                ? prev
                : [{ ...newUser, email_confirmed: !meta?.inviteSent }, ...prev]
            );
            setTotalCount((c) => c + 1);
            if (newMembership) upsertMembershipState(newMembership);
            setIsCreateUserModalOpen(false);
          }}
        />
      </CrudFormModal>

      <CrudFormModal
        isOpen={Boolean(editingUser)}
        title={editingUser ? `Editar • ${editingUser.name}` : 'Editar Usuário'}
        subtitle="Gerencie dados cadastrais e vínculos com academias"
        onClose={() => setEditingUserId(null)}
        maxWidthClass="max-w-xl"
      >
        {editingUser && (
          <EditUserPanel
            user={editingUser}
            gyms={gyms}
            memberships={memberships}
            onClose={() => setEditingUserId(null)}
            onUserUpdated={(updated) =>
              setUsers((prev) =>
                prev.map((u) =>
                  u.id === updated.id
                    ? {
                        ...updated,
                        email_confirmed: u.email_confirmed,
                        status: updated.status ?? u.status,
                      }
                    : u
                )
              )
            }
            onUserDeleted={(deletedId) => {
              setUsers((prev) => prev.filter((u) => u.id !== deletedId))
              setMemberships((prev) => prev.filter((m) => m.user_id !== deletedId))
              setTotalCount((c) => Math.max(0, c - 1))
              setEditingUserId(null)
            }}
            onMembershipUpserted={upsertMembershipState}
            onMembershipDeleted={(membershipId) =>
              setMemberships((prev) =>
                prev.filter((m) => m.id !== membershipId)
              )
            }
          />
        )}
      </CrudFormModal>
    </>
  );
}