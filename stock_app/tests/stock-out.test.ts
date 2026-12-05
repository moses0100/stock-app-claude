import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// stockOutAction เรียก revalidatePath ของ Next — mock ไว้เพื่อเทสต์นอก request
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { revalidatePath } from "next/cache";
import { stockOutAction } from "@/app/actions/stock";
import { prisma } from "@/lib/prisma";
import { StockError, stockOut } from "@/lib/stock-service";
import { makeProduct, qtyOf, resetDb, txCount } from "./helpers";

beforeEach(async () => {
  await resetDb();
  vi.clearAllMocks();
});
afterAll(() => prisma.$disconnect());

/** ผลรวมจำนวนของ transaction OUT (ไม่นับยอดตั้งต้นที่เป็น IN) */
async function outSummary(productId: number) {
  const agg = await prisma.stockTransaction.aggregate({
    where: { productId, type: "OUT" },
    _count: true,
    _sum: { quantity: true },
  });
  return { count: agg._count, sum: agg._sum.quantity ?? 0 };
}

describe("stockOut กับ PostgreSQL จริง — ห้ามเบิกเกินยอด (F3 AC3)", () => {
  it("เบิกเกินยอด 1 ชิ้น (n+1) → StockError และไม่มี OUT transaction", async () => {
    const a = await makeProduct({ quantity: 5 });

    const err = await stockOut({ requester: "ก", lines: [{ productId: a.id, quantity: 6 }] }).catch((e) => e);

    expect(err).toBeInstanceOf(StockError);
    expect(err.message).toContain("คงเหลือ 5 ชิ้น แต่ขอเบิก 6 ชิ้น");
    expect(await qtyOf(a.id)).toBe(5);
    expect((await outSummary(a.id)).count).toBe(0);
  });

  it("เบิกพอดีจนเหลือ 0 → สำเร็จ มี OUT 1 รายการ และเบิกต่ออีก 1 ถูกปฏิเสธ", async () => {
    const a = await makeProduct({ quantity: 3 });

    await stockOut({ requester: "ก", lines: [{ productId: a.id, quantity: 3 }] });
    const again = await stockOut({ requester: "ก", lines: [{ productId: a.id, quantity: 1 }] }).catch((e) => e);

    expect(await qtyOf(a.id)).toBe(0);
    expect(await outSummary(a.id)).toEqual({ count: 1, sum: 3 });
    expect(again).toBeInstanceOf(StockError);
  });

  it.each([
    ["บรรทัดแรก (id ต่ำสุด) ไม่พอ", 0],
    ["บรรทัดกลางไม่พอ", 1],
    ["บรรทัดสุดท้ายไม่พอ (บรรทัดก่อนหน้าถูกตัดไปแล้วต้อง rollback)", 2],
  ])("ใบ 3 บรรทัด %s → rollback ทั้งใบ ทุกสินค้าคงยอดและไม่มี OUT", async (_title, shortIndex) => {
    const products = [
      await makeProduct({ quantity: 10 }),
      await makeProduct({ quantity: 10 }),
      await makeProduct({ quantity: 10 }),
    ];
    await prisma.product.update({ where: { id: products[shortIndex].id }, data: { quantity: 1 } });
    const outBefore = await prisma.stockTransaction.count({ where: { type: "OUT" } });

    const err = await stockOut({
      requester: "ก",
      lines: products.map((p) => ({ productId: p.id, quantity: 2 })),
    }).catch((e) => e);

    expect(err).toBeInstanceOf(StockError);
    for (const [i, p] of products.entries()) {
      expect(await qtyOf(p.id)).toBe(i === shortIndex ? 1 : 10);
    }
    expect(await prisma.stockTransaction.count({ where: { type: "OUT" } })).toBe(outBefore);
  });
});

