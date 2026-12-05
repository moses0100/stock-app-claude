import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// Server Actions เรียก revalidatePath/redirect ของ Next — mock ไว้เพื่อเทสต์นอก request
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url });
  }),
}));

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createProduct, deleteProduct, updateProduct } from "@/app/actions/products";
import { stockInAction, stockOutAction, voidTransactionAction } from "@/app/actions/stock";
import { getNextSku, listProducts } from "@/lib/queries";
import { makeProduct, qtyOf, resetDb } from "./helpers";

beforeEach(async () => {
  await resetDb();
  vi.clearAllMocks();
});
afterAll(() => prisma.$disconnect());

const input = { sku: "SKU-2000", name: "สินค้าใหม่", category: "ทั่วไป", unit: "ชิ้น", reorderPoint: "1", price: "5" };

describe("product actions (F1)", () => {
  it("สร้างสินค้า → quantity เริ่ม 0 และ redirect ไปหน้ารายละเอียด", async () => {
    await expect(createProduct(input)).rejects.toMatchObject({
      url: expect.stringMatching(/^\/products\/\d+\?created=1$/),
    });
    const p = await prisma.product.findUniqueOrThrow({ where: { sku: "SKU-2000" } });
    expect(p.quantity).toBe(0);
    expect(revalidatePath).toHaveBeenCalled();
  });

  it("SKU ซ้ำ → error ภาษาไทยที่ฟิลด์ sku (AC4)", async () => {
    await makeProduct({ sku: "SKU-2000" });
    const result = await createProduct(input);
    expect(result).toMatchObject({ ok: false, fieldErrors: { sku: "SKU นี้ถูกใช้แล้ว กรุณาใช้ SKU อื่น" } });
  });

  it("แก้ไขสินค้าไม่เปลี่ยน quantity แม้ส่ง quantity มา (AC6)", async () => {
    const p = await makeProduct({ quantity: 7 });
    await expect(updateProduct(p.id, { ...input, quantity: 999 })).rejects.toMatchObject({
      url: `/products/${p.id}?updated=1`,
    });
    expect(await qtyOf(p.id)).toBe(7);
  });

  it("ลบสินค้าที่ยังไม่มี transaction ได้ / มีแล้วถูกปฏิเสธพร้อมเหตุผล (AC7)", async () => {
    const fresh = await makeProduct({ quantity: 0 });
    await expect(deleteProduct(fresh.id)).rejects.toMatchObject({ url: "/products?deleted=1" });

    const used = await makeProduct({ quantity: 3 });
    const result = await deleteProduct(used.id);
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("มีประวัติรับเข้า/เบิกจ่ายแล้ว 1 รายการ") });
    expect(await prisma.product.count({ where: { id: used.id } })).toBe(1);
  });

  it("SKU ถัดไป = เลขมากสุด + 1 (AC3)", async () => {
    expect(await getNextSku()).toBe("SKU-1001");
    await makeProduct({ sku: "SKU-1007" });
    await makeProduct({ sku: "SKU-1003" });
    await makeProduct({ sku: "OTHER-9999" });
    expect(await getNextSku()).toBe("SKU-1008");
  });

  it("ค้นหาด้วย SKU/ชื่อ และกรองสถานะ (AC2)", async () => {
    await makeProduct({ sku: "AAA-1", name: "กระดาษ", quantity: 0 });
    await makeProduct({ sku: "BBB-1", name: "ปากกา", quantity: 1, reorderPoint: 5 });
    await makeProduct({ sku: "CCC-1", name: "กระดาษโน้ต", quantity: 50, reorderPoint: 5 });

    expect((await listProducts({ q: "กระดาษ" })).map((p) => p.sku)).toEqual(["AAA-1", "CCC-1"]);
    expect((await listProducts({ q: "bbb" })).map((p) => p.sku)).toEqual(["BBB-1"]);
    expect((await listProducts({ status: "out" })).map((p) => p.sku)).toEqual(["AAA-1"]);
    expect((await listProducts({ status: "low" })).map((p) => p.sku)).toEqual(["BBB-1"]);
    expect((await listProducts({ status: "normal" })).map((p) => p.sku)).toEqual(["CCC-1"]);
  });
});

describe("stock actions (F2–F4)", () => {
  it("validate ฝั่ง server แม้ client ถูกข้าม", async () => {
    const result = await stockOutAction({ requester: "", lines: [{ productId: 1, quantity: -5 }] });
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: { requester: expect.any(String), "lines.0.quantity": expect.any(String) },
    });
  });

  it("รับเข้า/เบิกจ่ายสำเร็จ → revalidatePath (F5 AC4)", async () => {
    const p = await makeProduct({ quantity: 0 });
    expect(await stockInAction({ lines: [{ productId: p.id, quantity: 5 }] })).toMatchObject({ ok: true });
    expect(await stockOutAction({ requester: "ก", lines: [{ productId: p.id, quantity: 2 }] })).toMatchObject({
      ok: true,
    });
    expect(revalidatePath).toHaveBeenCalledTimes(2);
    expect(await qtyOf(p.id)).toBe(3);
  });

  it("เบิกเกินคืน error ที่อ่านได้ ไม่ throw", async () => {
    const p = await makeProduct({ quantity: 1, name: "แฟ้ม" });
    const result = await stockOutAction({ requester: "ก", lines: [{ productId: p.id, quantity: 2 }] });
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("แฟ้ม") });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("void ผ่าน action", async () => {
    const p = await makeProduct({ quantity: 4 });
    const tx = await prisma.stockTransaction.findFirstOrThrow({ where: { productId: p.id } });
    expect(await voidTransactionAction(tx.id)).toMatchObject({ ok: true });
    expect(await voidTransactionAction(tx.id)).toMatchObject({ ok: false });
    expect(await voidTransactionAction("abc")).toMatchObject({ ok: false, error: "รหัสรายการไม่ถูกต้อง" });
  });
});
