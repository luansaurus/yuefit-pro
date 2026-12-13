import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google'
import { cookies } from 'next/headers'
import { AuthProvider } from '@/contexts/AuthContext'
import { ToastProvider } from '@/contexts/ToastContext'
import NavigationLoader from '@/components/NavigationLoader'
import PwaRegister from '@/components/PwaRegister'
import './globals.css'


const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
})

const space = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-heading',
})

export const metadata: Metadata = {
  title: 'YueFit | Track Your Progress',
  description: 'Aplicativo de treinos e rotinas',
  appleWebApp: {
  capable: true,
  title: 'YueFit',
  statusBarStyle: 'black',
},
  formatDetection: {
    telephone: false,
  },
}

export const viewport: Viewport = {
  themeColor: '#030407',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export const instant = false

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const theme = cookieStore.get('yuefit-theme')?.value || 'cyber-volt'

  return (
    <html lang="pt-BR" data-theme={theme} className={`${jakarta.variable} ${space.variable}`}>
      <body className="antialiased min-h-screen font-sans bg-background text-text-primary">
        <PwaRegister />
        <NavigationLoader />
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </body>
    </html>
  )
}