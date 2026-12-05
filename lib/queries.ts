import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import { getStockStatus, type StockStatus } from "@/lib/stock-status";
import { VOID_PREFIX } from "@/lib/stock-service";

// Query ฝั่งอ่าน (Server Components) — แปลง Decimal เป็น number ก่อนส่งต่อ

export type ProductRow = {
  id: number;
  sku: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  reorderPoint: number;
  price: number;
  status: StockStatus;
};

function toRow(p: {
  id: number;
  sku: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  reorderPoint: number;
  price: Prisma.Decimal;
}): ProductRow {
  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    category: p.category,
    unit: p.unit,
    quantity: p.quantity,
    reorderPoint: p.reorderPoint,
    price: p.price.toNumber(),
    status: getStockStatus(p.quantity, p.reorderPoint),
  };
}

function statusWhere(status: StockStatus): Prisma.ProductWhereInput {
  const rp = prisma.product.fields.reorderPoint;
  switch (status) {
    case "out":
      return { quantity: 0 };
    case "low":
      return { AND: [{ quantity: { gt: 0 } }, { quantity: { lte: rp } }] };
    case "normal":
      return { quantity: { gt: rp } };
  }
}

/** สินค้าที่ต้องแจ้งเตือน = ใกล้หมด + หมด */
const alertWhere: Prisma.ProductWhereInput = {
  OR: [{ quantity: 0 }, { quantity: { lte: prisma.product.fields.reorderPoint } }],
};

export async function listProducts(filter: { q?: string; category?: string; status?: StockStatus }) {
  const where: Prisma.ProductWhereInput[] = [];
  if (filter.q) {
    where.push({
      OR: [{ sku: { contains: filter.q, mode: "insensitive" } }, { name: { contains: filter.q, mode: "insensitive" } }],
    });
  }
  if (filter.category) where.push({ category: filter.category });
  if (filter.status) where.push(statusWhere(filter.status));

  const products = await prisma.product.findMany({
    where: { AND: where },
    orderBy: { sku: "asc" },
    include: { _count: { select: { transactions: true } } },
  });
  // transactionCount ใช้บอกล่วงหน้าว่าลบได้หรือไม่ (สินค้าที่มี transaction แล้วลบไม่ได้)
  return products.map((p) => ({ ...toRow(p), transactionCount: p._count.transactions }));
}

export type ProductListRow = Awaited<ReturnType<typeof listProducts>>[number];

export async function countProducts() {
  return prisma.product.count();
}

/** สำหรับ dropdown ในฟอร์มรับเข้า/เบิกจ่าย */
export async function listProductOptions() {
  const products = await prisma.product.findMany({ orderBy: { sku: "asc" } });
  return products.map(toRow);
}

export async function listCategories() {
  const rows = await prisma.product.findMany({
    distinct: ["category"],
    select: { category: true },
    orderBy: { category: "asc" },
  });
  return rows.map((r) => r.category);
}

/** SKU ถัดไป เช่น SKU-1008 (เลขมากสุดของรูปแบบ SKU-#### + 1, เริ่มที่ 1001) */
export async function getNextSku() {
  const rows = await prisma.$queryRaw<{ max: number | null }[]>`
    SELECT MAX(CAST(SUBSTRING(sku FROM 5) AS INTEGER)) AS max
    FROM "Product" WHERE sku ~ '^SKU-[0-9]{1,9}$'`;
  const max = rows[0]?.max ?? 1000;
  return `SKU-${Math.max(Number(max), 1000) + 1}`;
}

export async function getProduct(id: number) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      transactions: { orderBy: [{ createdAt: "desc" }, { id: "desc" }] },
    },
  });
  if (!product) return null;

  // id ของรายการที่ถูก void ไปแล้ว (จาก note "VOID #<id>")
  const voidedIds = new Set(
    product.transactions
      .filter((t) => t.note?.startsWith(VOID_PREFIX))
      .map((t) => Number(t.note!.slice(VOID_PREFIX.length))),
  );

  return {
    ...toRow(product),
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    transactions: product.transactions.map((t) => ({
      id: t.id,
      type: t.type,
      quantity: t.quantity,
      note: t.note,
      createdAt: t.createdAt,
      isVoid: t.note?.startsWith(VOID_PREFIX) ?? false,
      isVoided: voidedIds.has(t.id),
    })),
  };
}

export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

