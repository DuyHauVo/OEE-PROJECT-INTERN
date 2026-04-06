"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Upload, Download, Plus, Trash2, Pencil, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, FileSpreadsheet, CheckCircle2, AlertCircle, Eye } from "lucide-react"
import { cn } from "@/lib/utils"
import { useMasterDataView } from "@/components/oee/master-data-layout"

export interface Column<T> {
  key: keyof T | string
  header: string
  render?: (item: T) => React.ReactNode
  className?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  searchPlaceholder?: string
  onAdd?: () => void
  onView?: (item: T) => void
  onEdit?: (item: T) => void
  onDelete?: (item: T) => void
  showImportExport?: boolean
  onImportExcel?: (file: File) => void
  onExportExcel?: () => void
  exportFileName?: string
  displayKey?: keyof T
  secondaryKey?: keyof T
  groupBy?: keyof T | ((item: T) => string)
  /** Khi `showImportExport` bật: ẩn nút Nhập File (vd. cần `md-edit`) */
  allowImport?: boolean
  /** Khi `showImportExport` bật: ẩn nút Xuất File (vd. cần `md-view`) */
  allowExport?: boolean
}

export function DataTable<T extends { id: string }>({
  columns,
  data,
  searchPlaceholder = "Tìm kiếm...",
  onAdd,
  onView,
  onEdit,
  onDelete,
  showImportExport = true,
  onImportExcel,
  onExportExcel,
  exportFileName = "data",
  displayKey,
  secondaryKey,
  groupBy,
  allowImport = true,
  allowExport = true,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [exportDialogOpen, setExportDialogOpen] = useState(false)
  const [importStatus, setImportStatus] = useState<"idle" | "success" | "error">("idle")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { viewMode } = useMasterDataView()

  const filteredData = data.filter((item) => {
    const itemObj = item as Record<string, unknown>
    const queryLower = searchQuery.toLowerCase()
    
    // First, check if name field matches
    if (itemObj.name && String(itemObj.name).toLowerCase().includes(queryLower)) {
      return true
    }
    
    // Then check code field
    if (itemObj.code && String(itemObj.code).toLowerCase().includes(queryLower)) {
      return true
    }
    
    // Finally check all other fields
    return Object.entries(itemObj).some(([key, value]) => {
      if (key === "name" || key === "code" || key === "id") return false
      return String(value ?? "").toLowerCase().includes(queryLower)
    })
  })

  // If groupBy is provided, sort data by group before paginating to keep groups together
  const sortedAndFilteredData = [...filteredData].sort((a, b) => {
    if (!groupBy) return 0
    const groupA = typeof groupBy === 'function' ? groupBy(a) : String(getValue(a, String(groupBy)) || "")
    const groupB = typeof groupBy === 'function' ? groupBy(b) : String(getValue(b, String(groupBy)) || "")
    return groupA.localeCompare(groupB)
  })

  const totalPages = Math.ceil(sortedAndFilteredData.length / pageSize)
  const paginatedData = sortedAndFilteredData.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  )

  const toggleSelectAll = () => {
    if (selectedItems.size === paginatedData.length) {
      setSelectedItems(new Set())
    } else {
      setSelectedItems(new Set(paginatedData.map((item) => item.id)))
    }
  }

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedItems)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedItems(newSelected)
  }

  function getValue(item: T, key: string): unknown {
    if (key.includes('.')) {
      const keys = key.split('.')
      let value: unknown = item
      for (const k of keys) {
        value = (value as Record<string, unknown>)?.[k]
      }
      return value
    }
    return (item as Record<string, unknown>)[key]
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (onImportExcel) {
        onImportExcel(file)
      }
      setImportStatus("success")
      setTimeout(() => {
        setImportDialogOpen(false)
        setImportStatus("idle")
      }, 2000)
    }
  }

  const handleExportExcel = () => {
    // Convert data to CSV format
    const headers = columns.map(col => col.header).join(",")
    const rows = data.map(item => 
      columns.map(col => {
        const val = getValue(item, String(col.key))
        return `"${String(val ?? "").replace(/"/g, '""')}"`
      }).join(",")
    ).join("\n")
    
    const csvContent = `${headers}\n${rows}`
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `${exportFileName}_${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    
    if (onExportExcel) {
      onExportExcel()
    }
    
    setExportDialogOpen(false)
  }

  const downloadTemplate = () => {
    const headers = columns.map(col => col.header).join(",")
    const blob = new Blob(["\uFEFF" + headers], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `${exportFileName}_template.csv`
    link.click()
  }

  const renderRow = (item: T) => (
    <TableRow key={item.id}>
      <TableCell>
        <Checkbox
          checked={selectedItems.has(item.id)}
          onCheckedChange={() => toggleSelect(item.id)}
        />
      </TableCell>
      {columns.map((column) => (
        <TableCell key={String(column.key)} className={column.className}>
          {column.render
            ? column.render(item)
            : String(getValue(item, String(column.key)) ?? "")}
        </TableCell>
      ))}
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1">
          {onView && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onView(item)}
              className="h-8 w-8 text-muted-foreground hover:text-primary"
              title="Xem chi tiết"
            >
              <Eye className="h-4 w-4" />
            </Button>
          )}
          {onEdit && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(item)}
              className="h-8 w-8 text-muted-foreground hover:text-primary"
              title="Chỉnh sửa"
            >
              <Pencil className="h-4 w-4" />
            </Button>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(item)}
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              title="Xóa"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  )

  const renderCardRow = (item: T) => (
    <div key={item.id} className="border rounded-lg p-4 bg-card shadow-sm flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Checkbox
            checked={selectedItems.has(item.id)}
            onCheckedChange={() => toggleSelect(item.id)}
          />
          <span className="font-semibold text-primary max-w-full break-all line-clamp-2">
            {displayKey ? String(getValue(item, String(displayKey)) ?? "") : "Details"}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0 bg-muted/50 rounded-md p-0.5">
          {onView && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onView(item)}
              className="h-7 w-7 text-muted-foreground hover:text-primary"
            >
              <Eye className="h-3.5 w-3.5" />
            </Button>
          )}
          {onEdit && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(item)}
              className="h-7 w-7 text-muted-foreground hover:text-primary"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(item)}
              className="h-7 w-7 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
      
      <div className="space-y-1.5 text-sm mt-1">
        {columns.map(column => {
           if (displayKey && column.key === displayKey) return null;
           return (
             <div key={String(column.key)} className="flex items-start justify-between gap-4 border-b border-border/40 last:border-0 pb-1.5 last:pb-0">
               <span className="text-muted-foreground text-[13px] whitespace-nowrap shrink-0">{column.header}:</span>
               <div className="text-right font-medium max-w-[70%] break-words text-[13px]">
                 {column.render ? column.render(item) : String(getValue(item, String(column.key)) ?? "")}
               </div>
             </div>
           )
        })}
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3">
        <Input
          type="search"
          placeholder={searchPlaceholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full md:w-64 max-w-full"
        />
        <div className="flex items-center w-full md:w-auto gap-1.5 sm:gap-2">
          {showImportExport && allowImport && (
            <Button variant="outline" size="sm" onClick={() => setImportDialogOpen(true)} className="flex-1 px-1 sm:px-3 text-[11px] sm:text-xs truncate">
              <Upload className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-2 shrink-0" />
              <span className="truncate">Nhập File</span>
            </Button>
          )}
          {showImportExport && allowExport && (
            <Button variant="outline" size="sm" onClick={() => setExportDialogOpen(true)} className="flex-1 px-1 sm:px-3 text-[11px] sm:text-xs truncate">
              <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-2 shrink-0" />
              <span className="truncate">Xuất File</span>
            </Button>
          )}
          {onAdd && (
            <Button size="sm" className="bg-primary flex-1 px-1 sm:px-3 text-[11px] sm:text-xs truncate" onClick={onAdd}>
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1 sm:mr-2 shrink-0" />
              <span className="truncate">Thêm Mới</span>
            </Button>
          )}
        </div>
      </div>

      {/* Content Area */}
      {viewMode === "table" ? (
        <div className="border rounded-lg overflow-x-auto w-full max-w-full">
          <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-12">
                <Checkbox
                  checked={selectedItems.size === paginatedData.length && paginatedData.length > 0}
                  onCheckedChange={toggleSelectAll}
                />
              </TableHead>
              {columns.map((column) => (
                <TableHead key={String(column.key)} className={column.className}>
                  {column.header}
                </TableHead>
              ))}
              <TableHead className="text-right">HÀNH ĐỘNG</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(() => {
              if (!groupBy) {
                return paginatedData.map(item => renderRow(item))
              }
              
              let currentGroup: string | null = null;
              return paginatedData.map(item => {
                const groupValue = typeof groupBy === 'function' ? groupBy(item) : String(getValue(item, String(groupBy)) || "Chưa xác định");
                const rows = [];
                if (groupValue !== currentGroup) {
                  currentGroup = groupValue;
                  rows.push(
                    <TableRow key={`group-${groupValue}`} className="bg-muted/30 hover:bg-muted/30">
                      <TableCell colSpan={columns.length + 2} className="py-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground border-y border-border/50 bg-secondary/20">
                        {groupValue}
                      </TableCell>
                    </TableRow>
                  );
                }
                rows.push(renderRow(item));
                return rows;
              });
            })()}
          </TableBody>
        </Table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(() => {
            if (!groupBy) {
               return paginatedData.map(item => renderCardRow(item))
            }
            
            let currentGroup: string | null = null;
            return paginatedData.map(item => {
               const groupValue = typeof groupBy === 'function' ? groupBy(item) : String(getValue(item, String(groupBy)) || "Chưa xác định");
               const rows = [];
               if (groupValue !== currentGroup) {
                  currentGroup = groupValue;
                  rows.push(
                     <div key={`group-${groupValue}`} className="col-span-full py-1 text-[11px] font-bold uppercase tracking-widest text-muted-foreground border-b border-border/50">
                       {groupValue}
                     </div>
                  );
               }
               rows.push(renderCardRow(item));
               return rows;
            });
          })()}
        </div>
      )}

      {/* Pagination */}
      <div className="flex flex-row items-center justify-between gap-3 pt-2 w-full">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground shrink-0">
          <span className="hidden sm:inline">Hiển thị</span>
          <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
            <SelectTrigger className="w-[70px] h-8 bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
          <span className="hidden sm:inline">của {filteredData.length} dòng</span>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1}
          >
            <ChevronsLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          
          <Button
            variant="default"
            size="icon"
            className="h-8 w-8"
          >
            {currentPage}
          </Button>

          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages}
          >
            <ChevronsRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Import Dialog */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-primary" />
              Nhập dữ liệu từ Excel
            </DialogTitle>
            <DialogDescription>
              Chọn file Excel (.xlsx, .xls) hoặc CSV để nhập dữ liệu vào hệ thống
            </DialogDescription>
          </DialogHeader>
          
          {importStatus === "success" ? (
            <div className="flex flex-col items-center py-6 gap-3">
              <CheckCircle2 className="h-12 w-12 text-status-running" />
              <p className="text-sm text-muted-foreground">Nhập dữ liệu thành công!</p>
            </div>
          ) : importStatus === "error" ? (
            <div className="flex flex-col items-center py-6 gap-3">
              <AlertCircle className="h-12 w-12 text-destructive" />
              <p className="text-sm text-muted-foreground">Có lỗi xảy ra khi nhập dữ liệu</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div 
                className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center hover:border-primary/50 transition-colors cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
                <p className="text-sm text-muted-foreground mb-1">
                  Kéo thả file vào đây hoặc click để chọn file
                </p>
                <p className="text-xs text-muted-foreground/70">
                  Hỗ trợ: .xlsx, .xls, .csv (tối đa 10MB)
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </div>
              
              <div className="flex items-center justify-between pt-2">
                <Button variant="link" size="sm" className="text-primary p-0" onClick={downloadTemplate}>
                  <Download className="h-4 w-4 mr-1" />
                  Tải file mẫu
                </Button>
                <Button variant="outline" size="sm" onClick={() => setImportDialogOpen(false)}>
                  Hủy
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Export Dialog */}
      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-primary" />
              Xuất dữ liệu ra Excel
            </DialogTitle>
            <DialogDescription>
              Chọn định dạng file để xuất dữ liệu
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Button 
                variant="outline" 
                className="h-20 flex flex-col items-center justify-center gap-2"
                onClick={handleExportExcel}
              >
                <FileSpreadsheet className="h-8 w-8 text-status-running" />
                <span className="text-sm">Xuất CSV</span>
              </Button>
              <Button 
                variant="outline" 
                className="h-20 flex flex-col items-center justify-center gap-2"
                onClick={handleExportExcel}
              >
                <FileSpreadsheet className="h-8 w-8 text-status-running" />
                <span className="text-sm">Xuất Excel (.xlsx)</span>
              </Button>
            </div>
            
            <div className="bg-muted/50 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">
                <strong>Lưu ý:</strong> Dữ liệu xuất ra sẽ bao gồm {filteredData.length} bản ghi 
                {selectedItems.size > 0 && ` (đã chọn ${selectedItems.size} bản ghi)`}
              </p>
            </div>
            
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setExportDialogOpen(false)}>
                Hủy
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      </div>
  )
}

export function StatusBadge({ status }: { status: "active" | "inactive" }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-normal",
        status === "active"
          ? "text-status-running border-status-running/30 bg-status-running/10"
          : "text-destructive border-destructive/30 bg-destructive/10"
      )}
    >
      {status === "active" ? "Hoạt động" : "Ngừng hoạt động"}
    </Badge>
  )
}
