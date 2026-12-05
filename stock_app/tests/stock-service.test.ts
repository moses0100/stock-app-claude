import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { StockError, stockIn, stockOut, voidTransaction } from "@/lib/stock-service";
import { makeProduct, qtyOf, resetDb, txCount } from "./helpers";

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe("stockIn (F2)", () => {
  it("เพิ่มยอดและสร้าง transaction IN ทุกบรรทัด พร้อม note Supplier/หมายเหตุ", async () => {
    const a = await makeProduct({ quantity: 5 });
    const b = await makeProduct({ quantity: 0 });

    await stockIn({
      supplier: "บริษัท เอ",
      note: "PO-001",
      lines: [
        { productId: a.id, quantity: 3 },
        { productId: b.id, quantity: 10 },
      ],
    });

    expect(await qtyOf(a.id)).toBe(8);
    expect(await qtyOf(b.id)).toBe(10);
    const tx = await prisma.stockTransaction.findFirstOrThrow({ where: { productId: b.id } });
    expect(tx).toMatchObject({ type: "IN", quantity: 10, note: "Supplier: บริษัท เอ | หมายเหตุ: PO-001" });
  });

  it("ถ้าบรรทัดใดล้มเหลว rollback ทั้งใบ", async () => {
    const a = await makeProduct({ quantity: 5 });
    const before = await txCount();

    await expect(
      stockIn({
        lines: [
          { productId: a.id, quantity: 3 },
          { productId: 999_999, quantity: 1 },
        ],
      }),
    ).rejects.toThrow(StockError);

    expect(await qtyOf(a.id)).toBe(5);
    expect(await txCount()).toBe(before);
  });
});

