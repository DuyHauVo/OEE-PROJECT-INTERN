'use client'

import React, { useState } from 'react'
import { ChevronDown, Pencil, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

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
  children?: AreaNode[]
}

interface AreaTreeProps {
  areas: AreaNode[]
  levels: Level[]
  selectedNode: string | null
  setSelectedNode: (id: string | null) => void
  /** Opens the same edit dialog as the table row edit action */
  onEdit?: (area: AreaNode) => void
  /** Leaf nodes only — same rule as delete in the table */
  onDelete?: (area: AreaNode) => void
}

export function AreaTree({
  areas,
  levels,
  selectedNode,
  setSelectedNode,
  onEdit,
  onDelete,
}: AreaTreeProps) {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set())

  const buildTree = (items: AreaNode[], parentId: string | null = null): AreaNode[] => {
    return items
      .filter(item => item.parentId === parentId)
      .map(item => ({
        ...item,
        children: buildTree(items, item.id),
      }))
  }

  const countDescendants = (items: AreaNode[], nodeId: string): number => {
    const directChildren = items.filter(item => item.parentId === nodeId)
    return directChildren.length + directChildren.reduce((sum, child) => sum + countDescendants(items, child.id), 0)
  }

  const toggleNode = (nodeId: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev)
      if (next.has(nodeId)) next.delete(nodeId)
      else next.add(nodeId)
      return next
    })
  }

  const handleEditClick = (node: AreaNode, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedNode(node.id)
    const full = areas.find((a) => a.id === node.id)
    if (full && onEdit) onEdit(full)
  }

  const handleDeleteClick = (node: AreaNode, e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedNode(node.id)
    const full = areas.find((a) => a.id === node.id)
    if (full && onDelete) onDelete(full)
  }

  const getLevel = (levelId: string) => levels.find(l => l.id === levelId)
  const tree = buildTree(areas)

  const renderTreeNode = (node: AreaNode, depth: number = 0) => {
    const hasChildren = node.children && node.children.length > 0
    const isExpanded = expandedNodes.has(node.id)
    const isSelected = selectedNode === node.id
    const level = getLevel(node.levelId)
    const childCount = countDescendants(areas, node.id) || (node.children?.length || 0)

    return (
      <div key={node.id}>
        <div
          className={cn(
            "group flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer transition-colors text-sm",
            isSelected
              ? "bg-violet-100 text-violet-700 font-medium"
              : "hover:bg-muted text-foreground"
          )}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => setSelectedNode(node.id)}
        >
          {/* Expand toggle */}
          <span
            className={cn(
              "w-4 h-4 flex items-center justify-center transition-transform cursor-pointer shrink-0",
              !hasChildren && "opacity-0"
            )}
            onClick={(e) => {
              e.stopPropagation()
              if (hasChildren) toggleNode(node.id)
            }}
          >
            <ChevronDown className={cn("h-3 w-3 text-muted-foreground", !isExpanded && "-rotate-90")} />
          </span>

          {/* Level icon */}
          <span className={cn("flex items-center justify-center shrink-0", level?.color)}>
            {level?.icon}
          </span>

          <span className="flex-1 truncate text-sm">{node.name}</span>
          {childCount > 0 && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-muted text-muted-foreground font-normal shrink-0">
              {childCount}
            </Badge>
          )}
          {(onEdit || onDelete) && (
            <div className="flex shrink-0 items-center gap-0.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
              {onEdit && (
                <button
                  type="button"
                  className="shrink-0 p-0.5 rounded text-muted-foreground hover:text-violet-600 hover:bg-violet-100"
                  title="Chỉnh sửa"
                  onClick={(e) => handleEditClick(node, e)}
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}
              {onDelete && !hasChildren && (
                <button
                  type="button"
                  className="shrink-0 p-0.5 rounded text-muted-foreground hover:text-red-600 hover:bg-red-50"
                  title="Xóa khu vực"
                  onClick={(e) => handleDeleteClick(node, e)}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          )}
        </div>
        {isExpanded && node.children?.map(child => renderTreeNode(child, depth + 1))}
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-auto p-2">
      {tree.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground text-xs italic">
          Chưa có dữ liệu khu vực
        </div>
      ) : (
        tree.map(node => renderTreeNode(node))
      )}
    </div>
  )
}
