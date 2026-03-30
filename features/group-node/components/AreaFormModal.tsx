'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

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
  status: 'active' | 'inactive'
}

/** Descendants of rootId (children, grandchildren, …) for parent picker. */
function collectDescendantIds(rootId: string, all: AreaNode[]): Set<string> {
  const byParent = new Map<string | null, string[]>()
  for (const a of all) {
    const p = a.parentId ?? null
    if (!byParent.has(p)) byParent.set(p, [])
    byParent.get(p)!.push(a.id)
  }
  const out = new Set<string>()
  const q = [...(byParent.get(rootId) ?? [])]
  while (q.length) {
    const id = q.shift()!
    if (out.has(id)) continue
    out.add(id)
    for (const c of byParent.get(id) ?? []) q.push(c)
  }
  return out
}

interface AreaFormModalProps {
  isOpen: boolean
  setOpen: (open: boolean) => void
  editingArea: AreaNode | null
  /** Giá trị khởi tạo “Trực thuộc” khi thêm mới (breadcrumb); user vẫn đổi được */
  lockedParentId?: string | null
  /** Thêm mới từ hàng tầng: preset tầng, parent mặc định gốc */
  quickCreateLevelId?: string | null
  levels: Level[]
  areas: AreaNode[]
  onSave: (data: Record<string, unknown>) => void
}

export function AreaFormModal({
  isOpen,
  setOpen,
  editingArea,
  lockedParentId,
  quickCreateLevelId = null,
  levels,
  areas,
  onSave,
}: AreaFormModalProps) {
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    parentId: '',
    levelId: '',
    status: 'active' as 'active' | 'inactive',
  })

  const sortedLevels = [...levels].sort((a, b) => a.order - b.order)

  const parentSelectOptions = useMemo(() => {
    if (!editingArea) return areas
    const blocked = collectDescendantIds(editingArea.id, areas)
    blocked.add(editingArea.id)
    return areas.filter((a) => !blocked.has(a.id))
  }, [areas, editingArea])

  const computeLevelIdFromParent = (parentId: string | null): string => {
    if (!parentId) return sortedLevels[0]?.id || ''
    const parent = areas.find((a) => a.id === parentId)
    if (!parent) return sortedLevels[0]?.id || ''
    const parentIdx = sortedLevels.findIndex((l) => l.id === parent.levelId)
    const next = sortedLevels[Math.min(parentIdx + 1, sortedLevels.length - 1)]
    return next?.id || parent.levelId || sortedLevels[0]?.id || ''
  }

  useEffect(() => {
    if (editingArea) {
      setFormData({
        code: editingArea.code,
        name: editingArea.name,
        description: editingArea.description ?? '',
        parentId: editingArea.parentId || 'none',
        levelId:
          editingArea.levelId ||
          computeLevelIdFromParent(editingArea.parentId),
        status: editingArea.status,
      })
    } else if (
      quickCreateLevelId &&
      sortedLevels.some((l) => l.id === quickCreateLevelId)
    ) {
      setFormData({
        code: '',
        name: '',
        description: '',
        parentId: 'none',
        levelId: quickCreateLevelId,
        status: 'active',
      })
    } else {
      const pid = lockedParentId ?? null
      setFormData({
        code: '',
        name: '',
        description: '',
        parentId: lockedParentId ? lockedParentId : 'none',
        levelId: computeLevelIdFromParent(pid),
        status: 'active',
      })
    }
  }, [editingArea, lockedParentId, isOpen, quickCreateLevelId, levels, areas])

  const handleSave = () => {
    onSave({
      code: formData.code,
      name: formData.name,
      description: formData.description,
      parentId: formData.parentId === 'none' ? null : formData.parentId,
      levelId: formData.levelId || null,
      status: formData.status,
    })
  }

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {editingArea ? 'Chỉnh sửa khu vực' : 'Thêm khu vực sản xuất mới'}
          </DialogTitle>
          <DialogDescription>
            Nhập thông tin chi tiết cho khu vực sản xuất. Nhấn lưu để hoàn tất.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="code" className="text-right">
              Mã KVSX
            </Label>
            <Input
              id="code"
              className="col-span-3"
              value={formData.code}
              onChange={(e) =>
                setFormData({ ...formData, code: e.target.value })
              }
              placeholder="VD: PXM-01"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Tên khu vực
            </Label>
            <Input
              id="name"
              className="col-span-3"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              placeholder="VD: Phân xưởng máy 01"
            />
          </div>
          <div className="grid grid-cols-4 items-start gap-4">
            <Label htmlFor="description" className="mt-2 text-right">
              Mô tả
            </Label>
            <Textarea
              id="description"
              className="col-span-3 min-h-[88px]"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Mô tả chi tiết về khu vực…"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="parent" className="text-right">
              Trực thuộc
            </Label>
            <Select
              value={formData.parentId}
              onValueChange={(val) => {
                const pid = val === 'none' ? null : val
                setFormData({
                  ...formData,
                  parentId: val,
                  levelId: computeLevelIdFromParent(pid),
                })
              }}
            >
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Chọn khu vực cấp trên" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Không có (Cấp cao nhất)</SelectItem>
                {parentSelectOptions.map((area) => (
                  <SelectItem key={area.id} value={area.id}>
                    {area.name} ({area.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label className="text-right">Tầng</Label>
            <Select
              value={formData.levelId}
              onValueChange={(val) =>
                setFormData({ ...formData, levelId: val })
              }
            >
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Chọn tầng" />
              </SelectTrigger>
              <SelectContent>
                {sortedLevels.map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label className="text-right">Trạng thái</Label>
            <Select
              value={formData.status}
              onValueChange={(val) =>
                setFormData({
                  ...formData,
                  status: val as 'active' | 'inactive',
                })
              }
            >
              <SelectTrigger className="col-span-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Hoạt động</SelectItem>
                <SelectItem value="inactive">Tạm dừng</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Hủy
          </Button>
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
