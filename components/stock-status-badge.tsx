import { Alert02Icon, CancelCircleIcon, CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";
import { STOCK_STATUS_LABEL, type StockStatus } from "@/lib/stock-status";

// สถานะต้องมีทั้งไอคอนและข้อความ ไม่พึ่งสีอย่างเดียว (DESIGN.md)
// status คำนวณฝั่ง server (lib/stock-status.ts) แล้วส่งเข้ามา — component นี้ไม่คำนวณเอง
const STYLES: Record<StockStatus, { className: string; icon: typeof Alert02Icon }> = {
  normal: { className: "bg-success-soft text-success", icon: CheckmarkCircle02Icon },
  low: { className: "bg-warning-soft text-warning", icon: Alert02Icon },
  out: { className: "bg-danger-soft text-danger-text", icon: CancelCircleIcon },
};

export function StockStatusBadge({ status, className }: { status: StockStatus; className?: string }) {
  const { className: tone, icon } = STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-semibold whitespace-nowrap",
        tone,
        className,
      )}
    >
      <Icon icon={icon} size={14} strokeWidth={2} />
      {STOCK_STATUS_LABEL[status]}
    </span>
  );
}
