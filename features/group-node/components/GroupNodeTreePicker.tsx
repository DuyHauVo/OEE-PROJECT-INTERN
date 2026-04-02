'use client'

import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import type { GroupNode } from '@/features/group-node/api/group-node.api'

export interface GroupNodeTreePickerProps {
  label?: string
  groupNodes: GroupNode[]
  value: string | null | undefined
  onChange: (groupNodeId: string | null) => void
  allLabel?: string
  placeholder?: string
  className?: string
}

function buildChildrenMap(groupNodes: GroupNode[]) {
  const map = new Map<string | null, GroupNode[]>()
  for (const node of groupNodes) {
    const key = node.parentId ?? null
    const list = map.get(key) ?? []
    list.push(node)
    map.set(key, list)
  }
  for (const [k, list] of map.entries()) {
    list.sort((a, b) => a.name.localeCompare(b.name))
    map.set(k, list)
  }
  return map
}

export function GroupNodeTreePicker({
  label = 'KHU VỰC',
  groupNodes,
  value,
  onChange,
  allLabel = 'Toàn nhà máy',
  placeholder = 'Khu vực',
  className,
}: GroupNodeTreePickerProps) {
  const [open, setOpen] = useState(false)
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set())

  const childrenMap = useMemo(() => buildChildrenMap(groupNodes), [groupNodes])

  const selectedLabel = useMemo(() => {
    if (!value) return allLabel
    const node = groupNodes.find((n) => n.id === value)
    return node ? `${node.name} (${node.code})` : placeholder
  }, [value, groupNodes, allLabel, placeholder])

  function toggleNode(id: string) {
    setExpandedNodes((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const renderTree = (parentId: string | null = null, depth = 0) => {
    const nodes = childrenMap.get(parentId) ?? []
    return nodes.map((node) => {
      const children = childrenMap.get(node.id) ?? []
      const hasChildren = children.length > 0
      const isExpanded = expandedNodes.has(node.id)
      const isSelected = value === node.id

      return (
        <div key={node.id}>
          <div
            className={cn(
              'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm cursor-pointer transition-colors',
              isSelected ? 'bg-violet-100 text-violet-700 font-medium' : 'hover:bg-muted',
            )}
            style={{ paddingLeft: `${depth * 16 + 8}px` }}
            onClick={() => {
              onChange(node.id)
              setOpen(false)
            }}
          >
            <span
              className={cn('w-4 h-4 flex items-center justify-center', !hasChildren && 'opacity-0')}
              onClick={(e) => {
                e.stopPropagation()
                if (hasChildren) toggleNode(node.id)
              }}
            >
              {hasChildren ? (
                <ChevronDown
                  className={cn('h-3 w-3 text-muted-foreground', !isExpanded && '-rotate-90')}
                />
              ) : (
                <ChevronRight className="h-3 w-3 opacity-0" />
              )}
            </span>
            <span className="truncate flex-1">
              {node.name} <span className="text-xs text-muted-foreground">({node.code})</span>
            </span>
          </div>
          {hasChildren && isExpanded ? <div>{renderTree(node.id, depth + 1)}</div> : null}
        </div>
      )
    })
  }

  return (
    <div className={className}>
      {label && <Label className="text-xs font-semibold text-slate-600 mb-2 block">{label}</Label>}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full h-9 justify-between text-sm px-3">
            <span className="truncate">{selectedLabel}</span>
            <ChevronDown className="w-4 h-4 opacity-60" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[360px] p-2" align="start">
          <div className="flex items-center justify-between px-2 py-1">
            <Button
              type="button"
              variant={!value ? 'default' : 'outline'}
              size="sm"
              className="h-8"
              onClick={() => {
                onChange(null)
                setOpen(false)
              }}
            >
              {allLabel}
            </Button>
            <div className="text-xs text-muted-foreground">{groupNodes.length} nodes</div>
          </div>
          <div className="max-h-[360px] overflow-auto p-1">
            {groupNodes.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-xs italic">
                Chưa có dữ liệu khu vực
              </div>
            ) : (
              renderTree(null, 0)
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}

