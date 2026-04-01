"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Globe,
  Moon,
  Sun,
  Bell,
  Grid3X3,
  LogOut,
  Menu,
  MoreVertical,
  User,
  Settings,
  LayoutDashboard,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTrigger,
  SheetClose,
  SheetTitle,
} from "@/components/ui/sheet";
import { Sidebar } from "./sidebar";

export function Header() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const { mutate: logout } = useLogout();
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState(false);
  const [isRightMenuOpen, setIsRightMenuOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      // Match tailwind's md breakpoint (768px)
      if (window.innerWidth >= 768) {
        setIsLeftSidebarOpen(false);
        setIsRightMenuOpen(false);
      }
    };
    
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    setMounted(true);
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {}
    }
  }, []);

  const pathname = usePathname();

  useEffect(() => {
    setIsLeftSidebarOpen(false);
    setIsRightMenuOpen(false);
  }, [pathname]);

  if (!mounted) return null;

  return (
    <header className="h-14 bg-sidebar flex items-center justify-between px-6 border-b border-sidebar-border sticky top-0 z-50">
      {/* --- LEFT SIDE --- */}
      <div className="flex items-center gap-4">
        {/* Mobile Sidebar Trigger */}
        <div className="md:hidden">
          <Sheet open={isLeftSidebarOpen} onOpenChange={setIsLeftSidebarOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="text-sidebar-foreground/80 hover:text-primary-foreground hover:bg-primary dark:hover:bg-white dark:hover:text-primary transition-all"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="p-0 border-none w-full sm:w-[80vw]"
              hideClose
            >
              <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              <Sidebar className="w-full flex" />
              <div className="absolute top-4 right-4 z-[100]">
                <SheetClose className="flex items-center justify-center p-2 rounded-full bg-sidebar-accent/50 text-sidebar-foreground border border-sidebar-border shadow-md backdrop-blur-md transition-all hover:bg-destructive hover:text-destructive-foreground hover:border-destructive focus:outline-none focus:ring-2 focus:ring-sidebar-ring focus:ring-offset-2">
                  <X className="h-5 w-5" />
                  <span className="sr-only">Close sidebar</span>
                </SheetClose>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Desktop Project Name */}
        <h1 className="text-sidebar-foreground font-semibold tracking-wider text-lg hidden md:block">
          DI.SEEP OEE
    <header className="h-14 bg-sidebar flex items-center justify-between px-6 border-b border-sidebar-border sticky top-0 z-50 relative">
      <div className="flex items-center gap-4">
        {/* Placeholder for left content if needed */}
      </div>

      <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 ml-[-128px] hidden md:block">
        <h1 className="text-xl font-bold tracking-[0.1em] bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent drop-shadow-sm whitespace-nowrap">
          NHÀ MÁY HƯỚNG CHUYỂN ĐỔI SỐ
        </h1>
      </div>

      {/* --- CENTER (MOBILE) --- */}
      <h1 className="md:hidden text-sidebar-foreground font-semibold tracking-wider text-lg absolute left-1/2 -translate-x-1/2">
        DI.SEEP OEE
      </h1>

      {/* --- RIGHT SIDE --- */}
      {/* Desktop View */}
      <div className="hidden md:flex items-center gap-2">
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
              <AvatarImage
                src={user?.avatar || user?.avatarUrl}
                alt={user?.email || "User avatar"}
                className="object-cover"
              />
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

      {/* Mobile View */}
      <div className="flex md:hidden items-center">
        <Sheet open={isRightMenuOpen} onOpenChange={setIsRightMenuOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-sidebar-foreground/80 hover:text-primary-foreground hover:bg-primary dark:hover:bg-white dark:hover:text-primary transition-all"
            >
              <MoreVertical className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="right"
            className="w-[300px] sm:w-[400px]"
            hideClose
          >
            <SheetTitle className="sr-only">User Menu</SheetTitle>
            <div className="absolute top-4 right-4 z-[100]">
              <SheetClose className="flex items-center justify-center p-2 rounded-full bg-white dark:bg-sidebar-accent/50 text-sidebar-foreground border border-sidebar-border shadow-md backdrop-blur-md transition-all group hover:bg-destructive hover:text-white hover:border-destructive focus:outline-none focus:ring-2 focus:ring-sidebar-ring focus:ring-offset-2">
                <X className="h-5 w-5 text-black dark:text-sidebar-foreground group-hover:text-white transition-colors" />
                <span className="sr-only">Close menu</span>
              </SheetClose>
            </div>
            <SheetHeader className="text-left border-b pb-4 mb-4 mt-4 pr-12">
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10 bg-status-idle">
                  <AvatarImage
                    src={user?.avatar || user?.avatarUrl}
                    alt={user?.email || "User avatar"}
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-status-idle text-status-idle-foreground text-sm font-medium uppercase">
                    {user?.email ? user.email.substring(0, 2) : "OP"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <p className="text-sm font-medium leading-none mb-1 text-foreground">
                    {user?.email || "Operator"}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user?.authority || "User Account"}
                  </p>
                </div>
              </div>
            </SheetHeader>
            <div className="flex flex-col gap-2">
              <Button
                variant="ghost"
                className="justify-start w-full font-normal"
              >
                <User className="mr-2 h-5 w-5" />
                Profile
              </Button>
              <Button
                variant="ghost"
                className="justify-start w-full font-normal"
              >
                <Settings className="mr-2 h-5 w-5" />
                Settings
              </Button>

              <div className="my-2 border-t" />

              <Link href="/dashboard" className="w-full">
                <Button
                  variant="ghost"
                  className="justify-start w-full font-normal"
                >
                  <LayoutDashboard className="mr-2 h-5 w-5" />
                  DI.OEE
                </Button>
              </Link>

              <Button
                variant="ghost"
                className="justify-start w-full font-normal"
              >
                <Globe className="mr-2 h-5 w-5" />
                Language
              </Button>

              <Button
                variant="ghost"
                className="justify-start w-full font-normal"
                onClick={() =>
                  setTheme(resolvedTheme === "dark" ? "light" : "dark")
                }
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="mr-2 h-5 w-5" />
                ) : (
                  <Moon className="mr-2 h-5 w-5" />
                )}
                Theme
              </Button>

              <Button
                variant="ghost"
                className="justify-start w-full relative font-normal text-left sm:text-left"
              >
                <div className="flex items-center w-full">
                  <Bell className="mr-2 h-5 w-5" />
                  Notifications
                  <span className="absolute top-2 left-6 h-2 w-2 bg-destructive border border-sidebar rounded-full" />
                </div>
              </Button>

              <Button
                variant="ghost"
                className="justify-start w-full font-normal"
              >
                <Grid3X3 className="mr-2 h-5 w-5" />
                Apps
              </Button>

              <div className="my-2 border-t" />

              <Button
                variant="ghost"
                className="justify-start w-full font-normal text-destructive focus:text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => logout()}
              >
                <LogOut className="mr-2 h-5 w-5" />
                Log out
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
