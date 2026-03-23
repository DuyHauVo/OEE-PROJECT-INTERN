"use client"

import { useState } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { SystemLayout } from "@/components/layout/system-layout"
import { Shield, Check, X, Users, FileText, Settings, BarChart3, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

interface Permission {
  id: string
  name: string
  description: string
  module: string
}

interface Role {
  id: string
  name: string
  description: string
  color: string
  userCount: number
  permissions: string[]
}

const modules = [
  { id: "system", name: "Quản lý hệ thống", icon: Settings },
  { id: "master-data", name: "Dữ liệu cơ bản", icon: FileText },
  { id: "production", name: "Thực thi sản xuất", icon: Play },
  { id: "reports", name: "Báo cáo", icon: BarChart3 },
]

const permissions: Permission[] = [
  // System
  { id: "sys-view", name: "Xem người dùng", description: "Xem danh sách người dùng", module: "system" },
  { id: "sys-create", name: "Tạo người dùng", description: "Tạo tài khoản mới", module: "system" },
  { id: "sys-edit", name: "Sửa người dùng", description: "Chỉnh sửa thông tin người dùng", module: "system" },
  { id: "sys-delete", name: "Xóa người dùng", description: "Xóa tài khoản người dùng", module: "system" },
  { id: "sys-perm", name: "Phân quyền", description: "Quản lý phân quyền", module: "system" },
  { id: "sys-settings", name: "Cài đặt hệ thống", description: "Cấu hình hệ thống", module: "system" },
  // Master Data
  { id: "md-view", name: "Xem dữ liệu", description: "Xem dữ liệu cơ bản", module: "master-data" },
  { id: "md-edit", name: "Sửa dữ liệu", description: "Chỉnh sửa dữ liệu", module: "master-data" },
  { id: "md-delete", name: "Xóa dữ liệu", description: "Xóa dữ liệu", module: "master-data" },
  // Production
  { id: "prod-view", name: "Xem sản xuất", description: "Xem thông tin sản xuất", module: "production" },
  { id: "prod-assign", name: "Phân công", description: "Phân công sản xuất", module: "production" },
  { id: "prod-start", name: "Bắt đầu SX", description: "Bắt đầu sản xuất", module: "production" },
  { id: "prod-update", name: "Cập nhật SX", description: "Cập nhật tiến độ", module: "production" },
  { id: "prod-end", name: "Kết thúc SX", description: "Kết thúc sản xuất", module: "production" },
  // Reports
  { id: "rpt-daily", name: "BC hàng ngày", description: "Xem báo cáo hàng ngày", module: "reports" },
  { id: "rpt-ng", name: "BC thống kê NG", description: "Xem báo cáo NG", module: "reports" },
  { id: "rpt-stop", name: "BC ngừng máy", description: "Xem báo cáo ngừng máy", module: "reports" },
  { id: "rpt-oee", name: "BC OEE", description: "Xem báo cáo OEE", module: "reports" },
  { id: "rpt-dashboard", name: "Dashboard", description: "Xem Dashboard hiện trường", module: "reports" },
  { id: "rpt-export", name: "Xuất báo cáo", description: "Xuất báo cáo ra file", module: "reports" },
]

const initialRoles: Role[] = [
  {
    id: "r-1",
    name: "Admin",
    description: "Quản trị viên toàn quyền",
    color: "bg-red-500",
    userCount: 1,
    permissions: permissions.map(p => p.id),
  },
  {
    id: "r-2",
    name: "Quản lý",
    description: "Quản lý sản xuất",
    color: "bg-blue-500",
    userCount: 3,
    permissions: ["sys-view", "md-view", "md-edit", "md-delete", "prod-view", "prod-assign", "prod-start", "prod-update", "prod-end", "rpt-daily", "rpt-ng", "rpt-stop", "rpt-oee", "rpt-dashboard", "rpt-export"],
  },
  {
    id: "r-3",
    name: "Giám sát",
    description: "Giám sát sản xuất",
    color: "bg-amber-500",
    userCount: 5,
    permissions: ["md-view", "prod-view", "prod-update", "rpt-daily", "rpt-ng", "rpt-stop", "rpt-oee", "rpt-dashboard"],
  },
  {
    id: "r-4",
    name: "Nhân viên",
    description: "Nhân viên sản xuất",
    color: "bg-gray-500",
    userCount: 20,
    permissions: ["prod-view", "prod-start", "prod-update", "prod-end"],
  },
]

export default function PermissionsPage() {
  const [roles, setRoles] = useState<Role[]>(initialRoles)
  const [selectedRole, setSelectedRole] = useState<Role>(initialRoles[0])

  const togglePermission = (permId: string) => {
    setRoles(prev => prev.map(role => {
      if (role.id !== selectedRole.id) return role
      
      const hasPermission = role.permissions.includes(permId)
      return {
        ...role,
        permissions: hasPermission
          ? role.permissions.filter(p => p !== permId)
          : [...role.permissions, permId]
      }
    }))
    
    setSelectedRole(prev => {
      const hasPermission = prev.permissions.includes(permId)
      return {
        ...prev,
        permissions: hasPermission
          ? prev.permissions.filter(p => p !== permId)
          : [...prev.permissions, permId]
      }
    })
  }

  const getModulePermissions = (moduleId: string) => {
    return permissions.filter(p => p.module === moduleId)
  }

  const hasPermission = (permId: string) => {
    return selectedRole.permissions.includes(permId)
  }

  return (
    <AppLayout>
      <SystemLayout
        title="Phân quyền người dùng"
        description="Quản lý vai trò và quyền hạn trong hệ thống OEE"
        icon={Shield}
        iconColor="bg-violet-500/15 text-violet-600"
        totalRecords={roles.length}
      >
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Roles List */}
          <div className="lg:col-span-1 space-y-3">
            <h3 className="font-medium text-sm text-muted-foreground mb-3">DANH SÁCH VAI TRÒ</h3>
            {roles.map((role) => (
              <Card
                key={role.id}
                className={cn(
                  "cursor-pointer transition-all hover:shadow-md",
                  selectedRole.id === role.id && "ring-2 ring-primary"
                )}
                onClick={() => setSelectedRole(role)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", role.color)}>
                      <Shield className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium">{role.name}</h4>
                      <p className="text-xs text-muted-foreground">{role.description}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Users className="h-4 w-4" />
                      <span>{role.userCount} người dùng</span>
                    </div>
                    <Badge variant="secondary">
                      {role.permissions.length} quyền
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Permissions Matrix */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", selectedRole.color)}>
                        <Shield className="h-4 w-4 text-white" />
                      </div>
                      Phân quyền: {selectedRole.name}
                    </CardTitle>
                    <CardDescription>{selectedRole.description}</CardDescription>
                  </div>
                  <Button variant="outline" size="sm">
                    Lưu thay đổi
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="system" className="w-full">
                  <TabsList className="grid w-full grid-cols-4">
                    {modules.map((module) => {
                      const ModuleIcon = module.icon
                      return (
                        <TabsTrigger key={module.id} value={module.id} className="flex items-center gap-2">
                          <ModuleIcon className="h-4 w-4" />
                          <span className="hidden sm:inline">{module.name}</span>
                        </TabsTrigger>
                      )
                    })}
                  </TabsList>

                  {modules.map((module) => (
                    <TabsContent key={module.id} value={module.id} className="mt-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {getModulePermissions(module.id).map((perm) => (
                          <div
                            key={perm.id}
                            className={cn(
                              "flex items-center justify-between p-4 rounded-lg border transition-colors",
                              hasPermission(perm.id) ? "bg-green-50 border-green-200" : "bg-muted/30"
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center",
                                hasPermission(perm.id) ? "bg-green-500" : "bg-muted"
                              )}>
                                {hasPermission(perm.id) ? (
                                  <Check className="h-4 w-4 text-white" />
                                ) : (
                                  <X className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>
                              <div>
                                <h4 className="font-medium text-sm">{perm.name}</h4>
                                <p className="text-xs text-muted-foreground">{perm.description}</p>
                              </div>
                            </div>
                            <Switch
                              checked={hasPermission(perm.id)}
                              onCheckedChange={() => togglePermission(perm.id)}
                              disabled={selectedRole.name === "Admin"}
                            />
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                  ))}
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </SystemLayout>
    </AppLayout>
  )
}
