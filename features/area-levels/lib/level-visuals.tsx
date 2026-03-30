'use client'

import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Building2,
  Factory,
  Users,
  Warehouse,
} from 'lucide-react'
import { cn } from '@/lib/utils'

/** Visual preset per hierarchy order (T1→T4 cycle), matches AreaLevel setup UI */
export type LevelVisualPreset = {
  colorKey: string
  Icon: LucideIcon
  iconClass: string
  dotClass: string
}

const LEVEL_VISUAL_PRESETS: LevelVisualPreset[] = [
  {
    colorKey: 'orange',
    Icon: Building2,
    iconClass: 'text-orange-600',
    dotClass: 'bg-orange-500',
  },
  {
    colorKey: 'violet',
    Icon: Factory,
    iconClass: 'text-violet-600',
    dotClass: 'bg-violet-500',
  },
  {
    colorKey: 'yellow',
    Icon: Warehouse,
    iconClass: 'text-yellow-600',
    dotClass: 'bg-yellow-500',
  },
  {
    colorKey: 'cyan',
    Icon: Users,
    iconClass: 'text-cyan-600',
    dotClass: 'bg-cyan-500',
  },
]

export function levelVisualForOrder(order: number): LevelVisualPreset {
  const n = LEVEL_VISUAL_PRESETS.length
  const i = ((order - 1) % n + n) % n
  return LEVEL_VISUAL_PRESETS[i]
}

/** Softer bg for count badges (e.g. bg-orange-500 → bg-orange-100) */
export function levelBadgeMutedBg(dotClass: string): string {
  return dotClass.replace(/-500\b/, '-100')
}

/** Màu badge cột “Tầng” trong bảng — đồng bộ preset T1–T4 */
export function levelTableBadgeClass(order: number): string {
  const key = levelVisualForOrder(order).colorKey
  const byKey: Record<string, string> = {
    orange:
      'border-orange-200/80 bg-orange-50 text-orange-800 dark:bg-orange-950/30',
    violet:
      'border-violet-200/80 bg-violet-50 text-violet-800 dark:bg-violet-950/30',
    yellow:
      'border-yellow-200/80 bg-yellow-50 text-yellow-900 dark:bg-yellow-950/30',
    cyan: 'border-cyan-200/80 bg-cyan-50 text-cyan-800 dark:bg-cyan-950/30',
  }
  return byKey[key] ?? byKey.cyan
}

export function levelIconNode(
  order: number,
  className?: string,
): ReactNode {
  const { Icon, iconClass } = levelVisualForOrder(order)
  return <Icon className={cn('h-3.5 w-3.5 shrink-0', iconClass, className)} />
}
