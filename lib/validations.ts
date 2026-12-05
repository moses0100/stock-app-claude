import { z } from "zod";

// Schema ชุดเดียวกันใช้ทั้งฝั่ง client (เตือนในฟอร์ม) และ server (Server Actions)

const requiredText = (label: string, max = 100) =>
  z
    .string({ error: `กรุณากรอก${label}` })
    .trim()
    .min(1, { error: `กรุณากรอก${label}` })
    .max(max, { error: `${label}ยาวเกิน ${max} ตัวอักษร` });

const optionalText = (max = 200) =>
  z
    .string()
    .trim()
    .max(max, { error: `ยาวเกิน ${max} ตัวอักษร` })
    .transform((v) => (v ? v : undefined))
    .optional();

// ---------- Product ----------

export const productSchema = z.object({
  sku: requiredText("SKU", 50).regex(/^[A-Za-z0-9._-]+$/, {
    error: "SKU ใช้ได้เฉพาะ A-Z, 0-9, จุด, ขีด และขีดล่าง",
  }),
  name: requiredText("ชื่อสินค้า", 200),
  category: requiredText("หมวดหมู่", 100),
  unit: requiredText("หน่วยนับ", 30),
  reorderPoint: z.coerce
    .number({ error: "จุดสั่งซื้อต้องเป็นตัวเลข" })
    .int({ error: "จุดสั่งซื้อต้องเป็นจำนวนเต็ม" })
    .min(0, { error: "จุดสั่งซื้อต้องไม่ติดลบ" })
    .max(1_000_000, { error: "จุดสั่งซื้อมากเกินไป" }),
  price: z.coerce
    .number({ error: "ราคาต้องเป็นตัวเลข" })
    .min(0, { error: "ราคาต้องไม่ติดลบ" })
    .max(9_999_999_999, { error: "ราคามากเกินไป" })
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, {
      error: "ราคามีทศนิยมได้ไม่เกิน 2 ตำแหน่ง",
    }),
});

export type ProductInput = z.input<typeof productSchema>;
export type ProductData = z.output<typeof productSchema>;

// ---------- Stock lines ----------

const stockLineSchema = z.object({
  productId: z.coerce.number({ error: "กรุณาเลือกสินค้า" }).int().positive({ error: "กรุณาเลือกสินค้า" }),
  quantity: z.coerce
    .number({ error: "จำนวนต้องเป็นตัวเลข" })
    .int({ error: "จำนวนต้องเป็นจำนวนเต็ม" })
    .positive({ error: "จำนวนต้องมากกว่า 0" })
    .max(1_000_000, { error: "จำนวนมากเกินไป" }),
});

const stockLinesSchema = z
  .array(stockLineSchema)
  .min(1, { error: "ต้องมีอย่างน้อย 1 รายการ" })
  .max(100, { error: "รายการเยอะเกินไป (สูงสุด 100 บรรทัด)" })
  .superRefine((lines, ctx) => {
    const seen = new Set<number>();
    lines.forEach((line, i) => {
      if (seen.has(line.productId)) {
        ctx.addIssue({
          code: "custom",
          path: [i, "productId"],
          message: "เลือกสินค้าซ้ำในใบเดียวกันไม่ได้",
        });
      }
      seen.add(line.productId);
    });
  });

export const stockInSchema = z.object({
  supplier: optionalText(100),
  note: optionalText(200),
  lines: stockLinesSchema,
});

export const stockOutSchema = z.object({
  requester: requiredText("ชื่อผู้เบิก", 100),
  department: optionalText(100),
  purpose: optionalText(200),
  lines: stockLinesSchema,
});

export type StockInInput = z.input<typeof stockInSchema>;
export type StockInData = z.output<typeof stockInSchema>;
export type StockOutInput = z.input<typeof stockOutSchema>;
export type StockOutData = z.output<typeof stockOutSchema>;

// ---------- helpers ----------

/** แปลง ZodError เป็น { "lines.0.quantity": "ข้อความ" } ให้ฟอร์มใช้ง่าย */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    out[key] ??= issue.message;
  }
  return out;
}
