import AuthForm from '@/components/AuthForm'
import { Suspense } from 'react'

// Um fallback simples enquanto a URL é lida
function FormFallback() {
  return (
    <div className="w-full max-w-md p-8 bg-surface rounded-2xl border border-border flex justify-center py-20">
      
      {/* COLE AQUI O MESMO SVG DO YUEFIT */}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8 text-accent animate-pulse">
        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
      </svg>
      
    </div>
  )
}

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Suspense fallback={<FormFallback />}>
        <AuthForm />
      </Suspense>
    </main>
  )
}