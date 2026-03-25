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
  levels: Level[]
  areas: AreaNode[]
  onSave: (data: any) => void
}

export function AreaFormModal({ isOpen, setOpen, editingArea, levels, areas, onSave }: AreaFormModalProps) {
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    description: "",
    levelId: "",
    parentId: "",
    status: "active" as "active" | "inactive",
  })

  useEffect(() => {
    if (editingArea) {
      setFormData({
        code: editingArea.code,
        name: editingArea.name,
        description: editingArea.description,
        levelId: editingArea.levelId,
        parentId: editingArea.parentId || "none",
        status: editingArea.status,
      })
    } else {
      setFormData({
        code: "",
        name: "",
        description: "",
        levelId: levels[0]?.id || "",
        parentId: "none",
        status: "active",
      })
    }
  }, [editingArea, levels, isOpen])

  const getLevel = (id: string) => levels.find(l => l.id === id)

  const getPossibleParents = (levelId: string) => {
    const level = getLevel(levelId)
    if (!level || level.order === 1) return []
    const parentLevel = levels.find(l => l.order === level.order - 1)
    if (!parentLevel) return []
    return areas.filter(a => a.levelId === parentLevel.id)
  }

  const handleSave = () => {
    onSave({
      ...formData,
      parentId: formData.parentId === "none" ? null : formData.parentId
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
            <Label htmlFor="level" className="text-right">Phân cấp</Label>
            <Select
              value={formData.levelId}
              onValueChange={(val) => setFormData({ ...formData, levelId: val, parentId: "none" })}
            >
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Chọn tầng phân cấp" />
              </SelectTrigger>
              <SelectContent>
                {levels.map((level) => (
                  <SelectItem key={level.id} value={level.id}>{level.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {getPossibleParents(formData.levelId).length > 0 && (
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="parent" className="text-right">Trực thuộc</Label>
              <Select
                value={formData.parentId}
                onValueChange={(val) => setFormData({ ...formData, parentId: val })}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Chọn khu vực cấp trên" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Không có (Cấp cao nhất)</SelectItem>
                  {getPossibleParents(formData.levelId).map((area) => (
                    <SelectItem key={area.id} value={area.id}>{area.name} ({area.code})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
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
            disabled={!formData.code || !formData.name || !formData.levelId}
          >
            Lưu thay đổi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
