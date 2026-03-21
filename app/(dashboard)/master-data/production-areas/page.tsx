"use client"

import { useState, useCallback, useEffect } from "react"
import { AppLayout } from "@/components/oee/app-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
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
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import {
  Search,
  Plus,
  ChevronRight,
  ChevronLeft,
  Pencil,
  Trash2,
  Check,
  X,
  Upload,
  Download,
  MoreVertical,
  Building2,
  Factory,
  Warehouse,
  Users,
  ChevronDown,
  LayoutGrid,
  Settings,
  BarChart3,
  AlertTriangle,
  Package,
  AlertCircle,
  Clock,
  Calendar,
  FileSpreadsheet,
} from "lucide-react"
import Link from "next/link"
import * as XLSX from "xlsx"
import { toast } from "sonner"
import { masterDataApi } from "@/lib/api/master-data.api"
import type { ProductionArea as BaseArea } from "@/lib/types"

interface Level {
  id: string
  name: string
  icon: React.ReactNode
  color: string
  bgColor: string
  order: number
}

interface AreaNode extends BaseArea {
  children?: AreaNode[]
}

// Initial data with new structure matching the image
const initialLevels: Level[] = [
  { id: "lv1", name: "Nhà máy", icon: <Building2 className="h-3.5 w-3.5" />, color: "text-orange-600", bgColor: "bg-orange-500", order: 1 },
  { id: "lv2", name: "Xí nghiệp", icon: <Factory className="h-3.5 w-3.5" />, color: "text-violet-600", bgColor: "bg-violet-500", order: 2 },
  { id: "lv3", name: "Phân xưởng", icon: <Warehouse className="h-3.5 w-3.5" />, color: "text-yellow-600", bgColor: "bg-yellow-500", order: 3 },
  { id: "lv4", name: "Tổ", icon: <Users className="h-3.5 w-3.5" />, color: "text-cyan-600", bgColor: "bg-cyan-500", order: 4 },
]

const initialAreas: AreaNode[] = [
  // Nhà máy
  { id: "nm1", areaCode: "NM-Z121", areaName: "Nhà máy Z121", description: "Nhà máy sản xuất chính", levelId: "lv1", parentId: null, status: "active" },

  // Xí nghiệp
  { id: "xn1", areaCode: "XN-01", areaName: "Xí nghiệp 1", description: "Xí nghiệp sản xuất cơ khí", levelId: "lv2", parentId: "nm1", status: "active" },

  // Phân xưởng
  { id: "px1", areaCode: "PX-PHAY", areaName: "Phân xưởng Phay", description: "Phân xưởng gia công phay", levelId: "lv3", parentId: "xn1", status: "active" },
  { id: "px2", areaCode: "PX-TIEN", areaName: "Phân xưởng Tiện", description: "Phân xưởng gia công tiện", levelId: "lv3", parentId: "xn1", status: "active" },
  { id: "px3", areaCode: "PX-HAN", areaName: "Phân xưởng Hàn", description: "Phân xưởng hàn", levelId: "lv3", parentId: "xn1", status: "active" },

  // Tổ - Phân xưởng Phay
  { id: "t1", areaCode: "T-CNC1", areaName: "Tổ Phay CNC", description: "Vận hành máy phay CNC 3-5 trục", levelId: "lv4", parentId: "px1", status: "active" },
  { id: "t2", areaCode: "T-PT1", areaName: "Tổ Phay thường", description: "Vận hành máy phay vạn năng", levelId: "lv4", parentId: "px1", status: "active" },
  { id: "t3", areaCode: "T-KT-P", areaName: "Tổ Kiểm tra PX-P", description: "Kiểm tra chất lượng phay", levelId: "lv4", parentId: "px1", status: "active" },

  // Tổ - Phân xưởng Tiện
  { id: "t4", areaCode: "T-TCNC", areaName: "Tổ Tiện CNC", description: "Vận hành máy tiện CNC", levelId: "lv4", parentId: "px2", status: "active" },
  { id: "t5", areaCode: "T-TT", areaName: "Tổ Tiện thường", description: "Vận hành máy tiện truyền thống", levelId: "lv4", parentId: "px2", status: "active" },
]


