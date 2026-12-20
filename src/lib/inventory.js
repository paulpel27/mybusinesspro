// Inventory and supply logic: stock levels, movements and purchase orders.

export const INVENTORY_UNITS = {
  piece: "piece",
  box: "box",
  pack: "pack",
  kg: "kg",
  litre: "litre",
  metre: "metre",
  hour: "hour",
};

export const MOVEMENT_TYPES = {
  receipt: { label: "Receipt", tone: "ok", sign: 1 },
  issue: { label: "Issue", tone: "warn", sign: -1 },
  adjustment: { label: "Adjustment", tone: "accent", sign: 1 },
};

export const PO_STATUSES = {
  draft: { label: "Draft", tone: "neutral" },
  sent: { label: "Sent", tone: "accent" },
  received: { label: "Received", tone: "ok" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

export const ITEM_CATEGORIES = [
  "Office supplies",
  "IT hardware",
  "Packaging",
  "Raw materials",
  "Consumables",
  "Resale goods",
  "Other",
];

export function isActiveItem(item) {
  return item.active !== false;
}

export function activeItems(items) {
  return items.filter(isActiveItem);
}

export function stockOf(item) {
  return Number(item.stock) || 0;
}

export function stockValue(items) {
  return activeItems(items).reduce((sum, item) => sum + stockOf(item) * (Number(item.purchasePrice) || 0), 0);
}

export function retailValue(items) {
  return activeItems(items).reduce((sum, item) => sum + stockOf(item) * (Number(item.salesPrice) || 0), 0);
}

export function isLowStock(item) {
  if (!isActiveItem(item)) return false;
  const level = Number(item.reorderLevel) || 0;
  return level > 0 && stockOf(item) <= level;
}

export function lowStockItems(items) {
  return activeItems(items)
    .filter(isLowStock)
    .sort((a, b) => stockOf(a) / (Number(a.reorderLevel) || 1) - stockOf(b) / (Number(b.reorderLevel) || 1));
}

export function supplierName(suppliers, id) {
  const supplier = suppliers.find((row) => row.id === id);
  return supplier ? supplier.name : "—";
}

export function movementSign(movement) {
  const type = MOVEMENT_TYPES[movement.type] || MOVEMENT_TYPES.receipt;
  return movement.type === "adjustment" ? (Number(movement.quantity) < 0 ? -1 : 1) : type.sign;
}

export function movementQuantity(movement) {
  return Math.abs(Number(movement.quantity) || 0) * movementSign(movement);
}

export function applyMovement(stock, movement) {
  return stock + movementQuantity(movement);
}

export function movementsForItem(movements, itemId) {
  return movements
    .filter((movement) => movement.itemId === itemId)
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

export function movementsBetween(movements, from, to) {
  return movements
    .filter((movement) => (!from || movement.date >= from) && (!to || movement.date <= to))
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

export function movementSummary(movements) {
  return movements.reduce(
    (totals, movement) => {
      const quantity = movementQuantity(movement);
      if (movement.type === "receipt") totals.received += quantity;
      if (movement.type === "issue") totals.issued += Math.abs(quantity);
      if (movement.type === "adjustment") totals.adjusted += quantity;
      totals.value += Math.abs(quantity) * (Number(movement.unitCost) || 0);
      return totals;
    },
    { received: 0, issued: 0, adjusted: 0, value: 0 }
  );
}

export function poNet(po) {
  return (po.lines || []).reduce((sum, line) => sum + (Number(line.quantity) || 0) * (Number(line.unitPrice) || 0), 0);
}

export function poVat(po) {
  return poNet(po) * ((Number(po.vatRate ?? 21) || 0) / 100);
}

export function poTotal(po) {
  return poNet(po) + poVat(po);
}

export function isOpenPo(po) {
  return po.status === "draft" || po.status === "sent";
}

export function openPurchaseOrders(orders) {
  return orders.filter(isOpenPo);
}

export function onOrderValue(orders) {
  return openPurchaseOrders(orders).reduce((sum, po) => sum + poNet(po), 0);
}

export function pendingReceiptLines(po) {
  return (po.lines || []).filter((line) => (Number(line.received) || 0) < (Number(line.quantity) || 0));
}