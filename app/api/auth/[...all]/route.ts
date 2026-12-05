import { toNextJsHandler } from "better-auth/next-js"
import { auth } from "@/lib/auth"

// Better Auth endpoints ทั้งหมดอยู่ใต้ /api/auth/* (sign-in, sign-up, request-password-reset, ...)
export const { GET, POST } = toNextJsHandler(auth)
