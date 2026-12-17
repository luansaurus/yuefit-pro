'use client'

import { useState, useEffect } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { Mail, Lock, User, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import Logo from '@/components/Logo'

export default function AuthForm() {
  const searchParams = useSearchParams()
  const params = useParams<{ slug?: string }>()
  const { session, isInitializing } = useAuth()

  const slug = typeof params?.slug === 'string' ? params.slug : undefined
  const postAuthPath = slug && slug !== 'demo' ? `/${slug}` : '/hub'

  const [isLogin, setIsLogin] = useState(true)
  const [isForgotPassword, setIsForgotPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')

  const [loading, setLoading] = useState(false)
  const [loadingGoogle, setLoadingGoogle] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [isRedirecting, setIsRedirecting] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    if (searchParams.get('confirmed') === 'true') {
      setSuccessMessage('Conta confirmada com sucesso! Você já pode fazer login.')
      setIsLogin(true)
    }
    if (searchParams.get('error') === 'invalid_code') {
      setError('O link de confirmação é inválido ou expirou.')
    }

    const urlError = searchParams.get('error')
    if (urlError && urlError !== 'invalid_code') {
      setError(decodeURIComponent(urlError))
    }

    if (typeof window !== 'undefined' && window.location.hash.includes('error_description')) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1))
      const hashError = hashParams.get('error_description')

      if (hashError) {
        const cleanError = decodeURIComponent(hashError.replace(/\+/g, ' '))
        if (cleanError.includes('already registered')) {
          setError(
            'Este e-mail já possui uma conta com senha. Faça login normalmente e depois vincule o Google.'
          )
        } else {
          setError(cleanError)
        }
        window.history.replaceState(null, '', window.location.pathname)
      }
    }
  }, [searchParams])

  useEffect(() => {
    if (session) {
      setIsRedirecting(true)
      window.location.href = postAuthPath
    }
  }, [session, postAuthPath])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccessMessage(null)

    try {
      if (isForgotPassword) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/update-password`,
        })
        if (error) throw error
        setSuccessMessage('Link de recuperação enviado! Verifique a sua caixa de entrada.')
        setLoading(false)
      } else if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            throw new Error('E-mail ou senha incorretos.')
          }
          throw error
        }
        setIsRedirecting(true)
        window.location.href = postAuthPath
      } else {
        const confirmNext = slug && slug !== 'demo'
          ? `/${slug}/login?confirmed=true`
          : '/login?confirmed=true'

        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(confirmNext)}`,
          },
        })
        if (error) {
          if (error.message.includes('User already registered')) {
            throw new Error('Este e-mail já está cadastrado.')
          }
          throw error
        }
        setSuccessMessage('Cadastro realizado! Enviamos um link de confirmação para o seu e-mail.')
        setEmail('')
        setPassword('')
        setName('')
        setLoading(false)
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Ocorreu um erro inesperado.')
      setLoading(false)
    }
  }

  const handleGoogleLogin = (e: React.MouseEvent) => {
    e.preventDefault()
    setLoadingGoogle(true)
    setError(null)
    setSuccessMessage(null)

    const callbackUrl =
      slug && slug !== 'demo'
        ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(`/${slug}`)}`
        : `${window.location.origin}/auth/callback`

    supabase.auth
      .signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl,
        },
      })
      .then(({ error }) => {
        if (error) {
          setError('Erro ao iniciar sessão com o Google: ' + error.message)
          setLoadingGoogle(false)
        }
      })
  }

  const toggleView = (view: 'login' | 'register' | 'forgot') => {
    setIsLogin(view === 'login')
    setIsForgotPassword(view === 'forgot')
    setError(null)
    setSuccessMessage(null)
  }

  if (isInitializing) {
    return (
      <div className="w-full max-w-md p-10 bg-surface rounded-[2rem] shadow-2xl border border-border flex flex-col items-center justify-center min-h-[460px]">
        <Loader2 className="w-9 h-9 animate-spin text-accent mb-4" />
        <p className="text-sm text-text-secondary font-medium animate-pulse">
          Avaliando sessão...
        </p>
      </div>
    )
  }

  if (session || isRedirecting) {
    return (
      <div className="w-full max-w-md p-10 bg-surface rounded-[2rem] shadow-2xl border border-secondary/60 flex flex-col items-center justify-center min-h-[460px] animate-fade-in-up text-center">
        <div className="w-16 h-16 bg-secondary rounded-2xl flex items-center justify-center mb-5">
          <CheckCircle2 className="w-8 h-8 text-accent" />
        </div>
        <h2 className="font-display-dramatic text-3xl text-text-primary mb-2">
          Tudo certo!
        </h2>
        <p className="text-sm text-text-secondary font-medium flex items-center gap-2 mt-1">
          <Loader2 className="w-4 h-4 animate-spin text-accent" />
          Preparando seus treinos...
        </p>
      </div>
    )
  }

  return (
    <div className="relative w-full max-w-md p-6 sm:p-8 bg-surface rounded-[2rem] shadow-2xl border border-border overflow-hidden animate-fade-in-up">
      <div className="absolute -top-20 -right-20 w-48 h-48 rounded-full bg-secondary/20 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center mb-7">
        <div className="w-14 h-14 rounded-2xl bg-background border border-border flex items-center justify-center mb-4">
          <Logo className="w-8 h-8" />
        </div>

        <h1 className="font-display-dramatic text-3xl text-text-primary tracking-tight text-center">
          {isForgotPassword
            ? 'Recuperar Senha'
            : isLogin
              ? 'Bem-vindo de volta'
              : 'Inicie sua jornada'}
        </h1>
        <p className="text-text-secondary text-xs sm:text-sm mt-1.5 text-center">
          {isForgotPassword
            ? 'Insira seu e-mail para receber o link de redefinição'
            : isLogin
              ? 'Pronto para bater seus recordes?'
              : 'Crie sua conta no YueFit hoje'}
        </p>
      </div>

      {error && (
        <div className="relative z-10 mb-5 flex items-center gap-3 p-3.5 bg-red-500/10 border border-red-500/25 rounded-2xl animate-fade-in-up">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <p className="text-red-400 text-xs sm:text-sm font-medium">{error}</p>
        </div>
      )}

      {successMessage && (
        <div className="relative z-10 mb-5 flex items-center gap-3 p-3.5 bg-accent/10 border border-accent/25 rounded-2xl animate-fade-in-up">
          <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
          <p className="text-text-primary text-xs sm:text-sm font-medium">{successMessage}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="relative z-10 flex flex-col gap-4">
        {!isLogin && !isForgotPassword && (
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
            <input
              type="text"
              required
              placeholder="Seu nome"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading || loadingGoogle}
              className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-2xl text-sm font-medium text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:border-accent transition-colors disabled:opacity-50"
            />
          </div>
        )}

        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
          <input
            type="email"
            required
            placeholder="E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading || loadingGoogle}
            className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-2xl text-sm font-medium text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:border-accent transition-colors disabled:opacity-50"
          />
        </div>

        {!isForgotPassword && (
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
            <input
              type="password"
              required
              placeholder="Senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading || loadingGoogle}
              className="w-full pl-10 pr-4 py-3 bg-background border border-border rounded-2xl text-sm font-medium text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:border-accent transition-colors disabled:opacity-50"
            />
          </div>
        )}

        {isLogin && !isForgotPassword && (
          <div className="flex justify-end -mt-1">
            <button
              type="button"
              onClick={() => toggleView('forgot')}
              disabled={loading || loadingGoogle}
              className="text-xs font-semibold text-text-secondary hover:text-accent transition-colors disabled:opacity-50 cursor-pointer"
            >
              Esqueci minha senha
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || loadingGoogle}
          className="w-full py-3.5 mt-1 bg-accent text-[#030407] rounded-full font-black text-sm sm:text-base flex justify-center items-center gap-2 hover:brightness-110 active:scale-[0.98] disabled:opacity-70 transition-all shadow-neon cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              {isForgotPassword && 'Enviar Link'}
              {isLogin && !isForgotPassword && 'Entrar'}
              {!isLogin && !isForgotPassword && 'Começar a Treinar'}
            </>
          )}
        </button>
      </form>

      {!isForgotPassword && (
        <div className="relative z-10 mt-5 flex flex-col gap-4">
          <div className="flex items-center gap-4 px-2">
            <div className="flex-1 h-px bg-border" />
            <span className="text-[10px] text-text-secondary font-bold uppercase tracking-widest">
              OU
            </span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading || loadingGoogle}
            className="w-full py-3.5 bg-background border border-border text-text-primary rounded-full font-bold text-xs sm:text-sm flex justify-center items-center gap-2.5 hover:bg-surface-hover hover:border-white/15 transition-all disabled:opacity-70 cursor-pointer"
          >
            {loadingGoogle ? (
              <Loader2 className="w-4 h-4 animate-spin text-accent" />
            ) : (
              <>
                <svg viewBox="0 0 24 24" width="17" height="17" xmlns="http://www.w3.org/2000/svg">
                  <g transform="matrix(1, 0, 0, 1, 27.009001, -39.238998)">
                    <path
                      fill="#4285F4"
                      d="M -3.264 51.509 C -3.264 50.719 -3.334 49.969 -3.454 49.239 L -14.754 49.239 L -14.754 53.749 L -8.284 53.749 C -8.574 55.229 -9.424 56.479 -10.684 57.329 L -10.684 60.329 L -6.824 60.329 C -4.564 58.239 -3.264 55.159 -3.264 51.509 Z"
                    />
                    <path
                      fill="#34A853"
                      d="M -14.754 63.239 C -11.514 63.239 -8.804 62.159 -6.824 60.329 L -10.684 57.329 C -11.764 58.049 -13.134 58.489 -14.754 58.489 C -17.884 58.489 -20.534 56.379 -21.484 53.529 L -25.464 53.529 L -25.464 56.619 C -23.494 60.539 -19.444 63.239 -14.754 63.239 Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M -21.484 53.529 C -21.734 52.809 -21.864 52.039 -21.864 51.239 C -21.864 50.439 -21.724 49.669 -21.484 48.949 L -21.484 45.859 L -25.464 45.859 C -26.284 47.479 -26.754 49.299 -26.754 51.239 C -26.754 53.179 -26.284 54.999 -25.464 56.619 L -21.484 53.529 Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M -14.754 43.989 C -12.984 43.989 -11.404 44.599 -10.154 45.789 L -6.734 42.369 C -8.804 40.429 -11.514 39.239 -14.754 39.239 C -19.444 39.239 -23.494 41.939 -25.464 45.859 L -21.484 48.949 C -20.534 46.099 -17.884 43.989 -14.754 43.989 Z"
                    />
                  </g>
                </svg>
                Continuar com Google
              </>
            )}
          </button>
        </div>
      )}

      <div className="relative z-10 mt-7 text-center">
        {isForgotPassword ? (
          <button
            type="button"
            onClick={() => toggleView('login')}
            disabled={loading || loadingGoogle}
            className="text-xs sm:text-sm text-text-secondary hover:text-accent transition-colors disabled:opacity-50 cursor-pointer"
          >
            Lembrou da senha?{' '}
            <span className="font-bold text-text-primary underline underline-offset-4">
              Voltar para o Login
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => toggleView(isLogin ? 'register' : 'login')}
            disabled={loading || loadingGoogle}
            className="text-xs sm:text-sm text-text-secondary hover:text-accent transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isLogin ? 'Ainda não tem conta? ' : 'Já tem uma conta? '}
            <span className="font-bold text-text-primary underline underline-offset-4">
              {isLogin ? 'Cadastre-se' : 'Faça login'}
            </span>
          </button>
        )}
      </div>
    </div>
  )
}