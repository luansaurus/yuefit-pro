'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function signOut(slug?: string | null): Promise<never> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(slug ? `/${slug}/login` : '/login');
}