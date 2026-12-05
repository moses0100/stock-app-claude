import { describe, expect, it } from "vitest"
import { stockOutSchema, toFieldErrors } from "@/lib/validations"

const validLine = { productId: 1, quantity: 1 }
const parse = (input: unknown) => stockOutSchema.safeParse(input)

function fieldErrorsOf(input: unknown) {
  const result = parse(input)
  if (result.success) return null
  return toFieldErrors(result.error)
}

describe("stockOutSchema — จำนวนต่อบรรทัด (F3 AC2)", () => {
  it.each([
    ["0", 0],
    ["สตริง '0'", "0"],
    ["ว่าง ''", ""],
    ["null", null],
  ])("จำนวน %s → 'จำนวนต้องมากกว่า 0'", (_title, quantity) => {
    // Arrange
    const input = { requester: "ก", lines: [{ productId: 1, quantity }] }

    // Act
    const errors = fieldErrorsOf(input)

    // Assert
    expect(errors).toEqual({ "lines.0.quantity": "จำนวนต้องมากกว่า 0" })
  })

  it.each([
    ["-1", -1],
    ["-5", -5],
    ["สตริง '-3'", "-3"],
  ])("จำนวนติดลบ %s → 'จำนวนต้องมากกว่า 0'", (_title, quantity) => {
    // Arrange
    const input = { requester: "ก", lines: [{ productId: 1, quantity }] }

    // Act
    const errors = fieldErrorsOf(input)

    // Assert
    expect(errors).toEqual({ "lines.0.quantity": "จำนวนต้องมากกว่า 0" })
  })

  it.each([
    ["1.5", 1.5],
    ["0.5", 0.5],
    ["สตริง '2.25'", "2.25"],
  ])("จำนวนทศนิยม %s → 'จำนวนต้องเป็นจำนวนเต็ม'", (_title, quantity) => {
    // Arrange
    const input = { requester: "ก", lines: [{ productId: 1, quantity }] }

    // Act
    const errors = fieldErrorsOf(input)

    // Assert
    expect(errors?.["lines.0.quantity"]).toBe("จำนวนต้องเป็นจำนวนเต็ม")
  })

  it("จำนวนไม่ใช่ตัวเลข 'abc' → 'จำนวนต้องเป็นตัวเลข'", () => {
    // Arrange
    const input = { requester: "ก", lines: [{ productId: 1, quantity: "abc" }] }

    // Act
    const errors = fieldErrorsOf(input)

    // Assert
    expect(errors).toEqual({ "lines.0.quantity": "จำนวนต้องเป็นตัวเลข" })
  })

  it("จำนวน 1 (ค่าขอบล่างที่ถูกต้อง) และ 1,000,000 (ค่าขอบบน) → ผ่าน", () => {
    // Arrange
    const input = {
      requester: "ก",
      lines: [
        { productId: 1, quantity: 1 },
        { productId: 2, quantity: 1_000_000 },
      ],
    }

    // Act
    const result = parse(input)

    // Assert
    expect(result.success).toBe(true)
  })

  it("จำนวน 1,000,001 (เกินขอบบน) → 'จำนวนมากเกินไป'", () => {
    // Arrange
    const input = { requester: "ก", lines: [{ productId: 1, quantity: 1_000_001 }] }

    // Act
    const errors = fieldErrorsOf(input)

    // Assert
    expect(errors).toEqual({ "lines.0.quantity": "จำนวนมากเกินไป" })
  })

  it("จำนวนเป็นสตริงตัวเลข '3' → แปลงเป็น number 3 ให้ service", () => {
    // Arrange
    const input = { requester: "ก", lines: [{ productId: "2", quantity: "3" }] }

    // Act
    const result = parse(input)

    // Assert
    expect(result.success && result.data.lines).toEqual([{ productId: 2, quantity: 3 }])
  })
})

describe("stockOutSchema — สินค้าและใบเบิก (F3 AC2)", () => {
  it("เลือกสินค้าเดียวกัน 2 บรรทัดในใบเดียว → error ที่บรรทัดซ้ำ (บรรทัดที่ 2) เป็นภาษาไทย", () => {
    // Arrange
    const input = {
      requester: "ก",
      lines: [
        { productId: 5, quantity: 1 },
        { productId: 6, quantity: 1 },
        { productId: 5, quantity: 2 },
      ],
    }

    // Act
    const errors = fieldErrorsOf(input)

    // Assert
    expect(errors).toEqual({ "lines.2.productId": "เลือกสินค้าซ้ำในใบเดียวกันไม่ได้" })
  })

  it("ไม่ได้เลือกสินค้า (productId 0 / ว่าง) → 'กรุณาเลือกสินค้า'", () => {
    // Arrange
    const input = {
      requester: "ก",
      lines: [
        { productId: 0, quantity: 1 },
        { productId: "", quantity: 1 },
      ],
    }

    // Act
    const errors = fieldErrorsOf(input)

    // Assert
    expect(errors).toEqual({
      "lines.0.productId": "กรุณาเลือกสินค้า",
      "lines.1.productId": "กรุณาเลือกสินค้า",
    })
  })

  it("ไม่มีบรรทัดเลย → 'ต้องมีอย่างน้อย 1 รายการ'", () => {
    // Arrange
    const input = { requester: "ก", lines: [] }

    // Act
    const errors = fieldErrorsOf(input)

    // Assert
    expect(errors).toEqual({ lines: "ต้องมีอย่างน้อย 1 รายการ" })
  })

  it.each([
    ["ว่าง", ""],
    ["มีแต่ช่องว่าง", "   "],
    ["ไม่ส่งมา", undefined],
  ])("ชื่อผู้เบิก %s → 'กรุณากรอกชื่อผู้เบิก'", (_title, requester) => {
    // Arrange
    const input = { requester, lines: [validLine] }

    // Act
    const errors = fieldErrorsOf(input)

    // Assert
    expect(errors).toEqual({ requester: "กรุณากรอกชื่อผู้เบิก" })
  })

  it("หลายข้อผิดพลาดพร้อมกัน → รายงานทุกฟิลด์ (ใช้แสดงในฟอร์มทีเดียว)", () => {
    // Arrange
    const input = {
      requester: "",
      lines: [
        { productId: 1, quantity: 0 },
        { productId: 2, quantity: 1.5 },
      ],
    }

    // Act
    const errors = fieldErrorsOf(input)

    // Assert
    expect(errors).toEqual({
      requester: "กรุณากรอกชื่อผู้เบิก",
      "lines.0.quantity": "จำนวนต้องมากกว่า 0",
      "lines.1.quantity": "จำนวนต้องเป็นจำนวนเต็ม",
    })
  })

  it("แผนก/วัตถุประสงค์ว่าง → ผ่านและกลายเป็น undefined (ไม่บังคับกรอก)", () => {
    // Arrange
    const input = { requester: " สมชาย ", department: "  ", purpose: "", lines: [validLine] }

    // Act
    const result = parse(input)

    // Assert
    expect(result.success && result.data).toMatchObject({
      requester: "สมชาย",
      department: undefined,
      purpose: undefined,
    })
  })
})
