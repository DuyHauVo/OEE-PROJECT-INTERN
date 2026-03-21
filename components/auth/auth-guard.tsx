'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'

// Danh sách các route KHÔNG cần đăng nhập
const PUBLIC_ROUTES = ['/login', '/register', '/forgot-password']

/**
 * AuthGuard: kiểm tra token từ localStorage, 
 * nếu không có và đang ở route protected thì redirect về /login.
 * Hiển thị null (không render gì) trong khi đang kiểm tra để tránh flash content.
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { isAuthenticated } = useAuthStore()
  const [isChecking, setIsChecking] = useState(true)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    // Check hydration
    useAuthStore.persist.onFinishHydration(() => setHydrated(true))
    setHydrated(useAuthStore.persist.hasHydrated())
  }, [])

  useEffect(() => {
    if (!hydrated) return; // Wait until Zustand loads localStorage

    // Client-side guard 
    const isPublic = PUBLIC_ROUTES.some((route) => pathname.startsWith(route))

    if (!isPublic && !isAuthenticated) {
      document.cookie = "isLoggedIn=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      window.location.href = '/login';
      return;
    }

    setIsChecking(false)
  }, [pathname, isAuthenticated, hydrated])

  // Trong khi đang kiểm tra auth, không render gì cả (tránh flash dashboard)
  if (isChecking && !PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return null
  }


  return <>{children}</>
}


