import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { Shield } from 'lucide-react';
import { getGymBySlug } from '@/lib/data/gym';
import SectionTabs from '@/components/ui/SectionTabs';

export default async function AdminAcademiaLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  await connection();

  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  return (
    <main className="max-w-2xl mx-auto px-5 pt-6 space-y-5">
      <section className="rounded-[2rem] bg-surface border border-border overflow-hidden animate-fade-in-up">
        <div className="relative bg-secondary/90 px-6 pt-6 pb-7 overflow-hidden">
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-accent/20 blur-3xl pointer-events-none" />

          <div className="relative z-10 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-1">
              <Shield className="w-3.5 h-3.5 text-accent" />
              Painel Administrativo
            </span>
            <h1 className="font-display-dramatic text-3xl sm:text-4xl text-white truncate">
              {gym.name}
            </h1>
          </div>
        </div>
      </section>

      <SectionTabs
        ariaLabel="Seções da academia"
        tabs={[
          {
            label: 'Membros',
            href: `/${slug}/admin/academia/membros`,
            icon: 'users',
          },
          {
            label: 'Informações',
            href: `/${slug}/admin/academia/informacoes`,
            icon: 'info',
          },
        ]}
      />

      {children}
    </main>
  );
}