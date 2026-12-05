import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/page-header";
import { StockMovementForm } from "@/components/stock-movement-form";
import { listProductOptions } from "@/lib/queries";

export default function StockOutPage() {
  return (
    <>
      <PageHeader title="เบิกจ่ายสินค้า" description="บันทึกการเบิก ระบบจะไม่อนุญาตให้เบิกเกินยอดคงเหลือ" />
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
      mode="out"
      products={products.map(({ id, sku, name, unit, quantity }) => ({ id, sku, name, unit, quantity }))}
    />
  );
}
