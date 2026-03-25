'use client'

import React from 'react'
import { FormDialog, type FormField } from "@/components/oee/form-dialog"

interface Equipment {
  id: string
  code: string
  name: string
  areaId: string
  areaName: string
  description: string
  status: 'active' | 'inactive'
  purchaseDate: string
}

interface EquipmentFormModalProps {
  isOpen: boolean
  setOpen: (open: boolean) => void
  editingItem: Equipment | null
  productionAreas: { id: string; name: string }[]
  onSave: (data: Record<string, unknown>) => void
}

export function EquipmentFormModal({ isOpen, setOpen, editingItem, productionAreas, onSave }: EquipmentFormModalProps) {
  const formFields: FormField[] = [
    { key: "code", label: "Mã thiết bị", type: "text", placeholder: "VD: TB001", required: true },
    { key: "name", label: "Tên thiết bị", type: "text", placeholder: "Nhập tên thiết bị", required: true },
    {
      key: "areaId",
      label: "Khu vực",
      type: "select",
      required: true,
      options: productionAreas.map((a) => ({ value: a.id, label: a.name })),
    },
    { key: "purchaseDate", label: "Ngày mua", type: "date", required: true },
    { key: "description", label: "Mô tả", type: "textarea", placeholder: "Nhập mô tả thiết bị" },
    {
      key: "status",
      label: "Trạng thái",
      type: "select",
      required: true,
      options: [
        { value: "active", label: "Hoạt động" },
        { value: "inactive", label: "Ngừng hoạt động" },
      ],
    },
  ]

  return (
    <FormDialog
      open={isOpen}
      onOpenChange={setOpen}
      title={editingItem ? "Cập nhật thiết bị" : "Thêm thiết bị mới"}
      description="Nhập thông tin chi tiết cho thiết bị sản xuất."
      fields={formFields}
      initialData={editingItem || {}}
      onSubmit={onSave}
    />
  )
}
