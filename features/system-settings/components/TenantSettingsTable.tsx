"use client"

import { useState } from "react"
import { useTenantSettingsQuery } from "../hooks/useSystemSettings"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Server, Loader2, Eye, EyeOff } from "lucide-react"

import { TenantSetting } from "../api/system-settings.api"

interface TenantSettingsTableProps {
  onRowSelect?: (setting: TenantSetting) => void
}

export function TenantSettingsTable({ onRowSelect }: TenantSettingsTableProps) {
  const { data: tenantSetting, isLoading: isLoadingTenant } = useTenantSettingsQuery()
  const [showPassword, setShowPassword] = useState(false)

  return (
    <Card className="border">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Server className="h-5 w-5 text-primary" />
          Available DataHubs
        </CardTitle>
        <CardDescription>
          Danh sách các cấu hình API DataHub trong hệ thống
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoadingTenant ? (
          <div className="flex items-center justify-center py-6 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            Đang tải dữ liệu...
          </div>
        ) : tenantSetting ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Server URL</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Password</TableHead>
                <TableHead>Updated At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow 
                onClick={() => onRowSelect?.(tenantSetting)}
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                title="Click to fill configuration form"
              >
                <TableCell>{tenantSetting.thingsboardUrl}</TableCell>
                <TableCell>{tenantSetting.thingsboardUsername}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs max-w-[150px] truncate">
                      {tenantSetting.thingsboardPasswordEncrypted 
                        ? (showPassword ? tenantSetting.thingsboardPasswordEncrypted : "••••••••") 
                        : "---"}
                    </span>
                    {tenantSetting.thingsboardPasswordEncrypted && (
                      <button 
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-muted-foreground hover:text-foreground outline-none"
                      >
                        {showPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      </button>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {new Date(tenantSetting.updatedAt).toLocaleString("vi-VN")}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        ) : (
          <div className="text-center py-8 text-muted-foreground text-sm border border-dashed rounded-md bg-muted/20">
            Không có cấu hình DataHub nào
          </div>
        )}
      </CardContent>
    </Card>
  )
}
