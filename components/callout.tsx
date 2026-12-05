import type { ReactNode } from "react";
import { Alert02Icon, AlertCircleIcon, CheckmarkCircle02Icon, InformationCircleIcon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

type Tone = "info" | "success" | "warning" | "danger";

// Alert ตาม DESIGN.md: พื้นอ่อน + ขอบ 1px โทนเดียวกัน + ไอคอน (ไม่ใช้เส้นสีด้านข้าง)
const TONES: Record<Tone, { className: string; icon: IconSvgElement }> = {
  info: { className: "border-info/15 bg-info-soft text-info", icon: InformationCircleIcon },
  success: { className: "border-success/15 bg-success-soft text-success", icon: CheckmarkCircle02Icon },
  warning: { className: "border-warning/20 bg-warning-soft text-warning", icon: Alert02Icon },
  danger: { className: "border-destructive/20 bg-danger-soft text-danger-text", icon: AlertCircleIcon },
};

export function Callout({
  tone = "info",
  title,
  children,
  icon,
  role,
  className,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  icon?: IconSvgElement;
  role?: "alert" | "status";
  className?: string;
}) {
  const t = TONES[tone];
  return (
    <div role={role} className={cn("flex gap-3 rounded-xl border px-4 py-3.5", t.className, className)}>
      <Icon icon={icon ?? t.icon} className="mt-0.5 flex-none" />
      <div className="flex min-w-0 flex-col gap-0.5 text-sm text-pretty">
        {title ? <strong className="text-[15px] font-semibold">{title}</strong> : null}
        {children}
      </div>
    </div>
  );
}
