"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { productSchema, toFieldErrors } from "@/lib/validations";
import type { ActionResult } from "@/lib/action-result";

const idSchema = z.coerce.number().int().positive();

const DUPLICATE_SKU = "SKU นี้ถูกใช้แล้ว กรุณาใช้ SKU อื่น";

function isUniqueViolation(e: unknown) {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

function revalidateAll() {
  // sidebar badge อยู่ใน root layout จึง revalidate ทั้ง layout
  revalidatePath("/", "layout");
}

export async function createProduct(input: unknown): Promise<ActionResult> {
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "ข้อมูลไม่ถูกต้อง", fieldErrors: toFieldErrors(parsed.error) };
  }

  let id: number;
  try {
    // quantity เริ่มที่ 0 เสมอ — เพิ่มสต็อกผ่านหน้า "รับเข้า" เท่านั้น
    const product = await prisma.product.create({ data: { ...parsed.data, quantity: 0 } });
    id = product.id;
  } catch (e) {
    if (isUniqueViolation(e)) {
      return { ok: false, error: DUPLICATE_SKU, fieldErrors: { sku: DUPLICATE_SKU } };
    }
    throw e;
  }

  revalidateAll();
  redirect(`/products/${id}?created=1`);
}

export async function updateProduct(rawId: unknown, input: unknown): Promise<ActionResult> {
  const id = idSchema.parse(rawId);
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "ข้อมูลไม่ถูกต้อง", fieldErrors: toFieldErrors(parsed.error) };
  }

  try {
    // ไม่มี quantity ใน productSchema — แก้ยอดคงเหลือตรงๆ ไม่ได้
    await prisma.product.update({ where: { id }, data: parsed.data });
  } catch (e) {
    if (isUniqueViolation(e)) {
      return { ok: false, error: DUPLICATE_SKU, fieldErrors: { sku: DUPLICATE_SKU } };
    }
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
      return { ok: false, error: "ไม่พบสินค้านี้ อาจถูกลบไปแล้ว" };
    }
    throw e;
  }

  revalidateAll();
  redirect(`/products/${id}?updated=1`);
}

export async function deleteProduct(rawId: unknown): Promise<ActionResult> {
  const id = idSchema.parse(rawId);

  const txCount = await prisma.stockTransaction.count({ where: { productId: id } });
  if (txCount > 0) {
    return {
      ok: false,
      error: `ลบไม่ได้ เพราะสินค้านี้มีประวัติรับเข้า/เบิกจ่ายแล้ว ${txCount} รายการ`,
    };
  }

  try {
    await prisma.product.delete({ where: { id } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2003") {
        return { ok: false, error: "ลบไม่ได้ เพราะสินค้านี้มีประวัติรับเข้า/เบิกจ่ายแล้ว" };
      }
      if (e.code === "P2025") {
        return { ok: false, error: "ไม่พบสินค้านี้ อาจถูกลบไปแล้ว" };
      }
    }
    throw e;
  }

  revalidateAll();
  redirect("/products?deleted=1");
}
