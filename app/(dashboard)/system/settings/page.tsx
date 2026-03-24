"use client"

import { useState } from "react"
import { AppLayout } from "@/components/layout/app-layout"
import { SystemLayout } from "@/components/layout/system-layout"
import { Settings, Building, Globe, Bell, Database, Shield, Palette, Clock, Save } from "lucide-react"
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
}

const settingCategories = [
  { id: "company", name: "Thông tin công ty", icon: Building },
  { id: "notifications", name: "Thông báo", icon: Bell },
  { id: "appearance", name: "Giao diện", icon: Palette },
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
        <Tabs defaultValue="company" className="w-full">
          <div className="flex items-center justify-between mb-6">
            <TabsList className="grid grid-cols-3 gap-1">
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

          {/* Appearance */}
          <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="h-5 w-5" />
                  Giao diện
                </CardTitle>
                <CardDescription>Tùy chỉnh giao diện người dùng</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <Label>Màu chủ đạo</Label>
                  <div className="flex gap-3">
                    {["violet", "blue", "green", "orange", "red"].map((color) => (
                      <button
                        key={color}
                        onClick={() => updateSetting("primaryColor", color)}
                        className={cn(
                          "w-10 h-10 rounded-full transition-all",
                          color === "violet" && "bg-violet-500",
                          color === "blue" && "bg-blue-500",
                          color === "green" && "bg-green-500",
                          color === "orange" && "bg-orange-500",
                          color === "red" && "bg-red-500",
                          settings.primaryColor === color && "ring-2 ring-offset-2 ring-gray-400"
                        )}
                      />
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-lg border">
                    <div>
                      <p className="font-medium">Chế độ tối</p>
                      <p className="text-sm text-muted-foreground">Sử dụng giao diện tối</p>
                    </div>
                    <Switch
                      checked={settings.darkMode}
                      onCheckedChange={(v) => updateSetting("darkMode", v)}
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-lg border">
                    <div>
                      <p className="font-medium">Chế độ thu gọn</p>
                      <p className="text-sm text-muted-foreground">Hiển thị giao diện nhỏ gọn hơn</p>
                    </div>
                    <Switch
                      checked={settings.compactMode}
                      onCheckedChange={(v) => updateSetting("compactMode", v)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </SystemLayout>
    </AppLayout>
  )
}
