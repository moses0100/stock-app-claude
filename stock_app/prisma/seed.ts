import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

// SKU-1001 ถึง SKU-1007 ครอบคลุมทุกสถานะ: ปกติ / ใกล้หมด / หมด
const products = [
  {
    sku: "SKU-1001",
    name: "กระดาษ A4 80 แกรม",
    category: "เครื่องเขียน",
    unit: "รีม",
    quantity: 120,
    reorderPoint: 30,
    price: "115.00",
  }, // ปกติ
  {
    sku: "SKU-1002",
    name: "ปากกาลูกลื่น สีน้ำเงิน",
    category: "เครื่องเขียน",
    unit: "กล่อง",
    quantity: 8,
    reorderPoint: 10,
    price: "95.00",
  }, // ใกล้หมด
  {
    sku: "SKU-1003",
    name: "หมึกพิมพ์ HP 682 ดำ",
    category: "อุปกรณ์ไอที",
    unit: "ตลับ",
    quantity: 0,
    reorderPoint: 5,
    price: "390.00",
  }, // หมด
  {
    sku: "SKU-1004",
    name: "เมาส์ไร้สาย",
    category: "อุปกรณ์ไอที",
    unit: "ชิ้น",
    quantity: 25,
    reorderPoint: 5,
    price: "350.00",
  }, // ปกติ
  {
    sku: "SKU-1005",
    name: "น้ำดื่ม 600 มล.",
    category: "ของใช้สิ้นเปลือง",
    unit: "แพ็ค",
    quantity: 3,
    reorderPoint: 10,
    price: "65.00",
  }, // ใกล้หมด
  {
    sku: "SKU-1006",
    name: "กระดาษทิชชู่ม้วนใหญ่",
    category: "ของใช้สิ้นเปลือง",
    unit: "แพ็ค",
    quantity: 40,
    reorderPoint: 12,
    price: "189.00",
  }, // ปกติ
  {
    sku: "SKU-1007",
    name: "แฟ้มสันกว้าง 3 นิ้ว",
    category: "เครื่องเขียน",
    unit: "ชิ้น",
    quantity: 0,
    reorderPoint: 15,
    price: "79.00",
  }, // หมด
];

async function main() {
  // ล้างข้อมูลเดิม (transaction ก่อน เพราะ FK เป็น Restrict)
  await prisma.stockTransaction.deleteMany();
  await prisma.product.deleteMany();

  for (const p of products) {
    const product = await prisma.product.create({ data: p });
    // ยอดตั้งต้นบันทึกเป็น transaction IN เพื่อให้ quantity ตรงกับประวัติ
    if (p.quantity > 0) {
      await prisma.stockTransaction.create({
        data: { productId: product.id, type: "IN", quantity: p.quantity, note: "ยอดยกมา (seed)" },
      });
    }
  }

  console.log(`Seeded ${products.length} products`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
