"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Loading03Icon, Mail01Icon, UserAdd01Icon, UserIcon } from "@hugeicons/core-free-icons"
import { Icon } from "@/components/icon"
import { Callout } from "@/components/callout"
import { Button } from "@/components/ui/button"
import { AuthCard } from "@/app/(auth)/_components/auth-card"
import { AuthField, AuthInput, PasswordField } from "@/app/(auth)/_components/auth-fields"
import { signUp } from "@/lib/auth-client"
import { authErrorMessage, registerSchema } from "@/lib/auth-schemas"
import { toFieldErrors } from "@/lib/validations"

const EMPTY = { name: "", email: "", password: "", confirmPassword: "" }

export function RegisterForm() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [values, setValues] = useState(EMPTY)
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
    const parsed = registerSchema.safeParse(values)
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error))
      return
    }
    const { name, email, password } = parsed.data
    startTransition(async () => {
      const { error } = await signUp.email({ name, email, password })
      if (error) {
        setFormError(authErrorMessage(error))
        return
      }
      toast.success("สมัครสมาชิกสำเร็จ กรุณาเข้าสู่ระบบ")
      router.push("/login")
    })
  }

  return (
    <AuthCard title="สร้างบัญชีใหม่" description="กรอกข้อมูลด้านล่างเพื่อเริ่มใช้งาน Genius Stock">
      {formError ? (
        <Callout tone="danger" role="alert" title="สมัครสมาชิกไม่สำเร็จ">
          {formError}
        </Callout>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <AuthField id="name" label="ชื่อ-นามสกุล" icon={UserIcon} error={errors.name}>
          <AuthInput
            id="name"
            autoComplete="name"
            placeholder="ชื่อ นามสกุล"
            value={values.name}
            onChange={set("name")}
            error={errors.name}
            disabled={pending}
            autoFocus
          />
        </AuthField>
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
          />
        </AuthField>
        <PasswordField
          id="password"
          label="รหัสผ่าน"
          autoComplete="new-password"
          placeholder="สร้างรหัสผ่าน"
          hint="อย่างน้อย 8 ตัวอักษร"
          value={values.password}
          onChange={set("password")}
          error={errors.password}
          disabled={pending}
        />
        <PasswordField
          id="confirmPassword"
          label="ยืนยันรหัสผ่าน"
          autoComplete="new-password"
          placeholder="กรอกรหัสผ่านอีกครั้ง"
          value={values.confirmPassword}
          onChange={set("confirmPassword")}
          error={errors.confirmPassword}
          disabled={pending}
        />

        <Button type="submit" size="lg" disabled={pending}>
          {pending ? <Icon icon={Loading03Icon} className="animate-spin" /> : <Icon icon={UserAdd01Icon} />}
          {pending ? "กำลังสมัครสมาชิก…" : "สมัครสมาชิก"}
        </Button>
      </form>

      <p className="text-center text-[15px] text-muted-foreground">
        มีบัญชีอยู่แล้ว?{" "}
        <Link href="/login" className="font-semibold text-primary hover:text-teal-700 hover:underline">
          เข้าสู่ระบบ
        </Link>
      </p>
    </AuthCard>
  )
}
