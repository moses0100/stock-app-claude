import Link from "next/link";
import type { ReactNode } from "react";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

export type StatTone = "primary" | "warning" | "danger" | "success";

const TONES: Record<StatTone, string> = {
  primary: "bg-accent text-primary",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger-text",
  success: "bg-success-soft text-success",
};

/** การ์ดสรุปตัวเลข (Dashboard) — ถ้ามี href ทั้งใบเป็นลิงก์ */
export function StatCard({
  title,
  value,
  unit,
  icon,
  tone = "primary",
  href,
  hint,
}: {
  title: string;
  value: ReactNode;
  unit?: string;
  icon: IconSvgElement;
  tone?: StatTone;
  href?: string;
  hint?: ReactNode;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-muted-foreground">{title}</span>
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", TONES[tone])}>
          <Icon icon={icon} size={22} />
        </span>
      </div>
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="text-[28px] leading-[1.2] font-bold tabular-nums sm:text-[34px]">{value}</span>
        {unit ? <span className="text-sm text-muted-foreground">{unit}</span> : null}
      </div>
      {hint ? <div className="text-[13px] font-medium text-primary">{hint}</div> : null}
    </>
  );
  const className =
    "flex h-full flex-col gap-3.5 rounded-xl border border-border bg-card px-6 py-5 text-card-foreground shadow-sm";

  if (!href) return <div className={className}>{body}</div>;
  return (
    <Link
      href={href}
      className={cn(
        className,
        "transition-shadow outline-none hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50",
      )}
    >
      {body}
    </Link>
  );
}
