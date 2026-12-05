"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { FloppyDiskIcon, Loading03Icon, Unlink04Icon, ResetPasswordIcon } from "@hugeicons/core-free-icons"
import { Icon } from "@/components/icon"
import { Callout } from "@/components/callout"
import { Button, buttonVariants } from "@/components/ui/button"
import { AuthCard } from "@/app/(auth)/_components/auth-card"
import { PasswordField } from "@/app/(auth)/_components/auth-fields"
import { authClient } from "@/lib/auth-client"
import { authErrorFromCode, authErrorMessage, resetPasswordSchema } from "@/lib/auth-schemas"
import { toFieldErrors } from "@/lib/validations"

// ลิงก์ในอีเมลวิ่งผ่าน /api/auth/reset-password/:token แล้ว Better Auth redirect มาที่
// /reset-password?token=... (หรือ ?error=INVALID_TOKEN ถ้าลิงก์ใช้ไม่ได้)
export function ResetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get("token")
  const linkError = searchParams.get("error")

  const [pending, startTransition] = useTransition()
  const [values, setValues] = useState({ password: "", confirmPassword: "" })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  if (!token || linkError) {
    return (
      <AuthCard
        icon={Unlink04Icon}
        iconTone="danger"
        title="ลิงก์ใช้งานไม่ได้"
        description={linkError ? authErrorFromCode(linkError) : "ไม่พบรหัสยืนยันในลิงก์ กรุณาเปิดลิงก์จากอีเมลอีกครั้ง"}
      >
        <div className="flex flex-col gap-3">
          <Link href="/forgot-password" className={buttonVariants({ size: "lg" })}>
            ขอลิงก์ใหม่
          </Link>
          <Link href="/login" className={buttonVariants({ variant: "ghost" })}>
            กลับไปหน้าเข้าสู่ระบบ
          </Link>
        </div>
      </AuthCard>
    )
  }

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }))
    setErrors((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    const parsed = resetPasswordSchema.safeParse(values)
    if (!parsed.success || !token) {
      if (!parsed.success) setErrors(toFieldErrors(parsed.error))
      return
    }
    startTransition(async () => {
      const { error } = await authClient.resetPassword({ newPassword: parsed.data.password, token })
      if (error) {
        setFormError(authErrorMessage(error))
        return
      }
      toast.success("ตั้งรหัสผ่านใหม่เรียบร้อย กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่")
      router.replace("/login")
    })
  }

  return (
    <AuthCard icon={ResetPasswordIcon} title="ตั้งรหัสผ่านใหม่" description="กรอกรหัสผ่านใหม่ที่ต้องการใช้ แล้วเข้าสู่ระบบอีกครั้ง">
      {formError ? (
        <Callout tone="danger" role="alert" title="ตั้งรหัสผ่านใหม่ไม่สำเร็จ">
          <span>
            {formError}{" "}
            <Link href="/forgot-password" className="font-semibold underline underline-offset-4">
              ขอลิงก์ใหม่
            </Link>
          </span>
        </Callout>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <PasswordField
          id="password"
          label="รหัสผ่านใหม่"
          autoComplete="new-password"
          placeholder="สร้างรหัสผ่านใหม่"
          hint="อย่างน้อย 8 ตัวอักษร"
          value={values.password}
          onChange={set("password")}
          error={errors.password}
          disabled={pending}
          autoFocus
        />
        <PasswordField
          id="confirmPassword"
          label="ยืนยันรหัสผ่านใหม่"
          autoComplete="new-password"
          placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
          value={values.confirmPassword}
          onChange={set("confirmPassword")}
          error={errors.confirmPassword}
          disabled={pending}
        />
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <Icon icon={Loading03Icon} className="animate-spin" /> : <Icon icon={FloppyDiskIcon} />}
          {pending ? "กำลังบันทึก…" : "บันทึกรหัสผ่านใหม่"}
        </Button>
      </form>
    </AuthCard>
  )
}
