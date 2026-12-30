import { NextResponse } from 'next/server'
import { connection } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET() {
  await connection()

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  // Consulta mínima apenas para registrar atividade no banco
  const { error } = await supabase
    .from('gyms')
    .select('id', { count: 'exact', head: true })
    .limit(1)

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    )
  }

  return NextResponse.json(
    {
      ok: true,
      timestamp: new Date().toISOString(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}