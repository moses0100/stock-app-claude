import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { Callout } from "@/components/callout";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/page-header";
import { ProductForm } from "@/app/(app)/products/product-form";
import { getNextSku, listCategories } from "@/lib/queries";
import { cn } from "@/lib/utils";

export default function NewProductPage() {
  return (
    <>
      <Link
        href="/products"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-mb-3 -ml-3 self-start sm:-mb-4")}
      >
        <Icon icon={ArrowLeft01Icon} /> กลับไปรายการสินค้า
      </Link>
      <PageHeader title="เพิ่มสินค้า" description="กรอกข้อมูลสินค้าใหม่ ระบบเสนอ SKU ถัดไปให้อัตโนมัติ" />
      <Suspense fallback={<Skeleton className="h-[420px] w-full rounded-xl" />}>
        <NewProductForm />
      </Suspense>
    </>
  );
}

async function NewProductForm() {
  await connection();
  const [sku, categories] = await Promise.all([getNextSku(), listCategories()]);
  return (
    <ProductForm
      mode="create"
      categories={categories}
      defaultValues={{ sku, name: "", category: "", unit: "", reorderPoint: "0", price: "0" }}
      aside={
        <Callout tone="info" title="ยอดคงเหลือเริ่มต้นเป็น 0">
          <span>
            หลังบันทึกสินค้าแล้ว เพิ่มสต็อกได้ที่หน้า{" "}
            <Link href="/stock-in" className="font-semibold underline underline-offset-4">
              รับสินค้าเข้า
            </Link>
          </span>
        </Callout>
      }
    />
  );
}
