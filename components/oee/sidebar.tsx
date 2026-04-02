"use client"

import { useMemo, useState } from "react"
import { usePermissions } from "@/features/auth/hooks/usePermissions"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import {
  Search,
  ChevronDown,
  ChevronRight,
  Users,
  Shield,
  Settings,
  MapPin,
  Cpu,
  Package,
  AlertCircle,
  AlertTriangle,
  Clock,
  Calendar,
  CalendarDays,
  ClipboardList,
  Play,
  RefreshCw,
  FileText,
  LayoutDashboard,
  PieChart,
  Pause,
  TrendingUp,
  Activity,
  LineChart,
  Radio,
  Sliders,
} from "lucide-react"

interface NavItem {
  title: string
  href: string
  icon: React.ElementType
  /** Required permission id from system-roles.constants / permissions page */
  permission?: string
}

interface NavModule {
  id: string
  title: string
  icon: React.ElementType
  color: string
  items: NavItem[]
}

const modules: NavModule[] = [
  {
    id: "dashboard",
    title: "Dashboard",
    icon: LayoutDashboard,
    color: "bg-indigo-500",
    items: [
      { title: "Tổng quan hệ thống", href: "/dashboard", icon: LayoutDashboard, permission: "rpt-dashboard" },
    ],
  },
  {
    id: "master-data",
    title: "Thiết lập dữ liệu cơ bản",
    icon: Package,
    color: "bg-violet-500",
    items: [
      { title: "Khu vực sản xuất", href: "/master-data/production-areas", icon: MapPin, permission: "md-view" },
      { title: "Sản phẩm", href: "/master-data/products", icon: Package, permission: "md-view" },
      { title: "Thiết bị", href: "/master-data/equipment", icon: Cpu, permission: "md-view" },
      { title: "Nguyên nhân ngừng máy", href: "/master-data/stoppage-reasons", icon: AlertTriangle, permission: "md-view" },
      { title: "Nguyên nhân NG sản phẩm", href: "/master-data/ng-reasons", icon: AlertCircle, permission: "md-view" },
      { title: "Ca làm việc", href: "/master-data/work-shifts", icon: Clock, permission: "md-view" },
      { title: "Lịch làm việc", href: "/master-data/work-schedules", icon: Calendar, permission: "md-view" },
      { title: "Kanban Lịch làm việc", href: "/master-data/work-schedule-kanban", icon: CalendarDays, permission: "md-view" },
    ],
  },
  {
    id: "production",
    title: "Thực thi sản xuất",
    icon: Play,
    color: "bg-emerald-500",
    items: [
      { title: "Phân công sản xuất", href: "/production/assignment", icon: ClipboardList, permission: "prod-assign" },
      { title: "Bắt đầu sản xuất", href: "/production/start", icon: Play, permission: "prod-start" },
      { title: "Cập nhật sản xuất", href: "/production/update", icon: RefreshCw, permission: "prod-update" },
      { title: "Kế hoạch tuần", href: "/production/weekly-plan", icon: CalendarDays, permission: "prod-assign" },
    ],
  },
  {
    id: "reports",
    title: "Báo cáo",
    icon: FileText,
    color: "bg-amber-500",
    items: [
      { title: "Báo cáo sản xuất hàng ngày", href: "/reports/daily-production", icon: FileText, permission: "rpt-daily" },
      { title: "Báo cáo thống kê NG", href: "/reports/ng-statistics", icon: PieChart, permission: "rpt-ng" },
      { title: "Báo cáo ngừng máy", href: "/reports/machine-stoppage", icon: Pause, permission: "rpt-stop" },
      { title: "Tỷ lệ máy chạy", href: "/reports/machine-running-rate", icon: Activity, permission: "rpt-stop" },
      { title: "Báo cáo chỉ số OEE", href: "/reports/oee-report", icon: TrendingUp, permission: "rpt-oee" },
    ],
  },
  {
    id: "analysis",
    title: "Phân tích",
    icon: LineChart,
    color: "bg-teal-500",
    items: [
      { title: "Phân tích hoạt động máy", href: "/reports/machine-activity-analysis", icon: Activity, permission: "rpt-oee" },
      { title: "Phân tích OEE/A", href: "/reports/oee-a-analysis", icon: TrendingUp, permission: "rpt-oee" },
    ],
  },
  {
    id: "system",
    title: "Quản lý hệ thống",
    icon: Settings,
    color: "bg-blue-500",
    items: [
      { title: "Tạo tài khoản người dùng", href: "/system/users", icon: Users, permission: "sys-view" },
      { title: "Phân quyền người dùng", href: "/system/permissions", icon: Shield, permission: "sys-perm" },
      { title: "Cài đặt hệ thống", href: "/system/settings", icon: Settings, permission: "sys-settings" },
    ],
  },
  {
    id: "settings",
    title: "Settings",
    icon: Settings,
    color: "bg-slate-500",
    items: [
      { title: "General", href: "/system/settings/general", icon: Sliders, permission: "sys-settings" },
      { title: "DataHub", href: "/system/settings/datahub", icon: Radio, permission: "sys-settings" },
    ],
  },
]

