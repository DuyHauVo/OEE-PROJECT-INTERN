"use client"

import { AppLayout } from "@/components/layout/app-layout"
import { ProductionAreaFeature } from "@/features/master-data/components/production-area-feature"

export default function ProductionAreasPage() {
  return (
    <AppLayout>
      <ProductionAreaFeature />
    </AppLayout>
  )
}