describe("stockOut (F3)", () => {
  it("ตัดสต็อกและสร้าง transaction OUT พร้อม note ผู้เบิก/แผนก/วัตถุประสงค์", async () => {
    const a = await makeProduct({ quantity: 10 });

    await stockOut({
      requester: "สมชาย",
      department: "บัญชี",
      purpose: "ใช้ในสำนักงาน",
      lines: [{ productId: a.id, quantity: 4 }],
    });

    expect(await qtyOf(a.id)).toBe(6);
    const tx = await prisma.stockTransaction.findFirstOrThrow({ where: { productId: a.id, type: "OUT" } });
    expect(tx.note).toBe("ผู้เบิก: สมชาย | แผนก: บัญชี | วัตถุประสงค์: ใช้ในสำนักงาน");
  });

  it("เบิกได้พอดียอดคงเหลือ (เหลือ 0)", async () => {
    const a = await makeProduct({ quantity: 3 });
    await stockOut({ requester: "ก", lines: [{ productId: a.id, quantity: 3 }] });
    expect(await qtyOf(a.id)).toBe(0);
  });

  it("บรรทัดใดสต็อกไม่พอ → ปฏิเสธทั้งใบ สต็อกไม่เปลี่ยนเลย และบอกชื่อสินค้า + คงเหลือ", async () => {
    const ok = await makeProduct({ quantity: 10 });
    const short = await makeProduct({ quantity: 2, name: "หมึกพิมพ์", sku: "INK-1" });
    const before = await txCount();

    const err = await stockOut({
      requester: "ก",
      lines: [
        { productId: ok.id, quantity: 5 },
        { productId: short.id, quantity: 3 },
      ],
    }).catch((e) => e);

    expect(err).toBeInstanceOf(StockError);
    expect(err.message).toContain("หมึกพิมพ์ (INK-1) คงเหลือ 2 ชิ้น แต่ขอเบิก 3 ชิ้น");
    expect(await qtyOf(ok.id)).toBe(10);
    expect(await qtyOf(short.id)).toBe(2);
    expect(await txCount()).toBe(before);
  });

  it("รายงานทุกบรรทัดที่สต็อกไม่พอในข้อความเดียว", async () => {
    const a = await makeProduct({ quantity: 1, name: "A" });
    const b = await makeProduct({ quantity: 0, name: "B" });
    const err = await stockOut({
      requester: "ก",
      lines: [
        { productId: a.id, quantity: 2 },
        { productId: b.id, quantity: 1 },
      ],
    }).catch((e) => e);
    expect(err.message).toMatch(/A .*คงเหลือ 1/);
    expect(err.message).toMatch(/B .*คงเหลือ 0/);
  });

  it("concurrent: 2 คำขอเบิก 6 จากยอด 10 → สำเร็จแค่ 1 สต็อกไม่ติดลบ", async () => {
    const a = await makeProduct({ quantity: 10 });
    const results = await Promise.allSettled([
      stockOut({ requester: "คนที่ 1", lines: [{ productId: a.id, quantity: 6 }] }),
      stockOut({ requester: "คนที่ 2", lines: [{ productId: a.id, quantity: 6 }] }),
    ]);

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const rejected = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(rejected.reason).toBeInstanceOf(StockError);
    expect(await qtyOf(a.id)).toBe(4);
    expect(await prisma.stockTransaction.count({ where: { productId: a.id, type: "OUT" } })).toBe(1);
  });

  it("concurrent: 20 คำขอ × 1 ชิ้น จากยอด 10 → สำเร็จพอดี 10 เหลือ 0", async () => {
    const a = await makeProduct({ quantity: 10 });
    const results = await Promise.allSettled(
      Array.from({ length: 20 }, (_, i) =>
        stockOut({ requester: `คนที่ ${i}`, lines: [{ productId: a.id, quantity: 1 }] }),
      ),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(10);
    expect(await qtyOf(a.id)).toBe(0);
  });

  it("concurrent หลายบรรทัดสลับลำดับกัน ไม่เกิด deadlock", async () => {
    const a = await makeProduct({ quantity: 100 });
    const b = await makeProduct({ quantity: 100 });
    await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        stockOut({
          requester: "ก",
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
    expect(await qtyOf(a.id)).toBe(90);
    expect(await qtyOf(b.id)).toBe(90);
  });
});

describe("voidTransaction (F4)", () => {
  it("void รายการ IN → สร้าง OUT พร้อม note VOID #id และลดสต็อก", async () => {
    const a = await makeProduct({ quantity: 0 });
    await stockIn({ lines: [{ productId: a.id, quantity: 5 }] });
    const original = await prisma.stockTransaction.findFirstOrThrow({ where: { productId: a.id } });

    const created = await voidTransaction(original.id);

    expect(created).toMatchObject({ type: "OUT", quantity: 5, note: `VOID #${original.id}` });
    expect(await qtyOf(a.id)).toBe(0);
  });

  it("void รายการ OUT → สร้าง IN และคืนสต็อก", async () => {
    const a = await makeProduct({ quantity: 10 });
    await stockOut({ requester: "ก", lines: [{ productId: a.id, quantity: 4 }] });
    const out = await prisma.stockTransaction.findFirstOrThrow({ where: { productId: a.id, type: "OUT" } });

    const created = await voidTransaction(out.id);

    expect(created.type).toBe("IN");
    expect(await qtyOf(a.id)).toBe(10);
  });

  it("void IN ที่ถูกเบิกไปแล้ว (จะทำให้ติดลบ) → ปฏิเสธ", async () => {
    const a = await makeProduct({ quantity: 0 });
    await stockIn({ lines: [{ productId: a.id, quantity: 5 }] });
    await stockOut({ requester: "ก", lines: [{ productId: a.id, quantity: 3 }] });
    const inTx = await prisma.stockTransaction.findFirstOrThrow({ where: { productId: a.id, type: "IN" } });

    await expect(voidTransaction(inTx.id)).rejects.toThrow(/ยกเลิกไม่ได้.*คงเหลือ 2/);
    expect(await qtyOf(a.id)).toBe(2);
  });

  it("void ซ้ำรายการเดิมไม่ได้", async () => {
    const a = await makeProduct({ quantity: 0 });
    await stockIn({ lines: [{ productId: a.id, quantity: 5 }] });
    const inTx = await prisma.stockTransaction.findFirstOrThrow({ where: { productId: a.id } });

    await voidTransaction(inTx.id);
    await expect(voidTransaction(inTx.id)).rejects.toThrow(/ถูกยกเลิกไปแล้ว/);
    expect(await qtyOf(a.id)).toBe(0);
  });

  it("void รายการที่เป็น VOID เองไม่ได้", async () => {
    const a = await makeProduct({ quantity: 10 });
    await stockOut({ requester: "ก", lines: [{ productId: a.id, quantity: 1 }] });
    const out = await prisma.stockTransaction.findFirstOrThrow({ where: { productId: a.id, type: "OUT" } });
    const voidTx = await voidTransaction(out.id);

    await expect(voidTransaction(voidTx.id)).rejects.toThrow(/เป็นรายการยกเลิกอยู่แล้ว/);
  });

  it("concurrent: void รายการเดียวกันพร้อมกัน 2 คำขอ → สำเร็จแค่ 1", async () => {
    const a = await makeProduct({ quantity: 10 });
    await stockOut({ requester: "ก", lines: [{ productId: a.id, quantity: 4 }] });
    const out = await prisma.stockTransaction.findFirstOrThrow({ where: { productId: a.id, type: "OUT" } });

    const results = await Promise.allSettled([voidTransaction(out.id), voidTransaction(out.id)]);

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await qtyOf(a.id)).toBe(10);
  });

  it("ไม่พบรายการ → StockError", async () => {
    await expect(voidTransaction(999_999)).rejects.toThrow(StockError);
  });
});
