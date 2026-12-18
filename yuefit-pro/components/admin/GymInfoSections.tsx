'use client';

import { useState } from 'react';
import { Building2, Palette } from 'lucide-react';
import GymIdentityForm from './GymIdentityForm';
import GymBusinessInfoForm from './GymBusinessInfoForm';
import type { GymRow } from './types';

type GymInfoSectionsProps = {
  initialGym: GymRow;
};

export default function GymInfoSections({ initialGym }: GymInfoSectionsProps) {
  const [gym, setGym] = useState<GymRow>(initialGym);

  return (
    <div className="space-y-5 animate-fade-in-up">
      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
            <Palette className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-heading font-bold text-text-primary">
              Identidade da Academia
            </h2>
            <p className="text-xs text-text-secondary">
              Nome, slug, logo e cores do tema
            </p>
          </div>
        </div>

        <GymIdentityForm gym={gym} onUpdated={(updated) => setGym(updated)} />
      </section>

      <section className="rounded-[2rem] bg-surface border border-border p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-heading font-bold text-text-primary">
              Informações do Negócio
            </h2>
            <p className="text-xs text-text-secondary">
              Horários de funcionamento, redes sociais, contato e aparelhos
            </p>
          </div>
        </div>

        <GymBusinessInfoForm
          gym={gym}
          onUpdated={(updated) => setGym(updated)}
        />
      </section>
    </div>
  );
}