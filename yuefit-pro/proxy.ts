import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Rotas globais que não passam por verificação de slug
  if (
    pathname === '/' ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/auth') ||
    pathname.startsWith('/super-admin')
  ) {
    return supabaseResponse;
  }

  // Extrai o slug da academia (primeiro segmento da URL, ex: "demo")
  const segments = pathname.split('/').filter(Boolean);
  const slug = segments[0];
  const isLoginPage = pathname === `/${slug}/login`;

  // Não logado tentando acessar área interna -> manda para /{slug}/login
  if (!user && !isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = `/${slug}/login`;
    return NextResponse.redirect(url);
  }

  // Já logado tentando acessar /{slug}/login -> manda para /{slug} (que redireciona pelo role)
  if (user && isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = `/${slug}`;
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};