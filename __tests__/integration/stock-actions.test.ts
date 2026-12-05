import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { installFakeStockDb, makeFakeProduct } from "../helpers/fake-stock-db"
import { prismaMock } from "../helpers/prisma-mock"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), updateTag: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url })
  }),
}))

import { revalidatePath } from "next/cache"
import { stockOutAction } from "@/app/actions/stock"

beforeEach(() => {
  vi.mocked(revalidatePath).mockClear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("stockOutAction — validation ก่อนถึง service (F3 AC2)", () => {
  it.each([
    ["จำนวน 0", 0, "จำนวนต้องมากกว่า 0"],
    ["จำนวนติดลบ", -3, "จำนวนต้องมากกว่า 0"],
    ["จำนวนทศนิยม", 1.5, "จำนวนต้องเป็นจำนวนเต็ม"],
    ["จำนวนว่าง", "", "จำนวนต้องมากกว่า 0"],
  ])("%s → ok:false พร้อม fieldErrors ภาษาไทย ไม่แตะ DB และไม่ revalidate", async (_title, quantity, message) => {
    // Arrange
    installFakeStockDb([makeFakeProduct({ id: 1, quantity: 10 })])

    // Act
    const result = await stockOutAction({ requester: "ก", lines: [{ productId: 1, quantity }] })

    // Assert
    expect(result).toEqual({
      ok: false,
      error: "ข้อมูลไม่ถูกต้อง",
      fieldErrors: { "lines.0.quantity": message },
    })
    expect(prismaMock.$transaction).not.toHaveBeenCalled()
    expect(prismaMock.product.updateMany).not.toHaveBeenCalled()
    expect(prismaMock.stockTransaction.create).not.toHaveBeenCalled()
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it("สินค้าเดียวกัน 2 บรรทัดในใบเดียว → ปฏิเสธทั้งใบ ไม่ตัดสต็อกแม้แต่บรรทัดแรก", async () => {
    // Arrange
    const db = installFakeStockDb([makeFakeProduct({ id: 1, quantity: 10 })])

    // Act
    const result = await stockOutAction({
      requester: "ก",
      lines: [
        { productId: 1, quantity: 2 },
        { productId: 1, quantity: 3 },
      ],
    })

    // Assert
    expect(result).toEqual({
      ok: false,
      error: "ข้อมูลไม่ถูกต้อง",
      fieldErrors: { "lines.1.productId": "เลือกสินค้าซ้ำในใบเดียวกันไม่ได้" },
    })
    expect(db.qty(1)).toBe(10)
    expect(prismaMock.$transaction).not.toHaveBeenCalled()
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it("ไม่กรอกชื่อผู้เบิกและไม่มีบรรทัด → fieldErrors ภาษาไทยทั้งสองฟิลด์", async () => {
    // Arrange
    installFakeStockDb([])

    // Act
    const result = await stockOutAction({ requester: "", lines: [] })

    // Assert
    expect(result).toEqual({
      ok: false,
      error: "ข้อมูลไม่ถูกต้อง",
      fieldErrors: { requester: "กรุณากรอกชื่อผู้เบิก", lines: "ต้องมีอย่างน้อย 1 รายการ" },
    })
    expect(prismaMock.$transaction).not.toHaveBeenCalled()
  })

  it.each([
    ["ไม่ใช่ object", "abc"],
    ["null", null],
    ["undefined", undefined],
  ])("input %s → ok:false ไม่ throw และไม่เรียก service", async (_title, input) => {
    // Arrange
    installFakeStockDb([])

    // Act
    const result = await stockOutAction(input)

    // Assert
    expect(result).toMatchObject({ ok: false, error: "ข้อมูลไม่ถูกต้อง" })
    expect(prismaMock.$transaction).not.toHaveBeenCalled()
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})

describe("stockOutAction — ผลลัพธ์และ revalidate (F3 AC4, F5 AC4)", () => {
  it("เบิกสำเร็จ → ok:true, ข้อความไทยตามจำนวนรายการ, revalidatePath('/', 'layout') 1 ครั้ง", async () => {
    // Arrange
    const db = installFakeStockDb([makeFakeProduct({ id: 1, quantity: 5 }), makeFakeProduct({ id: 2, quantity: 5 })])

    // Act
    const result = await stockOutAction({
      requester: "สมชาย",
      lines: [
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: "5" },
      ],
    })

    // Assert
    expect(result).toEqual({ ok: true, data: { count: 2 }, message: "เบิกสินค้าสำเร็จ 2 รายการ" })
    expect(revalidatePath).toHaveBeenCalledTimes(1)
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
    expect([db.qty(1), db.qty(2)]).toEqual([3, 0])
  })

  it("เบิกพอดีจนเหลือ 0 → ok:true และ revalidate", async () => {
    // Arrange
    const db = installFakeStockDb([makeFakeProduct({ id: 1, quantity: 4 })])

    // Act
    const result = await stockOutAction({ requester: "ก", lines: [{ productId: 1, quantity: 4 }] })

    // Assert
    expect(result).toMatchObject({ ok: true })
    expect(db.qty(1)).toBe(0)
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
  })

  it("สต็อกไม่พอ → ok:false พร้อม error ไทย (ไม่ throw), ไม่ revalidate, rollback ทั้งใบ", async () => {
    // Arrange
    const db = installFakeStockDb([
      makeFakeProduct({ id: 1, quantity: 10 }),
      makeFakeProduct({ id: 2, quantity: 1, name: "แฟ้ม", sku: "FILE-1" }),
    ])

    // Act
    const result = await stockOutAction({
      requester: "ก",
      lines: [
        { productId: 1, quantity: 3 },
        { productId: 2, quantity: 2 },
      ],
    })

    // Assert
    expect(result).toEqual({
      ok: false,
      error: expect.stringContaining("แฟ้ม (FILE-1) คงเหลือ 1 ชิ้น แต่ขอเบิก 2 ชิ้น"),
    })
    expect([db.qty(1), db.qty(2)]).toEqual([10, 1])
    expect(db.transactions()).toHaveLength(0)
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it("ข้อผิดพลาดที่ไม่ใช่ StockError → ข้อความกลางภาษาไทย ไม่เปิดเผยรายละเอียดภายใน และไม่ revalidate", async () => {
    // Arrange
    vi.spyOn(console, "error").mockImplementation(() => {})
    prismaMock.$transaction.mockRejectedValue(new Error("connection refused 10.0.0.5:5432"))

    // Act
    const result = await stockOutAction({ requester: "ก", lines: [{ productId: 1, quantity: 1 }] })

    // Assert
    expect(result).toEqual({ ok: false, error: "เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง" })
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})
