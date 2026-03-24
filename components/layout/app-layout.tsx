"use client"

import { Sidebar } from "@/components/layout/sidebar"
import { Header } from "@/components/layout/header"
import { cn } from "@/lib/utils"

interface AppLayoutProps {
  children: React.ReactNode
  noPadding?: boolean
}

export function AppLayout({ children, noPadding }: AppLayoutProps) {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className={cn("flex-1 overflow-auto", !noPadding && "p-6")}>
          {children}
        </main>
      </div>
    </div>
  )
}
