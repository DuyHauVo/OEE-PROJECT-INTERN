"use client"

import { AppLayout } from "@/components/layout/app-layout"
import { ProductionProcessFeature } from "@/features/master-data/components/production-process-feature"

export default function ProductionProcessesPage() {
  return (
    <AppLayout>
      <ProductionProcessFeature />
    </AppLayout>
  )
}
