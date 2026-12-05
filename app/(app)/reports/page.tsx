import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  Download04Icon,
  FileEmpty02Icon,
  PackageDeliveredIcon,
  PackageReceiveIcon,
  Undo02Icon,
  Upload04Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/format";
import { REPORT_PERIODS, getMovementReport, getStockValueByCategory, type ReportPeriod } from "@/lib/queries";
import { cn } from "@/lib/utils";

const DEFAULT_PERIOD: ReportPeriod = 30;

function parsePeriod(value: string | string[] | undefined): ReportPeriod {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return (REPORT_PERIODS as readonly number[]).includes(n) ? (n as ReportPeriod) : DEFAULT_PERIOD;
}

export default function ReportsPage({ searchParams }: PageProps<"/reports">) {
  return (
    <>
      <PageHeader title="รายงาน" description="สรุปการรับเข้า-เบิกจ่ายตามช่วงเวลา และมูลค่าสต็อกแยกตามหมวดหมู่" />
      <Suspense fallback={<ReportSkeleton />}>
        <MovementReport searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
        <CategoryValue />
      </Suspense>
    </>
  );
}

// ---------- การเคลื่อนไหวตามช่วงเวลา ----------

async function MovementReport({ searchParams }: Pick<PageProps<"/reports">, "searchParams">) {
  const days = parsePeriod((await searchParams).days);
  const report = await getMovementReport(days);

  return (
    <>
      <PeriodTabs active={days} />

      <section aria-label="สรุปช่วงเวลา" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="รับเข้า (สุทธิ)"
          value={formatNumber(report.inQty)}
          unit="หน่วย"
          icon={PackageReceiveIcon}
          tone="success"
          hint={`${formatNumber(report.inCount)} รายการ`}
        />
        <StatCard
          title="เบิกออก (สุทธิ)"
          value={formatNumber(report.outQty)}
          unit="หน่วย"
          icon={PackageDeliveredIcon}
          tone="warning"
          hint={`${formatNumber(report.outCount)} รายการ`}
        />
        <StatCard
          title="ส่วนต่าง รับเข้า − เบิกออก"
          value={`${report.inQty - report.outQty > 0 ? "+" : ""}${formatNumber(report.inQty - report.outQty)}`}
          unit="หน่วย"
          icon={Download04Icon}
        />
        <StatCard
          title="รายการที่ถูกยกเลิก"
          value={formatNumber(report.voidCount)}
          unit="รายการ"
          icon={Undo02Icon}
          tone="danger"
          hint="ไม่นับรวมในยอดสุทธิ"
        />
      </section>

      <div className="flex flex-wrap items-start gap-6">
        <TopIssued rows={report.topIssued} days={days} />
        <MovementLog rows={report.log} total={report.totalRows} />
      </div>
    </>
  );
}

function PeriodTabs({ active }: { active: ReportPeriod }) {
  return (
    <nav aria-label="ช่วงเวลา" className="flex flex-wrap items-center gap-3">
      <span className="text-sm font-semibold text-muted-foreground">ช่วงเวลา</span>
      <div className="inline-flex rounded-xl border border-border bg-card p-1 shadow-sm">
        {REPORT_PERIODS.map((d) => (
          <Link
            key={d}
            href={d === DEFAULT_PERIOD ? "/reports" : `/reports?days=${d}`}
            aria-current={d === active ? "page" : undefined}
            className={cn(
              "flex h-9 items-center rounded-lg px-4 text-[15px] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              d === active ? "bg-primary font-semibold text-primary-foreground" : "text-foreground hover:bg-accent",
            )}
          >
            {d} วัน
          </Link>
        ))}
      </div>
    </nav>
  );
}

type Report = Awaited<ReturnType<typeof getMovementReport>>;

