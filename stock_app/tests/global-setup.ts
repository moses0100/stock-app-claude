import { execSync } from "node:child_process";
import { Client } from "pg";

/** สร้าง DB สำหรับเทสต์ (ถ้ายังไม่มี) แล้ว apply migration ทั้งหมด */
export default async function setup() {
  const url = new URL(process.env.TEST_DATABASE_URL!);
  const dbName = decodeURIComponent(url.pathname.slice(1));
  if (!dbName.endsWith("_test")) {
    throw new Error(`ปฏิเสธการรันเทสต์บนฐานข้อมูล "${dbName}" (ชื่อต้องลงท้ายด้วย _test)`);
  }

  const admin = new URL(url);
  admin.pathname = "/postgres";
  admin.search = "";
  const client = new Client({ connectionString: admin.toString() });
  await client.connect();
  const exists = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
  if (exists.rowCount === 0) {
    await client.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
  }
  await client.end();

  execSync("pnpm prisma migrate deploy", {
    stdio: "pipe",
    env: { ...process.env, DATABASE_URL: url.toString() },
  });
}
