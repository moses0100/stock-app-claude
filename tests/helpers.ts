import { prisma } from "@/lib/prisma";

export async function resetDb() {
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "StockTransaction", "Product" RESTART IDENTITY CASCADE');
}

let seq = 0;

/** สร้างสินค้าพร้อมยอดตั้งต้น (บันทึกเป็น transaction IN เหมือนของจริง) */
export async function makeProduct(
  opts: { quantity?: number; reorderPoint?: number; name?: string; sku?: string } = {},
) {
  seq += 1;
  const quantity = opts.quantity ?? 0;
  const product = await prisma.product.create({
    data: {
      sku: opts.sku ?? `T-${seq}`,
      name: opts.name ?? `สินค้าทดสอบ ${seq}`,
      category: "ทดสอบ",
      unit: "ชิ้น",
      quantity,
      reorderPoint: opts.reorderPoint ?? 2,
      price: "10.00",
    },
  });
  if (quantity > 0) {
    await prisma.stockTransaction.create({
      data: { productId: product.id, type: "IN", quantity, note: "ยอดตั้งต้น" },
    });
  }
  return product;
}

export async function qtyOf(id: number) {
  const p = await prisma.product.findUniqueOrThrow({ where: { id }, select: { quantity: true } });
  return p.quantity;
}

export async function txCount(productId?: number) {
  return prisma.stockTransaction.count({ where: productId ? { productId } : undefined });
}