export async function getDashboardStats() {
  const [total, low, out, value] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: statusWhere("low") }),
    prisma.product.count({ where: statusWhere("out") }),
    prisma.$queryRaw<{ value: Prisma.Decimal | null }[]>`
      SELECT SUM(quantity * price) AS value FROM "Product"`,
  ]);
  return {
    total,
    low,
    out,
    stockValue: Number(value[0]?.value ?? 0),
  };
}

export async function getAlertCount() {
  return prisma.product.count({ where: alertWhere });
}

export async function getAlertProducts(limit = 10) {
  const products = await prisma.product.findMany({
    where: alertWhere,
    orderBy: [{ quantity: "asc" }, { sku: "asc" }],
    take: limit,
  });
  return products.map(toRow);
}

/** รายการรับเข้า/เบิกจ่ายล่าสุด (Dashboard) */
export async function getRecentTransactions(limit = 6) {
  const rows = await prisma.stockTransaction.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit,
    include: { product: { select: { id: true, name: true, sku: true, unit: true } } },
  });
  return rows.map((t) => ({
    id: t.id,
    type: t.type,
    quantity: t.quantity,
    createdAt: t.createdAt,
    isVoid: t.note?.startsWith(VOID_PREFIX) ?? false,
    product: t.product,
  }));
}

// ---------- รายงาน ----------

export const REPORT_PERIODS = [7, 30, 90] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

/**
 * รายงานการเคลื่อนไหวสต็อกย้อนหลัง N วัน
 * ยอดรับเข้า/เบิกออกเป็นยอดสุทธิ: ไม่นับรายการ VOID และรายการเดิมที่ถูก void ไปแล้ว
 */
export async function getMovementReport(days: ReportPeriod) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const rows = await prisma.stockTransaction.findMany({
    where: { createdAt: { gte: since } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: { product: { select: { id: true, name: true, sku: true, unit: true, category: true } } },
  });

  const isVoid = (note: string | null) => note?.startsWith(VOID_PREFIX) ?? false;
  const voidedIds = new Set(rows.filter((t) => isVoid(t.note)).map((t) => Number(t.note!.slice(VOID_PREFIX.length))));
  const effective = rows.filter((t) => !isVoid(t.note) && !voidedIds.has(t.id));

  let inQty = 0;
  let outQty = 0;
  const outByProduct = new Map<
    number,
    { product: (typeof rows)[number]["product"]; quantity: number; count: number }
  >();
  for (const t of effective) {
    if (t.type === "IN") {
      inQty += t.quantity;
      continue;
    }
    outQty += t.quantity;
    const entry = outByProduct.get(t.productId) ?? { product: t.product, quantity: 0, count: 0 };
    entry.quantity += t.quantity;
    entry.count += 1;
    outByProduct.set(t.productId, entry);
  }

  return {
    since,
    inQty,
    outQty,
    inCount: effective.filter((t) => t.type === "IN").length,
    outCount: effective.filter((t) => t.type === "OUT").length,
    voidCount: rows.filter((t) => isVoid(t.note)).length,
    topIssued: [...outByProduct.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 10),
    log: rows.slice(0, 30).map((t) => ({
      id: t.id,
      type: t.type,
      quantity: t.quantity,
      note: t.note,
      createdAt: t.createdAt,
      isVoid: isVoid(t.note),
      isVoided: voidedIds.has(t.id),
      product: t.product,
    })),
    totalRows: rows.length,
  };
}

/** มูลค่าสต็อกแยกตามหมวดหมู่ (ณ ตอนนี้) */
export async function getStockValueByCategory() {
  const rows = await prisma.$queryRaw<
    { category: string; products: bigint; quantity: bigint | null; value: Prisma.Decimal | null }[]
  >`
    SELECT category,
           COUNT(*) AS products,
           SUM(quantity) AS quantity,
           SUM(quantity * price) AS value
    FROM "Product"
    GROUP BY category
    ORDER BY value DESC NULLS LAST, category ASC`;
  return rows.map((r) => ({
    category: r.category,
    products: Number(r.products),
    quantity: Number(r.quantity ?? 0),
    value: Number(r.value ?? 0),
  }));
}

// ---------- ผู้ใช้งาน ----------

/** ผู้ใช้ทั้งหมด พร้อมเวลาใช้งานล่าสุด (จาก session ล่าสุด) */
export async function listUsers() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      sessions: { orderBy: { updatedAt: "desc" }, take: 1, select: { updatedAt: true } },
    },
  });
  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    createdAt: u.createdAt,
    lastActiveAt: u.sessions[0]?.updatedAt ?? null,
  }));
}
