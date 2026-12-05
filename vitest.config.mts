import "dotenv/config";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// ใช้ฐานข้อมูลแยกสำหรับเทสต์ (ชื่อเดิม + "_test") — ห้ามรันเทสต์บน DB จริง
function testDatabaseUrl() {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error("ต้องตั้ง DATABASE_URL หรือ TEST_DATABASE_URL ก่อนรันเทสต์");
  const url = new URL(base);
  const db = url.pathname.replace(/^\//, "");
  url.pathname = `/${db.endsWith("_test") ? db : `${db}_test`}`;
  return url.toString();
}

const TEST_DATABASE_URL = testDatabaseUrl();
// globalSetup รันใน main process ซึ่งไม่ได้รับ test.env จึงตั้งไว้ที่นี่ด้วย
process.env.TEST_DATABASE_URL = TEST_DATABASE_URL;

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts", "__tests__/**/*.test.{ts,tsx}"],
    globalSetup: ["tests/global-setup.ts"],
    env: { DATABASE_URL: TEST_DATABASE_URL, TEST_DATABASE_URL },
    // ทุกไฟล์ใช้ DB เดียวกัน จึงรันทีละไฟล์
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
