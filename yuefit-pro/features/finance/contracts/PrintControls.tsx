'use client';

import { useEffect } from 'react';
import { Printer, X } from 'lucide-react';

export default function PrintControls() {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.print();
    }, 250);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="print:hidden sticky top-0 z-10 flex items-center justify-end gap-2 border-b border-neutral-200 bg-neutral-50 px-6 py-3">
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-4 py-2 text-xs font-bold text-white hover:bg-neutral-800 cursor-pointer"
      >
        <Printer className="w-3.5 h-3.5" />
        Imprimir / Salvar PDF
      </button>

      <button
        type="button"
        onClick={() => window.close()}
        className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-100 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
        Fechar
      </button>
    </div>
  );
}