"use client"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Plus, Edit2, Trash2 } from "lucide-react"
import type { VariableMapping } from "@/lib/types"

interface VariableMappingTableProps {
  variables: VariableMapping[]
  onAdd?: () => void
  onEdit?: (variable: VariableMapping) => void
  onDelete?: (variableId: string) => void
}

export function VariableMappingTable({
  variables,
  onAdd,
  onEdit,
  onDelete,
}: VariableMappingTableProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-foreground">OEE VARIABLES</h3>
        <Button
          size="sm"
          variant="outline"
          className="gap-1 h-7 px-2 text-xs"
          onClick={onAdd}
        >
          <Plus className="h-3 w-3" />
          Add Mapping
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-xs font-semibold h-8 px-2 py-1">OEE VARIABLE</TableHead>
                <TableHead className="text-xs font-semibold h-8 px-2 py-1">TB KEY</TableHead>
                <TableHead className="text-xs font-semibold h-8 px-2 py-1">TYPE</TableHead>
                <TableHead className="text-xs font-semibold h-8 px-2 py-1">UNIT</TableHead>
                <TableHead className="text-xs font-semibold h-8 px-2 py-1">VALUE</TableHead>
                <TableHead className="text-xs font-semibold w-16 h-8 px-2 py-1">ACTION</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {variables.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={6} className="text-center text-xs text-muted-foreground py-3">
                    No variables mapped yet
                  </TableCell>
                </TableRow>
              ) : (
                variables.map((variable) => (
                  <TableRow key={variable.id} className="hover:bg-muted/30 h-8">
                    <TableCell className="text-xs font-medium px-2 py-1 max-w-32 truncate">
                      {variable.variableName}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono px-2 py-1 max-w-24 truncate">
                      {variable.telemetryKey}
                    </TableCell>
                    <TableCell className="text-xs px-2 py-1">
                      <Badge variant="secondary" className="text-xs px-1">
                        {variable.dataType}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground px-2 py-1">
                      {variable.unit}
                    </TableCell>
                    <TableCell className="text-xs font-semibold px-2 py-1">
                      {variable.liveValue || "-"}
                    </TableCell>
                    <TableCell className="px-1 py-1">
                      <div className="flex gap-0.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 w-6 p-0"
                          onClick={() => onEdit?.(variable)}
                        >
                          <Edit2 className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                          onClick={() => onDelete?.(variable.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  )
}
