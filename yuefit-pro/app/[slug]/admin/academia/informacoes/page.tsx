import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getGymBySlug } from '@/lib/data/gym';
import GymInfoSections from '@/components/admin/GymInfoSections';
import type { GymBusinessInfo, GymRow } from '@/components/admin/types';

export const instant = false;

export default async function AdminAcademiaInformacoesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();

  const { slug } = await params;
  const gym = await getGymBySlug(slug);
  if (!gym) notFound();

  const supabase = await createClient();
  const { data: gymExtra } = await supabase
    .from('gyms')
    .select('business_info')
    .eq('id', gym.id)
    .single();

  const gymRow: GymRow = {
    id: gym.id,
    name: gym.name,
    slug: gym.slug,
    logo_url: gym.logo_url,
    primary_color: gym.primary_color,
    is_active: true,
    settings: { ...gym.settings },
    business_info: (gymExtra?.business_info as GymBusinessInfo) ?? {},
  };

  return <GymInfoSections initialGym={gymRow} />;
}