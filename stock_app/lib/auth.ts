import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { nextCookies } from "better-auth/next-js"
import { prisma } from "@/lib/prisma"

// Better Auth — email/password อย่างเดียว ไม่มี roles/permissions (ผู้ใช้ทุกคนสิทธิ์เท่ากัน)
// secret/baseURL อ่านจาก BETTER_AUTH_SECRET / BETTER_AUTH_URL ใน .env อัตโนมัติ
export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    // สมัครเสร็จแล้วให้ไป login เอง (ถ้า auto sign-in, proxy จะเด้งจาก /login กลับไป / ทันที)
    autoSignIn: false,
    // dev mode: ยังไม่มีระบบส่งอีเมล — log ลิงก์รีเซ็ตรหัสผ่านใน console ของ server แทน
    sendResetPassword: async ({ user, url }) => {
      console.info(`[auth] ลิงก์รีเซ็ตรหัสผ่านของ ${user.email}: ${url}`)
    },
  },
  // nextCookies ต้องอยู่ท้ายสุด: ให้ Server Actions ตั้ง cookie session ได้
  plugins: [nextCookies()],
})
