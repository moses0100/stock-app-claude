import { describe, expect, it } from "vitest"
import { installFakeStockDb, makeFakeProduct } from "../helpers/fake-stock-db"
import { prismaMock } from "../helpers/prisma-mock"
import { StockError, stockOut } from "@/lib/stock-service"

const requester = "สมชาย"

describe("stockOut — กันเบิกเกินยอดคงเหลือ (F3 AC3)", () => {
  it("เบิกเกินยอด 1 ชิ้น → throw StockError ภาษาไทย บอกคงเหลือ/ที่ขอเบิก และไม่บันทึก transaction", async () => {
    // Arrange
    const db = installFakeStockDb([makeFakeProduct({ id: 1, name: "หมึกพิมพ์", sku: "INK-1", quantity: 5 })])

    // Act
    const error = await stockOut({ requester, lines: [{ productId: 1, quantity: 6 }] }).catch((e) => e)

    // Assert
    expect(error).toBeInstanceOf(StockError)
    expect(error.message).toContain("สต็อกไม่พอ ไม่สามารถเบิกได้ทั้งใบ")
    expect(error.message).toContain("หมึกพิมพ์ (INK-1) คงเหลือ 5 ชิ้น แต่ขอเบิก 6 ชิ้น")
    expect(db.qty(1)).toBe(5)
    expect(prismaMock.stockTransaction.create).not.toHaveBeenCalled()
    expect(db.transactions()).toHaveLength(0)
  })

  it("เบิก = ยอดคงเหลือพอดี (ค่าขอบ n) → สำเร็จ เหลือ 0 และสร้าง transaction OUT 1 รายการ", async () => {
    // Arrange
    const db = installFakeStockDb([makeFakeProduct({ id: 1, quantity: 3 })])

    // Act
    const result = await stockOut({ requester, lines: [{ productId: 1, quantity: 3 }] })

    // Assert
    expect(result).toEqual({ count: 1 })
    expect(db.qty(1)).toBe(0)
    expect(db.transactions()).toEqual([expect.objectContaining({ productId: 1, type: "OUT", quantity: 3 })])
  })

  it("เบิก = ยอดคงเหลือ + 1 (ค่าขอบ n+1) → ปฏิเสธ ยอดไม่เปลี่ยน", async () => {
    // Arrange
    const db = installFakeStockDb([makeFakeProduct({ id: 1, quantity: 3 })])

    // Act
    const error = await stockOut({ requester, lines: [{ productId: 1, quantity: 4 }] }).catch((e) => e)

    // Assert
    expect(error).toBeInstanceOf(StockError)
    expect(db.qty(1)).toBe(3)
    expect(db.transactions()).toHaveLength(0)
  })

  it("สินค้าที่หมดแล้ว (คงเหลือ 0) เบิก 1 → ปฏิเสธ", async () => {
    // Arrange
    const db = installFakeStockDb([makeFakeProduct({ id: 1, quantity: 0 })])

    // Act
    const error = await stockOut({ requester, lines: [{ productId: 1, quantity: 1 }] }).catch((e) => e)

    // Assert
    expect(error).toBeInstanceOf(StockError)
    expect(error.message).toContain("คงเหลือ 0 ชิ้น แต่ขอเบิก 1 ชิ้น")
    expect(db.qty(1)).toBe(0)
    expect(db.transactions()).toHaveLength(0)
  })

  it("ไม่พบสินค้า (count 0 และ findUnique ได้ null) → StockError ระบุ id และไม่บันทึก transaction", async () => {
    // Arrange
    const db = installFakeStockDb([])

    // Act
    const error = await stockOut({ requester, lines: [{ productId: 99, quantity: 1 }] }).catch((e) => e)

    // Assert
    expect(error).toBeInstanceOf(StockError)
    expect(error.message).toContain("ไม่พบสินค้า (id 99)")
    expect(db.transactions()).toHaveLength(0)
  })
})