function TopIssued({ rows, days }: { rows: Report["topIssued"]; days: number }) {
  return (
    <section className="min-w-0 flex-[1_1_380px] rounded-xl border border-border bg-card shadow-sm">
      <div className="border-b border-muted px-5 py-5 sm:px-6">
        <h2 className="text-xl leading-[1.4] font-semibold">สินค้าที่เบิกมากที่สุด</h2>
        <p className="text-sm text-muted-foreground">10 อันดับแรกใน {days} วันที่ผ่านมา</p>
      </div>
      {rows.length === 0 ? (
        <EmptyState>ยังไม่มีการเบิกจ่ายในช่วงเวลานี้</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <Table className="min-w-[380px]">
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>สินค้า</TableHead>
                <TableHead className="text-right">จำนวนเบิก</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r, i) => (
                <TableRow key={r.product.id} className="last:border-0">
                  <TableCell className="text-muted-foreground tabular-nums">{i + 1}</TableCell>
                  <TableCell className="py-3.5 whitespace-normal">
                    <Link
                      href={`/products/${r.product.id}`}
                      className="font-semibold text-foreground hover:text-primary"
                    >
                      {r.product.name}
                    </Link>
                    <div className="text-xs text-muted-foreground tabular-nums">
                      {r.product.sku} · {formatNumber(r.count)} ครั้ง
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {formatNumber(r.quantity)} {r.product.unit}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}

function MovementLog({ rows, total }: { rows: Report["log"]; total: number }) {
  return (
    <section className="min-w-0 flex-[2_1_560px] rounded-xl border border-border bg-card shadow-sm">
      <div className="border-b border-muted px-5 py-5 sm:px-6">
        <h2 className="text-xl leading-[1.4] font-semibold">รายการเคลื่อนไหว</h2>
        <p className="text-sm text-muted-foreground">
          {total > rows.length
            ? `แสดง ${formatNumber(rows.length)} รายการล่าสุด จาก ${formatNumber(total)} รายการ`
            : `ทั้งหมด ${formatNumber(total)} รายการ`}
        </p>
      </div>
      {rows.length === 0 ? (
        <EmptyState>ไม่มีการรับเข้าหรือเบิกจ่ายในช่วงเวลานี้</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow>
                <TableHead>วันที่</TableHead>
                <TableHead>ประเภท</TableHead>
                <TableHead>สินค้า</TableHead>
                <TableHead className="text-right">จำนวน</TableHead>
                <TableHead>หมายเหตุ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((t) => {
                const isIn = t.type === "IN";
                return (
                  <TableRow key={t.id} className={cn("last:border-0", t.isVoided && "text-muted-foreground")}>
                    <TableCell className="text-[13px] text-muted-foreground tabular-nums">
                      {formatDateTime(t.createdAt)}
                    </TableCell>
                    <TableCell>
                      <TypePill isIn={isIn} isVoid={t.isVoid} />
                    </TableCell>
                    <TableCell className="py-3.5 whitespace-normal">
                      <Link
                        href={`/products/${t.product.id}`}
                        className="font-semibold text-foreground hover:text-primary"
                      >
                        {t.product.name}
                      </Link>
                      <div className="text-xs text-muted-foreground tabular-nums">{t.product.sku}</div>
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-semibold tabular-nums",
                        t.isVoided ? "line-through" : t.isVoid ? "text-info" : isIn ? "text-success" : "text-warning",
                      )}
                    >
                      {isIn ? "+" : "−"}
                      {formatNumber(t.quantity)}
                    </TableCell>
                    <TableCell className="max-w-[240px] truncate text-[13px] text-muted-foreground">
                      {t.isVoided ? "ถูกยกเลิกแล้ว" : (t.note ?? "—")}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}

function TypePill({ isIn, isVoid }: { isIn: boolean; isVoid: boolean }) {
  const tone = isVoid
    ? "bg-info-soft text-info"
    : isIn
      ? "bg-success-soft text-success"
      : "bg-warning-soft text-warning";
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-semibold", tone)}>
      <Icon icon={isVoid ? Undo02Icon : isIn ? Download04Icon : Upload04Icon} size={14} strokeWidth={2} />
      {isVoid ? "ยกเลิก" : isIn ? "รับเข้า" : "เบิกออก"}
    </span>
  );
}

// ---------- มูลค่าสต็อกตามหมวดหมู่ ----------

async function CategoryValue() {
  await connection();
  const rows = await getStockValueByCategory();
  const totalValue = rows.reduce((sum, r) => sum + r.value, 0);

  return (
    <section className="min-w-0 rounded-xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-muted px-5 py-5 sm:px-6">
        <div>
          <h2 className="text-xl leading-[1.4] font-semibold">มูลค่าสต็อกตามหมวดหมู่</h2>
          <p className="text-sm text-muted-foreground">คำนวณจากคงเหลือ × ราคาต้นทุน ณ ตอนนี้</p>
        </div>
        <span className="text-[15px] text-muted-foreground">
          รวม <strong className="text-lg font-bold text-foreground tabular-nums">{formatCurrency(totalValue)}</strong>
        </span>
      </div>
      {rows.length === 0 ? (
        <EmptyState>ยังไม่มีสินค้าในระบบ</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <Table className="min-w-[560px]">
            <TableHeader>
              <TableRow>
                <TableHead>หมวดหมู่</TableHead>
                <TableHead className="text-right">จำนวนสินค้า</TableHead>
                <TableHead className="text-right">คงเหลือรวม</TableHead>
                <TableHead className="text-right">มูลค่า</TableHead>
                <TableHead className="w-[28%]">สัดส่วน</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => {
                const share = totalValue > 0 ? r.value / totalValue : 0;
                return (
                  <TableRow key={r.category} className="last:border-0">
                    <TableCell className="font-semibold">
                      <Link
                        href={`/products?category=${encodeURIComponent(r.category)}`}
                        className="text-foreground hover:text-primary"
                      >
                        {r.category}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(r.products)} รายการ</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(r.quantity)}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{formatCurrency(r.value)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${share * 100}%` }} />
                        </div>
                        <span className="w-12 text-right text-[13px] text-muted-foreground tabular-nums">
                          {(share * 100).toLocaleString("th-TH", { maximumFractionDigits: 1 })}%
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center text-muted-foreground">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted">
        <Icon icon={FileEmpty02Icon} size={24} />
      </span>
      {children}
    </div>
  );
}

function ReportSkeleton() {
  return (
    <>
      <Skeleton className="h-11 w-72 rounded-xl" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[132px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-96 rounded-xl" />
    </>
  );
}
