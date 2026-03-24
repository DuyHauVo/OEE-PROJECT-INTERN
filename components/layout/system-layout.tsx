"use client"

import { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Users, Shield, Settings } from "lucide-react"
import { cn } from "@/lib/utils"

interface Tab {
  id: string
  label: string
  href: string
  icon: React.ElementType
  count: number
}

const tabs: Tab[] = [
  { id: "users", label: "Tạo tài khoản người dùng", href: "/system/users", icon: Users, count: 5 },
  { id: "permissions", label: "Phân quyền người dùng", href: "/system/permissions", icon: Shield, count: 4 },
  { id: "settings", label: "Cài đặt hệ thống", href: "/system/settings", icon: Settings, count: 8 },
]

interface SystemLayoutProps {
  title: string
  description: string
  icon: React.ElementType
  iconColor: string
  totalRecords: number
  children: ReactNode
}

export function SystemLayout({
  title,
  description,
  icon: Icon,
  iconColor,
  totalRecords,
  children,
}: SystemLayoutProps) {
  const pathname = usePathname()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={cn("p-3 rounded-lg", iconColor)}>
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground">
              Quản lý hệ thống: {title}
            </h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        <div className="text-sm text-muted-foreground">
          Tổng: <span className="text-primary font-medium">{totalRecords} bản ghi</span>
        </div>
      </div>

      {/* Content */}
      <div className="bg-card rounded-lg border p-6">
        {children}
      </div>
    </div>
  )
}
