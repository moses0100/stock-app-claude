// ใช้ได้ทั้งฝั่ง client และ server (ไม่มี dependency กับ Prisma)

export type StockStatus = "normal" | "low" | "out";

export const STOCK_STATUSES: StockStatus[] = ["normal", "low", "out"];

export const STOCK_STATUS_LABEL: Record<StockStatus, string> = {
  normal: "ปกติ",
  low: "ใกล้หมด",
  out: "หมด",
};

/** หมด = 0, ใกล้หมด = 0 < qty <= reorderPoint, ปกติ = qty > reorderPoint */
export function getStockStatus(quantity: number, reorderPoint: number): StockStatus {
  if (quantity <= 0) return "out";
  if (quantity <= reorderPoint) return "low";
  return "normal";
}

export function isStockStatus(value: unknown): value is StockStatus {
  return typeof value === "string" && (STOCK_STATUSES as string[]).includes(value);
}
