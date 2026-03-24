"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Search, Check } from "lucide-react"
import { cn } from "@/lib/utils"

interface ItemSelectorDialogProps<T> {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: T[]
  displayKey: keyof T
  secondaryKey?: keyof T
  onSelect: (item: T) => void
  title?: string
  placeholder?: string
}

export function ItemSelectorDialog<T extends { id: string }>({
  open,
  onOpenChange,
  items,
  displayKey,
  secondaryKey,
  onSelect,
  title = "Chọn mục để chỉnh sửa",
  placeholder = "Tìm kiếm...",
}: ItemSelectorDialogProps<T>) {
  const [searchQuery, setSearchQuery] = useState("")

  const filteredItems = items.filter((item) => {
    const displayValue = String(item[displayKey] ?? "").toLowerCase()
    const secondaryValue = secondaryKey
      ? String(item[secondaryKey] ?? "").toLowerCase()
      : ""
    const query = searchQuery.toLowerCase()
    
    return displayValue.includes(query) || secondaryValue.includes(query)
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Chọn một mục từ danh sách dưới đây để bắt đầu chỉnh sửa
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={placeholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Items Table */}
          <div className="border rounded-lg overflow-hidden max-h-96 overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-muted/50">
                <TableRow>
                  <TableHead>Tên</TableHead>
                  {secondaryKey && <TableHead>Mã</TableHead>}
                  <TableHead className="w-20 text-center">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.length > 0 ? (
                  filteredItems.map((item) => (
                    <TableRow key={item.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">
                        {String(item[displayKey])}
                      </TableCell>
                      {secondaryKey && (
                        <TableCell className="text-muted-foreground text-sm">
                          {String(item[secondaryKey])}
                        </TableCell>
                      )}
                      <TableCell className="text-center">
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={() => {
                            onSelect(item)
                            onOpenChange(false)
                          }}
                        >
                          <Check className="h-4 w-4 mr-1" />
                          Chọn
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={secondaryKey ? 3 : 2}
                      className="text-center text-muted-foreground py-8"
                    >
                      Không tìm thấy mục nào
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Footer */}
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