describe("stockOut — ใบหลายบรรทัด rollback ทั้งใบ (F3 AC3)", () => {
  const products = () => [
    makeFakeProduct({ id: 1, name: "ปากกา", sku: "PEN-1", quantity: 10 }),
    makeFakeProduct({ id: 2, name: "แฟ้ม", sku: "FILE-1", quantity: 2 }),
    makeFakeProduct({ id: 3, name: "กระดาษ", sku: "PAP-1", quantity: 10 }),
  ]

  it.each([
    ["บรรทัดแรก (id ต่ำสุด) ไม่พอ", 1, [1, 2, 3]],
    ["บรรทัดกลางไม่พอ", 2, [1, 2, 3]],
    ["บรรทัดสุดท้ายไม่พอ (บรรทัดก่อนหน้าถูกตัดไปแล้วต้องถูกคืน)", 3, [1, 2, 3]],
    ["บรรทัดสุดท้ายไม่พอ แต่ส่งมาเรียงสลับกัน", 3, [3, 2, 1]],
  ])("%s → ทุกบรรทัดคงยอดเดิมและไม่มี transaction", async (_title, shortId, order) => {
    // Arrange
    const initial = products().map((p) => (p.id === shortId ? { ...p, quantity: 1 } : p))
    const db = installFakeStockDb(initial)
    const before = initial.map((p) => p.quantity)

    // Act
    const error = await stockOut({
      requester,
      lines: order.map((productId) => ({ productId, quantity: 2 })),
    }).catch((e) => e)

    // Assert
    expect(error).toBeInstanceOf(StockError)
    expect([db.qty(1), db.qty(2), db.qty(3)]).toEqual(before)
    expect(db.transactions()).toHaveLength(0)
  })

  it("หลายบรรทัดไม่พอ → รายงานครบทุกบรรทัดในข้อความเดียว และยังไม่บันทึกอะไร", async () => {
    // Arrange
    const db = installFakeStockDb(products())

    // Act
    const error = await stockOut({
      requester,
      lines: [
        { productId: 1, quantity: 5 },
        { productId: 2, quantity: 3 },
        { productId: 3, quantity: 11 },
      ],
    }).catch((e) => e)

    // Assert
    expect(error).toBeInstanceOf(StockError)
    expect(error.message).toContain("แฟ้ม (FILE-1) คงเหลือ 2 ชิ้น แต่ขอเบิก 3 ชิ้น")
    expect(error.message).toContain("กระดาษ (PAP-1) คงเหลือ 10 ชิ้น แต่ขอเบิก 11 ชิ้น")
    expect(error.message).not.toContain("ปากกา")
    expect([db.qty(1), db.qty(2), db.qty(3)]).toEqual([10, 2, 10])
    expect(db.transactions()).toHaveLength(0)
  })

  it("ทุกบรรทัดพอ → ตัดครบทุกบรรทัด สร้าง OUT ทุกบรรทัด ภายใน $transaction เดียว", async () => {
    // Arrange
    const db = installFakeStockDb(products())

    // Act
    const result = await stockOut({
      requester,
      lines: [
        { productId: 1, quantity: 10 },
        { productId: 2, quantity: 2 },
        { productId: 3, quantity: 1 },
      ],
    })

    // Assert
    expect(result).toEqual({ count: 3 })
    expect([db.qty(1), db.qty(2), db.qty(3)]).toEqual([0, 0, 9])
    expect(db.transactions().map((t) => [t.productId, t.type, t.quantity])).toEqual([
      [1, "OUT", 10],
      [2, "OUT", 2],
      [3, "OUT", 1],
    ])
    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1)
  })

  it("เรียงบรรทัดตาม productId ก่อนตัดสต็อกเสมอ (กัน deadlock)", async () => {
    // Arrange
    installFakeStockDb(products())

    // Act
    await stockOut({
      requester,
      lines: [
        { productId: 3, quantity: 1 },
        { productId: 1, quantity: 1 },
        { productId: 2, quantity: 1 },
      ],
    })

    // Assert
    const order = prismaMock.product.updateMany.mock.calls.map(([args]) => args.where.id)
    expect(order).toEqual([1, 2, 3])
  })
})

describe("stockOut — กัน race condition ด้วย conditional update (ห้าม read-then-write)", () => {
  it("เรียก product.updateMany ด้วย where { id, quantity: { gte: n } } และ decrement n", async () => {
    // Arrange
    prismaMock.product.updateMany.mockResolvedValue({ count: 1 })

    // Act
    await stockOut({ requester, lines: [{ productId: 7, quantity: 4 }] })

    // Assert
    expect(prismaMock.product.updateMany).toHaveBeenCalledTimes(1)
    expect(prismaMock.product.updateMany).toHaveBeenCalledWith({
      where: { id: 7, quantity: { gte: 4 } },
      data: { quantity: { decrement: 4 } },
    })
  })

  it("ทางสำเร็จไม่อ่านยอดก่อนเขียน (ไม่เรียก product.findUnique) และเรียก updateMany ก่อนสร้าง transaction", async () => {
    // Arrange
    prismaMock.product.updateMany.mockResolvedValue({ count: 1 })

    // Act
    await stockOut({ requester, lines: [{ productId: 7, quantity: 4 }] })

    // Assert
    expect(prismaMock.product.findUnique).not.toHaveBeenCalled()
    expect(prismaMock.product.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
      prismaMock.stockTransaction.create.mock.invocationCallOrder[0],
    )
    expect(prismaMock.stockTransaction.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ productId: 7, type: "OUT", quantity: 4 }),
    })
  })

  it("updateMany ได้ count 0 → throw StockError และ ไม่ มี stockTransaction.create หลังบรรทัดที่ล้ม", async () => {
    // Arrange
    prismaMock.product.updateMany.mockResolvedValue({ count: 0 })
    prismaMock.product.findUnique.mockResolvedValue({ sku: "A-1", name: "สินค้า A", unit: "ชิ้น", quantity: 1 })

    // Act
    const error = await stockOut({ requester, lines: [{ productId: 1, quantity: 2 }] }).catch((e) => e)

    // Assert
    expect(error).toBeInstanceOf(StockError)
    expect(error.message).toContain("สินค้า A (A-1) คงเหลือ 1 ชิ้น แต่ขอเบิก 2 ชิ้น")
    expect(prismaMock.stockTransaction.create).not.toHaveBeenCalled()
  })

  it("ใบ 2 บรรทัด บรรทัดที่ 2 count 0 → ไม่สร้าง transaction ให้บรรทัดที่ล้ม และ throw ออกจาก $transaction (ทำให้ rollback)", async () => {
    // Arrange
    prismaMock.product.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 })
    prismaMock.product.findUnique.mockResolvedValue({ sku: "B-1", name: "สินค้า B", unit: "ชิ้น", quantity: 0 })

    // Act
    const result = stockOut({
      requester,
      lines: [
        { productId: 1, quantity: 1 },
        { productId: 2, quantity: 1 },
      ],
    })

    // Assert
    await expect(result).rejects.toBeInstanceOf(StockError)
    expect(prismaMock.stockTransaction.create).toHaveBeenCalledTimes(1)
    expect(prismaMock.stockTransaction.create).not.toHaveBeenCalledWith({
      data: expect.objectContaining({ productId: 2 }),
    })
    expect(prismaMock.$transaction).toHaveBeenCalledTimes(1)
  })
})
