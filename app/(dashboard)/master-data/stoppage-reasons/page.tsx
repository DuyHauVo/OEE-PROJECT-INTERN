"use client"

import { AppLayout } from "@/components/layout/app-layout"
import { StoppageReasonFeature } from "@/features/master-data/components/stoppage-reason-feature"

export default function StoppageReasonsPage() {
  return (
    <AppLayout>
      <StoppageReasonFeature />
    </AppLayout>
  )
}
