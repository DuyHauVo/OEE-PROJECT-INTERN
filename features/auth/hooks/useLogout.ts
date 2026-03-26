'use client'

import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { authApi } from '@/features/auth/api/auth.api'
import { useAuthStore } from '@/features/auth/store/authStore'

export function useLogout() {
  const router = useRouter()
  const { clearAuth } = useAuthStore()

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      clearAuth()
      toast.success('Đã đăng xuất')
      router.replace('/login')
    },
    onError: () => {
      // Even if backend logout fails, clear local auth to be safe
      clearAuth()
      router.replace('/login')
    },
  })
}

