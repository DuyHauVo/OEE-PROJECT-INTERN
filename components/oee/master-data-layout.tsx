"use client"

import { createContext, useContext, useState, useEffect, ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowLeft, BarChart3, Settings, Package, AlertTriangle, AlertCircle, Clock, Calendar, AlignJustify, LayoutGrid } from "lucide-react"
import { cn } from "@/lib/utils"

export const MasterDataViewContext = createContext({
  viewMode: "table" as "table" | "card",
  setViewMode: (v: "table" | "card") => {}
})

export function useMasterDataView() {
  return useContext(MasterDataViewContext)
}

interface Tab {
  id: string
  label: string
  href: string
  icon: React.ElementType
  count: number
  color: string
}

const tabs: Tab[] = [
  { id: "production-areas", label: "Khu vực sản xuất", href: "/master-data/production-areas", icon: BarChart3, count: 6, color: "bg-primary/15 text-primary" },
  { id: "equipment", label: "Dữ liệu Thiết bị SX", href: "/master-data/equipment", icon: Settings, count: 6, color: "bg-muted text-muted-foreground" },
  { id: "stoppage-reasons", label: "Nguyên nhân ngừng máy", href: "/master-data/stoppage-reasons", icon: AlertTriangle, count: 6, color: "bg-status-stopped/15 text-status-stopped" },
  { id: "products", label: "Dữ liệu sản phẩm", href: "/master-data/products", icon: Package, count: 6, color: "bg-status-idle/15 text-status-idle" },
  { id: "ng-reasons", label: "Dữ liệu lỗi NG", href: "/master-data/ng-reasons", icon: AlertCircle, count: 6, color: "bg-oee-poor/15 text-oee-poor" },
  { id: "work-shifts", label: "Dữ liệu ca làm việc", href: "/master-data/work-shifts", icon: Clock, count: 4, color: "bg-chart-4/15 text-chart-4" },
  { id: "work-schedules", label: "Lịch làm việc", href: "/master-data/work-schedules", icon: Calendar, count: 4, color: "bg-chart-2/15 text-chart-2" },
]

interface MasterDataLayoutProps {
  title: string
  description: string
  icon: React.ElementType
  iconColor: string
  totalRecords: number
  children: ReactNode
}

export function MasterDataLayout({
  title,
  description,
  icon: Icon,
  iconColor,
  totalRecords,
  children,
}: MasterDataLayoutProps) {
  const pathname = usePathname()
  const [viewMode, setViewMode] = useState<"table" | "card">("table")

  useEffect(() => {
    const checkMobile = () => {
      if (window.innerWidth < 768) {
        setViewMode("card")
      } else {
        setViewMode("table")
      }
    }
    checkMobile()
    window.addEventListener("resize", checkMobile)
    return () => window.removeEventListener("resize", checkMobile)
  }, [])

  return (
    <MasterDataViewContext.Provider value={{ viewMode, setViewMode }}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-0">
          <div className="flex items-center justify-center md:justify-start gap-4 w-full md:w-auto">
            <div className={cn("p-2 md:p-3 rounded-lg shrink-0", iconColor)}>
              <Icon className="h-6 w-6" />
            </div>
            <div className="text-left">
              <h1 className="text-lg md:text-xl font-semibold text-foreground">
                Thiết Lập Dữ Liệu: {title}
              </h1>
              <p className="hidden md:block text-sm text-muted-foreground">{description}</p>
            </div>
          </div>
          <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto">
            <div className="text-sm text-muted-foreground whitespace-nowrap">
              Tổng: <span className="text-primary font-medium">{totalRecords} bản ghi</span>
            </div>
            <div className="flex md:hidden items-center bg-muted p-1 rounded-md shrink-0">
              <button  
                className={cn("p-1.5 rounded-sm transition-colors", viewMode === "card" ? "bg-background shadow-sm" : "text-muted-foreground hover:bg-background/50")}
                onClick={() => setViewMode("card")}
                title="Dạng thẻ"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button 
                className={cn("p-1.5 rounded-sm transition-colors", viewMode === "table" ? "bg-background shadow-sm" : "text-muted-foreground hover:bg-background/50")}
                onClick={() => setViewMode("table")}
                title="Dạng bảng"
              >
                <AlignJustify className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="bg-card rounded-lg border p-3 md:p-6 w-full max-w-full overflow-hidden">
          {children}
        </div>
      </div>
    </MasterDataViewContext.Provider>
  )
}

export function MasterDataSidebar() {
  const pathname = usePathname()

  return (
    <div className="w-56 bg-sidebar p-4 space-y-2">
      <Link href="/" className="flex items-center gap-2 text-sidebar-foreground/70 hover:text-sidebar-foreground mb-4">
        <ArrowLeft className="h-4 w-4" />
        <span className="text-sm">Trở về Trang chủ</span>
      </Link>

      <div className="relative mb-4">
        <input
          type="search"
          placeholder="Tìm kiếm..."
          className="w-full px-3 py-2 text-sm rounded-md bg-sidebar-accent border-none text-sidebar-foreground placeholder:text-sidebar-foreground/50"
        />
      </div>

      {tabs.map((tab) => {
        const isActive = pathname === tab.href
        const TabIcon = tab.icon
        return (
          <Link key={tab.id} href={tab.href}>
            <div
              className={cn(
                "flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent"
              )}
            >
              <div className="flex items-center gap-3">
                <TabIcon className="h-4 w-4" />
                <span>{tab.label}</span>
              </div>
              <Badge
                variant="secondary"
                className={cn(
                  "h-5 min-w-5 flex items-center justify-center rounded-full text-xs",
                  isActive ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary text-primary-foreground"
                )}
              >
                {tab.count}
              </Badge>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
