import { z } from "zod"

// Zod schema ของฟอร์ม auth (ฝั่ง client) — Better Auth ตรวจซ้ำฝั่ง server เสมอ
// ความยาวรหัสผ่านตรงกับค่า default ของ Better Auth (8–128)

const email = z.email("รูปแบบอีเมลไม่ถูกต้อง").trim()

const newPassword = z.string().min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร").max(128, "รหัสผ่านต้องไม่เกิน 128 ตัวอักษร")

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "กรุณากรอกรหัสผ่าน"),
})

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "กรุณากรอกชื่อ-นามสกุล"),
    email,
    password: newPassword,
    confirmPassword: z.string().min(1, "กรุณายืนยันรหัสผ่าน"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "รหัสผ่านไม่ตรงกัน",
    path: ["confirmPassword"],
  })

export const forgotPasswordSchema = z.object({ email })

export const resetPasswordSchema = z
  .object({
    password: newPassword,
    confirmPassword: z.string().min(1, "กรุณายืนยันรหัสผ่าน"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    message: "รหัสผ่านไม่ตรงกัน",
    path: ["confirmPassword"],
  })

export const profileSchema = z.object({
  name: z.string().trim().min(1, "กรุณากรอกชื่อ-นามสกุล").max(100, "ชื่อต้องไม่เกิน 100 ตัวอักษร"),
})

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "กรุณากรอกรหัสผ่านปัจจุบัน"),
    newPassword,
    confirmPassword: z.string().min(1, "กรุณายืนยันรหัสผ่านใหม่"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "รหัสผ่านไม่ตรงกัน",
    path: ["confirmPassword"],
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    message: "รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านปัจจุบัน",
    path: ["newPassword"],
  })

// แปลง error code ของ Better Auth เป็นข้อความภาษาไทย
const AUTH_ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
  USER_ALREADY_EXISTS: "อีเมลนี้ถูกใช้สมัครแล้ว",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "อีเมลนี้ถูกใช้สมัครแล้ว กรุณาใช้อีเมลอื่น",
  INVALID_EMAIL: "รูปแบบอีเมลไม่ถูกต้อง",
  PASSWORD_TOO_SHORT: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร",
  PASSWORD_TOO_LONG: "รหัสผ่านต้องไม่เกิน 128 ตัวอักษร",
  INVALID_TOKEN: "ลิงก์ตั้งรหัสผ่านใหม่ไม่ถูกต้องหรือหมดอายุแล้ว กรุณาขอลิงก์ใหม่",
  EMAIL_NOT_VERIFIED: "อีเมลนี้ยังไม่ได้ยืนยัน",
  INVALID_PASSWORD: "รหัสผ่านปัจจุบันไม่ถูกต้อง",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "บัญชีนี้ไม่มีรหัสผ่านให้เปลี่ยน",
  FAILED_TO_UPDATE_USER: "บันทึกข้อมูลผู้ใช้ไม่สำเร็จ",
  SESSION_EXPIRED: "เซสชันหมดอายุ กรุณาออกจากระบบแล้วเข้าสู่ระบบใหม่",
}

type AuthError = {
  code?: string
  status?: number
}

export function authErrorMessage(error: AuthError | null | undefined) {
  if (error?.code && AUTH_ERRORS[error.code]) return AUTH_ERRORS[error.code]
  if (error?.status === 429) return "ลองบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่"
  return "เกิดข้อผิดพลาด ไม่สามารถดำเนินการได้ กรุณาลองใหม่อีกครั้ง"
}

export function authErrorFromCode(code: string) {
  return AUTH_ERRORS[code] ?? "ลิงก์ตั้งรหัสผ่านใหม่ไม่ถูกต้อง กรุณาขอลิงก์ใหม่"
}
