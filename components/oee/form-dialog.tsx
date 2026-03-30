"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Checkbox } from "@/components/ui/checkbox"
import { Loader2, CalendarIcon, Eye, EyeOff } from "lucide-react"
import { format, parse } from "date-fns"
import { vi } from "date-fns/locale"
import { cn } from "@/lib/utils"

export interface FormField {
  key: string
  label: string
  type:
    | "text"
    | "number"
    | "select"
    | "textarea"
    | "time"
    | "date"
    | "password"
    | "multiselect"
    | "readonly"
  placeholder?: string
  required?: boolean
  options?: { value: string; label: string }[]
  disabled?: boolean
  /** Hiển thị chỉ đọc, dựa trên các field khác trong form */
  computeDisplay?: (formData: Record<string, unknown>) => string
}

interface FormDialogProps<T> {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  fields: FormField[]
  initialData?: Partial<T>
  onSubmit: (data: Record<string, unknown>) => void | Promise<void>
  isEditing?: boolean
  /** Extra validation across fields (e.g. SPECIFIC scope requires selected assets) */
  crossFieldValidate?: (
    formData: Record<string, unknown>,
  ) => Record<string, string>
}

export function FormDialog<T>({
  open,
  onOpenChange,
  title,
  description,
  fields,
  initialData,
  onSubmit,
  isEditing = false,
  crossFieldValidate,
}: FormDialogProps<T>) {
  const [formData, setFormData] = useState<Record<string, unknown>>({})
  const [initialFormData, setInitialFormData] = useState<Record<string, unknown>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (open) {
      let dataToSet: Record<string, unknown>
      if (initialData) {
        dataToSet = initialData as Record<string, unknown>
      } else {
        // Reset form with default values
        dataToSet = {}
        fields.forEach(field => {
          if (field.type === "readonly") return
          if (field.type === "multiselect") {
            dataToSet[field.key] = []
          } else if (field.type === "select" && field.options?.length) {
            dataToSet[field.key] = field.options[0].value
          } else {
            dataToSet[field.key] = ""
          }
        })
      }
      setFormData(dataToSet)
      setInitialFormData(dataToSet)
      setErrors({})
    }
  }, [open, initialData, fields])

  const handleChange = (key: string, value: unknown) => {
    setFormData(prev => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[key]
        return newErrors
      })
    }
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}
    fields.forEach(field => {
      if (field.type === "readonly") return
      if (field.required) {
        const v = formData[field.key]
        if (field.type === "multiselect") {
          if (!Array.isArray(v) || v.length === 0) {
            newErrors[field.key] = `${field.label} là bắt buộc`
          }
        } else if (!v) {
          newErrors[field.key] = `${field.label} là bắt buộc`
        }
      }
    })
    if (crossFieldValidate) {
      Object.assign(newErrors, crossFieldValidate(formData))
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleReset = () => {
    setFormData(initialFormData)
    setErrors({})
  }

  const handleSubmit = async () => {
    if (!validate()) return

    setIsSubmitting(true)
    try {
      await onSubmit(formData)
      onOpenChange(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderField = (field: FormField) => {
    const value = formData[field.key]

    switch (field.type) {
      case "multiselect": {
        const assetScopeAll =
          field.key === "assetIds" && formData["assetApplyScope"] === "ALL"
        const productScopeAll =
          field.key === "productIds" && formData["productApplyScope"] === "ALL"
        if (assetScopeAll) {
          return (
            <p className="text-sm text-muted-foreground">
              Áp dụng tất cả thiết bị — không cần chọn máy cụ thể.
            </p>
          )
        }
        if (productScopeAll) {
          return (
            <p className="text-sm text-muted-foreground">
              Áp dụng tất cả sản phẩm — không cần chọn sản phẩm cụ thể.
            </p>
          )
        }
        const selected = Array.isArray(value) ? (value as string[]) : []
        const emptyOptionsLabel =
          field.key === "productIds"
            ? "Chưa có danh sách sản phẩm"
            : "Chưa có danh sách thiết bị"
        return (
          <div
            className={cn(
              "max-h-44 space-y-2 overflow-y-auto rounded-md border p-3",
              errors[field.key] && "border-destructive",
            )}
          >
            {field.options?.length ? (
              field.options.map((option) => (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <Checkbox
                    checked={selected.includes(option.value)}
                    onCheckedChange={(checked) => {
                      const next = checked
                        ? [...selected, option.value]
                        : selected.filter((x) => x !== option.value)
                      handleChange(field.key, next)
                    }}
                  />
                  <span>{option.label}</span>
                </label>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">{emptyOptionsLabel}</p>
            )}
          </div>
        )
      }

      case "select":
        return (
          <Select
            value={String(value || "")}
            onValueChange={(v) => handleChange(field.key, v)}
            disabled={field.disabled}
          >
            <SelectTrigger className={errors[field.key] ? "border-destructive" : ""}>
              <SelectValue placeholder={field.placeholder || `Chọn ${field.label.toLowerCase()}`} />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )

      case "textarea":
        return (
          <Textarea
            value={String(value || "")}
            onChange={(e) => handleChange(field.key, e.target.value)}
            placeholder={field.placeholder}
            className={errors[field.key] ? "border-destructive" : ""}
            disabled={field.disabled}
            rows={3}
          />
        )

      case "number":
        return (
          <Input
            type="number"
            value={String(value || "")}
            onChange={(e) => handleChange(field.key, e.target.value)}
            placeholder={field.placeholder}
            className={errors[field.key] ? "border-destructive" : ""}
            disabled={field.disabled}
          />
        )

      case "readonly":
        return (
          <div
            id={field.key}
            className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-2 text-sm font-semibold tabular-nums text-foreground"
          >
            {field.computeDisplay?.(formData) ?? "—"}
          </div>
        )

      case "time":
        return (
          <Input
            type="time"
            value={String(value || "")}
            onChange={(e) => handleChange(field.key, e.target.value)}
            className={errors[field.key] ? "border-destructive" : ""}
            disabled={field.disabled}
          />
        )

      case "password":
        return (
          <div className="relative">
            <Input
              type={showPasswords[field.key] ? "text" : "password"}
              value={String(value || "")}
              onChange={(e) => handleChange(field.key, e.target.value)}
              placeholder={field.placeholder}
              className={cn("pr-10", errors[field.key] ? "border-destructive" : "")}
              disabled={field.disabled}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
              onClick={() => setShowPasswords(prev => ({ ...prev, [field.key]: !prev[field.key] }))}
            >
              {showPasswords[field.key] ? (
                <EyeOff className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Eye className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>
          </div>
        )

      case "date":
        const dateValue = value ? parse(String(value), "yyyy-MM-dd", new Date()) : undefined
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !value && "text-muted-foreground",
                  errors[field.key] && "border-destructive"
                )}
                disabled={field.disabled}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {value ? format(dateValue!, "dd/MM/yyyy", { locale: vi }) : field.placeholder || "Chọn ngày"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateValue}
                onSelect={(date) => {
                  if (date) {
                    handleChange(field.key, format(date, "yyyy-MM-dd"))
                  }
                }}
                initialFocus
                locale={vi}
              />
            </PopoverContent>
          </Popover>
        )

      default:
        return (
          <Input
            type="text"
            value={String(value || "")}
            onChange={(e) => handleChange(field.key, e.target.value)}
            placeholder={field.placeholder}
            className={errors[field.key] ? "border-destructive" : ""}
            disabled={field.disabled}
          />
        )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? `Chỉnh sửa ${title}` : `Thêm mới ${title}`}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {fields.map((field) => (
            <div key={field.key} className="grid gap-2">
              <Label htmlFor={field.key}>
                {field.label}
                {field.required && field.type !== "readonly" && (
                  <span className="text-destructive ml-1">*</span>
                )}
              </Label>
              {renderField(field)}
              {errors[field.key] && (
                <p className="text-xs text-destructive">{errors[field.key]}</p>
              )}
            </div>
          ))}
        </div>

        <DialogFooter className="gap-2">
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)} 
            disabled={isSubmitting}
          >
            Hủy Bỏ
          </Button>
          {isEditing && (
            <Button 
              variant="outline"
              onClick={handleReset}
              disabled={isSubmitting}
              className="text-status-idle border-status-idle/30"
            >
              Đặt lại
            </Button>
          )}
          <Button 
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
            onClick={handleSubmit} 
            disabled={isSubmitting}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Lưu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
