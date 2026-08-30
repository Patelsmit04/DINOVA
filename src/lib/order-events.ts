type StreamListener = (payload: string) => void;

const globalForEvents = globalThis as unknown as {
  orderListeners: Map<string, Set<StreamListener>>;
};

const listeners = globalForEvents.orderListeners ?? new Map<string, Set<StreamListener>>();
globalForEvents.orderListeners = listeners;

export function subscribeToShopOrders(shopId: string, listener: StreamListener) {
  const existing = listeners.get(shopId) ?? new Set<StreamListener>();
  existing.add(listener);
  listeners.set(shopId, existing);

  return () => {
    const current = listeners.get(shopId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      listeners.delete(shopId);
    }
  };
}

export function emitShopOrderEvent(shopId: string, event: unknown) {
  const channel = listeners.get(shopId);
  if (!channel || channel.size === 0) return;

  const payload = JSON.stringify(event);
  for (const listener of channel) {
    try {
      listener(payload);
    } catch (e) {
      console.error("[Order Events Emit Error]:", e);
    }
  }
}
