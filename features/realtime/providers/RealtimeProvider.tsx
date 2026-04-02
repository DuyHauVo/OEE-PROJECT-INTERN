'use client'

import { useEffect } from 'react';
import { useRealtimeStore } from '../store/realtimeStore';

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const connect = useRealtimeStore((s) => s.connect);
  const disconnect = useRealtimeStore((s) => s.disconnect);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return children as any;
}

