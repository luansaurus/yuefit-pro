import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

function clearSupabaseCookies(
  request: NextRequest,
  response: NextResponse
) {
  request.cookies.getAll().forEach(({ name }) => {
    if (name.startsWith('sb-')) {
      request.cookies.delete(name);
      response.cookies.set(name, '', {
        path: '/',
        maxAge: 0,
      });
    }
  });
}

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
    error: authError,
  } = await supabase.auth.getUser();

  const validUser = !authError && user ? user : null;
  const { pathname } = request.nextUrl;

  // Rotas globais que não passam por verificação de slug
  if (
    pathname === '/' ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/auth') ||
    pathname.startsWith('/super-admin')
  ) {
    if (!validUser && authError) {
      clearSupabaseCookies(request, supabaseResponse);
    }
    return supabaseResponse;
  }

  // Extrai o slug da academia (primeiro segmento da URL, ex: "demo")
  const segments = pathname.split('/').filter(Boolean);
  const slug = segments[0];

  if (!slug) {
    return supabaseResponse;
  }

  const isLoginPage = pathname === `/${slug}/login`;

  // Não logado tentando acessar área interna -> limpa cookies inválidos e manda para /{slug}/login
  if (!validUser && !isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = `/${slug}/login`;
    const redirectResponse = NextResponse.redirect(url);
    clearSupabaseCookies(request, redirectResponse);
    return redirectResponse;
  }

  // Se há cookie antigo mas usuário não é válido na página de login, limpa cookies para não gerar loop
  if (!validUser && isLoginPage && authError) {
    clearSupabaseCookies(request, supabaseResponse);
    return supabaseResponse;
  }

  // Já logado tentando acessar /{slug}/login -> manda para /{slug} (que redireciona pelo role)
  if (validUser && isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = `/${slug}`;
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|json)$).*)',
  ],
};