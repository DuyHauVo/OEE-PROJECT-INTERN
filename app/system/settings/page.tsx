"use client"

import { useState } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { SystemLayout } from "@/components/oee/system-layout"
import { Settings, Building, Globe, Bell, Database, Shield, Clock, Save, Plus, Trash2, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

interface SystemSettings {
  companyName: string
  companyAddress: string
  companyPhone: string
  companyEmail: string
  language: string
  timezone: string
  dateFormat: string
  timeFormat: string
  emailNotifications: boolean
  smsNotifications: boolean
  pushNotifications: boolean
  dailyReport: boolean
  weeklyReport: boolean
  alertThreshold: string
  backupFrequency: string
  autoBackup: boolean
  dataRetention: string
  twoFactorAuth: boolean
  sessionTimeout: string
  passwordExpiry: string
  primaryColor: string
  darkMode: boolean
  compactMode: boolean
  refreshInterval: string
  defaultShift: string
  oeeTarget: string
  // Thingsboard settings
  thingsboardHost: string
  thingsboardPort: string
  thingsboardTenantId: string
  thingsboardCustomerId: string
  thingsboardApiToken: string
  // Data Hub
  dataHubEnabled: boolean
}

const initialSettings: SystemSettings = {
  companyName: "Công ty TNHH ABC",
  companyAddress: "123 Đường Nguyễn Văn Linh, Quận 7, TP.HCM",
  companyPhone: "028 1234 5678",
  companyEmail: "contact@abc-company.com",
  language: "vi",
  timezone: "Asia/Ho_Chi_Minh",
  dateFormat: "DD/MM/YYYY",
  timeFormat: "24h",
  emailNotifications: true,
  smsNotifications: false,
  pushNotifications: true,
  dailyReport: true,
  weeklyReport: true,
  alertThreshold: "80",
  backupFrequency: "daily",
  autoBackup: true,
  dataRetention: "365",
  twoFactorAuth: false,
  sessionTimeout: "30",
  passwordExpiry: "90",
  primaryColor: "violet",
  darkMode: false,
  compactMode: false,
  refreshInterval: "30",
  defaultShift: "shift-1",
  oeeTarget: "85",
  // Thingsboard
  thingsboardHost: "thingsboard.example.com",
  thingsboardPort: "8080",
  thingsboardTenantId: "tenant-001",
  thingsboardCustomerId: "customer-001",
  thingsboardApiToken: "tb_api_token_xxxx",
  dataHubEnabled: true,
}

const settingCategories = [
  { id: "general", name: "Kết nối Thingsboard", icon: Globe },
  { id: "data-hub", name: "Data Hub", icon: Database },
  { id: "company", name: "Thông tin công ty", icon: Building },
  { id: "notifications", name: "Thông báo", icon: Bell },
]

export default function SettingsPage() {
  const [settings, setSettings] = useState<SystemSettings>(initialSettings)
  const [isSaving, setIsSaving] = useState(false)

  const updateSetting = <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  const handleSave = async () => {
    setIsSaving(true)
    // Simulate save
    await new Promise(resolve => setTimeout(resolve, 1000))
    setIsSaving(false)
  }

  return (
    <AppLayout>
      <SystemLayout
        title="Cài đặt hệ thống"
        description="Cấu hình các thông số và tùy chọn của hệ thống OEE"
        icon={Settings}
        iconColor="bg-gray-500/15 text-gray-600"
        totalRecords={settingCategories.length}
      >
        <Tabs defaultValue="general" className="w-full">
          <div className="flex items-center justify-between mb-6">
            <TabsList className="grid grid-cols-4 gap-1">
              {settingCategories.map((cat) => {
                const CatIcon = cat.icon
                return (
                  <TabsTrigger key={cat.id} value={cat.id} className="flex items-center gap-2 px-3">
                    <CatIcon className="h-4 w-4" />
                    <span className="hidden lg:inline text-xs">{cat.name}</span>
                  </TabsTrigger>
                )
              })}
            </TabsList>
            <Button onClick={handleSave} disabled={isSaving}>
              <Save className="h-4 w-4 mr-2" />
              {isSaving ? "Đang lưu..." : "Lưu cài đặt"}
            </Button>
          </div>

          {/* Thingsboard General Settings */}
          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  Kết nối Thingsboard
                </CardTitle>
                <CardDescription>Cấu hình kết nối tới Thingsboard qua Tenant hoặc Customer</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="thingsboardHost">Host Thingsboard</Label>
                    <Input
                      id="thingsboardHost"
                      placeholder="thingsboard.example.com"
                      value={settings.thingsboardHost}
                      onChange={(e) => updateSetting("thingsboardHost", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="thingsboardPort">Port</Label>
                    <Input
                      id="thingsboardPort"
                      placeholder="8080"
                      value={settings.thingsboardPort}
                      onChange={(e) => updateSetting("thingsboardPort", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="thingsboardTenantId">Tenant ID</Label>
                    <Input
                      id="thingsboardTenantId"
                      placeholder="tenant-001"
                      value={settings.thingsboardTenantId}
                      onChange={(e) => updateSetting("thingsboardTenantId", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="thingsboardCustomerId">Customer ID</Label>
                    <Input
                      id="thingsboardCustomerId"
                      placeholder="customer-001"
                      value={settings.thingsboardCustomerId}
                      onChange={(e) => updateSetting("thingsboardCustomerId", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="thingsboardApiToken">API Token</Label>
                    <div className="flex gap-2">
                      <Input
                        id="thingsboardApiToken"
                        placeholder="tb_api_token_xxxx"
                        type="password"
                        value={settings.thingsboardApiToken}
                        onChange={(e) => updateSetting("thingsboardApiToken", e.target.value)}
                      />
                      <Button size="sm" variant="outline" className="shrink-0">
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Data Hub */}
          <TabsContent value="data-hub">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Data Hub
                </CardTitle>
                <CardDescription>Tạo và quản lý Gateway/Device từ OEE</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg border">
                  <div>
                    <p className="font-medium">Kích hoạt Data Hub</p>
                    <p className="text-sm text-muted-foreground">Cho phép tạo Gateway và Device từ OEE</p>
                  </div>
                  <Switch
                    checked={settings.dataHubEnabled}
                    onCheckedChange={(v) => updateSetting("dataHubEnabled", v)}
                  />
                </div>

                {settings.dataHubEnabled && (
                  <div className="space-y-4 pt-4 border-t">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm">Danh sách Gateway</h4>
                        <Button size="sm" className="gap-1">
                          <Plus className="h-3 w-3" />
                          Tạo Gateway
                        </Button>
                      </div>
                      <div className="border rounded-lg overflow-hidden">
                        <table className="w-full text-sm">
                          <thead className="bg-muted/50 border-b">
                            <tr>
                              <th className="px-4 py-2 text-left font-medium">Tên Gateway</th>
                              <th className="px-4 py-2 text-left font-medium">Mã Gateway</th>
                              <th className="px-4 py-2 text-left font-medium">Trạng thái</th>
                              <th className="px-4 py-2 text-center font-medium">Hành động</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            <tr className="hover:bg-muted/30">
                              <td className="px-4 py-2">Gateway-LineA-01</td>
                              <td className="px-4 py-2 font-mono text-xs">GW-0041</td>
                              <td className="px-4 py-2">
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs">
                                  <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
                                  Online
                                </span>
                              </td>
                              <td className="px-4 py-2 text-center">
                                <Button size="sm" variant="ghost" className="h-6 w-6 p-0">
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </td>
                            </tr>
                            <tr className="hover:bg-muted/30">
                              <td className="px-4 py-2">Gateway-LineB-02</td>
                              <td className="px-4 py-2 font-mono text-xs">GW-0042</td>
                              <td className="px-4 py-2">
                                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs">
                                  <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
                                  Online
                                </span>
                              </td>
                              <td className="px-4 py-2 text-center">
                                <Button size="sm" variant="ghost" className="h-6 w-6 p-0">
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="space-y-3 pt-4 border-t">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-sm">Tạo Credential Key</h4>
                        <Button size="sm" className="gap-1">
                          <Plus className="h-3 w-3" />
                          Tạo Key
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">Tạo API Key để xác thực kết nối từ Gateway tới OEE</p>
                      <div className="p-3 rounded-lg bg-muted/30 border border-border">
                        <p className="text-xs font-mono break-all">sk_key_abc123xyz789def456ghi789jkl012</p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Company Info */}
          <TabsContent value="company">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  Thông tin công ty
                </CardTitle>
                <CardDescription>Cấu hình thông tin doanh nghiệp hiển thị trên hệ thống</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="companyName">Tên công ty</Label>
                    <Input
                      id="companyName"
                      value={settings.companyName}
                      onChange={(e) => updateSetting("companyName", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="companyEmail">Email</Label>
                    <Input
                      id="companyEmail"
                      type="email"
                      value={settings.companyEmail}
                      onChange={(e) => updateSetting("companyEmail", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="companyPhone">Số điện thoại</Label>
                    <Input
                      id="companyPhone"
                      value={settings.companyPhone}
                      onChange={(e) => updateSetting("companyPhone", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="companyAddress">Địa chỉ</Label>
                    <Textarea
                      id="companyAddress"
                      value={settings.companyAddress}
                      onChange={(e) => updateSetting("companyAddress", e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications */}
          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Cài đặt thông báo
                </CardTitle>
                <CardDescription>Quản lý các loại thông báo và cảnh báo</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <h4 className="font-medium text-sm">Kênh thông báo</h4>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 rounded-lg border">
                      <div>
                        <p className="font-medium">Thông báo Email</p>
                        <p className="text-sm text-muted-foreground">Nhận thông báo qua email</p>
                      </div>
                      <Switch
                        checked={settings.emailNotifications}
                        onCheckedChange={(v) => updateSetting("emailNotifications", v)}
                      />
                    </div>
                    <div className="flex items-center justify-between p-4 rounded-lg border">
                      <div>
                        <p className="font-medium">Thông báo SMS</p>
                        <p className="text-sm text-muted-foreground">Nhận thông báo qua tin nhắn SMS</p>
                      </div>
                      <Switch
                        checked={settings.smsNotifications}
                        onCheckedChange={(v) => updateSetting("smsNotifications", v)}
                      />
                    </div>
                    <div className="flex items-center justify-between p-4 rounded-lg border">
                      <div>
                        <p className="font-medium">Thông báo đẩy</p>
                        <p className="text-sm text-muted-foreground">Nhận thông báo trên trình duyệt</p>
                      </div>
                      <Switch
                        checked={settings.pushNotifications}
                        onCheckedChange={(v) => updateSetting("pushNotifications", v)}
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <h4 className="font-medium text-sm">Báo cáo tự động</h4>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 rounded-lg border">
                      <div>
                        <p className="font-medium">Báo cáo hàng ngày</p>
                        <p className="text-sm text-muted-foreground">Gửi báo cáo sản xuất mỗi ngày</p>
                      </div>
                      <Switch
                        checked={settings.dailyReport}
                        onCheckedChange={(v) => updateSetting("dailyReport", v)}
                      />
                    </div>
                    <div className="flex items-center justify-between p-4 rounded-lg border">
                      <div>
                        <p className="font-medium">Báo cáo hàng tuần</p>
                        <p className="text-sm text-muted-foreground">Gửi báo cáo tổng hợp mỗi tuần</p>
                      </div>
                      <Switch
                        checked={settings.weeklyReport}
                        onCheckedChange={(v) => updateSetting("weeklyReport", v)}
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Ngưỡng cảnh báo OEE (%)</Label>
                  <Input
                    type="number"
                    value={settings.alertThreshold}
                    onChange={(e) => updateSetting("alertThreshold", e.target.value)}
                    min={0}
                    max={100}
                  />
                  <p className="text-xs text-muted-foreground">Cảnh báo khi OEE thấp hơn ngưỡng này</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </SystemLayout>
    </AppLayout>
  )
}
