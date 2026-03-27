'use client'

import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, LayoutGrid, Pencil, Check, X } from 'lucide-react'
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
  onRename?: (id: string, newName: string) => void
}

export function AreaTree({ areas, levels, selectedNode, setSelectedNode, onRename }: AreaTreeProps) {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set())
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null)
  const [editingValue, setEditingValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editingNodeId && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editingNodeId])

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

  const startEditing = (node: AreaNode, e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingNodeId(node.id)
    setEditingValue(node.name)
    setSelectedNode(node.id)
  }

  const commitRename = () => {
    if (!editingNodeId) return
    const trimmed = editingValue.trim()
    const original = areas.find(a => a.id === editingNodeId)?.name || ''
    if (trimmed && trimmed !== original && onRename) {
      onRename(editingNodeId, trimmed)
    }
    setEditingNodeId(null)
  }

  const cancelRename = () => {
    setEditingNodeId(null)
    setEditingValue('')
  }

  const getLevel = (levelId: string) => levels.find(l => l.id === levelId)
  const tree = buildTree(areas)

  const renderTreeNode = (node: AreaNode, depth: number = 0) => {
    const hasChildren = node.children && node.children.length > 0
    const isExpanded = expandedNodes.has(node.id)
    const isSelected = selectedNode === node.id
    const isEditing = editingNodeId === node.id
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
          onClick={() => !isEditing && setSelectedNode(node.id)}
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

          {/* Inline edit or label */}
          {isEditing ? (
            <div className="flex flex-1 items-center gap-1 min-w-0" onClick={e => e.stopPropagation()}>
              <input
                ref={inputRef}
                value={editingValue}
                onChange={e => setEditingValue(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') commitRename()
                  if (e.key === 'Escape') cancelRename()
                }}
                onBlur={commitRename}
                className={cn(
                  "flex-1 min-w-0 h-6 text-sm px-1.5 rounded border outline-none",
                  "bg-white text-foreground border-violet-400 ring-1 ring-violet-300"
                )}
              />
              <button
                className="shrink-0 p-0.5 rounded text-green-600 hover:bg-green-100 transition-colors"
                onMouseDown={e => { e.preventDefault(); commitRename() }}
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                className="shrink-0 p-0.5 rounded text-red-500 hover:bg-red-100 transition-colors"
                onMouseDown={e => { e.preventDefault(); cancelRename() }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <>
              <span className="flex-1 truncate text-sm">{node.name}</span>
              {childCount > 0 && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-muted text-muted-foreground font-normal shrink-0">
                  {childCount}
                </Badge>
              )}
              {onRename && (
                <button
                  className="shrink-0 p-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-violet-600 hover:bg-violet-100"
                  title="Đổi tên"
                  onClick={(e) => startEditing(node, e)}
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}
            </>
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
