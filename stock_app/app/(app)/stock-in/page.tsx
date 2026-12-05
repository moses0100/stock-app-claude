import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/page-header";
import { StockMovementForm } from "@/components/stock-movement-form";
import { listProductOptions } from "@/lib/queries";

export default function StockInPage() {
  return (
    <>
      <PageHeader title="รับสินค้าเข้า" description="บันทึกการรับสินค้าและเพิ่มยอดสต็อกให้อัตโนมัติ" />
      <Suspense fallback={<Skeleton className="h-[520px] w-full rounded-xl" />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  await connection();
  const products = await listProductOptions();
  return (
    <StockMovementForm
      mode="in"
      products={products.map(({ id, sku, name, unit, quantity }) => ({ id, sku, name, unit, quantity }))}
    />
  );
}
