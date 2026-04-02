'use client'

import { useEffect } from 'react';
import { useRealtimeStore } from '../store/realtimeStore';

export function useRealtimeAsset(assetId: string | undefined) {
  const subscribeAsset = useRealtimeStore((s) => s.subscribeAsset);
  const unsubscribeAsset = useRealtimeStore((s) => s.unsubscribeAsset);
  const data = useRealtimeStore((s) => (assetId ? s.assetData[assetId] : undefined));
  const jobCompleted = useRealtimeStore((s) => (assetId ? s.jobCompleted[assetId] : undefined));

  useEffect(() => {
    if (!assetId) return;
    subscribeAsset(assetId);
    return () => unsubscribeAsset(assetId);
  }, [assetId, subscribeAsset, unsubscribeAsset]);

  return { data, jobCompleted };
}

