"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Loading03Icon, Login01Icon, Mail01Icon } from "@hugeicons/core-free-icons"
import { Icon } from "@/components/icon"
import { Callout } from "@/components/callout"
import { Button } from "@/components/ui/button"
import { AuthCard } from "@/app/(auth)/_components/auth-card"
import { AuthField, AuthInput, PasswordField } from "@/app/(auth)/_components/auth-fields"
import { signIn } from "@/lib/auth-client"
import { authErrorMessage, loginSchema } from "@/lib/auth-schemas"
import { toFieldErrors } from "@/lib/validations"

export function LoginForm() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [values, setValues] = useState({ email: "", password: "" })
  const [rememberMe, setRememberMe] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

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
    const parsed = loginSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error))
      return
    }
    startTransition(async () => {
      const { error } = await signIn.email({ ...parsed.data, rememberMe })
      if (error) {
        setFormError(authErrorMessage(error))
        return
      }
      router.replace("/")
      router.refresh()
    })
  }

  return (
    <AuthCard title="เข้าสู่ระบบ" description="ยินดีต้อนรับกลับ เข้าสู่ระบบเพื่อจัดการคลังสินค้าของคุณ">
      {formError ? (
        <Callout tone="danger" role="alert" title="เข้าสู่ระบบไม่สำเร็จ">
          {formError}
        </Callout>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <AuthField id="email" label="อีเมล" icon={Mail01Icon} error={errors.email}>
          <AuthInput
            id="email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            value={values.email}
            onChange={set("email")}
            error={errors.email}
            disabled={pending}
            autoFocus
          />
        </AuthField>
        <PasswordField
          id="password"
          label="รหัสผ่าน"
          autoComplete="current-password"
          placeholder="กรอกรหัสผ่าน"
          value={values.password}
          onChange={set("password")}
          error={errors.password}
          disabled={pending}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-[15px]">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={pending}
              className="size-5 accent-primary"
            />
            จดจำฉันไว้ในระบบ
          </label>
          <Link
            href="/forgot-password"
            className="text-[15px] font-semibold text-primary hover:text-teal-700 hover:underline"
          >
            ลืมรหัสผ่าน?
          </Link>
        </div>

        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <Icon icon={Loading03Icon} className="animate-spin" /> : <Icon icon={Login01Icon} />}
          {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
        </Button>
      </form>

      <p className="text-center text-[15px] text-muted-foreground">
        ยังไม่มีบัญชี?{" "}
        <Link href="/register" className="font-semibold text-primary hover:text-teal-700 hover:underline">
          สมัครสมาชิก
        </Link>
      </p>
    </AuthCard>
  )
}
