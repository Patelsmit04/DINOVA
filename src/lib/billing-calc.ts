export interface OrderItemInput {
  productId?: string;
  name: string;
  price: number;
  quantity: number;
  categoryId?: string | null;
  unit?: string | null;
  foodType?: string;
}

export interface TaxRuleInput {
  id?: string;
  name: string;
  type: string; // "PERCENTAGE" | "FLAT"
  value: number;
  appliesTo: string; // "ENTIRE_BILL" | "CATEGORY"
  categoryId?: string | null;
  isEnabled?: boolean;
}

export interface TaxBreakdownItem {
  name: string;
  amount: number;
  rate: string;
}

export interface DiscountInput {
  type: "PERCENTAGE" | "FLAT";
  value: number;
  note?: string | null;
}

export interface BillCalculationResult {
  items: OrderItemInput[];
  subtotal: number;
  discountType?: string | null;
  discountValue?: number;
  discountAmount: number;
  taxableSubtotal: number;
  taxBreakdown: TaxBreakdownItem[];
  totalTax: number;
  grandTotal: number;
}

/**
 * Calculates authoritative subtotal, discount, tax breakdown, and grand total for a list of items and applicable taxes.
 */
export function calculateBillTotals(
  items: OrderItemInput[],
  taxes: TaxRuleInput[],
  discount?: DiscountInput | null
): BillCalculationResult {
  const subtotal = items.reduce((sum, item) => {
    const itemTotal = (Number(item.price) || 0) * (Number(item.quantity) || 1);
    return sum + itemTotal;
  }, 0);

  const roundedSubtotal = Math.round(subtotal * 100) / 100;

  // Compute Discount
  let discountAmount = 0;
  if (discount && Number(discount.value) > 0) {
    if (discount.type === "PERCENTAGE") {
      discountAmount = Math.round(((roundedSubtotal * Number(discount.value)) / 100) * 100) / 100;
    } else {
      discountAmount = Math.round(Number(discount.value) * 100) / 100;
    }
    discountAmount = Math.min(roundedSubtotal, Math.max(0, discountAmount));
  }

  const taxableSubtotal = Math.max(0, Math.round((roundedSubtotal - discountAmount) * 100) / 100);
  const discountRatio = roundedSubtotal > 0 ? (roundedSubtotal - discountAmount) / roundedSubtotal : 1;

  const enabledTaxes = taxes.filter((t) => t.isEnabled !== false);

  const taxBreakdown: TaxBreakdownItem[] = enabledTaxes
    .map((tax) => {
      let taxableAmount = 0;

      if (tax.appliesTo === "ENTIRE_BILL") {
        taxableAmount = taxableSubtotal;
      } else if (tax.appliesTo === "CATEGORY" && tax.categoryId) {
        const rawCatAmount = items
          .filter((i) => i.categoryId === tax.categoryId)
          .reduce((sum, i) => sum + (Number(i.price) || 0) * (Number(i.quantity) || 1), 0);
        taxableAmount = Math.round(rawCatAmount * discountRatio * 100) / 100;
      }

      let amount = 0;
      if (tax.type === "PERCENTAGE") {
        amount = (taxableAmount * Number(tax.value)) / 100;
      } else {
        amount = taxableAmount > 0 ? Number(tax.value) : 0;
      }

      const roundedAmount = Math.round(amount * 100) / 100;

      return {
        name: tax.name,
        amount: roundedAmount,
        rate: tax.type === "PERCENTAGE" ? `${tax.value}%` : `₹${tax.value}`,
      };
    })
    .filter((t) => t.amount > 0);

  const totalTax = Math.round(taxBreakdown.reduce((sum, t) => sum + t.amount, 0) * 100) / 100;
  const grandTotal = Math.round((taxableSubtotal + totalTax) * 100) / 100;

  return {
    items,
    subtotal: roundedSubtotal,
    discountType: discount?.type || null,
    discountValue: discount ? Number(discount.value) : 0,
    discountAmount,
    taxableSubtotal,
    taxBreakdown,
    totalTax,
    grandTotal,
  };
}

/**
 * Consolidates multiple order item lists (e.g. from multiple orders attached to a bill)
 * and computes unified totals using the shop's active taxes.
 */
export function consolidateOrders(
  orders: Array<{ items: string | OrderItemInput[] }>,
  taxes: TaxRuleInput[],
  discount?: DiscountInput | null
): BillCalculationResult {
  const consolidatedItems: OrderItemInput[] = [];

  for (const order of orders) {
    let orderItems: OrderItemInput[] = [];
    if (typeof order.items === "string") {
      try {
        orderItems = JSON.parse(order.items || "[]");
      } catch {
        orderItems = [];
      }
    } else if (Array.isArray(order.items)) {
      orderItems = order.items;
    }

    for (const item of orderItems) {
      const existing = consolidatedItems.find(
        (i) => i.name === item.name && (i.categoryId === item.categoryId || !item.categoryId)
      );
      if (existing) {
        existing.quantity += Number(item.quantity) || 1;
      } else {
        consolidatedItems.push({
          productId: item.productId,
          name: item.name,
          price: Number(item.price) || 0,
          quantity: Number(item.quantity) || 1,
          categoryId: item.categoryId || null,
          unit: item.unit || null,
          foodType: item.foodType || "NA",
        });
      }
    }
  }

  return calculateBillTotals(consolidatedItems, taxes, discount);
}
