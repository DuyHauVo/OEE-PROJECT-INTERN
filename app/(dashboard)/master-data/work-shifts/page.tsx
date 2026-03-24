"use client"

import { AppLayout } from "@/components/layout/app-layout"
import { WorkShiftFeature } from "@/features/master-data/components/work-shift-feature"

export default function WorkShiftsPage() {
  return (
    <AppLayout>
      <WorkShiftFeature />
    </AppLayout>
  )
}
