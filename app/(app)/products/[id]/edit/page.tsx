import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { Callout } from "@/components/callout";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/page-header";
import { StockStatusBadge } from "@/components/stock-status-badge";
import { ProductForm } from "@/app/(app)/products/product-form";
import { formatNumber } from "@/lib/format";
import { getProduct, listCategories } from "@/lib/queries";
import { cn, parseId } from "@/lib/utils";

export default function EditProductPage({ params }: PageProps<"/products/[id]/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-[480px] w-full rounded-xl" />}>
      <EditProductForm params={params} />
    </Suspense>
  );
}

async function EditProductForm({ params }: Pick<PageProps<"/products/[id]/edit">, "params">) {
  const id = parseId((await params).id);
  if (!id) notFound();
  const [product, categories] = await Promise.all([getProduct(id), listCategories()]);
  if (!product) notFound();

  return (
    <>
      <Link
        href={`/products/${product.id}`}
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-mb-3 -ml-3 self-start sm:-mb-4")}
      >
        <Icon icon={ArrowLeft01Icon} /> กลับไปหน้าสินค้า
      </Link>
      <PageHeader
        title="แก้ไขสินค้า"
        description={
          <span className="tabular-nums">
            {product.sku} · {product.name}
          </span>
        }
      />
      <ProductForm
        mode="edit"
        productId={product.id}
        categories={categories}
        defaultValues={{
          sku: product.sku,
          name: product.name,
          category: product.category,
          unit: product.unit,
          reorderPoint: String(product.reorderPoint),
          price: product.price.toFixed(2),
        }}
        aside={
          <>
            <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
              <h2 className="text-sm font-semibold text-muted-foreground">คงเหลือปัจจุบัน</h2>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-[34px] leading-[1.2] font-bold tabular-nums">
                  {formatNumber(product.quantity)}
                </span>
                <span className="text-sm text-muted-foreground">{product.unit}</span>
              </div>
              <StockStatusBadge status={product.status} className="self-start" />
            </section>
            <Callout tone="info" title="แก้ไขยอดคงเหลือตรงๆ ไม่ได้">
              <span>
                ยอดคงเหลือเปลี่ยนได้ผ่านหน้า{" "}
                <Link href="/stock-in" className="font-semibold underline underline-offset-4">
                  รับเข้า
                </Link>{" "}
                และ{" "}
                <Link href="/stock-out" className="font-semibold underline underline-offset-4">
                  เบิกจ่าย
                </Link>{" "}
                เท่านั้น เพื่อให้มีประวัติตรวจสอบได้
              </span>
            </Callout>
          </>
        }
      />
    </>
  );
}
