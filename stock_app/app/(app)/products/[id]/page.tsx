import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  Alert02Icon,
  ArrowLeft01Icon,
  Download04Icon,
  PackageIcon,
  PencilEdit01Icon,
  Undo02Icon,
  Upload04Icon,
  Wallet01Icon,
  Money03Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { Callout } from "@/components/callout";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FlashToast } from "@/components/flash-toast";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { StockStatusBadge } from "@/components/stock-status-badge";
import { DeleteProductButton } from "@/app/(app)/products/delete-product-button";
import { VoidButton } from "@/app/(app)/products/[id]/void-button";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/format";
import { getProduct, type ProductDetail } from "@/lib/queries";
import { cn, parseId } from "@/lib/utils";

export default function ProductDetailPage({ params }: PageProps<"/products/[id]">) {
  return (
    <>
      <Link
        href="/products"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-mb-3 -ml-3 self-start sm:-mb-4")}
      >
        <Icon icon={ArrowLeft01Icon} /> กลับไปรายการสินค้า
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <ProductDetailView params={params} />
      </Suspense>
      <Suspense fallback={null}>
        <FlashToast messages={{ created: "บันทึกสินค้าใหม่แล้ว", updated: "บันทึกการแก้ไขแล้ว" }} />
      </Suspense>
    </>
  );
}

async function ProductDetailView({ params }: Pick<PageProps<"/products/[id]">, "params">) {
  const id = parseId((await params).id);
  if (!id) notFound();
  const product = await getProduct(id);
  if (!product) notFound();

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {product.name} <StockStatusBadge status={product.status} className="text-sm" />
          </span>
        }
        description={
          <span className="tabular-nums">
            {product.sku} · หมวด {product.category} · หน่วย {product.unit}
          </span>
        }
        actions={
          <>
            <Link href={`/products/${product.id}/edit`} className={buttonVariants({ variant: "outline" })}>
              <Icon icon={PencilEdit01Icon} /> แก้ไข
            </Link>
            <DeleteProductButton
              productId={product.id}
              sku={product.sku}
              productName={product.name}
              transactionCount={product.transactions.length}
            />
          </>
        }
      />

      {product.status !== "normal" ? (
        <Callout
          tone={product.status === "out" ? "danger" : "warning"}
          icon={Alert02Icon}
          title={product.status === "out" ? "สินค้าหมดสต็อก" : "สินค้าใกล้หมด"}
        >
          <span>
            คงเหลือ {formatNumber(product.quantity)} {product.unit} (จุดสั่งซื้อ {formatNumber(product.reorderPoint)}{" "}
            {product.unit}){" "}
            <Link href="/stock-in" className="font-semibold underline underline-offset-4">
              ไปหน้ารับสินค้าเข้า
            </Link>
          </span>
        </Callout>
      ) : null}

      <section aria-label="สรุปสินค้า" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="คงเหลือ"
          value={formatNumber(product.quantity)}
          unit={product.unit}
          icon={PackageIcon}
          tone={product.status === "out" ? "danger" : product.status === "low" ? "warning" : "success"}
        />
        <StatCard
          title="จุดสั่งซื้อ"
          value={formatNumber(product.reorderPoint)}
          unit={product.unit}
          icon={Alert02Icon}
          tone="warning"
        />
        <StatCard title="ราคาต้นทุน/หน่วย" value={formatCurrency(product.price)} icon={Money03Icon} />
        <StatCard title="มูลค่าคงเหลือ" value={formatCurrency(product.price * product.quantity)} icon={Wallet01Icon} />
      </section>

      <History product={product} />
    </>
  );
}

const TYPE_STYLE = {
  IN: { label: "รับเข้า", icon: Download04Icon, className: "bg-success-soft text-success" },
  OUT: { label: "เบิกออก", icon: Upload04Icon, className: "bg-warning-soft text-warning" },
  VOID: { label: "ยกเลิกรายการ", icon: Undo02Icon, className: "bg-info-soft text-info" },
} as const;

/** ประวัติ transaction เรียงใหม่ → เก่า + ปุ่ม Void (AC F1-8, F4) */
function History({ product }: { product: ProductDetail }) {
  return (
    <section className="rounded-xl border border-border bg-card shadow-sm">
      <div className="flex flex-col gap-1 border-b border-muted px-5 py-5 sm:px-6">
        <h2 className="text-xl leading-[1.4] font-semibold">ประวัติรับเข้า/เบิกจ่าย</h2>
        <p className="text-sm text-muted-foreground">
          เรียงจากใหม่ไปเก่า · แก้ไขหรือลบรายการไม่ได้ ถ้าบันทึกผิดให้กด “ยกเลิก” ระบบจะสร้างรายการประเภทตรงข้ามให้
        </p>
      </div>
      <Table className="min-w-[760px]">
        <TableHeader>
          <TableRow>
            <TableHead className="w-20">เลขที่</TableHead>
            <TableHead>วันที่</TableHead>
            <TableHead>ประเภท</TableHead>
            <TableHead className="text-right">จำนวน</TableHead>
            <TableHead>หมายเหตุ</TableHead>
            <TableHead className="text-right">
              <span className="sr-only">จัดการ</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {product.transactions.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                ยังไม่มีประวัติ เริ่มจากรับสินค้าเข้าที่หน้า{" "}
                <Link href="/stock-in" className="font-semibold text-primary">
                  รับสินค้าเข้า
                </Link>
              </TableCell>
            </TableRow>
          ) : (
            product.transactions.map((t) => {
              const style = TYPE_STYLE[t.isVoid ? "VOID" : t.type];
              const isIn = t.type === "IN";
              return (
                <TableRow key={t.id} className={cn(t.isVoided && "text-muted-foreground")}>
                  <TableCell className="text-muted-foreground tabular-nums">#{t.id}</TableCell>
                  <TableCell className="tabular-nums">{formatDateTime(t.createdAt)}</TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-semibold",
                        style.className,
                      )}
                    >
                      <Icon icon={style.icon} size={14} strokeWidth={2} />
                      {style.label}
                      {t.isVoid ? ` (${isIn ? "+" : "−"})` : null}
                    </span>
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right font-semibold tabular-nums",
                      t.isVoided ? "line-through" : isIn ? "text-success" : "text-warning",
                    )}
                  >
                    {isIn ? "+" : "−"}
                    {formatNumber(t.quantity)}
                  </TableCell>
                  <TableCell className="max-w-[360px] whitespace-normal text-foreground/85">
                    {t.note ?? <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="py-2 text-right">
                    {t.isVoid ? null : t.isVoided ? (
                      <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-[13px] font-medium text-muted-foreground">
                        ถูกยกเลิกแล้ว
                      </span>
                    ) : (
                      <VoidButton
                        transactionId={t.id}
                        type={t.type}
                        quantity={t.quantity}
                        unit={product.unit}
                        productName={product.name}
                        currentQuantity={product.quantity}
                      />
                    )}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-12 w-72" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[132px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}
