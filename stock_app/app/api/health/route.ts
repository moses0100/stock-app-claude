import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

/** Health check สำหรับ Docker healthcheck / uptime monitor — 200 = app + DB ปกติ, 503 = DB มีปัญหา */
export async function GET() {
  await connection(); // ห้าม prerender ตอน build ต้องเช็กทุก request

  const started = performance.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json(
      {
        status: "ok",
        db: "ok",
        dbLatencyMs: Math.round(performance.now() - started),
        uptimeSec: Math.round(process.uptime()),
        version: process.env.APP_VERSION ?? "dev",
        time: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("[health] database check failed", e);
    return Response.json(
      { status: "error", db: "unreachable", time: new Date().toISOString() },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
