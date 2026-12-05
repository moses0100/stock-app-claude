import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

// Prisma client singleton — กันไม่ให้สร้าง connection pool ใหม่ทุกครั้งที่ HMR reload ตอน dev
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  // ไม่ throw ตอน import: `next build` (เช่นใน Docker) import โมดูลนี้โดยไม่มี DATABASE_URL
  // pg จะเชื่อมต่อจริงตอน query แรกเท่านั้น ถ้าไม่ได้ตั้งค่าจะ error ตอนนั้น
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
