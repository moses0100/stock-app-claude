import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getSessionCookie } from "better-auth/cookies"

// หน้าที่เข้าได้โดยไม่ต้อง login
const PUBLIC_PATHS = ["/login", "/register", "/forgot-password", "/reset-password"]

function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))
}

// Proxy (Next.js 16 — เดิมชื่อ middleware) guard ทุกหน้า
// เช็กแค่ว่ามี session cookie หรือไม่ (optimistic, ไม่ query DB) — หน้า/action ที่สำคัญต้องตรวจ session จริงซ้ำด้วย auth.api.getSession
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasSession = Boolean(getSessionCookie(request))
  const isPublic = isPublicPath(pathname)

  if (!hasSession && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  if (hasSession && isPublic) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  return NextResponse.next()
}

export const config = {
  // ยกเว้น api (รวม /api/auth และ /api/health), ไฟล์ static/รูปของ Next, favicon และไฟล์ที่มีนามสกุล
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
}
