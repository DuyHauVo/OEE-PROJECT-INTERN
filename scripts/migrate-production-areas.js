const fs = require('fs');
const path = require('path');
const src = path.resolve('app/(dashboard)/master-data/production-areas/page.tsx');
const dest = path.resolve('features/master-data/components/production-area-feature.tsx');

let content = fs.readFileSync(src, 'utf8');
content = content.replace('export default function ProductionAreasPage()', 'export function ProductionAreaFeature()');
content = content.replace('import { AppLayout } from "@/components/layout/app-layout"\n', '');
content = content.replace('<AppLayout>', '<>');
content = content.replace('</AppLayout>', '</>');

// create directory if it doesn't exist
const dir = path.dirname(dest);
if (!fs.existsSync(dir)){
    fs.mkdirSync(dir, { recursive: true });
}

fs.writeFileSync(dest, content);

const newPageContent = `"use client"

import { AppLayout } from "@/components/layout/app-layout"
import { ProductionAreaFeature } from "@/features/master-data/components/production-area-feature"

export default function ProductionAreasPage() {
  return (
    <AppLayout>
      <ProductionAreaFeature />
    </AppLayout>
  )
}
`;
fs.writeFileSync(src, newPageContent);
console.log("Migration complete!");
