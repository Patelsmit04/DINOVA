// ─── CUSTOMER RFM ANALYTICS — Customer Intelligence from Order History ─────
import type { ParsedOrder, CustomerSegment, CustomerMetrics } from "../types";
import { safeDiv } from "../constants";

export function calculateCustomerMetrics(orders: ParsedOrder[]): CustomerMetrics {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const completed = orders.filter(o => completedStatuses.includes(o.status));

  // Check if we have customer identification data
  const ordersWithPhone = completed.filter(o => o.customerPhone && o.customerPhone.trim() !== "");

  if (ordersWithPhone.length < 3) {
    return {
      available: false,
      totalIdentifiedCustomers: 0,
      repeatCustomers: 0,
      repeatRate: 0,
      newCustomers: 0,
      segments: [],
      revenueConcentration: 0,
      dataLimitation: "Insufficient customer identification data. Customer intelligence requires customer phone numbers to track repeat behavior.",
    };
  }

  // Group orders by customer phone
  const customerMap = new Map<string, {
    orders: ParsedOrder[];
    totalRevenue: number;
    firstOrder: Date;
    lastOrder: Date;
  }>();

  for (const o of ordersWithPhone) {
    const phone = o.customerPhone!.trim();
    const existing = customerMap.get(phone);
    if (existing) {
      existing.orders.push(o);
      existing.totalRevenue += o.grandTotal;
      if (o.createdAt < existing.firstOrder) existing.firstOrder = o.createdAt;
      if (o.createdAt > existing.lastOrder) existing.lastOrder = o.createdAt;
    } else {
      customerMap.set(phone, {
        orders: [o],
        totalRevenue: o.grandTotal,
        firstOrder: o.createdAt,
        lastOrder: o.createdAt,
      });
    }
  }

  const totalCustomers = customerMap.size;
  const now = new Date();

  // RFM calculations
  const rfmData: {
    phone: string;
    recency: number;    // days since last order
    frequency: number;  // order count
    monetary: number;   // total revenue
  }[] = [];

  for (const [phone, data] of customerMap) {
    const recencyDays = Math.ceil((now.getTime() - data.lastOrder.getTime()) / 86400000);
    rfmData.push({
      phone,
      recency: recencyDays,
      frequency: data.orders.length,
      monetary: data.totalRevenue,
    });
  }

  // Segment customers
  const repeatCustomers = rfmData.filter(c => c.frequency >= 2).length;
  const newCustomers = rfmData.filter(c => c.frequency === 1).length;
  const repeatRate = safeDiv(repeatCustomers, totalCustomers) * 100;

  // Simple segmentation based on frequency and recency
  const segments: CustomerSegment[] = [];
  const segmentDefs: { name: string; filter: (c: typeof rfmData[0]) => boolean }[] = [
    { name: "Champions", filter: c => c.frequency >= 5 && c.recency <= 14 },
    { name: "Loyal", filter: c => c.frequency >= 3 && c.recency <= 30 },
    { name: "Potential Loyalists", filter: c => c.frequency === 2 && c.recency <= 21 },
    { name: "At Risk", filter: c => c.frequency >= 3 && c.recency > 30 },
    { name: "New", filter: c => c.frequency === 1 && c.recency <= 14 },
    { name: "Low Frequency", filter: c => c.frequency === 1 && c.recency > 14 },
  ];

  const assigned = new Set<string>();
  for (const seg of segmentDefs) {
    const matching = rfmData.filter(c => !assigned.has(c.phone) && seg.filter(c));
    if (matching.length === 0) continue;

    matching.forEach(c => assigned.add(c.phone));
    const segRevenue = matching.reduce((s, c) => s + c.monetary, 0);
    const totalRevenue = rfmData.reduce((s, c) => s + c.monetary, 0);

    segments.push({
      segment: seg.name,
      count: matching.length,
      revenue: segRevenue,
      revenueShare: safeDiv(segRevenue, totalRevenue),
      avgFrequency: safeDiv(matching.reduce((s, c) => s + c.frequency, 0), matching.length),
      avgRecency: safeDiv(matching.reduce((s, c) => s + c.recency, 0), matching.length),
      avgMonetary: safeDiv(segRevenue, matching.length),
    });
  }

  // Revenue concentration: top 20% of customers
  const sortedByRevenue = [...rfmData].sort((a, b) => b.monetary - a.monetary);
  const top20Count = Math.max(1, Math.ceil(sortedByRevenue.length * 0.2));
  const top20Revenue = sortedByRevenue.slice(0, top20Count).reduce((s, c) => s + c.monetary, 0);
  const totalRevenue = rfmData.reduce((s, c) => s + c.monetary, 0);
  const revenueConcentration = safeDiv(top20Revenue, totalRevenue);

  const dataLimitation = ordersWithPhone.length < completed.length
    ? `Only ${ordersWithPhone.length} of ${completed.length} orders have customer identification. Customer intelligence is based on identified orders only.`
    : null;

  return {
    available: true,
    totalIdentifiedCustomers: totalCustomers,
    repeatCustomers,
    repeatRate,
    newCustomers,
    segments,
    revenueConcentration,
    dataLimitation,
  };
}
