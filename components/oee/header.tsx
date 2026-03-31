"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Globe, Moon, Sun, Bell, Grid3X3, LogOut } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useLogout } from "@/features/auth/hooks/useLogout";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User, Settings } from "lucide-react";

export function Header() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const { mutate: logout } = useLogout();

  useEffect(() => {
    setMounted(true);
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {}
    }
  }, []);

  if (!mounted) return null;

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
            variant="ghost"
            size="sm"
            className="text-sidebar-foreground hover:text-primary-foreground hover:bg-primary dark:text-white dark:hover:bg-white dark:hover:text-primary transition-colors font-medium border border-sidebar-border"
          >
            DI.OEE
          </Button>
        </Link>

        <Button
          variant="ghost"
          size="icon"
          className="text-sidebar-foreground/80 hover:text-primary-foreground hover:bg-primary dark:hover:bg-white dark:hover:text-primary transition-all"
        >
          <Globe className="h-5 w-5" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="text-sidebar-foreground/80 hover:text-primary-foreground hover:bg-primary dark:hover:bg-white dark:hover:text-primary transition-all"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          title={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
        >
          {resolvedTheme === "dark" ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="text-sidebar-foreground/80 hover:text-primary-foreground hover:bg-primary dark:hover:bg-white dark:hover:text-primary transition-all relative"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute top-1 right-1 h-2 w-2 bg-destructive border border-sidebar rounded-full" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="text-sidebar-foreground/80 hover:text-primary-foreground hover:bg-primary dark:hover:bg-white dark:hover:text-primary transition-all"
        >
          <Grid3X3 className="h-5 w-5" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Avatar className="h-8 w-8 bg-status-idle cursor-pointer hover:ring-2 hover:ring-sidebar-ring transition-all">
              <AvatarImage src={user?.avatar || user?.avatarUrl} alt={user?.email || "User avatar"} className="object-cover" />
              <AvatarFallback className="bg-status-idle text-status-idle-foreground text-sm font-medium uppercase">
                {user?.email ? user.email.substring(0, 2) : "OP"}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">
                  {user?.email || "Operator"}
                </p>
                <p className="text-xs leading-none text-muted-foreground">
                  {user?.authority || "User Account"}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer">
              <User className="mr-2 h-4 w-4" />
              <span>Profile</span>
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer">
              <Settings className="mr-2 h-4 w-4" />
              <span>Settings</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
              onClick={() => logout()}
            >
              <LogOut className="mr-2 h-4 w-4" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
