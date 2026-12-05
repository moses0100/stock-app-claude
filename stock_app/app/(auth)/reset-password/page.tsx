import type { Metadata } from "next"
import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { ResetPasswordForm } from "./reset-password-form"

export const metadata: Metadata = { title: "ตั้งรหัสผ่านใหม่ — Genius Stock" }

// ฟอร์มอ่าน token จาก query string (useSearchParams) จึงต้องอยู่ใน Suspense
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[440px] w-full rounded-xl" />}>
      <ResetPasswordForm />
    </Suspense>
  )
}
