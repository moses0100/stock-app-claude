import { prismaMock } from "./prisma-mock"

type FakeProduct = { id: number; sku: string; name: string; unit: string; quantity: number }
type FakeTransaction = { productId: number; type: "IN" | "OUT"; quantity: number; note: string | null }

type UpdateManyArgs = {
  where: { id: number; quantity?: { gte: number } }
  data: { quantity: { increment?: number; decrement?: number } }
}

export function makeFakeProduct(overrides: Partial<FakeProduct> & { id: number }): FakeProduct {
  return {
    sku: `SKU-${overrides.id}`,
    name: `สินค้า ${overrides.id}`,
    unit: "ชิ้น",
    quantity: 0,
    ...overrides,
  }
}

/**
 * ฐานข้อมูลจำลองในหน่วยความจำ ต่อเข้ากับ prismaMock
 * - updateMany ทำตาม where.quantity.gte จริง (ไม่ผ่านเงื่อนไข → count 0)
 * - $transaction ถ่ายสำเนาก่อนรัน แล้วคืนค่าเดิมทั้งหมดถ้า callback throw (เลียนแบบ rollback)
 * ใช้พิสูจน์ "ผลลัพธ์ทั้งใบ" ระดับ unit ส่วน rollback/race จริงพิสูจน์ใน tests/ (PostgreSQL จริง)
 */
export function installFakeStockDb(initial: FakeProduct[]) {
  let products = new Map(initial.map((p) => [p.id, { ...p }]))
  let transactions: FakeTransaction[] = []

  prismaMock.product.updateMany.mockImplementation(async ({ where, data }: UpdateManyArgs) => {
    const p = products.get(where.id)
    if (!p) return { count: 0 }
    if (where.quantity && p.quantity < where.quantity.gte) return { count: 0 }
    p.quantity += (data.quantity.increment ?? 0) - (data.quantity.decrement ?? 0)
    return { count: 1 }
  })

  prismaMock.product.findUnique.mockImplementation(async ({ where }: { where: { id: number } }) => {
    const p = products.get(where.id)
    return p ? { ...p } : null
  })

  prismaMock.stockTransaction.create.mockImplementation(async ({ data }: { data: FakeTransaction }) => {
    transactions.push({ ...data })
    return { id: transactions.length, ...data }
  })

  prismaMock.$transaction.mockImplementation(async (arg: unknown) => {
    const snapshot = {
      products: new Map([...products].map(([id, p]) => [id, { ...p }])),
      transactions: transactions.map((t) => ({ ...t })),
    }
    try {
      return await (arg as (tx: typeof prismaMock) => Promise<unknown>)(prismaMock)
    } catch (error) {
      products = snapshot.products
      transactions = snapshot.transactions
      throw error
    }
  })

  return {
    qty: (id: number) => products.get(id)?.quantity,
    transactions: () => transactions,
  }
}
