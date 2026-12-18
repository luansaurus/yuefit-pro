'use client';

import { useMemo } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSignature,
} from 'lucide-react';
import { formatBRL } from '@/lib/format/brl';
import type { ContractWithStudent } from '@/lib/data/contracts';
import type { InvoiceWithStudent } from '@/lib/data/invoices';

type FinanceSummaryProps = {
  invoices: InvoiceWithStudent[];
  contracts: ContractWithStudent[];
};

export default function FinanceSummary({
  invoices,
  contracts,
}: FinanceSummaryProps) {
  const summary = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayISO = `${year}-${month}-${day}`;
    const currentMonthPrefix = `${year}-${month}`;

    let receivedThisMonth = 0;
    let toReceive = 0;
    let overdue = 0;

    for (const inv of invoices) {
      if (inv.status === 'canceled') continue;

      const amount = Number(inv.amount);
      if (inv.status === 'paid') {
        const refDate = inv.paid_at ? inv.paid_at.slice(0, 7) : inv.due_date.slice(0, 7);
        if (refDate === currentMonthPrefix) {
          receivedThisMonth += amount;
        }
      } else if (inv.status === 'pending') {
        if (inv.due_date < todayISO) {
          overdue += amount;
        } else {
          toReceive += amount;
        }
      }
    }

    const activeContracts = contracts.filter(
      (c) => c.status === 'signed'
    ).length;

    return {
      receivedThisMonth,
      toReceive,
      overdue,
      activeContracts,
    };
  }, [invoices, contracts]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className="rounded-2xl bg-surface border border-border p-4">
        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          A Receber
        </span>
        <p className="text-xl font-heading font-extrabold mt-1 text-text-primary">
          {formatBRL(summary.toReceive)}
        </p>
      </div>

      <div className="rounded-2xl bg-surface border border-border p-4">
        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Recebido no Mês
        </span>
        <p className="text-xl font-heading font-extrabold mt-1 text-text-primary">
          {formatBRL(summary.receivedThisMonth)}
        </p>
      </div>

      <div className="rounded-2xl bg-surface border border-border p-4">
        <span className="text-[10px] font-bold uppercase tracking-wider text-red-400 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5" />
          Atrasado
        </span>
        <p className="text-xl font-heading font-extrabold mt-1 text-text-primary">
          {formatBRL(summary.overdue)}
        </p>
      </div>

      <div className="rounded-2xl bg-surface border border-border p-4">
        <span className="text-[10px] font-bold uppercase tracking-wider text-accent flex items-center gap-1">
          <FileSignature className="w-3.5 h-3.5" />
          Contratos Ativos
        </span>
        <p className="text-xl font-heading font-extrabold mt-1 text-text-primary">
          {summary.activeContracts}
        </p>
      </div>
    </div>
  );
}