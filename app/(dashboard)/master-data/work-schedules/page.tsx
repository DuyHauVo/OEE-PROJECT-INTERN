"use client"

import { AppLayout } from "@/components/layout/app-layout"
import { WorkScheduleFeature } from "@/features/master-data/components/work-schedule-feature"

export default function WorkSchedulesPage() {
  return (
    <AppLayout>
      <WorkScheduleFeature />
    </AppLayout>
  )
}
