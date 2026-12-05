import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  Alert02Icon,
  CancelCircleIcon,
  Download04Icon,
  PackageIcon,
  Undo02Icon,
  Upload04Icon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { StockStatusBadge } from "@/components/stock-status-badge";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/format";
import { getAlertProducts, getDashboardStats, getRecentTransactions } from "@/lib/queries";
import { cn } from "@/lib/utils";

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="แดชบอร์ด" description="ภาพรวมคลังสินค้า ณ ตอนนี้" />
      <Suspense fallback={<StatsSkeleton />}>
        <Stats />
      </Suspense>
      <div className="flex flex-wrap items-start gap-6">
        <Suspense fallback={<Skeleton className="h-80 min-w-0 flex-[2_1_520px] rounded-xl" />}>
          <ReorderList />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-80 min-w-0 flex-[1_1_320px] rounded-xl" />}>
          <RecentActivity />
        </Suspense>
      </div>
    </>
  );
}

// ---------- การ์ดสรุป 4 ใบ (AC F5-1, F5-2) ----------

async function Stats() {
  await connection();
  const stats = await getDashboardStats();

  return (
    <section aria-label="สรุป" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="สินค้าทั้งหมด" value={formatNumber(stats.total)} unit="รายการ" icon={PackageIcon} href="/products" />
      <StatCard title="มูลค่าสต็อกรวม" value={formatCurrency(stats.stockValue)} icon={Wallet01Icon} />
      <StatCard
        title="สินค้าใกล้หมด"
        value={formatNumber(stats.low)}
        unit="รายการ"
        icon={Alert02Icon}
        tone="warning"
        href="/products?status=low"
      />
      <StatCard
        title="สินค้าหมดสต็อก"
        value={formatNumber(stats.out)}
        unit="รายการ"
        icon={CancelCircleIcon}
        tone="danger"
        href="/products?status=out"
      />
    </section>
  );
}

// ---------- สินค้าที่ควรเติมสต็อก ----------

async function ReorderList() {
  await connection();
  const products = await getAlertProducts(8);

  return (
    <section className="min-w-0 flex-[2_1_520px] rounded-xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-muted px-5 py-5 sm:px-6">
        <h2 className="text-xl leading-[1.4] font-semibold">สินค้าที่ควรเติมสต็อก</h2>
        <Link href="/products" className="text-[15px] font-semibold text-primary hover:text-teal-700">
          ดูทั้งหมด
        </Link>
      </div>
      {products.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center text-muted-foreground">
          <span className="flex size-12 items-center justify-center rounded-full bg-success-soft text-success">
            <Icon icon={PackageIcon} size={24} />
          </span>
          สต็อกทุกรายการอยู่ในระดับปกติ
        </div>
      ) : (
        <Table className="min-w-[520px]">
          <TableHeader>
            <TableRow>
              <TableHead>สินค้า</TableHead>
              <TableHead className="text-right">คงเหลือ</TableHead>
              <TableHead className="text-right">จุดสั่งซื้อ</TableHead>
              <TableHead>สถานะ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((p) => (
              <TableRow key={p.id} className="last:border-0">
                <TableCell className="py-3.5 whitespace-normal">
                  <Link href={`/products/${p.id}`} className="font-semibold text-foreground hover:text-primary">
                    {p.name}
                  </Link>
                  <div className="text-xs text-muted-foreground tabular-nums">{p.sku}</div>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatNumber(p.quantity)} {p.unit}
                </TableCell>
                <TableCell className="text-right text-muted-foreground tabular-nums">
                  {formatNumber(p.reorderPoint)}
                </TableCell>
                <TableCell>
                  <StockStatusBadge status={p.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

// ---------- รายการล่าสุด ----------

async function RecentActivity() {
  await connection();
  const rows = await getRecentTransactions(6);

  return (
    <section className="min-w-0 flex-[1_1_320px] rounded-xl border border-border bg-card shadow-sm">
      <div className="border-b border-muted px-5 py-5 sm:px-6">
        <h2 className="text-xl leading-[1.4] font-semibold">รายการล่าสุด</h2>
      </div>
      {rows.length === 0 ? (
        <p className="px-6 py-12 text-center text-muted-foreground">ยังไม่มีการรับเข้าหรือเบิกจ่าย</p>
      ) : (
        <ul className="flex flex-col px-5 pt-2 pb-3 sm:px-6">
          {rows.map((t) => {
            const isIn = t.type === "IN";
            const tone = t.isVoid
              ? "bg-info-soft text-info"
              : isIn
                ? "bg-success-soft text-success"
                : "bg-warning-soft text-warning";
            const label = t.isVoid ? "ยกเลิกรายการ" : isIn ? "รับเข้า" : "เบิก";
            return (
              <li key={t.id} className="flex items-center gap-3.5 border-b border-muted py-3 last:border-0">
                <span className={cn("flex size-10 flex-none items-center justify-center rounded-lg", tone)}>
                  <Icon icon={t.isVoid ? Undo02Icon : isIn ? Download04Icon : Upload04Icon} />
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${t.product.id}`}
                    className="block truncate text-[15px] font-semibold text-foreground hover:text-primary"
                  >
                    {label} {t.product.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">{formatDateTime(t.createdAt)}</div>
                </div>
                <span
                  className={cn(
                    "text-[15px] font-semibold tabular-nums",
                    t.isVoid ? "text-info" : isIn ? "text-success" : "text-warning",
                  )}
                >
                  {isIn ? "+" : "−"}
                  {formatNumber(t.quantity)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-[132px] rounded-xl" />
      ))}
    </div>
  );
}
