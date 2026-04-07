import type { ProductionLog } from "@/features/production/api/production-logs.api"
import type { InitialDialogData } from "@/components/oee/production-update-dialog"

export function mapProductionLogToInitialDialogData(log: ProductionLog): InitialDialogData {
  return {
    cumulativeQuantity: Number(log.cumulativeQuantity || log.goodQuantity || 0),
    ngQuantity: Number(log.ngQuantity || 0),
    ngEntries: (log.ngRecords || []).map((item, idx) => ({
      id: `ng-prefill-${idx}`,
      time: "-",
      quantity: Number(item.quantity || 0),
      reason: item.reason || "",
    })),
    stoppageEntries: (log.stopRecords || []).map((item, idx) => ({
      id: `stop-prefill-${idx}`,
      time: "-",
      interval:
        item.notes && String(item.notes).trim() !== ""
          ? String(item.notes)
          : `${Number(item.durationSec || 0)} giây`,
      reason: item.reason || "",
    })),
    logStatus: log.status,
    runTime: Number(log.actualRunTimeSec || 0),
    idleTime: Number(log.totalIdleTimeSec || 0),
    stopTime: Number(log.totalStopTimeSec || 0),
  }
}
