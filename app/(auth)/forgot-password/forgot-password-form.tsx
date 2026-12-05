"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import {
  ArrowLeft01Icon,
  Loading03Icon,
  LockKeyIcon,
  Mail01Icon,
  MailSend01Icon,
  MailValidation01Icon,
} from "@hugeicons/core-free-icons"
import { Icon } from "@/components/icon"
import { Callout } from "@/components/callout"
import { Button, buttonVariants } from "@/components/ui/button"
import { AuthCard } from "@/app/(auth)/_components/auth-card"
import { AuthField, AuthInput } from "@/app/(auth)/_components/auth-fields"
import { authClient } from "@/lib/auth-client"
import { authErrorMessage, forgotPasswordSchema } from "@/lib/auth-schemas"
import { cn } from "@/lib/utils"

export function ForgotPasswordForm() {
  const [pending, startTransition] = useTransition()
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    const parsed = forgotPasswordSchema.safeParse({ email })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message)
      return
    }
    startTransition(async () => {
      // Better Auth ตอบสำเร็จเสมอแม้ไม่มีอีเมลนี้ในระบบ (กันการเดาอีเมล)
      const { error } = await authClient.requestPasswordReset({
        email: parsed.data.email,
        redirectTo: "/reset-password",
      })
      if (error) {
        setFormError(authErrorMessage(error))
        return
      }
      setSent(true)
    })
  }

  if (sent) {
    return (
      <div role="status">
        <AuthCard
          icon={MailValidation01Icon}
          iconTone="success"
          title="ตรวจสอบอีเมลของคุณ"
          description={
            <>
              ถ้า <strong className="font-semibold text-foreground">{email}</strong> มีบัญชีอยู่ในระบบ
              เราได้ส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปแล้ว หากไม่พบให้ลองดูในโฟลเดอร์สแปม
            </>
          }
        >
          <div className="flex flex-col gap-3">
            <Link href="/login" className={buttonVariants({ size: "lg" })}>
              กลับไปหน้าเข้าสู่ระบบ
            </Link>
            <Button variant="ghost" onClick={() => setSent(false)}>
              ไม่ได้รับอีเมล? ส่งอีกครั้ง
            </Button>
          </div>
        </AuthCard>
      </div>
    )
  }

  return (
    <AuthCard icon={LockKeyIcon} title="ลืมรหัสผ่าน?" description="กรอกอีเมลที่ใช้สมัคร เราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้">
      {formError ? (
        <Callout tone="danger" role="alert" title="ส่งลิงก์ไม่สำเร็จ">
          {formError}
        </Callout>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <AuthField id="email" label="อีเมล" icon={Mail01Icon} error={error}>
          <AuthInput
            id="email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setError(undefined)
            }}
            error={error}
            disabled={pending}
            autoFocus
          />
        </AuthField>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <Icon icon={Loading03Icon} className="animate-spin" /> : <Icon icon={MailSend01Icon} />}
          {pending ? "กำลังส่งลิงก์…" : "ส่งลิงก์ตั้งรหัสผ่านใหม่"}
        </Button>
      </form>

      <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }), "self-center")}>
        <Icon icon={ArrowLeft01Icon} /> กลับไปหน้าเข้าสู่ระบบ
      </Link>
    </AuthCard>
  )
}
