import { describe, expect, it } from "vitest";
import { productSchema, stockInSchema, stockOutSchema, toFieldErrors } from "@/lib/validations";
import { getStockStatus } from "@/lib/stock-status";

const validProduct = {
  sku: "SKU-1008",
  name: "ปากกา",
  category: "เครื่องเขียน",
  unit: "ด้าม",
  reorderPoint: "5",
  price: "12.50",
};

describe("productSchema (F1 AC5)", () => {
  it("ผ่านเมื่อข้อมูลครบ และแปลงตัวเลขจาก string", () => {
    expect(productSchema.parse(validProduct)).toMatchObject({ reorderPoint: 5, price: 12.5 });
  });

  it.each(["name", "category", "unit"] as const)("%s ห้ามว่าง (รวมถึงช่องว่างล้วน)", (field) => {
    const r = productSchema.safeParse({ ...validProduct, [field]: "   " });
    expect(r.success).toBe(false);
    expect(toFieldErrors(r.error!)[field]).toMatch(/กรุณากรอก/);
  });

  it("reorderPoint และ price ห้ามติดลบ", () => {
    const r = productSchema.safeParse({ ...validProduct, reorderPoint: "-1", price: "-0.01" });
    const errors = toFieldErrors(r.error!);
    expect(errors.reorderPoint).toBe("จุดสั่งซื้อต้องไม่ติดลบ");
    expect(errors.price).toBe("ราคาต้องไม่ติดลบ");
  });

  it("ราคามีทศนิยมได้ไม่เกิน 2 ตำแหน่ง", () => {
    expect(productSchema.safeParse({ ...validProduct, price: "1.005" }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, price: "1.1" }).success).toBe(true);
  });

  it("ไม่มีฟิลด์ quantity ในผลลัพธ์ (แก้ยอดตรงๆ ไม่ได้ — F1 AC6)", () => {
    const data = productSchema.parse({ ...validProduct, quantity: 999 });
    expect("quantity" in data).toBe(false);
  });
});

describe("stockIn/stockOut schema (F2 AC2, F3 AC1)", () => {
  it("จำนวนต้องเป็นจำนวนเต็ม > 0", () => {
    for (const q of ["0", "-1", "1.5", "abc"]) {
      const r = stockInSchema.safeParse({ lines: [{ productId: "1", quantity: q }] });
      expect(r.success, `quantity=${q}`).toBe(false);
    }
  });

  it("ห้ามเลือกสินค้าซ้ำในใบเดียวกัน", () => {
    const r = stockInSchema.safeParse({
      lines: [
        { productId: 1, quantity: 1 },
        { productId: 1, quantity: 2 },
      ],
    });
    expect(toFieldErrors(r.error!)["lines.1.productId"]).toBe("เลือกสินค้าซ้ำในใบเดียวกันไม่ได้");
  });

  it("ต้องมีอย่างน้อย 1 บรรทัด", () => {
    expect(stockInSchema.safeParse({ lines: [] }).success).toBe(false);
  });

  it("ใบเบิกต้องกรอกผู้เบิก", () => {
    const r = stockOutSchema.safeParse({ requester: " ", lines: [{ productId: 1, quantity: 1 }] });
    expect(toFieldErrors(r.error!).requester).toBe("กรุณากรอกชื่อผู้เบิก");
  });
});

describe("getStockStatus", () => {
  it.each([
    [0, 5, "out"],
    [1, 5, "low"],
    [5, 5, "low"],
    [6, 5, "normal"],
    [0, 0, "out"],
    [1, 0, "normal"],
  ] as const)("qty=%i reorderPoint=%i → %s", (q, rp, expected) => {
    expect(getStockStatus(q, rp)).toBe(expected);
  });
});
