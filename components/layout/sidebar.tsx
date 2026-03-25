"use client"

import { useState, useEffect } from "react"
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
  ClipboardList,
  CalendarDays,
  Play,
  RefreshCw,
  FileText,
  LayoutDashboard,
  PieChart,
  Pause,
  Activity,
  Database,
  BarChart3,
  Network,
} from "lucide-react"

interface NavItem {
  title: string
  href: string
  icon: React.ElementType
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
    id: "master-data",
    title: "Thiết lập dữ liệu cơ bản",
    icon: Package,
    color: "bg-primary",
    items: [
      { title: "Khu vực sản xuất", href: "/master-data/production-areas", icon: MapPin },
      { title: "Thiết bị", href: "/master-data/equipment", icon: Cpu },
      { title: "Sản phẩm", href: "/master-data/products", icon: Package },
      { title: "Nguyên nhân ngừng máy", href: "/master-data/stoppage-reasons", icon: AlertTriangle },
      { title: "Nguyên nhân NG sản phẩm", href: "/master-data/ng-reasons", icon: AlertCircle },
      { title: "Ca làm việc", href: "/master-data/work-shifts", icon: Clock },
      { title: "Lịch làm việc", href: "/master-data/work-schedules", icon: Calendar },
    ],
  },
  {
    id: "production",
    title: "Thực thi sản xuất",
    icon: Play,
    color: "bg-success",
    items: [
      { title: "Phân công sản xuất", href: "/production/assignment", icon: ClipboardList },
      { title: "Kế hoạch tuần", href: "/production/weekly-plan", icon: CalendarDays },
      { title: "Bắt đầu sản xuất", href: "/production/start", icon: Play },
      { title: "Cập nhật sản xuất", href: "/production/update", icon: RefreshCw },
    ],
  },
  {
    id: "reports",
    title: "Báo cáo",
    icon: FileText,
    color: "bg-warning",
    items: [
      { title: "Báo cáo sản xuất hàng ngày", href: "/reports/daily-production", icon: FileText },
      { title: "Báo cáo thống kê NG", href: "/reports/ng-statistics", icon: PieChart },
      { title: "Báo cáo ngừng máy", href: "/reports/machine-stoppage", icon: Pause },
      { title: "Tỷ lệ máy chạy", href: "/reports/machine-running-rate", icon: Activity },
      { title: "Báo cáo chỉ số OEE", href: "/reports/oee-index", icon: BarChart3 },
    ],
  },
  {
    id: "analysis",
    title: "Phân tích",
    icon: PieChart,
    color: "bg-accent",
    items: [
      { title: "Phân tích hoạt động...", href: "/analysis/activity", icon: Activity },
      { title: "Phân tích OEE/A", href: "/analysis/oee-a", icon: PieChart },
    ],
  },
  {
    id: "settings",
    title: "Settings",
    icon: Settings,
    color: "bg-muted-foreground",
    items: [
      { title: "Danh sách Khách thuê", href: "/system/tenant-list", icon: Shield },
      { title: "Người dùng Khách thuê", href: "/system/tenants", icon: Users },
      { title: "Quản lý người dùng (Demo)", href: "/system/users", icon: Users },
      { title: "DataHub", href: "/settings/datahub", icon: Network },
    ],
  },
]


export function Sidebar() {
  const pathname = usePathname()
  const [searchQuery, setSearchQuery] = useState("")
  const [expandedModules, setExpandedModules] = useState<string[]>(["master-data", "production", "reports"])
  const [role, setRole] = useState<string | null>(null)

  useEffect(() => {
    setRole(localStorage.getItem('role'))
  }, [])

  const displayModules = role === 'SYS_ADMIN' 
    ? modules.filter(m => m.id === 'settings').map(m => ({
        ...m,
        items: m.items.filter(item => ['/system/tenant-list', '/system/tenants', '/system/users'].includes(item.href))
      }))
    : modules;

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
  const activeModuleId = displayModules.find((m) => isModuleActive(m))?.id
  if (activeModuleId && !expandedModules.includes(activeModuleId)) {
    setExpandedModules((prev) => [...prev, activeModuleId])
  }

  return (
    <aside className="w-64 bg-sidebar border-r border-sidebar-border flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="p-4 border-b border-sidebar-border">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center shadow-md">
            <span className="text-primary-foreground font-bold text-lg">DI</span>
          </div>
          <div className="flex flex-col">
            <span className="text-sidebar-foreground font-bold text-base tracking-wide">
              DATA <span className="text-primary">INSIGHT</span>
            </span>
            <span className="text-sidebar-foreground/50 text-[10px] tracking-wider">OEE MANAGEMENT</span>
          </div>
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
          {displayModules.map((module) => {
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
        <Link
          href="/dashboard"
          className="flex items-center gap-2 px-3 py-2 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground rounded-md hover:bg-sidebar-accent/50 transition-colors"
        >
          <LayoutDashboard className="h-4 w-4" />
          <span>Dashboard</span>
        </Link>
      </div>
    </aside>
  )
}
