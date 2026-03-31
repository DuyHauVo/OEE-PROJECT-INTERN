"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Globe, Moon, Sun, Bell, Grid3X3, LogOut } from "lucide-react"
import Link from "next/link"
import { useTheme } from "next-themes"
import { useLogout } from "@/features/auth/hooks/useLogout"

export function Header() {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const { mutate: logout } = useLogout()

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  return (
    <header className="h-14 bg-sidebar flex items-center justify-between px-6 border-b border-sidebar-border sticky top-0 z-50 relative">
      <div className="flex items-center gap-4">
        {/* Placeholder for left content if needed */}
      </div>

      <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 ml-[-128px] hidden md:block">
        <h1 className="text-xl font-bold tracking-[0.1em] bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent drop-shadow-sm whitespace-nowrap">
          NHÀ MÁY HƯỚNG CHUYỂN ĐỔI SỐ
        </h1>
      </div>

      <div className="flex items-center gap-2">
        <Link href="/dashboard">
          <Button
            variant="outline"
            size="sm"
            className="bg-primary text-primary-foreground border-primary hover:bg-primary/90"
          >
            DI.OEE
          </Button>
        </Link>

        <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:bg-sidebar-accent">
          <Globe className="h-5 w-5" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="text-sidebar-foreground hover:bg-sidebar-accent"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          title={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
        >
          {resolvedTheme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>

        <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:bg-sidebar-accent relative">
          <Bell className="h-5 w-5" />
          <span className="absolute top-1 right-1 h-2 w-2 bg-destructive rounded-full" />
        </Button>

        <Button variant="ghost" size="icon" className="text-sidebar-foreground hover:bg-sidebar-accent">
          <Grid3X3 className="h-5 w-5" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="text-sidebar-foreground hover:bg-sidebar-accent"
          onClick={() => logout()}
          title="Logout"
        >
          <LogOut className="h-5 w-5" />
        </Button>

        <Avatar className="h-8 w-8 bg-status-idle">
          <AvatarFallback className="bg-status-idle text-status-idle-foreground text-sm font-medium">
            OP
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  )
}
