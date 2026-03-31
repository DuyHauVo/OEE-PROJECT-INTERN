import { useMemo } from "react"
import { BreakTime } from "@/lib/types"

function toMinutes(time: string) {
  if (!time) return 0
  const [h, m] = time.split(":").map(Number)
  return h * 60 + m
}

export function useBreakTimeValidation(
  startTime: string,
  endTime: string,
  breaks: BreakTime[]
) {
  return useMemo(() => {
    if (!startTime || !endTime || breaks.length === 0) {
      return { isValid: true, error: null }
    }

    const shiftStart = toMinutes(startTime)
    let shiftEnd = toMinutes(endTime)

    if (shiftEnd <= shiftStart) {
      shiftEnd += 1440
    }

    const HH_MM = /^\d{2}:\d{2}$/

    for (const b of breaks) {
      if (!b.from || !b.to || !HH_MM.test(b.from) || !HH_MM.test(b.to)) {
        continue
      }

      const origF = toMinutes(b.from)
      const origT = toMinutes(b.to)

      let bF = origF
      if (bF < shiftStart) {
        bF += 1440
      }

      let duration = origT - origF
      if (duration < 0) duration += 1440
      
      const bT = bF + duration

      if (bF < shiftStart || bT > shiftEnd) {
        return {
          isValid: false,
          error: `Thời gian nghỉ (${b.from} - ${b.to}) phải nằm trong ca làm việc (${startTime} - ${endTime}).`,
        }
      }
    }

    return { isValid: true, error: null }
  }, [startTime, endTime, breaks])
}
