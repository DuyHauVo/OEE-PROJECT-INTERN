import { useEffect, useRef, useState, useCallback } from 'react'

export interface MachineStatus {
  machineId: string
  key?: string
  deviceName?: string
  status: string         // 'Chạy' | 'Dừng' | 'Chờ' | 'Offline'
  actualQty?: number | null  // Số lượng thực tế từ ThingsBoard
}

const WS_URL =
  (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_API_SOCKET)
    ? process.env.NEXT_PUBLIC_API_SOCKET!.replace(/^http/, 'ws').replace('/socket', '/api/socket/')
    : 'ws://localhost:5001/api/socket/'

/**
 * Hook kết nối WebSocket với backend để nhận trạng thái máy + telemetry realtime.
 * Backend emit event `current_status_update` mỗi 1 giây.
 * 
 * Returns:
 *   - statusMap: Record<machineId, MachineStatus> – map đầy đủ
 *   - connected: boolean
 */
export function useRealtimeMachineStatus() {
  const [statusMap, setStatusMap] = useState<Record<string, MachineStatus>>({})
  const [connected, setConnected] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return

    const ws = new WebSocket(WS_URL)
    wsRef.current = ws

    ws.onopen = () => {
      setConnected(true)
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
    }

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data)
        if (msg.event === 'current_status_update' && Array.isArray(msg.data)) {
          setStatusMap((prev) => {
            const next = { ...prev }
            ;(msg.data as MachineStatus[]).forEach((m) => {
              next[m.machineId] = m
            })
            return next
          })
        }
      } catch {}
    }

    ws.onerror = () => {
      setConnected(false)
    }

    ws.onclose = () => {
      setConnected(false)
      // Auto-reconnect sau 3 giây
      reconnectTimer.current = setTimeout(() => {
        connect()
      }, 3000)
    }
  }, [])

  useEffect(() => {
    connect()
    return () => {
      wsRef.current?.close()
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current)
    }
  }, [connect])

  return { statusMap, connected }
}
