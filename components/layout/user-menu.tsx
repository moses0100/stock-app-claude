"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowDown01Icon, Loading03Icon, Logout01Icon, Settings02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/lib/auth-client";
import { initialOf } from "@/lib/format";
import { cn } from "@/lib/utils";

export type CurrentUser = { name: string; email: string };

function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 flex-none items-center justify-center rounded-full bg-teal-100 text-[15px] font-bold text-teal-800",
        className,
      )}
    >
      {initialOf(name)}
    </span>
  );
}

/**
 * ปุ่ม avatar มุมขวาบน → เมนูแสดงชื่อ/อีเมล และ "ออกจากระบบ"
 * - tone="light": แถบบนพื้นขาว (≥ lg) แสดงชื่อข้าง avatar
 * - tone="dark":  แถบบนสี teal (< lg) แสดงเฉพาะ avatar
 */
export function UserMenu({ user, tone }: { user: CurrentUser; tone: "light" | "dark" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function onSignOut() {
    startTransition(async () => {
      const { error } = await signOut();
      if (error) {
        toast.error("ออกจากระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        return;
      }
      setOpen(false);
      router.replace("/login");
      router.refresh();
    });
  }

  return (
    <DropdownMenu open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <DropdownMenuTrigger
        aria-label={`บัญชีผู้ใช้: ${user.name}`}
        className={cn(
          "flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-3",
          tone === "light"
            ? "py-1 pr-2.5 pl-1 text-foreground hover:bg-accent focus-visible:ring-ring/50 data-popup-open:bg-accent"
            : "p-1 focus-visible:ring-sidebar-ring",
        )}
      >
        <Avatar name={user.name} className={tone === "dark" ? "bg-white" : undefined} />
        {tone === "light" ? (
          <>
            <span className="max-w-[180px] truncate text-[15px] font-semibold">{user.name}</span>
            <Icon icon={ArrowDown01Icon} size={18} className="text-muted-foreground" />
          </>
        ) : null}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-72 rounded-xl border border-border p-1.5 shadow-lg ring-0"
      >
        <div className="flex items-center gap-3 px-2.5 py-2.5">
          <Avatar name={user.name} className="size-10" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-[15px] font-semibold">{user.name}</span>
            <span className="truncate text-[13px] text-muted-foreground">{user.email}</span>
          </div>
        </div>
        <DropdownMenuSeparator className="-mx-1.5 my-1.5" />
        <DropdownMenuItem
          render={<Link href="/settings" />}
          className="gap-2.5 rounded-lg px-2.5 py-2.5 text-[15px] font-medium"
        >
          <Icon icon={Settings02Icon} className="size-5" />
          ตั้งค่าบัญชี
        </DropdownMenuItem>
        <DropdownMenuSeparator className="-mx-1.5 my-1.5" />
        <DropdownMenuItem
          variant="destructive"
          closeOnClick={false}
          disabled={pending}
          onClick={onSignOut}
          className="gap-2.5 rounded-lg px-2.5 py-2.5 text-[15px] font-medium"
        >
          <Icon icon={pending ? Loading03Icon : Logout01Icon} className={cn("size-5", pending && "animate-spin")} />
          {pending ? "กำลังออกจากระบบ…" : "ออกจากระบบ"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
