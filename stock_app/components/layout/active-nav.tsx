"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Cancel01Icon, Menu01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { NavList } from "@/components/layout/nav-list";
import { Logo } from "@/components/brand/logo";

/** เมนูใน Sidebar (desktop) — ต้องอยู่ใน <Suspense> เพราะ usePathname */
export function ActiveNav({ alertBadge }: { alertBadge?: ReactNode }) {
  const pathname = usePathname();
  return <NavList pathname={pathname} alertBadge={alertBadge} />;
}

const squareBtn =
  "flex size-11 items-center justify-center rounded-lg bg-sidebar-accent text-white outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring";

/** เมนูบนจอ < lg เปิด Sidebar เป็น Sheet จากซ้าย (กว้าง 280px สูงสุด 86vw) */
export function MobileNav({ alertBadge }: { alertBadge?: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className={squareBtn} aria-label="เปิดเมนู">
        <Icon icon={Menu01Icon} size={22} />
      </SheetTrigger>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="w-[280px] max-w-[86vw] gap-7 border-none bg-sidebar px-4 py-5 text-sidebar-foreground data-[side=left]:w-[280px]"
      >
        <SheetClose className={`${squareBtn} -mb-3 self-end`} aria-label="ปิดเมนู">
          <Icon icon={Cancel01Icon} size={22} />
        </SheetClose>
        <SheetTitle render={<div />} className="px-2 py-1">
          <Logo tone="dark" tagline />
        </SheetTitle>
        <NavList pathname={pathname} alertBadge={alertBadge} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

export function MobileNavFallback() {
  return (
    <span className={squareBtn} aria-hidden="true">
      <Icon icon={Menu01Icon} size={22} />
    </span>
  );
}
