"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { AppLayout } from "@/components/layout/AppLayout"

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const token = localStorage.getItem("accessToken")
    if (!token) router.replace("/login")
  }, [router, pathname])

  return <AppLayout>{children}</AppLayout>
}

