import { NextResponse } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

function isSafeInternalPath(path: string | null): path is string {
  if (!path) return false
  if (!path.startsWith('/')) return false
  if (path.startsWith('//')) return false
  if (path.includes('://')) return false
  if (path.includes('\\')) return false
  return true
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const tokenHash = requestUrl.searchParams.get('token_hash')
  const otpType = requestUrl.searchParams.get('type') as EmailOtpType | null
  const nextParam = requestUrl.searchParams.get('next')
  const origin = requestUrl.origin

  const supabase = await createClient()

  // Erro devolvido pelo provedor (ex.: Google já vinculado a outra conta).
  // Mantém a sessão atual e volta ao destino seguro avisando o erro.
  const providerError =
    requestUrl.searchParams.get('error_description') ||
    requestUrl.searchParams.get('error')
  if (providerError && !code && !tokenHash) {
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser()
    if (currentUser && isSafeInternalPath(nextParam)) {
      const sep = nextParam.includes('?') ? '&' : '?'
      return NextResponse.redirect(`${origin}${nextParam}${sep}google=error`)
    }
    return NextResponse.redirect(`${origin}/login`)
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (error) {
      return NextResponse.redirect(`${origin}/?error=auth_callback`)
    }
  } else if (tokenHash && otpType) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    })
    if (error) {
      return NextResponse.redirect(`${origin}/?error=auth_callback`)
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    if (isSafeInternalPath(nextParam) && nextParam.includes('/login')) {
      return NextResponse.redirect(`${origin}${nextParam}`)
    }
    return NextResponse.redirect(`${origin}/login`)
  }

  if (
    isSafeInternalPath(nextParam) &&
    nextParam !== '/' &&
    !nextParam.startsWith('/demo')
  ) {
    return NextResponse.redirect(`${origin}${nextParam}`)
  }

  return NextResponse.redirect(`${origin}/hub`)
}