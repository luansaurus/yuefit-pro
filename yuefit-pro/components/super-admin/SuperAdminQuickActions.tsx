'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Building2,
  Loader2,
  UserPlus,
  X,
} from 'lucide-react';
import CrudFormModal from '@/components/ui/CrudFormModal';
import {
  getSuperAdminAccessLogs,
  type AccessLogItem,
} from '@/lib/super-admin/actions';

type SuperAdminQuickActionsProps = {
  isOpen: boolean;
  onClose: () => void;
};

export default function SuperAdminQuickActions({
  isOpen,
  onClose,
}: SuperAdminQuickActionsProps) {
  const [logsModalOpen, setLogsModalOpen] = useState(false);
  const [logs, setLogs] = useState<AccessLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logsError, setLogsError] = useState<string | null>(null);

  async function handleOpenLogs() {
    onClose();
    setLogsModalOpen(true);
    setLoadingLogs(true);
    setLogsError(null);

    try {
      const data = await getSuperAdminAccessLogs();
      setLogs(data);
    } catch (err: unknown) {
      setLogsError(
        err instanceof Error ? err.message : 'Erro ao carregar logs.'
      );
    } finally {
      setLoadingLogs(false);
    }
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          onClick={onClose}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Atalhos do Super Admin"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-border bg-surface p-5 shadow-2xl animate-fade-in-up space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-text-primary">
                Atalhos do Super Admin
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar atalhos"
                className="p-1.5 rounded-full text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid gap-2">
              <Link
                href="/super-admin/academias?action=new-gym"
                onClick={onClose}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl border border-border bg-background/60 hover:border-accent hover:bg-surface-hover transition"
              >
                <div className="w-9 h-9 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-text-primary">
                    Nova academia
                  </p>
                  <p className="text-[11px] text-text-secondary">
                    Cadastrar unidade e responsável
                  </p>
                </div>
              </Link>

              <Link
                href="/super-admin/usuarios?action=new-user"
                onClick={onClose}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl border border-border bg-background/60 hover:border-accent hover:bg-surface-hover transition"
              >
                <div className="w-9 h-9 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-text-primary">
                    Novo usuário
                  </p>
                  <p className="text-[11px] text-text-secondary">
                    Criar conta e vincular acessos
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={handleOpenLogs}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl border border-border bg-background/60 hover:border-accent hover:bg-surface-hover transition text-left cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-text-primary">
                    Ver logs
                  </p>
                  <p className="text-[11px] text-text-secondary">
                    Últimos 100 acessos registrados
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      <CrudFormModal
        isOpen={logsModalOpen}
        title="Logs de Acesso"
        subtitle="Últimos 100 eventos registrados na plataforma"
        onClose={() => setLogsModalOpen(false)}
        maxWidthClass="max-w-2xl"
      >
        {loadingLogs ? (
          <div className="flex items-center justify-center py-10 gap-2 text-xs text-text-secondary">
            <Loader2 className="w-4 h-4 animate-spin text-accent" />
            Carregando logs...
          </div>
        ) : logsError ? (
          <p className="text-xs text-red-400 text-center py-6">{logsError}</p>
        ) : logs.length === 0 ? (
          <p className="text-xs text-text-secondary text-center py-6">
            Nenhum log encontrado.
          </p>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto space-y-2 pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-text-primary truncate">
                    {log.user_name || log.user_email || 'Usuário'}
                  </p>
                  <p className="text-[11px] text-text-secondary truncate">
                    {log.gym_name || 'Global'} • {log.event_type}
                  </p>
                </div>
                <span className="text-[11px] text-text-secondary shrink-0">
                  {new Date(log.created_at).toLocaleString('pt-BR')}
                </span>
              </div>
            ))}
          </div>
        )}
      </CrudFormModal>
    </>
  );
}