describe("stockOut กับ PostgreSQL จริง — เบิกพร้อมกัน (race condition)", () => {
  it("10 คำขอ × 3 ชิ้น จากยอด 20 → สำเร็จ 6, เหลือ 2, ไม่ติดลบ, OUT ตรงกับจำนวนที่สำเร็จ", async () => {
    const a = await makeProduct({ quantity: 20 });

    const results = await Promise.allSettled(
      Array.from({ length: 10 }, (_, i) =>
        stockOut({ requester: `คนที่ ${i}`, lines: [{ productId: a.id, quantity: 3 }] }),
      ),
    );

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    expect(fulfilled).toHaveLength(6);
    expect(rejected).toHaveLength(4);
    for (const r of rejected) expect(r.reason).toBeInstanceOf(StockError);
    const finalQty = await qtyOf(a.id);
    expect(finalQty).toBe(2);
    expect(finalQty).toBeGreaterThanOrEqual(0);
    expect(await outSummary(a.id)).toEqual({ count: fulfilled.length, sum: 18 });
  });

  it("4 คำขอ × 5 ชิ้น จากยอด 20 (รวมพอดี) → สำเร็จทั้งหมด เหลือ 0 พอดี ไม่ติดลบ", async () => {
    const a = await makeProduct({ quantity: 20 });

    const results = await Promise.allSettled(
      Array.from({ length: 4 }, () => stockOut({ requester: "ก", lines: [{ productId: a.id, quantity: 5 }] })),
    );

    expect(results.every((r) => r.status === "fulfilled")).toBe(true);
    expect(await qtyOf(a.id)).toBe(0);
    expect(await outSummary(a.id)).toEqual({ count: 4, sum: 20 });
  });

  it("เบิกพร้อมกันหลายขนาด (7, 5, 4, 3, 2, 1) จากยอด 10 → ยอดสุดท้ายไม่ติดลบ และ = 10 − ผลรวมที่สำเร็จ", async () => {
    const a = await makeProduct({ quantity: 10 });
    const wanted = [7, 5, 4, 3, 2, 1];

    const results = await Promise.allSettled(
      wanted.map((quantity) => stockOut({ requester: "ก", lines: [{ productId: a.id, quantity }] })),
    );

    const okQty = wanted.filter((_, i) => results[i].status === "fulfilled");
    const okSum = okQty.reduce((s, q) => s + q, 0);
    const finalQty = await qtyOf(a.id);
    expect(okSum).toBeLessThanOrEqual(10);
    expect(finalQty).toBeGreaterThanOrEqual(0);
    expect(finalQty).toBe(10 - okSum);
    expect(await outSummary(a.id)).toEqual({ count: okQty.length, sum: okSum });
  });

  it("ใบหลายบรรทัดแย่งกัน (B มีแค่ 4) → ใบที่ล้มต้อง rollback ไม่ตัด A ไปด้วย", async () => {
    const a = await makeProduct({ quantity: 10 });
    const b = await makeProduct({ quantity: 4 });

    // สลับลำดับบรรทัดระหว่างใบ เพื่อให้ lock ชนกันมากที่สุด
    const results = await Promise.allSettled(
      Array.from({ length: 8 }, (_, i) =>
        stockOut({
          requester: `คนที่ ${i}`,
          lines:
            i % 2
              ? [
                  { productId: a.id, quantity: 1 },
                  { productId: b.id, quantity: 1 },
                ]
              : [
                  { productId: b.id, quantity: 1 },
                  { productId: a.id, quantity: 1 },
                ],
        }),
      ),
    );

    const fulfilled = results.filter((r) => r.status === "fulfilled").length;
    expect(fulfilled).toBe(4);
    expect(await qtyOf(b.id)).toBe(0);
    // A ลดตามใบที่สำเร็จเท่านั้น (ใบที่ล้มต้องไม่ทิ้งรอยตัด A)
    expect(await qtyOf(a.id)).toBe(10 - fulfilled);
    expect(await outSummary(a.id)).toEqual({ count: fulfilled, sum: fulfilled });
    expect(await outSummary(b.id)).toEqual({ count: fulfilled, sum: fulfilled });
    expect(await txCount()).toBe(2 + fulfilled * 2); // ยอดตั้งต้น IN 2 รายการ + OUT เฉพาะใบที่สำเร็จ
  });
});

describe("stockOutAction กับ PostgreSQL จริง (F3, F5 AC4)", () => {
  it("2 คำขอพร้อมกัน เบิก 6 จากยอด 10 → ok:true 1 / ok:false 1 (ไม่ throw), revalidate ครั้งเดียว, เหลือ 4", async () => {
    const a = await makeProduct({ quantity: 10, name: "แฟ้ม" });

    const results = await Promise.all([
      stockOutAction({ requester: "คนที่ 1", lines: [{ productId: a.id, quantity: 6 }] }),
      stockOutAction({ requester: "คนที่ 2", lines: [{ productId: a.id, quantity: "6" }] }),
    ]);

    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.find((r) => !r.ok)).toMatchObject({
      ok: false,
      error: expect.stringContaining("แฟ้ม"),
    });
    expect(revalidatePath).toHaveBeenCalledTimes(1);
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(await qtyOf(a.id)).toBe(4);
    expect((await outSummary(a.id)).count).toBe(1);
  });

  it("ส่งสินค้าซ้ำในใบเดียว → ถูกปฏิเสธที่ Zod ก่อนถึง DB ยอดไม่เปลี่ยน", async () => {
    const a = await makeProduct({ quantity: 10 });

    const result = await stockOutAction({
      requester: "ก",
      lines: [
        { productId: a.id, quantity: 1 },
        { productId: a.id, quantity: 1 },
      ],
    });

    expect(result).toMatchObject({
      ok: false,
      fieldErrors: { "lines.1.productId": "เลือกสินค้าซ้ำในใบเดียวกันไม่ได้" },
    });
    expect(await qtyOf(a.id)).toBe(10);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
