"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Sidebar } from "./Sidebar"
import { Header } from "./Header"

interface AppLayoutProps {
  children: React.ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    // Client-side auth gate when calling backend directly.
    // Middleware cannot read localStorage, so protect pages here.
    const token = localStorage.getItem("accessToken")
    const isLoginPage = pathname === "/login"
    if (!token && !isLoginPage) {
      router.replace("/login")
    }
  }, [router, pathname])

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar className="hidden md:flex" />
      <div className="flex-1 flex flex-col min-w-0 w-full">
        <Header />
        <main className="flex-1 p-4 md:p-6 w-full min-w-0">{children}</main>
      </div>
    </div>
  )
}

