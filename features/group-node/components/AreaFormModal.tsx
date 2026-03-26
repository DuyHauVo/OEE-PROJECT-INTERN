'use client'

import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

interface Level {
  id: string
  name: string
  icon: React.ReactNode
  color: string
  bgColor: string
  order: number
}

interface AreaNode {
  id: string
  code: string
  name: string
  description: string
  levelId: string
  parentId: string | null
  status: "active" | "inactive"
}

interface AreaFormModalProps {
  isOpen: boolean
  setOpen: (open: boolean) => void
  editingArea: AreaNode | null
  /** When set (and not editing), parent is auto-filled and locked */
  lockedParentId?: string | null
  levels: Level[]
  areas: AreaNode[]
  onSave: (data: any) => void
}

export function AreaFormModal({ isOpen, setOpen, editingArea, lockedParentId, levels, areas, onSave }: AreaFormModalProps) {
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    description: "",
    parentId: "",
    status: "active" as "active" | "inactive",
  })

  useEffect(() => {
    if (editingArea) {
      setFormData({
        code: editingArea.code,
        name: editingArea.name,
        description: editingArea.description,
        parentId: editingArea.parentId || "none",
        status: editingArea.status,
      })
    } else {
      setFormData({
        code: "",
        name: "",
        description: "",
        parentId: lockedParentId ? lockedParentId : "none",
        status: "active",
      })
    }
  }, [editingArea, lockedParentId, levels, isOpen])

  const computeLevelIdFromParent = (parentId: string | null): string => {
    if (!parentId) return levels[0]?.id || "factory"
    const parent = areas.find((a) => a.id === parentId)
    if (!parent) return levels[0]?.id || "factory"
    const parentIdx = levels.findIndex((l) => l.id === parent.levelId)
    return levels[Math.min(parentIdx + 1, levels.length - 1)]?.id || parent.levelId
  }

  const handleSave = () => {
    onSave({
      code: formData.code,
      name: formData.name,
      parentId: formData.parentId === "none" ? null : formData.parentId,
      // UI-only fields are kept in local state but not sent to API:
      // description/status/levelId are derived client-side.
    })
  }

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{editingArea ? "Chỉnh sửa khu vực" : "Thêm khu vực sản xuất mới"}</DialogTitle>
          <DialogDescription>
            Nhập thông tin chi tiết cho khu vực sản xuất. Nhấn lưu để hoàn tất.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="code" className="text-right">Mã KVSX</Label>
            <Input
              id="code"
              className="col-span-3"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="VD: PXM-01"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">Tên khu vực</Label>
            <Input
              id="name"
              className="col-span-3"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="VD: Phân xưởng máy 01"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="parent" className="text-right">Trực thuộc</Label>
            <Select
              value={formData.parentId}
              onValueChange={(val) => setFormData({ ...formData, parentId: val })}
              disabled={Boolean(!editingArea && lockedParentId)}
            >
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Chọn khu vực cấp trên" />
              </SelectTrigger>
              <SelectContent>
                {!lockedParentId && (
                  <SelectItem value="none">Không có (Cấp cao nhất)</SelectItem>
                )}
                {areas.map((area) => (
                  <SelectItem key={area.id} value={area.id}>
                    {area.name} ({area.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {/* Level is derived from parent selection */}
          <div className="grid grid-cols-4 items-center gap-4">
            <div className="col-span-1" />
            <div className="col-span-3 text-xs text-muted-foreground">
              Phân cấp sẽ tự động suy ra theo cây:{" "}
              {levels.find((l) => l.id === computeLevelIdFromParent(formData.parentId === "none" ? null : formData.parentId))?.name || "—"}
            </div>
          </div>
          <div className="grid grid-cols-4 items-start gap-4">
            <Label htmlFor="description" className="text-right mt-2">Mô tả</Label>
            <Textarea
              id="description"
              className="col-span-3 min-h-[80px]"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Mô tả chi tiết về khu vực..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
          <Button 
            className="bg-violet-600 hover:bg-violet-700" 
            onClick={handleSave}
            disabled={!formData.code || !formData.name}
          >
            Lưu thay đổi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