// Build tree from flat list with cycle detection
function buildTree(items: AreaNode[], parentId: string | null = null, visited = new Set<string>()): AreaNode[] {
  return items
    .filter(item => {
      // Skip items without a valid id to prevent "undefined" cycles and key warnings
      if (!item.id) return false
      
      // Normalize parentId: null and "" are treated the same for root items
      const itemParentId = (item.parentId === "" || item.parentId === undefined) ? null : item.parentId
      const targetParentId = (parentId === "" || parentId === undefined) ? null : parentId
      return itemParentId === targetParentId
    })
    .map(item => {
      // Prevent infinite recursion if data has cycles
      if (visited.has(item.id)) {
        console.warn(`Cycle detected in tree at node: ${item.id}`)
        return { ...item, children: [] }
      }
      
      const nextVisited = new Set(visited)
      nextVisited.add(item.id)
      
      return {
        ...item,
        children: buildTree(items, item.id, nextVisited),
      }
    })
}

// Count children recursively with cycle detection
function countDescendants(items: AreaNode[], nodeId: string, visited = new Set<string>()): number {
  if (visited.has(nodeId)) return 0
  
  const nextVisited = new Set(visited)
  nextVisited.add(nodeId)
  
  const directChildren = items.filter(item => item.parentId === nodeId)
  return directChildren.length + directChildren.reduce((sum, child) => sum + countDescendants(items, child.id, nextVisited), 0)
}

