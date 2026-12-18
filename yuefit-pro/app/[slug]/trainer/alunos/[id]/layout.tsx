import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getGymBySlug } from '@/lib/data/gym';
import { whatsappUrl } from '@/lib/format/phone';
import UserAvatar from '@/components/UserAvatar';
import SectionTabs from '@/components/ui/SectionTabs';

export default async function StudentDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string; id: string }>;
}) {
  await connection();
  const { slug, id: studentId } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const supabase = await createClient();
  const [{ data: membership }, { data: student }] = await Promise.all([
    supabase
      .from('gym_members')
      .select('id')
      .eq('gym_id', gym.id)
      .eq('user_id', studentId)
      .eq('is_student', true)
      .maybeSingle(),
    supabase
      .from('users')
      .select('id, name, email, phone, avatar_url')
      .eq('id', studentId)
      .maybeSingle(),
  ]);

  if (!membership || !student) notFound();

  const waHref = whatsappUrl(student.phone);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Link
          href={`/${slug}/trainer/alunos`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-text-secondary hover:text-text-primary transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para Alunos
        </Link>

        {waHref && (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold hover:bg-emerald-500/25 transition"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp
          </a>
        )}
      </div>

      <section className="rounded-[2rem] bg-surface border border-border overflow-hidden">
        <div className="relative bg-secondary/90 px-6 py-5 flex items-center gap-4">
          <UserAvatar
            avatarUrl={student.avatar_url}
            userName={student.name}
            size="lg"
          />
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/75">
              Ficha do Aluno
            </span>
            <h2 className="font-display-dramatic text-2xl sm:text-3xl text-white truncate">
              {student.name}
            </h2>
            <p className="text-xs text-white/70 truncate">{student.email}</p>
          </div>
        </div>
      </section>

      <SectionTabs
        ariaLabel="Abas do aluno"
        tabs={[
          {
            label: 'Rotinas',
            href: `/${slug}/trainer/alunos/${studentId}/rotinas`,
            icon: 'dumbbell',
          },
          {
            label: 'Avaliações',
            href: `/${slug}/trainer/alunos/${studentId}/avaliacoes`,
            icon: 'info',
          },
          {
            label: 'Financeiro',
            href: `/${slug}/trainer/alunos/${studentId}/financeiro`,
            icon: 'wallet',
          },
        ]}
      />

      {children}
    </div>
  );
}