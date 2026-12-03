import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// health check สำหรับ Docker / load balancer — ต้องเช็คสดทุกครั้ง ห้าม cache
// /api/* ไม่ผ่าน auth ใน proxy.ts (matcher ข้าม api) → เรียกได้โดยไม่ต้อง login
export const dynamic = "force-dynamic"

// ถ้า DB ค้าง (เช่น network drop) query อาจไม่ error แต่รอนาน → ตัดที่ timeout แล้วถือว่า down
const DB_TIMEOUT_MS = 3000

const NO_STORE = { "Cache-Control": "no-store" }

function withTimeout<T>(promise: Promise<T>, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`database timeout after ${ms}ms`)), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

export async function GET() {
  const startedAt = Date.now()

  try {
    await withTimeout(prisma.$queryRaw`SELECT 1`, DB_TIMEOUT_MS)

    return NextResponse.json(
      {
        status: "ok",
        database: "up",
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { status: 200, headers: NO_STORE }
    )
  } catch (error) {
    // log รายละเอียดฝั่ง server เท่านั้น — ไม่ส่ง error message ออกไป (อาจมี host/user ของ DB)
    console.error("[health] database check failed:", error)

    return NextResponse.json(
      {
        status: "error",
        database: "down",
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { status: 503, headers: NO_STORE }
    )
  }
}
