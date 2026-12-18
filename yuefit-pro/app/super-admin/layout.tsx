import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Building2, CheckCircle2, ShieldCheck, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import AppHeader from '@/components/shell/AppHeader';
import SectionTabs from '@/components/ui/SectionTabs';

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('users')
    .select('is_super_admin')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile?.is_super_admin) {
    redirect('/hub');
  }

  const [
    { count: gymsCount },
    { count: activeGymsCount },
    { count: usersCount },
  ] = await Promise.all([
    supabase.from('gyms').select('*', { count: 'exact', head: true }),
    supabase
      .from('gyms')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true),
    supabase.from('users').select('*', { count: 'exact', head: true }),
  ]);

  return (
    <div className="min-h-screen pb-20 bg-background text-text-primary">
      <AppHeader role="super_admin" />

      <main className="max-w-2xl mx-auto px-5 pt-6 space-y-5">
        <section className="rounded-[2rem] bg-surface border border-border overflow-hidden animate-fade-in-up">
          <div className="relative bg-secondary/90 px-6 pt-6 pb-7 overflow-hidden">
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-accent/20 blur-3xl pointer-events-none" />

            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75 mb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-accent" />
                YueFit Pro • Controle Global
              </span>
              <h1 className="font-display-dramatic text-3xl sm:text-4xl text-white truncate">
                Super Admin
              </h1>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-border bg-surface">
            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-accent" />
                Academias
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {gymsCount ?? 0}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
                Ativas
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {activeGymsCount ?? 0}
              </span>
            </div>

            <div className="p-4 flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-accent" />
                Usuários
              </span>
              <span className="metric-numeral text-2xl text-text-primary">
                {usersCount ?? 0}
              </span>
            </div>
          </div>
        </section>

        <SectionTabs
          ariaLabel="Seções do Super Admin"
          tabs={[
            {
              label: 'Academias',
              href: '/super-admin/academias',
              icon: 'building',
            },
            {
              label: 'Usuários',
              href: '/super-admin/usuarios',
              icon: 'users',
            },
          ]}
        />

        {children}
      </main>
    </div>
  );
}