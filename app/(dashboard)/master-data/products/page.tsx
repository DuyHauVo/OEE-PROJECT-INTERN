"use client"

import { AppLayout } from "@/components/layout/app-layout"
import { ProductFeature } from "@/features/master-data/components/product-feature"

export default function ProductsPage() {
  return (
    <AppLayout>
      <ProductFeature />
    </AppLayout>
  )
}