interface SidebarProps {
  className?: string
}

export function Sidebar({ className }: SidebarProps = {}) {
  const pathname = usePathname()
  const { hasPermission } = usePermissions()
  const [searchQuery, setSearchQuery] = useState("")
  const [expandedModules, setExpandedModules] = useState<string[]>(["dashboard", "master-data", "production", "reports", "analysis", "settings"])

  const visibleModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return modules
      .map((m) => ({
        ...m,
        items: m.items.filter((item) => {
          if (item.permission && !hasPermission(item.permission)) return false
          if (!q) return true
          const titleMatch = item.title.toLowerCase().includes(q)
          const hrefMatch = item.href.toLowerCase().includes(q)
          return titleMatch || hrefMatch
        }),
      }))
      .filter((m) => m.items.length > 0)
  }, [hasPermission, searchQuery])

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) =>
      prev.includes(moduleId)
        ? prev.filter((id) => id !== moduleId)
        : [...prev, moduleId]
    )
  }

  const isModuleActive = (module: NavModule) => {
    return module.items.some(
      (item) => pathname === item.href || pathname.startsWith(item.href + "/")
    )
  }

  const isItemActive = (href: string) => {
    return pathname === href || pathname.startsWith(href + "/")
  }

  // Auto-expand active module
  const activeModuleId = visibleModules.find((m) => isModuleActive(m))?.id
  if (activeModuleId && !expandedModules.includes(activeModuleId)) {
    setExpandedModules((prev) => [...prev, activeModuleId])
  }

  return (
    <aside className={cn("bg-sidebar border-r border-sidebar-border flex flex-col h-screen sticky top-0 w-64", className)}>
      {/* Logo */}
      <div className="p-4 border-b border-sidebar-border">
        <Link href="/dashboard" className="flex items-center gap-3">
          <img src="/logo.png" alt="OEE Management Logo" className="h-[42px] object-contain" />
        </Link>
      </div>

      {/* Search */}
      <div className="p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-sidebar-foreground/50" />
          <Input
            type="search"
            placeholder="Tìm kiếm..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-sidebar-accent border-sidebar-border text-sidebar-foreground placeholder:text-sidebar-foreground/50"
          />
        </div>
      </div>

      {/* Navigation Modules */}
      <nav className="flex-1 overflow-y-auto px-2 pb-4">
        <div className="space-y-1">
          {visibleModules.map((module) => {
            const isExpanded = expandedModules.includes(module.id)
            const isActive = isModuleActive(module)
            const ModuleIcon = module.icon

            return (
              <div key={module.id} className="space-y-0.5">
                {/* Module Header */}
                <button
                  onClick={() => toggleModule(module.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-all",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-foreground font-medium"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50"
                  )}
                >
                  <div className={cn("w-7 h-7 rounded-md flex items-center justify-center", module.color)}>
                    <ModuleIcon className="h-4 w-4 text-white" />
                  </div>
                  <span className="flex-1 text-left truncate">{module.title}</span>
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-sidebar-foreground/50" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-sidebar-foreground/50" />
                  )}
                </button>

                {/* Module Items */}
                {isExpanded && (
                  <div className="ml-4 pl-4 border-l border-sidebar-border/50 space-y-0.5">
                    {module.items.map((item) => {
                      const ItemIcon = item.icon
                      const active = isItemActive(item.href)

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={cn(
                            "flex items-center gap-2.5 px-3 py-2 text-sm rounded-md transition-colors",
                            active
                              ? "bg-primary text-primary-foreground font-medium"
                              : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                          )}
                        >
                          <ItemIcon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{item.title}</span>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-sidebar-border">
      </div>
    </aside>
  )
}
