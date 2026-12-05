import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { StockInData, StockOutData } from "@/lib/validations";

/**
 * Logic สต็อกทั้งหมดอยู่ที่นี่ — ห้ามแก้ Product.quantity จากที่อื่น
 *
 * กฎ:
 * - ทุกใบ (หลายบรรทัด) ทำใน prisma.$transaction เดียว ถ้าบรรทัดใดล้มเหลวจะ rollback ทั้งใบ
 * - การลดสต็อกใช้ conditional update (`updateMany where quantity >= n`) ซึ่งเป็น atomic
 *   ใน PostgreSQL (row lock + re-check WHERE) จึงกัน race condition ตอนเบิกพร้อมกันได้
 * - บรรทัดถูกเรียงตาม productId ก่อนเสมอ เพื่อให้ lock แถวในลำดับเดียวกัน กัน deadlock
 */

export class StockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StockError";
  }
}

type Tx = Prisma.TransactionClient;

export const VOID_PREFIX = "VOID #";

export function voidNote(transactionId: number) {
  return `${VOID_PREFIX}${transactionId}`;
}

function joinNote(parts: [label: string, value: string | undefined][]) {
  const text = parts
    .filter(([, v]) => v)
    .map(([label, v]) => `${label}: ${v}`)
    .join(" | ");
  return text || null;
}

function sortLines<T extends { productId: number }>(lines: T[]) {
  return [...lines].sort((a, b) => a.productId - b.productId);
}

async function describeProduct(tx: Tx, productId: number) {
  return tx.product.findUnique({
    where: { id: productId },
    select: { sku: true, name: true, unit: true, quantity: true },
  });
}

// ---------- Stock In ----------

export async function stockIn(input: StockInData) {
  const note = joinNote([
    ["Supplier", input.supplier],
    ["หมายเหตุ", input.note],
  ]);

  return prisma.$transaction(async (tx) => {
    for (const line of sortLines(input.lines)) {
      const { count } = await tx.product.updateMany({
        where: { id: line.productId },
        data: { quantity: { increment: line.quantity } },
      });
      if (count !== 1) {
        throw new StockError(`ไม่พบสินค้า (id ${line.productId}) อาจถูกลบไปแล้ว`);
      }
      await tx.stockTransaction.create({
        data: { productId: line.productId, type: "IN", quantity: line.quantity, note },
      });
    }
    return { count: input.lines.length };
  });
}

// ---------- Stock Out ----------

export async function stockOut(input: StockOutData) {
  const note = joinNote([
    ["ผู้เบิก", input.requester],
    ["แผนก", input.department],
    ["วัตถุประสงค์", input.purpose],
  ]);

  return prisma.$transaction(async (tx) => {
    const shortages: string[] = [];

    for (const line of sortLines(input.lines)) {
      const { count } = await tx.product.updateMany({
        where: { id: line.productId, quantity: { gte: line.quantity } },
        data: { quantity: { decrement: line.quantity } },
      });

      if (count !== 1) {
        const p = await describeProduct(tx, line.productId);
        shortages.push(
          p
            ? `${p.name} (${p.sku}) คงเหลือ ${p.quantity} ${p.unit} แต่ขอเบิก ${line.quantity} ${p.unit}`
            : `ไม่พบสินค้า (id ${line.productId})`,
        );
        continue; // เช็กบรรทัดที่เหลือต่อ เพื่อแจ้งผู้ใช้ทีเดียวครบทุกตัว
      }

      await tx.stockTransaction.create({
        data: { productId: line.productId, type: "OUT", quantity: line.quantity, note },
      });
    }

    if (shortages.length > 0) {
      // throw → rollback ทั้งใบ สต็อกไม่เปลี่ยนเลย
      throw new StockError(`สต็อกไม่พอ ไม่สามารถเบิกได้ทั้งใบ:\n• ${shortages.join("\n• ")}`);
    }
    return { count: input.lines.length };
  });
}

// ---------- Void ----------

export async function voidTransaction(transactionId: number) {
  return prisma.$transaction(async (tx) => {
    // lock แถวต้นฉบับ กัน void ซ้ำพร้อมกัน 2 คำขอ
    const locked = await tx.$queryRaw<{ id: number }[]>`
      SELECT id FROM "StockTransaction" WHERE id = ${transactionId} FOR UPDATE`;
    if (locked.length === 0) {
      throw new StockError("ไม่พบรายการที่ต้องการยกเลิก");
    }

    const original = await tx.stockTransaction.findUniqueOrThrow({
      where: { id: transactionId },
      include: { product: { select: { name: true, sku: true, unit: true } } },
    });

    if (original.note?.startsWith(VOID_PREFIX)) {
      throw new StockError("รายการนี้เป็นรายการยกเลิกอยู่แล้ว ยกเลิกซ้ำไม่ได้");
    }

    const alreadyVoided = await tx.stockTransaction.findFirst({
      where: { note: voidNote(original.id) },
      select: { id: true },
    });
    if (alreadyVoided) {
      throw new StockError(`รายการ #${original.id} ถูกยกเลิกไปแล้ว (รายการ #${alreadyVoided.id})`);
    }

    const { product } = original;

    if (original.type === "IN") {
      // ยกเลิกการรับเข้า = ตัดสต็อกออก ต้องไม่ทำให้ติดลบ
      const { count } = await tx.product.updateMany({
        where: { id: original.productId, quantity: { gte: original.quantity } },
        data: { quantity: { decrement: original.quantity } },
      });
      if (count !== 1) {
        const p = await describeProduct(tx, original.productId);
        throw new StockError(
          `ยกเลิกไม่ได้: ${product.name} (${product.sku}) คงเหลือ ${p?.quantity ?? 0} ${product.unit} ` +
            `น้อยกว่าจำนวนที่รับเข้า ${original.quantity} ${product.unit} (สินค้าถูกเบิกไปแล้ว)`,
        );
      }
    } else {
      await tx.product.update({
        where: { id: original.productId },
        data: { quantity: { increment: original.quantity } },
      });
    }

    return tx.stockTransaction.create({
      data: {
        productId: original.productId,
        type: original.type === "IN" ? "OUT" : "IN",
        quantity: original.quantity,
        note: voidNote(original.id),
      },
    });
  });
}
