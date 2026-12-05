import { cache } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

/**
 * ผู้ใช้ที่ login อยู่ (ตรวจ session จริงกับ DB) — cache ต่อ request เพื่อเรียกซ้ำได้หลายที่ใน layout
 * คืน null ถ้าไม่มี session หรือ DB ใช้งานไม่ได้
 */
export const getCurrentUser = cache(async () => {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return null;
    return { id: session.user.id, name: session.user.name, email: session.user.email };
  } catch {
    return null;
  }
});
