"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Globe, Moon, Sun, Bell, Grid3X3 } from "lucide-react"
import Link from "next/link"
import { useTheme } from "next-themes"

export function Header() {
  const { theme, setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) return null

  return (
    <header className="h-14 bg-card flex items-center justify-between px-6 border-b border-border sticky top-0 z-50 backdrop-blur-md bg-card/80">
      <div className="flex items-center gap-4">
        <h1 className="text-primary font-bold tracking-[0.2em] text-sm font-display uppercase">
          Data Insight <span className="text-muted-foreground font-medium">Digital Factory</span>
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

        <Popover>
          <PopoverTrigger asChild>
            <Avatar className="h-8 w-8 bg-status-idle cursor-pointer">
              <AvatarFallback className="bg-status-idle text-status-idle-foreground text-sm font-medium">
                OP
              </AvatarFallback>
            </Avatar>
          </PopoverTrigger>
          <PopoverContent className="w-40 p-1" align="end">
            <Button 
              variant="ghost" 
              className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50" 
              onClick={async () => {
                const { default: apiClient, setAccessToken } = await import('@/lib/api/client');
                const { useAuthStore } = await import('@/store/authStore');
                try {
                  await apiClient.post('/logout');
                } catch(e) { /* ignore error during logout */ }
                setAccessToken(null);
                localStorage.removeItem('refreshToken');
                useAuthStore.getState().clearAuth();
                document.cookie = "isLoggedIn=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
                window.location.href = '/login';
              }}
            >
              Đăng xuất
            </Button>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  )
}

