'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'

export interface AssetOption {
  id: string
  name: string
  code?: string
}

interface AssetMultiSelectProps {
  assets: AssetOption[]
  /** Selected asset IDs. Empty array = "all" */
  selected: string[]
  onChange: (ids: string[]) => void
  disabled?: boolean
}

export function AssetMultiSelect({
  assets,
  selected,
  onChange,
  disabled,
}: AssetMultiSelectProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const isAll = selected.length === 0
  const label = isAll
    ? 'Tất cả thiết bị'
    : selected.length === 1
    ? (assets.find((a) => a.id === selected[0])?.name ?? '1 thiết bị')
    : `${selected.length} thiết bị đã chọn`

  const toggleAll = () => onChange([])
  const toggle = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id))
    } else {
      onChange([...selected, id])
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => !disabled && setOpen((o) => !o)}
        className={cn(
          'flex h-9 w-full min-w-[220px] items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm',
          disabled && 'cursor-not-allowed opacity-50',
        )}
      >
        <span className="truncate">{label}</span>
        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full min-w-[280px] rounded-md border bg-popover shadow-lg">
          <div className="max-h-64 overflow-y-auto p-1">
            <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 hover:bg-accent">
              <Checkbox
                checked={isAll}
                onCheckedChange={toggleAll}
                id="asset-all"
              />
              <span className="text-sm font-medium">Tất cả thiết bị</span>
            </label>
            <div className="my-1 border-t" />
            {assets.map((a) => (
              <label
                key={a.id}
                className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 hover:bg-accent"
              >
                <Checkbox
                  checked={selected.includes(a.id)}
                  onCheckedChange={() => toggle(a.id)}
                  id={`asset-${a.id}`}
                />
                <span className="text-sm">
                  {a.code ? `${a.name} (${a.code})` : a.name}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Tags for selected assets */}
      {selected.length > 1 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {selected.map((id) => {
            const a = assets.find((x) => x.id === id)
            return (
              <span
                key={id}
                className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700"
              >
                {a?.name ?? id}
                <button
                  type="button"
                  onClick={() => onChange(selected.filter((s) => s !== id))}
                  className="hover:text-orange-900"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}
