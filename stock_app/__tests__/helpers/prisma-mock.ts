import { beforeEach, vi } from "vitest"

/**
 * Prisma mock แบบเขียนมือด้วย vi.fn
 * (ตั้งใจใช้ vitest-mock-extended + mockDeep แต่ติดตั้ง dependency ไม่ได้ในรอบนี้ — ดูรายงาน
 *  รูปทรง `prismaMock.product.updateMany` เหมือนกัน เปลี่ยนเป็น mockDeep ภายหลังได้โดยไม่ต้องแก้ test)
 * มีเฉพาะเมธอดที่ lib/stock-service.ts ใช้ใน stockOut / stockIn
 */
export const prismaMock = {
  $transaction: vi.fn(),
  product: {
    updateMany: vi.fn(),
    findUnique: vi.fn(),
  },
  stockTransaction: {
    create: vi.fn(),
  },
}

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

beforeEach(() => {
  prismaMock.$transaction.mockReset()
  prismaMock.product.updateMany.mockReset()
  prismaMock.product.findUnique.mockReset()
  prismaMock.stockTransaction.create.mockReset()
  // interactive transaction: ส่ง mock ตัวเดิมเป็น tx
  prismaMock.$transaction.mockImplementation(async (arg: unknown) =>
    typeof arg === "function" ? arg(prismaMock) : Promise.all(arg as Promise<unknown>[]),
  )
})
