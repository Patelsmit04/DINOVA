export const ORDER_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "PREPARING",
  "READY",
  "SERVED",
  "COMPLETED",
  "CANCELLED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED", "CANCELLED"],
  ACCEPTED: ["PREPARING", "READY", "SERVED", "COMPLETED", "CANCELLED"],
  PREPARING: ["READY", "SERVED", "COMPLETED", "CANCELLED"],
  READY: ["SERVED", "COMPLETED", "CANCELLED"],
  SERVED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function isValidOrderStatus(status: string): status is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(status);
}

export function canTransitionTo(from: string, to: string): boolean {
  if (!isValidOrderStatus(from) || !isValidOrderStatus(to)) {
    return false;
  }
  return ORDER_STATUS_FLOW[from].includes(to);
}
