import Link from "next/link";
import type { ReactNode } from "react";
import {
  Analytics01Icon,
  ChartBarLineIcon,
  PackageDeliveredIcon,
  PackageIcon,
  PackageReceiveIcon,
  Settings02Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

export const NAV_SECTIONS = [
  {
    label: "เมนูหลัก",
    items: [
      { href: "/", label: "แดชบอร์ด", icon: Analytics01Icon, showAlert: false },
      { href: "/products", label: "สินค้า", icon: PackageIcon, showAlert: true },
      { href: "/stock-in", label: "รับสินค้าเข้า", icon: PackageReceiveIcon, showAlert: false },
      { href: "/stock-out", label: "เบิกจ่ายสินค้า", icon: PackageDeliveredIcon, showAlert: false },
      { href: "/reports", label: "รายงาน", icon: ChartBarLineIcon, showAlert: false },
    ],
  },
  {
    label: "ระบบ",
    items: [
      { href: "/users", label: "ผู้ใช้งาน", icon: UserGroupIcon, showAlert: false },
      { href: "/settings", label: "ตั้งค่า", icon: Settings02Icon, showAlert: false },
    ],
  },
] as const;

export function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** รายการเมนู (ไม่มี hook) — ใช้ได้ทั้งเป็น fallback และใน client component */
export function NavList({
  pathname,
  alertBadge,
  onNavigate,
}: {
  pathname: string | null;
  alertBadge?: ReactNode;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-6" aria-label="เมนูหลัก">
      {NAV_SECTIONS.map((section) => (
        <div key={section.label} className="flex flex-col gap-1.5">
          <span className="px-3 pb-1 text-xs font-semibold text-teal-300">{section.label}</span>
          {section.items.map(({ href, label, icon, showAlert }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-lg px-3 text-[15px] font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring",
                  active
                    ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon icon={icon} size={22} />
                <span className="flex-1">{label}</span>
                {showAlert ? alertBadge : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
