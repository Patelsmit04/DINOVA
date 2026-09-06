// ─── DATA SUFFICIENCY — Cold Start & Data Quality Evaluation ────────────────
import type { ParsedOrder, DataQualityMetrics, DataConfidence } from "../types";
import { DATA_SUFFICIENCY } from "../constants";

interface ProductInfo {
  id: string;
  name: string;
}

export function evaluateDataSufficiency(
  orders: ParsedOrder[],
  products: ProductInfo[]
): DataQualityMetrics {
  const completedStatuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "SERVED", "COMPLETED"];
  const completed = orders.filter(o => completedStatuses.includes(o.status));

  // Active sales days
  const salesDaySet = new Set<string>();
  for (const o of completed) {
    salesDaySet.add(o.createdAt.toISOString().split("T")[0]);
  }
  const activeSalesDays = salesDaySet.size;

  // Date range
  let earliestDate = "";
  let latestDate = "";
  if (completed.length > 0) {
    const sorted = [...completed].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    earliestDate = sorted[0].createdAt.toISOString().split("T")[0];
    latestDate = sorted[sorted.length - 1].createdAt.toISOString().split("T")[0];
  }

  // Products with sales
  const productsWithSales = new Set<string>();
  for (const o of completed) {
    for (const item of o.items) {
      productsWithSales.add(item.productId || item.name);
    }
  }

  // Customer data check
  const hasCustomerData = completed.some(o => o.customerPhone && o.customerPhone.trim() !== "");
  const hasTableData = completed.some(o => o.tableNumber && o.tableNumber.trim() !== "");

  // Cost data — not available in current schema
  const hasCostData = false;

  // Missing fields
  const missingFields: string[] = [];
  if (!hasCostData) missingFields.push("product_cost");
  if (!hasCustomerData) missingFields.push("customer_phone");

  const ordersWithoutPhone = completed.filter(o => !o.customerPhone || o.customerPhone.trim() === "").length;
  if (ordersWithoutPhone > 0 && hasCustomerData) {
    missingFields.push(`customer_phone_partial (${ordersWithoutPhone}/${completed.length} orders missing)`);
  }

  // Limitations
  const limitations: string[] = [];
  if (!hasCostData) {
    limitations.push("Product cost data is unavailable. Profit/margin intelligence is disabled.");
  }
  if (!hasCustomerData) {
    limitations.push("Customer identification data is unavailable. Customer intelligence and retention analysis are disabled.");
  }
  if (activeSalesDays < 7) {
    limitations.push(`Only ${activeSalesDays} active sales days. Some trend analyses may be unreliable.`);
  }
  if (completed.length < 10) {
    limitations.push(`Only ${completed.length} completed orders. Statistical reliability is limited.`);
  }

  // Confidence level
  let confidence: DataConfidence = "INSUFFICIENT";
  if (completed.length >= DATA_SUFFICIENCY.HIGH_CONFIDENCE.minOrders && activeSalesDays >= DATA_SUFFICIENCY.HIGH_CONFIDENCE.minDays) {
    confidence = "HIGH_CONFIDENCE";
  } else if (completed.length >= DATA_SUFFICIENCY.STRONG.minOrders && activeSalesDays >= DATA_SUFFICIENCY.STRONG.minDays) {
    confidence = "STRONG";
  } else if (completed.length >= DATA_SUFFICIENCY.USABLE.minOrders && activeSalesDays >= DATA_SUFFICIENCY.USABLE.minDays) {
    confidence = "USABLE";
  } else if (completed.length >= DATA_SUFFICIENCY.LIMITED.minOrders && activeSalesDays >= DATA_SUFFICIENCY.LIMITED.minDays) {
    confidence = "LIMITED";
  }

  return {
    confidence,
    totalOrders: completed.length,
    activeSalesDays,
    dateRange: { start: earliestDate, end: latestDate },
    totalProducts: products.length,
    totalProductsWithSales: productsWithSales.size,
    hasCustomerData,
    hasCostData,
    hasTableData,
    missingFields,
    limitations,
  };
}
