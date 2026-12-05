"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FloppyDiskIcon, Loading03Icon, LockPasswordIcon, UserIcon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/icon";
import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordField } from "@/app/(auth)/_components/auth-fields";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, changePasswordSchema, profileSchema } from "@/lib/auth-schemas";
import { toFieldErrors } from "@/lib/validations";

function SettingsCard({
  icon,
  title,
  description,
  children,
}: {
  icon: IconSvgElement;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-[1_1_min(440px,100%)] flex-col rounded-xl border border-border bg-card shadow-sm">
      <div className="flex items-start gap-3.5 border-b border-muted px-5 py-5 sm:px-6">
        <span className="flex size-10 flex-none items-center justify-center rounded-lg bg-accent text-primary">
          <Icon icon={icon} />
        </span>
        <div>
          <h2 className="text-xl leading-[1.4] font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">{children}</div>
    </section>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <span id={`${id}-error`} className="text-[13px] font-medium text-danger-text">
      {message}
    </span>
  );
}

// ---------- ข้อมูลส่วนตัว ----------

export function ProfileForm({ name: initialName, email }: { name: string; email: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const unchanged = name.trim() === initialName;

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = profileSchema.safeParse({ name });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    startTransition(async () => {
      const { error } = await authClient.updateUser({ name: parsed.data.name });
      if (error) {
        setFormError(authErrorMessage(error));
        return;
      }
      toast.success("บันทึกข้อมูลส่วนตัวแล้ว");
      router.refresh(); // ให้ชื่อบน avatar มุมขวาบนอัปเดต
    });
  }

  return (
    <SettingsCard icon={UserIcon} title="ข้อมูลส่วนตัว" description="ชื่อที่แสดงในระบบ">
      <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col gap-5">
        {formError ? (
          <Callout tone="danger" role="alert">
            {formError}
          </Callout>
        ) : null}
        <div className="flex flex-col gap-2">
          <Label htmlFor="name" className="text-sm font-semibold">
            ชื่อ-นามสกุล <span className="text-danger-text">*</span>
          </Label>
          <Input
            id="name"
            autoComplete="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(undefined);
            }}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? "name-error" : undefined}
            disabled={pending}
          />
          <FieldError id="name" message={error} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email" className="text-sm font-semibold">
            อีเมล
          </Label>
          <Input id="email" value={email} readOnly disabled className="bg-muted" aria-describedby="email-hint" />
          <span id="email-hint" className="text-[13px] text-muted-foreground">
            อีเมลใช้เข้าสู่ระบบ ยังเปลี่ยนไม่ได้
          </span>
        </div>
        <div className="mt-auto flex justify-end border-t border-muted pt-5">
          <Button type="submit" disabled={pending || unchanged}>
            {pending ? <Icon icon={Loading03Icon} className="animate-spin" /> : <Icon icon={FloppyDiskIcon} />}
            {pending ? "กำลังบันทึก…" : "บันทึก"}
          </Button>
        </div>
      </form>
    </SettingsCard>
  );
}

// ---------- เปลี่ยนรหัสผ่าน ----------

const EMPTY_PASSWORDS = { currentPassword: "", newPassword: "", confirmPassword: "" };

export function ChangePasswordForm() {
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = changePasswordSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }
    startTransition(async () => {
      const { error } = await authClient.changePassword({
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: true,
      });
      if (error) {
        if (error.code === "INVALID_PASSWORD") setErrors({ currentPassword: authErrorMessage(error) });
        else setFormError(authErrorMessage(error));
        return;
      }
      setValues(EMPTY_PASSWORDS);
      toast.success("เปลี่ยนรหัสผ่านแล้ว อุปกรณ์อื่นที่เข้าสู่ระบบอยู่จะถูกออกจากระบบ");
    });
  }

  return (
    <SettingsCard icon={LockPasswordIcon} title="เปลี่ยนรหัสผ่าน" description="หลังเปลี่ยน อุปกรณ์อื่นที่เข้าสู่ระบบอยู่จะถูกออกจากระบบ">
      <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col gap-5">
        {formError ? (
          <Callout tone="danger" role="alert">
            {formError}
          </Callout>
        ) : null}
        <PasswordField
          id="currentPassword"
          label="รหัสผ่านปัจจุบัน"
          autoComplete="current-password"
          value={values.currentPassword}
          onChange={set("currentPassword")}
          error={errors.currentPassword}
          disabled={pending}
        />
        <PasswordField
          id="newPassword"
          label="รหัสผ่านใหม่"
          autoComplete="new-password"
          hint="อย่างน้อย 8 ตัวอักษร"
          value={values.newPassword}
          onChange={set("newPassword")}
          error={errors.newPassword}
          disabled={pending}
        />
        <PasswordField
          id="confirmPassword"
          label="ยืนยันรหัสผ่านใหม่"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={set("confirmPassword")}
          error={errors.confirmPassword}
          disabled={pending}
        />
        <div className="mt-auto flex justify-end border-t border-muted pt-5">
          <Button type="submit" disabled={pending}>
            {pending ? <Icon icon={Loading03Icon} className="animate-spin" /> : <Icon icon={LockPasswordIcon} />}
            {pending ? "กำลังเปลี่ยนรหัสผ่าน…" : "เปลี่ยนรหัสผ่าน"}
          </Button>
        </div>
      </form>
    </SettingsCard>
  );
}
