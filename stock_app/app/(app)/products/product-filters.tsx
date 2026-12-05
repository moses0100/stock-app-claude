"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FilterRemoveIcon, Search01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STOCK_STATUS_LABEL, STOCK_STATUSES } from "@/lib/stock-status";

const ALL = "__all__";

type Filters = { q: string; category: string; status: string };

export function ProductFilters({ categories, initial }: { categories: string[]; initial: Filters }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(initial.q);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function apply(next: Partial<Filters>) {
    const merged = { ...initial, q, ...next };
    const params = new URLSearchParams();
    if (merged.q.trim()) params.set("q", merged.q.trim());
    if (merged.category) params.set("category", merged.category);
    if (merged.status) params.set("status", merged.status);
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `/products?${qs}` : "/products", { scroll: false }));
  }

  // ค้นหาอัตโนมัติหลังหยุดพิมพ์ 300ms
  function onSearchChange(value: string) {
    setQ(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => apply({ q: value }), 300);
  }

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const categoryItems = [{ value: ALL, label: "ทุกหมวดหมู่" }, ...categories.map((c) => ({ value: c, label: c }))];
  const statusItems = [
    { value: ALL, label: "ทุกสถานะ" },
    ...STOCK_STATUSES.map((s) => ({ value: s, label: STOCK_STATUS_LABEL[s] })),
  ];
  const hasFilter = Boolean(initial.q || initial.category || initial.status);

  return (
    <div className="flex flex-wrap gap-3" aria-busy={pending}>
      <div className="relative flex min-w-0 flex-[2_1_260px] items-center">
        <Icon icon={Search01Icon} className="pointer-events-none absolute left-3.5 text-muted-foreground" />
        <Input
          type="search"
          value={q}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="ค้นหาด้วย SKU หรือชื่อสินค้า"
          aria-label="ค้นหาสินค้า"
          className="h-11 pl-11 text-[15px]"
        />
      </div>

      <Select
        items={categoryItems}
        value={initial.category || ALL}
        onValueChange={(v) => apply({ category: !v || v === ALL ? "" : String(v) })}
      >
        <SelectTrigger size="sm" className="min-w-0 flex-[1_1_180px]" aria-label="กรองตามหมวดหมู่">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {categoryItems.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        items={statusItems}
        value={initial.status || ALL}
        onValueChange={(v) => apply({ status: !v || v === ALL ? "" : String(v) })}
      >
        <SelectTrigger size="sm" className="min-w-0 flex-[1_1_180px]" aria-label="กรองตามสถานะ">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {statusItems.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasFilter ? (
        <Button
          variant="ghost"
          onClick={() => {
            setQ("");
            startTransition(() => router.replace("/products", { scroll: false }));
          }}
        >
          <Icon icon={FilterRemoveIcon} /> ล้างตัวกรอง
        </Button>
      ) : null}
    </div>
  );
}
