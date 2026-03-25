import type { Metadata } from 'next'
import { IBM_Plex_Sans, JetBrains_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { ThemeProvider } from '@/components/theme-provider'
import { TasksProvider } from '@/contexts/tasks-context'
import { ProductionProvider } from '@/lib/providers/production-provider'
import { Toaster } from '@/components/ui/sonner'
import { Providers } from './providers'
import './globals.css'

const ibmPlex = IBM_Plex_Sans({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
})

export const metadata: Metadata = {
  title: 'OEE Management System - Nhà Máy Chuyển Đổi Số',
  description: 'Hệ thống quản lý hiệu suất thiết bị tổng thể (OEE) cho nhà máy sản xuất',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="vi" className={`${ibmPlex.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          <Providers>
            <ProductionProvider>
              <TasksProvider>
                {children}
              </TasksProvider>
            </ProductionProvider>
          </Providers>
          <Analytics />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
