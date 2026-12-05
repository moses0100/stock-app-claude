"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { StockError, stockIn, stockOut, voidTransaction } from "@/lib/stock-service";
import { stockInSchema, stockOutSchema, toFieldErrors } from "@/lib/validations";
import type { ActionResult } from "@/lib/action-result";

function revalidateAll() {
  revalidatePath("/", "layout");
}

function fail(e: unknown): ActionResult<never> {
  if (e instanceof StockError) return { ok: false, error: e.message };
  console.error(e);
  return { ok: false, error: "เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง" };
}

export async function stockInAction(input: unknown): Promise<ActionResult<{ count: number }>> {
  const parsed = stockInSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "ข้อมูลไม่ถูกต้อง", fieldErrors: toFieldErrors(parsed.error) };
  }
  try {
    const result = await stockIn(parsed.data);
    revalidateAll();
    return { ok: true, data: result, message: `รับสินค้าเข้าสำเร็จ ${result.count} รายการ` };
  } catch (e) {
    return fail(e);
  }
}

export async function stockOutAction(input: unknown): Promise<ActionResult<{ count: number }>> {
  const parsed = stockOutSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "ข้อมูลไม่ถูกต้อง", fieldErrors: toFieldErrors(parsed.error) };
  }
  try {
    const result = await stockOut(parsed.data);
    revalidateAll();
    return { ok: true, data: result, message: `เบิกสินค้าสำเร็จ ${result.count} รายการ` };
  } catch (e) {
    return fail(e);
  }
}

export async function voidTransactionAction(rawId: unknown): Promise<ActionResult> {
  const id = z.coerce.number().int().positive().safeParse(rawId);
  if (!id.success) return { ok: false, error: "รหัสรายการไม่ถูกต้อง" };
  try {
    const created = await voidTransaction(id.data);
    revalidateAll();
    return { ok: true, data: undefined, message: `ยกเลิกรายการ #${id.data} แล้ว (สร้างรายการ #${created.id})` };
  } catch (e) {
    return fail(e);
  }
}
