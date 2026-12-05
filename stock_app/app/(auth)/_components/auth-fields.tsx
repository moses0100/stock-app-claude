"use client"

import { useState, type ComponentProps, type ReactNode } from "react"
import { AlertCircleIcon, LockPasswordIcon, ViewIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"
import { Icon } from "@/components/icon"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type InputProps = Omit<ComponentProps<typeof Input>, "id"> & { id: string }

/** ช่องกรอกของหน้า auth: label + ไอคอนนำหน้า + ข้อความ error/คำแนะนำใต้ช่อง */
export function AuthField({
  id,
  label,
  icon,
  error,
  hint,
  children,
}: {
  id: string
  label: string
  icon: IconSvgElement
  error?: string
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-sm font-semibold">
        {label}
      </Label>
      <div className="relative flex items-center">
        <Icon icon={icon} className="pointer-events-none absolute left-3.5 text-muted-foreground" />
        {children}
      </div>
      {error ? (
        <span id={`${id}-error`} className="flex items-center gap-1 text-[13px] font-medium text-danger-text">
          <Icon icon={AlertCircleIcon} size={14} strokeWidth={2} className="flex-none" />
          {error}
        </span>
      ) : hint ? (
        <span id={`${id}-hint`} className="text-[13px] text-muted-foreground">
          {hint}
        </span>
      ) : null}
    </div>
  )
}

type AuthInputProps = InputProps & {
  error?: string
  hint?: boolean
}

/** Input ที่เว้นที่ให้ไอคอนซ้าย และผูก aria-invalid/aria-describedby กับ error */
export function AuthInput({ id, error, hint, className, ...props }: AuthInputProps) {
  return (
    <Input
      id={id}
      name={id}
      aria-invalid={Boolean(error) || undefined}
      aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      className={cn("pl-11", className)}
      {...props}
    />
  )
}

type PasswordFieldProps = Omit<InputProps, "type"> & {
  label: string
  error?: string
  hint?: string
}

/** ช่องรหัสผ่านพร้อมปุ่มแสดง/ซ่อน */
export function PasswordField({ id, label, error, hint, ...props }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  return (
    <AuthField id={id} label={label} icon={LockPasswordIcon} error={error} hint={hint}>
      <AuthInput
        id={id}
        type={visible ? "text" : "password"}
        error={error}
        hint={Boolean(hint)}
        className="pr-13"
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
        aria-pressed={visible}
        className="absolute right-0.5 flex size-11 items-center justify-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Icon icon={visible ? ViewOffSlashIcon : ViewIcon} />
      </button>
    </AuthField>
  )
}
