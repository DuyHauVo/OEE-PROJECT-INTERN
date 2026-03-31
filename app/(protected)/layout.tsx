"use client"

import { useEffect, useLayoutEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { AppLayout } from "@/components/layout/AppLayout"
import { useAuthStore } from "@/features/auth/store/authStore"

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const router = useRouter()
  const pathname = usePathname()
  const initFromStorage = useAuthStore((s) => s.initFromStorage)

  /** Không gọi initFromStorage trong thân render — sẽ gây cập nhật store khi đang render layout. */
  useLayoutEffect(() => {
    initFromStorage()
  }, [initFromStorage])

  useEffect(() => {
    const token = localStorage.getItem("accessToken")
    if (!token) router.replace("/login")
  }, [router, pathname])

  return <AppLayout>{children}</AppLayout>
}

