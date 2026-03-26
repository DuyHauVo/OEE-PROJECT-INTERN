'use client'

import { useTheme } from 'next-themes'
import { Toaster as Sonner, ToasterProps } from 'sonner'

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps['theme']}
      position="top-right"
      richColors
      className="toaster group"
      toastOptions={{
        classNames: {
          // Keep default look for normal toasts, but force clear success/error colors
          success: '!bg-emerald-600 !text-white !border-emerald-600',
          error: '!bg-red-600 !text-white !border-red-600',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
