'use client'

import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { authApi } from '@/features/auth/api/auth.api'
import { useAuthStore } from '@/features/auth/store/authStore'
import type { LoginDto } from '@/features/auth/api/auth.api'

export function useLogin() {
  const router = useRouter()
  const { setAuth } = useAuthStore()

  return useMutation({
    mutationFn: (dto: LoginDto) => authApi.login(dto),
    onSuccess: (data) => {
      const token = data.accessToken || data.token || ''
      const user = data.user || { id: '', email: '', authority: data.authority || '' }

      setAuth(
        {
          id: user.id || '',
          email: user.email || '',
          authority: user.authority || '',
          tenantId: user.tenantId,
          roleId: user.roleId,
          permissions: Array.isArray(user.permissions) ? user.permissions : [],
        },
        token
      )

      toast.success('Đăng nhập thành công')

      if (user.authority === 'TENANT_ADMIN') {
        router.push('/dashboard')
      } else {
        router.push('/dashboard')
      }
    },
    onError: (error: any) => {
      const message =
        error?.response?.data?.message || error?.message || 'Đăng nhập thất bại'
      toast.error(message)
    },
  })
}
