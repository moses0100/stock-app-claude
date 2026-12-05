import Link from "next/link";
import { Suspense } from "react";
import { Add01Icon, PencilEdit01Icon, PackageIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FlashToast } from "@/components/flash-toast";
import { PageHeader } from "@/components/page-header";
import { StockStatusBadge } from "@/components/stock-status-badge";
import { ProductFilters } from "@/app/(app)/products/product-filters";
import { DeleteProductButton } from "@/app/(app)/products/delete-product-button";
import { formatCurrency, formatNumber } from "@/lib/format";
import { countProducts, listCategories, listProducts } from "@/lib/queries";
import { isStockStatus } from "@/lib/stock-status";
import { cn } from "@/lib/utils";

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <>
      <PageHeader
        title="รายการสินค้า"
        description="จัดการข้อมูลสินค้าและดูยอดคงเหลือ"
        actions={
          <Link href="/products/new" className={buttonVariants()}>
            <Icon icon={Add01Icon} /> เพิ่มสินค้า
          </Link>
        }
      />
      <Suspense fallback={<Skeleton className="h-[480px] w-full rounded-xl" />}>
        <ProductsContent searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <FlashToast messages={{ deleted: "ลบสินค้าแล้ว" }} />
      </Suspense>
    </>
  );
}

function first(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
}

async function ProductsContent({ searchParams }: Pick<PageProps<"/products">, "searchParams">) {
  const sp = await searchParams;
  const q = first(sp.q);
  const category = first(sp.category);
  const rawStatus = first(sp.status);
  const status = isStockStatus(rawStatus) ? rawStatus : undefined;

  const [products, categories, total] = await Promise.all([
    listProducts({ q, category, status }),
    listCategories(),
    countProducts(),
  ]);
  const filtered = Boolean(q || category || status);

  return (
    <section className="rounded-xl border border-border bg-card shadow-sm">
      <div className="border-b border-muted px-4 py-4 sm:px-5">
        <ProductFilters
          // ไม่ใส่ q ใน key เพื่อไม่ให้ช่องค้นหา remount (เสีย focus) ระหว่างพิมพ์
          key={`${category ?? ""}|${status ?? ""}`}
          categories={categories}
          initial={{ q: q ?? "", category: category ?? "", status: status ?? "" }}
        />
      </div>

      <Table className="min-w-[900px]">
        <TableHeader>
          <TableRow>
            <TableHead>SKU</TableHead>
            <TableHead>ชื่อสินค้า</TableHead>
            <TableHead>หมวดหมู่</TableHead>
            <TableHead>หน่วย</TableHead>
            <TableHead className="text-right">คงเหลือ</TableHead>
            <TableHead className="text-right">ราคา/หน่วย</TableHead>
            <TableHead>สถานะ</TableHead>
            <TableHead className="text-right">จัดการ</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={8} className="py-14">
                <div className="flex flex-col items-center gap-3 text-center text-muted-foreground">
                  <span className="flex size-12 items-center justify-center rounded-full bg-accent text-primary">
                    <Icon icon={PackageIcon} size={24} />
                  </span>
                  {filtered ? "ไม่พบสินค้าที่ตรงกับเงื่อนไข" : "ยังไม่มีสินค้า เริ่มจากกด “เพิ่มสินค้า”"}
                </div>
              </TableCell>
            </TableRow>
          ) : (
            products.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="text-muted-foreground tabular-nums">{p.sku}</TableCell>
                <TableCell className="whitespace-normal">
                  <Link
                    href={`/products/${p.id}`}
                    className="font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline"
                  >
                    {p.name}
                  </Link>
                </TableCell>
                <TableCell className="text-foreground/85">{p.category}</TableCell>
                <TableCell className="text-foreground/85">{p.unit}</TableCell>
                <TableCell
                  className={cn("text-right font-semibold tabular-nums", p.status === "out" && "text-danger-text")}
                >
                  {formatNumber(p.quantity)}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatCurrency(p.price)}</TableCell>
                <TableCell>
                  <StockStatusBadge status={p.status} />
                </TableCell>
                <TableCell className="py-2">
                  <div className="flex justify-end gap-1">
                    <Link
                      href={`/products/${p.id}/edit`}
                      aria-label={`แก้ไข ${p.sku}`}
                      className={cn(
                        buttonVariants({ variant: "ghost", size: "icon" }),
                        "text-foreground/80 hover:bg-muted hover:text-foreground",
                      )}
                    >
                      <Icon icon={PencilEdit01Icon} />
                    </Link>
                    <DeleteProductButton
                      variant="icon"
                      productId={p.id}
                      sku={p.sku}
                      productName={p.name}
                      transactionCount={p.transactionCount}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="border-t border-muted px-5 py-3.5 text-sm text-muted-foreground sm:px-6">
        แสดง {formatNumber(products.length)} จาก {formatNumber(total)} รายการ
      </div>
    </section>
  );
}
