import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';

export type AssetRealtimeData = {
  machineStatus: number; // 0=Stop, 1=Run, 2=Idle
  outputCounter: number;
  runTimeSec: number;
  idleTimeSec: number;
  stopTimeSec: number;
  cumulativeQty: number;
};

export type JobCompletedPayload = {
  assetId: string;
  productionLogId: string;
  oeePct?: number;
  availabilityPct?: number;
  performancePct?: number;
  qualityPct?: number;
  cumulativeQty?: number;
};

type RealtimeStore = {
  socket: Socket | null;
  connected: boolean;
  assetData: Record<string, AssetRealtimeData | undefined>;
  jobCompleted: Record<string, JobCompletedPayload | undefined>;
  subscribedAssets: Record<string, true | undefined>;

  connect: () => void;
  disconnect: () => void;
  subscribeAsset: (assetId: string) => void;
  unsubscribeAsset: (assetId: string) => void;
};

function getWsBaseUrl(): string {
  return process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3011';
}

function getAuthToken(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const directToken = localStorage.getItem('accessToken');
    if (directToken) return directToken;
    const authRaw = localStorage.getItem('bls-auth');
    if (authRaw) {
      const authData = JSON.parse(authRaw);
      const token = authData?.state?.token;
      if (token) return token;
    }
  } catch {
    // ignore
  }
  return undefined;
}

export const useRealtimeStore = create<RealtimeStore>((set, get) => ({
  socket: null,
  connected: false,
  assetData: {},
  jobCompleted: {},
  subscribedAssets: {},

  connect: () => {
    if (typeof window === 'undefined') return;
    const existing = get().socket;
    if (existing) return;

    const socket = io(`${getWsBaseUrl()}/realtime`, {
      transports: ['websocket'],
      autoConnect: true,
      auth: { token: getAuthToken() },
    });

    socket.on('connect', () => {
      set({ connected: true });

      // resubscribe on reconnect
      const assetIds = Object.keys(get().subscribedAssets);
      if (assetIds.length > 0) {
        socket.emit('subscribe_devices', { assetIds });
      }
    });

    socket.on('disconnect', () => set({ connected: false }));
    socket.on('connect_error', (err: any) => {
      // Surface root cause quickly in DevTools console without crashing Next.js dev overlay
      // eslint-disable-next-line no-console
      console.warn('[realtime] connect_error', err?.message ?? err);
    });

    socket.on('asset_attribute_update', (msg: any) => {
      // eslint-disable-next-line no-console
      console.log('[realtime] asset_attribute_update', msg);
      const assetId = String(msg?.assetId ?? '');
      if (!assetId) return;

      const next: AssetRealtimeData = {
        machineStatus: Number(msg?.machineStatus ?? 0),
        outputCounter: Number(msg?.outputCounter ?? 0),
        runTimeSec: Number(msg?.runTimeSec ?? 0),
        idleTimeSec: Number(msg?.idleTimeSec ?? 0),
        stopTimeSec: Number(msg?.stopTimeSec ?? 0),
        cumulativeQty: Number(msg?.cumulativeQty ?? 0),
      };

      set((state) => ({
        assetData: { ...state.assetData, [assetId]: next },
      }));
    });

    socket.on('job_completed', (msg: any) => {
      const assetId = String(msg?.assetId ?? '');
      if (!assetId) return;
      const payload: JobCompletedPayload = {
        assetId,
        productionLogId: String(msg?.productionLogId ?? ''),
        oeePct: msg?.oeePct,
        availabilityPct: msg?.availabilityPct,
        performancePct: msg?.performancePct,
        qualityPct: msg?.qualityPct,
        cumulativeQty: msg?.cumulativeQty,
      };

      set((state) => ({
        jobCompleted: { ...state.jobCompleted, [assetId]: payload },
      }));
    });

    set({ socket });
  },

  disconnect: () => {
    const socket = get().socket;
    if (!socket) return;
    socket.removeAllListeners();
    socket.disconnect();
    set({ socket: null, connected: false });
  },

  subscribeAsset: (assetId: string) => {
    const id = String(assetId || '');
    if (!id) return;

    set((state) => {
      if (state.subscribedAssets[id]) return state;
      return { subscribedAssets: { ...state.subscribedAssets, [id]: true } };
    });

    const socket = get().socket;
    if (socket?.connected) {
      socket.emit('subscribe_devices', { assetIds: [id] });
    }
  },

  unsubscribeAsset: (assetId: string) => {
    const id = String(assetId || '');
    if (!id) return;

    set((state) => {
      if (!state.subscribedAssets[id]) return state;
      const next = { ...state.subscribedAssets };
      delete next[id];
      return { subscribedAssets: next };
    });

    const socket = get().socket;
    if (socket?.connected) {
      socket.emit('unsubscribe_devices', { assetIds: [id] });
    }
  },
}));