export default function ProductionAreasPage() {
  const [levels, setLevels] = useState<Level[]>(initialLevels)
  const [areas, setAreas] = useState<AreaNode[]>([])
  const [selectedNode, setSelectedNode] = useState<string | null>("px1")
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(["nm1", "xn1", "px1", "px2"]))
  const [searchQuery, setSearchQuery] = useState("")
  const [treeSearchQuery, setTreeSearchQuery] = useState("")
  const [editingLevelId, setEditingLevelId] = useState<string | null>(null)
  const [editingLevelName, setEditingLevelName] = useState("")
  const [newLevelName, setNewLevelName] = useState("")

  const [isSeeding, setIsSeeding] = useState(false)

  const loadAreas = useCallback(async () => {
    try {
      const data = await masterDataApi.getAreas()
      const normalizedData = (data as any[] || []).map((item, idx) => ({
        ...item,
        id: item._id || item.id || `temp-id-${idx}-${Date.now()}`,
        // Ensure both field styles are populated for component compatibility
        areaCode: item.areaCode || item.code || "",
        areaName: item.areaName || item.name || "",
        code: item.areaCode || item.code || "",
        name: item.areaName || item.name || ""
      }))
      setAreas(normalizedData as AreaNode[])
    } catch (e: any) {
      toast.error("Không thể tải danh sách khu vực: " + e.message)
    }
  }, [])

  const handleFactoryReset = async () => {
    if (!confirm("Hành động này sẽ XÓA TOÀN BỘ khu vực sản xuất cũ và khởi tạo lại cấu trúc cây mẫu (Nhà máy -> Xí nghiệp). Bạn có chắc chắn?")) return;
    
    setIsSeeding(true)
    toast.info("Đang xóa dữ liệu cũ và khởi tạo mẫu...")
    
    try {
      // 1. Xóa TOÀN BỘ bằng API mới (1 call duy nhất)
      await masterDataApi.deleteAllAreas?.() || Promise.resolve() 

      // 2. Insert new with Proper Map ID
      let idMap: Record<string, string> = {}
      for (const area of initialAreas) {
        try {
          const mappedParentId = area.parentId ? (idMap[area.parentId] || null) : null
          const newArea = await masterDataApi.createArea({ ...area, parentId: mappedParentId } as any)
          idMap[area.id] = newArea.id
        } catch (err: any) {
          console.error("Lỗi thêm mẫu:", err.message)
        }
      }

      toast.success("Khôi phục cấu trúc mẫu thành công!")
      const freshData = await masterDataApi.getAreas()
      setAreas(freshData as AreaNode[])
    } catch (err: any) {
      toast.error("Lỗi khôi phục: " + err.message)
    } finally {
      setIsSeeding(false)
    }
  }

  useEffect(() => {
    loadAreas()
  }, [loadAreas])

  // Dialogs
  const [areaDialogOpen, setAreaDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingArea, setEditingArea] = useState<AreaNode | null>(null)
  const [deletingArea, setDeletingArea] = useState<AreaNode | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    areaCode: "",
    areaName: "",
    description: "",
    levelId: "",
    parentId: "",
    status: "active" as "active" | "inactive",
  })

  const tree = buildTree(areas)

  // Get level by id
  const getLevel = (levelId: string) => levels.find(l => l.id === levelId)

  // Get parent area by id
  const getParentArea = (parentId: string | null) => areas.find(a => a.id === parentId)

  // Get areas by level
  const getAreasByLevel = (levelId: string) => areas.filter(a => a.levelId === levelId)

  // Get possible parents for a level
  const getPossibleParents = (levelId: string) => {
    const level = getLevel(levelId)
    if (!level || level.order === 1) return []
    const parentLevel = levels.find(l => l.order === level.order - 1)
    if (!parentLevel) return []
    return areas.filter(a => a.levelId === parentLevel.id)
  }

  // Get children of selected node
  const getChildrenOfSelected = () => {
    if (!selectedNode) return areas
    return areas.filter(a => a.parentId === selectedNode)
  }

  // Get breadcrumb path
  const getBreadcrumb = () => {
    if (!selectedNode) return [{ id: null, name: "Tất cả" }]

    const path: { id: string | null; name: string }[] = [{ id: null, name: "Tất cả" }]
    let current = areas.find(a => a.id === selectedNode)
    const ancestors: AreaNode[] = []

    while (current) {
      ancestors.unshift(current)
      current = areas.find(a => a.id === current?.parentId)
    }

    ancestors.forEach(a => path.push({ id: a.id, name: (a.areaName || a.name || "") }))
    return path
  }

  // Toggle tree node
  const toggleNode = (nodeId: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev)
      if (next.has(nodeId)) {
        next.delete(nodeId)
      } else {
        next.add(nodeId)
      }
      return next
    })
  }

  // Level management
  const startEditLevel = (level: Level) => {
    setEditingLevelId(level.id)
    setEditingLevelName(level.name)
  }

  const saveEditLevel = () => {
    if (editingLevelId && editingLevelName.trim()) {
      setLevels(prev => prev.map(l =>
        l.id === editingLevelId ? { ...l, name: editingLevelName.trim() } : l
      ))
    }
    setEditingLevelId(null)
    setEditingLevelName("")
  }

  const cancelEditLevel = () => {
    setEditingLevelId(null)
    setEditingLevelName("")
  }

  const addLevel = () => {
    if (newLevelName.trim()) {
      const newLevel: Level = {
        id: `lv${Date.now()}`,
        name: newLevelName.trim(),
        icon: <LayoutGrid className="h-3.5 w-3.5" />,
        color: "text-gray-600",
        bgColor: "bg-gray-500",
        order: levels.length + 1,
      }
      setLevels(prev => [...prev, newLevel])
      setNewLevelName("")
    }
  }

  const deleteLevel = (levelId: string) => {
    const hasAreas = areas.some(a => a.levelId === levelId)
    if (hasAreas) {
      alert("Không thể xóa tầng có dữ liệu. Vui lòng xóa các khu vực thuộc tầng này trước.")
      return
    }
    setLevels(prev => prev.filter(l => l.id !== levelId))
  }

  // Area management
  const openAddAreaDialog = () => {
    setEditingArea(null)
    setFormData({
      areaCode: "",
      areaName: "",
      description: "",
      levelId: levels[0]?.id || "",
      parentId: "",
      status: "active",
    })
    setAreaDialogOpen(true)
  }

  const openEditAreaDialog = (area: AreaNode) => {
    setEditingArea(area)
    setFormData({
      areaCode: area.areaCode || area.code || "",
      areaName: area.areaName || area.name || "",
      description: area.description || "",
      levelId: area.levelId || "",
      parentId: area.parentId || "",
      status: area.status || "active",
    })
    setAreaDialogOpen(true)
  }

  const openDeleteDialog = (area: AreaNode) => {
    setDeletingArea(area)
    setDeleteDialogOpen(true)
  }

  const saveArea = async () => {
    if (!formData.areaCode.trim()) {
      toast.warning("Vui lòng nhập Mã khu vực")
      return
    }
    if (!formData.areaName.trim()) {
      toast.warning("Vui lòng nhập Tên khu vực")
      return
    }
    if (!formData.levelId) {
      toast.warning("Vui lòng chọn Tầng")
      return
    }
    
    // Prevent self-parenting
    if (editingArea && formData.parentId === editingArea.id) {
      toast.warning("Một khu vực không thể là cha của chính nó")
      return
    }

    try {
      if (editingArea) {
        await masterDataApi.updateArea(editingArea.id, { ...formData, parentId: formData.parentId || null } as any)
        toast.success("Cập nhật khu vực thành công")
      } else {
        await masterDataApi.createArea({ ...formData, parentId: formData.parentId || null } as any)
        toast.success("Thêm khu vực thành công")
      }
      setAreaDialogOpen(false)
      loadAreas()
    } catch (e: any) {
      toast.error("Lỗi: " + e.message)
    }
  }

  const confirmDelete = async () => {
    if (deletingArea) {
      try {
        await masterDataApi.deleteArea(deletingArea.id)
        toast.success("Đã xóa khu vực")
        setDeleteDialogOpen(false)
        setDeletingArea(null)
        loadAreas()
      } catch (e: any) {
        toast.error("Lỗi xóa: " + e.message)
      }
    }
  }

  // Filter areas
  const filteredAreas = getChildrenOfSelected().filter(a =>
    ((a.areaName || a.name || "").toLowerCase()).includes(searchQuery.toLowerCase()) ||
    ((a.areaCode || a.code || "").toLowerCase()).includes(searchQuery.toLowerCase())
  )

  // Render tree node
  const renderTreeNode = (node: AreaNode, depth: number = 0) => {
    const hasChildren = node.children && node.children.length > 0
    const isExpanded = expandedNodes.has(node.id)
    const isSelected = selectedNode === node.id
    const level = getLevel(node.levelId || "")
    const childCount = countDescendants(areas, node.id) || (node.children?.length || 0)

    return (
      <div key={node.id}>
        <div
          className={cn(
            "flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer transition-colors text-sm",
            isSelected
              ? "bg-violet-100 text-violet-700 font-medium"
              : "hover:bg-muted text-foreground"
          )}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => {
            setSelectedNode(node.id)
          }}
        >
          <span
            className={cn(
              "w-4 h-4 flex items-center justify-center transition-transform cursor-pointer",
              !hasChildren && "opacity-0"
            )}
            onClick={(e) => {
              e.stopPropagation()
              if (hasChildren) toggleNode(node.id)
            }}
          >
            <ChevronDown className={cn("h-3 w-3 text-muted-foreground", !isExpanded && "-rotate-90")} />
          </span>
          <span className={cn("flex items-center justify-center", level?.color)}>
            {level?.icon}
          </span>
          <span className="flex-1 truncate text-sm">{node.areaName || node.name}</span>
          {childCount > 0 && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-muted text-muted-foreground font-normal">
              {childCount}
            </Badge>
          )}
        </div>
        {isExpanded && node.children?.map((child: AreaNode) => renderTreeNode(child, depth + 1))}
      </div>
    )
  }

  const breadcrumb = getBreadcrumb()
  const selectedArea = selectedNode ? areas.find(a => a.id === selectedNode) : null
  const selectedLevel = selectedArea ? getLevel(selectedArea.levelId || "") : null

  // Tab navigation data
  const masterDataTabs = [
    { id: "production-areas", label: "Khu vực sản xuất", href: "/master-data/production-areas", count: areas.length, active: true, icon: BarChart3 },
    { id: "equipment", label: "Dữ liệu Thiết bị SX", href: "/master-data/equipment", count: 6, active: false, icon: Settings },
    { id: "stoppage-reasons", label: "Nguyên nhân ngừng máy", href: "/master-data/stoppage-reasons", count: 6, active: false, icon: AlertTriangle },
    { id: "products", label: "Dữ liệu sản phẩm", href: "/master-data/products", count: 6, active: false, icon: Package },
    { id: "ng-reasons", label: "Dữ liệu lỗi NG", href: "/master-data/ng-reasons", count: 6, active: false, icon: AlertCircle },
    { id: "work-shifts", label: "Dữ liệu ca làm việc", href: "/master-data/work-shifts", count: 4, active: false, icon: Clock },
    { id: "work-schedules", label: "Lịch làm việc", href: "/master-data/work-schedules", count: 2, active: false, icon: Calendar },
  ]

  // Excel Import Handler
  const handleImportExcel = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const data = event.target?.result
        const workbook = XLSX.read(data, { type: "binary" })
        const sheetName = workbook.SheetNames[0]
        const worksheet = workbook.Sheets[sheetName]
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as Array<{
          "Mã KVSX"?: string
          "Tên KVSX"?: string
          "Mô tả chi tiết"?: string
          "Tầng"?: string
          "Khu vực cha"?: string
        }>

        // Map imported data to areas
        const importedAreas: AreaNode[] = jsonData.map((row, index) => {
          const levelName = row["Tầng"] || ""
          const level = levels.find(l => l.name.toLowerCase() === levelName.toLowerCase())
          const parentName = row["Khu vực cha"] || ""
          const parent = areas.find(a => a.name === parentName)

          return {
            id: `imported-${Date.now()}-${index}`,
            areaCode: levelName && row["Mã KVSX"] ? row["Mã KVSX"] : (row["Mã KVSX"] || `KVSX-${Date.now()}-${index}`),
            areaName: row["Tên KVSX"] || "",
            description: row["Mô tả chi tiết"] || "",
            levelId: level?.id || "lv1",
            parentId: parent?.id || null,
            status: "active" as const,
          }
        }).filter(area => (area.areaName || "").trim() !== "")

        if (importedAreas.length > 0) {
          setAreas(prev => [...prev, ...importedAreas])
          alert(`Đã nhập thành công ${importedAreas.length} khu vực sản xuất!`)
        }
      } catch (error) {
        console.error("Error importing Excel:", error)
        alert("Lỗi khi đọc file Excel. Vui lòng kiểm tra định dạng file.")
      }
    }
    reader.readAsBinaryString(file)
    e.target.value = "" // Reset input
  }, [areas, levels])

  // Excel Export Handler
  const handleExportExcel = useCallback(() => {
    const exportData = filteredAreas.map(area => {
      const level = getLevel(area.levelId || "")
      const parent = area.parentId ? areas.find(a => a.id === area.parentId) : null
      return {
        "Mã KVSX": area.areaCode || area.code,
        "Tên KVSX": area.areaName || area.name,
        "Mô tả chi tiết": area.description,
        "Tầng": level?.name || "",
        "Khu vực cha": parent?.areaName || parent?.name || "",
        "Trạng thái": area.status === "active" ? "Hoạt động" : "Không hoạt động",
      }
    })

    const worksheet = XLSX.utils.json_to_sheet(exportData)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Khu vực sản xuất")

    // Set column widths
    worksheet["!cols"] = [
      { wch: 15 }, // Mã KVSX
      { wch: 25 }, // Tên KVSX
      { wch: 40 }, // Mô tả chi tiết
      { wch: 15 }, // Tầng
      { wch: 25 }, // Khu vực cha
      { wch: 15 }, // Trạng thái
    ]

    XLSX.writeFile(workbook, `Khu_vuc_san_xuat_${new Date().toISOString().split("T")[0]}.xlsx`)
  }, [filteredAreas, areas, getLevel])

  return (
    <AppLayout>
      <div className="flex flex-col h-[calc(100vh-64px)] bg-background">
        {/* Header Section */}
        <div className="border-b bg-background px-6 py-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-md bg-slate-200">
              <BarChart3 className="h-5 w-5 text-slate-600" />
            </div>
            <div className="flex-1">
              <h1 className="text-lg font-bold text-slate-900">
                Thiết Lập Dữ Liệu: Khu vực sản xuất
              </h1>
              <p className="text-sm text-blue-600">
                Quản lý danh mục dữ liệu cơ bản cho module khu vực sản xuất trong hệ thống MES
              </p>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex flex-1 min-h-0">
          {/* Left Sidebar */}
          <div className="w-64 border-r bg-card flex flex-col">
            {/* Levels Section */}
            <div className="border-b">
              <div className="flex items-center justify-between px-3 py-2 border-b">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Thiết lập tầng
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground"
                  onClick={() => document.getElementById("newLevelInput")?.focus()}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="p-2 space-y-1">
                {levels.map((level, index) => (
                  <div
                    key={level.id}
                    className={cn(
                      "flex items-center gap-2 px-2 py-1.5 rounded-md bg-muted/50 group",
                      editingLevelId === level.id && "ring-1 ring-violet-500"
                    )}
                  >
                    <span className={cn(
                      "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0",
                      level.bgColor
                    )}>
                      {index + 1}
                    </span>
                    <span className={cn("flex items-center justify-center shrink-0", level.color)}>
                      {level.icon}
                    </span>
                    {editingLevelId === level.id ? (
                      <>
                        <Input
                          value={editingLevelName}
                          onChange={(e) => setEditingLevelName(e.target.value)}
                          className="h-6 text-xs flex-1"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveEditLevel()
                            if (e.key === "Escape") cancelEditLevel()
                          }}
                          autoFocus
                        />
                        <Button variant="ghost" size="icon" className="h-5 w-5 shrink-0" onClick={saveEditLevel}>
                          <Check className="h-3 w-3 text-green-600" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-5 w-5 shrink-0" onClick={cancelEditLevel}>
                          <X className="h-3 w-3 text-red-600" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <span className="flex-1 text-sm font-medium truncate">{level.name}</span>
                        {/* Hover actions: hidden by default, shown on group hover */}
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5 hover:bg-violet-100"
                            title={`Thêm vào ${level.name}`}
                            onClick={() => {
                              setFormData({
                                areaCode: "",
                                areaName: "",
                                description: "",
                                levelId: level.id,
                                parentId: "",
                                status: "active",
                              })
                              setEditingArea(null)
                              setAreaDialogOpen(true)
                            }}
                          >
                            <Plus className="h-3 w-3 text-violet-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5 hover:bg-orange-100"
                            title={`Chỉnh sửa tầng ${level.name}`}
                            onClick={() => startEditLevel(level)}
                          >
                            <Pencil className="h-3 w-3 text-orange-500" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5 hover:bg-red-100"
                            title={`Xóa tầng ${level.name}`}
                            onClick={() => deleteLevel(level.id)}
                          >
                            <Trash2 className="h-3 w-3 text-red-500" />
                          </Button>
                        </div>
                        <Badge variant="secondary" className={cn(
                          "text-[10px] px-1.5 py-0 h-4 font-medium group-hover:hidden",
                          level.bgColor.replace("bg-", "bg-").replace("-500", "-100"),
                          level.color
                        )}>
                          {getAreasByLevel(level.id).length}
                        </Badge>
                      </>
                    )}
                  </div>
                ))}
                {/* Add new level */}
                <div className="flex items-center gap-2 px-2 py-1.5 rounded-md border border-dashed border-muted-foreground/30 hover:border-violet-400 transition-colors cursor-pointer">
                  <span className="w-5 h-5 rounded-full bg-muted flex items-center justify-center">
                    <Plus className="h-3 w-3 text-muted-foreground" />
                  </span>
                  <Input
                    id="newLevelInput"
                    value={newLevelName}
                    onChange={(e) => setNewLevelName(e.target.value)}
                    placeholder="Thêm tầng mới..."
                    className="h-6 text-xs flex-1 border-0 bg-transparent focus-visible:ring-0 px-0"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addLevel()
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Tree Section */}
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between px-3 py-2 border-b">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Phân tầng
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-muted-foreground"
                  onClick={openAddAreaDialog}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-2">
                {tree.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground text-xs">
                    Chưa có dữ liệu phân tầng
                  </div>
                ) : (
                  tree.map((node, idx) => (
                    <div key={node.id || idx}>
                      {renderTreeNode(node)}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 flex flex-col min-w-0 bg-muted/30">
            {/* Breadcrumb */}
            <div className="px-4 py-3 border-b bg-card">
              <div className="flex items-center gap-2 text-sm">
                {breadcrumb.map((item, index) => (
                  <span key={`${item.id}-${index}`} className="flex items-center gap-2">
                    {index > 0 && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                    <span
                      className={cn(
                        "cursor-pointer transition-colors",
                        index === breadcrumb.length - 1
                          ? "text-foreground font-medium"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                      onClick={() => setSelectedNode(item.id)}
                    >
                      {item.name}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex items-center gap-3 px-4 py-3 bg-card border-b">
              <div className="relative w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm kiếm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 bg-background"
                />
              </div>
              <div className="flex-1" />
              {/* Import Excel */}
              <div className="relative">
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleImportExcel}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  id="excel-import"
                />
                <Button variant="outline" size="sm" className="gap-2 pointer-events-none">
                  <Download className="h-4 w-4" />
                  Nhập File
                </Button>
              </div>
              {/* Export Excel */}
              <Button variant="outline" size="sm" className="gap-2" onClick={handleExportExcel}>
                <Upload className="h-4 w-4" />
                Xuất File
              </Button>
              <Button size="sm" className="gap-2 bg-primary hover:bg-primary/90" onClick={openAddAreaDialog}>
                <Plus className="h-4 w-4" />
                Thêm Mới
              </Button>
              <Button variant="outline" size="sm">
                Chỉnh Sửa
              </Button>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-auto bg-card mx-4 mt-4 rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead className="w-12">
                      <Checkbox />
                    </TableHead>
                    <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Mã khu vực sản xuất</TableHead>
                    <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Tên KVSX</TableHead>
                    <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Mô tả chi tiết</TableHead>
                    <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Tầng</TableHead>
                    <TableHead className="text-xs font-semibold uppercase text-muted-foreground">Khu vực cha</TableHead>
                    <TableHead className="text-xs font-semibold uppercase text-muted-foreground w-28">Hành động</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAreas.map((area) => {
                    const level = getLevel(area.levelId || "")
                    const parent = getParentArea(area.parentId || "")
                    return (
                      <TableRow key={area.id} className="hover:bg-muted/30">
                        <TableCell>
                          <Checkbox />
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-sm">{area.areaCode || area.code}</span>
                        </TableCell>
                        <TableCell className="font-semibold">{area.areaName || area.name}</TableCell>
                        <TableCell className="text-muted-foreground text-sm">{area.description}</TableCell>
                        <TableCell>
                          {level && (
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs font-medium",
                                level.color,
                                "border-current/30 bg-current/10"
                              )}
                            >
                              T{level.order}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {parent ? (parent.areaName || parent.name) : "—"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openEditAreaDialog(area)}
                            >
                              <Pencil className="h-4 w-4 text-muted-foreground" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8"
                                >
                                  <MoreVertical className="h-4 w-4 text-muted-foreground" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => openEditAreaDialog(area)}>
                                  <Pencil className="mr-2 h-4 w-4" />
                                  Chỉnh sửa
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  className="text-destructive focus:text-destructive" 
                                  onClick={() => openDeleteDialog(area)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Xóa
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {filteredAreas.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        {selectedNode ? "Không có khu vực con" : "Không có dữ liệu"}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-4 py-3 bg-card border-t mx-4 mb-4 rounded-b-lg">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                Hiển thị
                <Select defaultValue="10">
                  <SelectTrigger className="w-20 h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
                của {filteredAreas.length} dòng
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" disabled>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-muted-foreground mx-1">{'\u2039'}</span>
                <Button size="sm" className="h-8 w-8 bg-primary hover:bg-primary/90 text-white rounded-md p-0">
                  1
                </Button>
                <span className="text-muted-foreground mx-1">{'\u203A'}</span>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" disabled>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Area Dialog */}
      <Dialog open={areaDialogOpen} onOpenChange={setAreaDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-violet-600" />
              {editingArea ? "Chỉnh sửa" : "Thêm"} Khu Vực Sản Xuất
            </DialogTitle>
            <DialogDescription>
              Nhập thông tin khu vực sản xuất
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Mã khu vực <span className="text-destructive">*</span></Label>
                <Input
                  value={formData.areaCode}
                  onChange={(e) => setFormData(prev => ({ ...prev, areaCode: e.target.value }))}
                  placeholder="VD: T-CNC1"
                />
              </div>
              <div className="space-y-2">
                <Label>Tên khu vực <span className="text-destructive">*</span></Label>
                <Input
                  value={formData.areaName}
                  onChange={(e) => setFormData(prev => ({ ...prev, areaName: e.target.value }))}
                  placeholder="VD: Tổ Phay CNC"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Thuộc tầng <span className="text-destructive">*</span></Label>
              <Select
                value={formData.levelId}
                onValueChange={(value) => setFormData(prev => ({ ...prev, levelId: value, parentId: "" }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chọn tầng" />
                </SelectTrigger>
                <SelectContent>
                  {levels.map(level => (
                    <SelectItem key={level.id} value={level.id}>
                      <span className="flex items-center gap-2">
                        <span className={level.color}>{level.icon}</span>
                        {level.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {getPossibleParents(formData.levelId).length > 0 && (
              <div className="space-y-2">
                <Label>Khu vực cha</Label>
                <Select
                  value={formData.parentId}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, parentId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn khu vực cha" />
                  </SelectTrigger>
                  <SelectContent>
                    {getPossibleParents(formData.levelId).map(parent => (
                      <SelectItem key={parent.id} value={parent.id}>
                        {parent.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>Mô tả chi tiết</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Nhập mô tả..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAreaDialogOpen(false)}>
              Hủy
            </Button>
            <Button onClick={saveArea} className="bg-primary hover:bg-primary/90">
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-4 w-4" />
              Xác nhận xóa
            </DialogTitle>
            <DialogDescription>
              Bạn có chắc chắn muốn xóa khu vực <strong>{deletingArea?.areaName || deletingArea?.name}</strong>?
              {areas.filter(a => a.parentId === deletingArea?.id).length > 0 && (
                <span className="block mt-2 text-destructive">
                  Lưu ý: Tất cả khu vực con cũng sẽ bị xóa.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Hủy
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Xóa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  )
}
