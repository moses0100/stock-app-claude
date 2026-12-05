import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { getAlertCount } from "@/lib/queries";
import { ActiveNav, MobileNav, MobileNavFallback } from "@/components/layout/active-nav";
import { NavList } from "@/components/layout/nav-list";
import { Logo, LogoMark } from "@/components/brand/logo";
import { UserMenu } from "@/components/layout/user-menu";
import { getCurrentUser } from "@/lib/session";

/** badge จำนวนสินค้าใกล้หมด + หมด แสดงทุกหน้า (AC F5-3) */
async function AlertBadge() {
  await connection();
  const count = await getAlertCount();
  if (count === 0) return null;
  return (
    <span
      className="inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-highlight px-1.5 text-xs font-bold text-foreground tabular-nums"
      aria-label={`สินค้าใกล้หมดและหมด ${count} รายการ`}
      title={`สินค้าใกล้หมด/หมด ${count} รายการ`}
    >
      {count}
    </span>
  );
}

function Badge() {
  return (
    <Suspense fallback={null}>
      <AlertBadge />
    </Suspense>
  );
}

/** avatar + เมนูผู้ใช้ (ออกจากระบบ) — อ่าน session จริงจาก DB จึงอยู่ใน Suspense */
async function CurrentUserMenu({ tone }: { tone: "light" | "dark" }) {
  const user = await getCurrentUser();
  if (!user) return null;
  return <UserMenu user={user} tone={tone} />;
}

function UserMenuSlot({ tone }: { tone: "light" | "dark" }) {
  return (
    <Suspense
      fallback={
        <span
          aria-hidden="true"
          className={tone === "light" ? "size-9 rounded-full bg-muted" : "m-1 size-9 rounded-full bg-teal-700"}
        />
      }
    >
      <CurrentUserMenu tone={tone} />
    </Suspense>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh w-full">
      {/* Sidebar ≥ lg */}
      <aside className="sticky top-0 hidden h-svh w-66 shrink-0 flex-col gap-7 overflow-y-auto bg-sidebar px-4 py-5 lg:flex">
        <Link
          href="/"
          className="rounded-lg px-2 py-1 outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring"
        >
          <Logo tone="dark" tagline />
        </Link>
        <Suspense fallback={<NavList pathname={null} />}>
          <ActiveNav alertBadge={<Badge />} />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* แถบบน < lg */}
        <header className="sticky top-0 z-30 flex h-15 items-center justify-between bg-sidebar px-4 text-white lg:hidden">
          <Link href="/" className="flex items-center gap-2.5 text-[17px] font-bold">
            <LogoMark tone="dark" size={32} />
            Genius Stock
          </Link>
          <div className="flex items-center gap-1">
            <UserMenuSlot tone="dark" />
            <Suspense fallback={<MobileNavFallback />}>
              <MobileNav alertBadge={<Badge />} />
            </Suspense>
          </div>
        </header>

        {/* แถบบน ≥ lg: เมนูผู้ใช้มุมขวาบน */}
        <header className="sticky top-0 z-30 hidden h-16 items-center justify-end border-b border-border bg-card px-[clamp(16px,3vw,40px)] lg:flex">
          <UserMenuSlot tone="light" />
        </header>

        <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-6 px-4 pt-6 pb-12 sm:px-[clamp(16px,3vw,40px)] sm:pt-8 sm:gap-7">
          {children}
        </main>
      </div>
    </div>
  );
}
