import { createAuthClient } from "better-auth/react"

// Better Auth ฝั่ง client — ใช้ใน Client Components เท่านั้น (ฝั่ง server ใช้ auth จาก @/lib/auth)
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
})

export const { signIn, signUp, signOut, useSession, requestPasswordReset, resetPassword } = authClient
