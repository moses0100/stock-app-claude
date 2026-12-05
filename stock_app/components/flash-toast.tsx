"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

/**
 * แสดง toast หลัง redirect จาก Server Action เช่น /products/5?created=1
 * แล้วลบ query param ออกจาก URL — ต้องอยู่ใน <Suspense> เพราะ useSearchParams
 */
export function FlashToast({ messages }: { messages: Record<string, string> }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const hit = Object.keys(messages).filter((key) => params.has(key));
    if (hit.length === 0) return;
    hit.forEach((key) => toast.success(messages[key]));
    const next = new URLSearchParams(params);
    hit.forEach((key) => next.delete(key));
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [params, messages, router, pathname]);

  return null;
}
