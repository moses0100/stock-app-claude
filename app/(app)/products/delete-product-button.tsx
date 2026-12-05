"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Delete02Icon, Loading03Icon, SquareLock02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { deleteProduct } from "@/app/actions/products";
import { cn } from "@/lib/utils";

/**
 * ปุ่มลบสินค้า + dialog ยืนยัน (AC F1-7)
 * - ยังไม่มี transaction: ยืนยันแล้วลบ
 * - มี transaction แล้ว: dialog แจ้งเหตุผลว่าลบไม่ได้ (server ก็ตรวจซ้ำใน deleteProduct)
 * variant="icon" ใช้ในแถวตาราง, "button" ใช้ในหน้ารายละเอียด
 */
export function DeleteProductButton({
  productId,
  sku,
  productName,
  transactionCount,
  variant = "button",
}: {
  productId: number;
  sku: string;
  productName: string;
  transactionCount: number;
  variant?: "icon" | "button";
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const blocked = transactionCount > 0;

  function onConfirm() {
    startTransition(async () => {
      // สำเร็จ = server redirect ไป /products
      const result = await deleteProduct(productId);
      if (result && !result.ok) {
        toast.error(result.error);
        setOpen(false);
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {variant === "icon" ? (
        <AlertDialogTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:bg-danger-soft hover:text-destructive"
              aria-label={`ลบ ${sku}`}
            />
          }
        >
          <Icon icon={Delete02Icon} />
        </AlertDialogTrigger>
      ) : (
        <AlertDialogTrigger
          render={<Button variant="outline" className="text-destructive hover:bg-danger-soft hover:text-destructive" />}
        >
          <Icon icon={Delete02Icon} /> ลบสินค้า
        </AlertDialogTrigger>
      )}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia
            className={cn(blocked ? "bg-warning-soft text-warning" : "bg-danger-soft text-danger-text")}
          >
            <Icon icon={blocked ? SquareLock02Icon : Delete02Icon} size={24} />
          </AlertDialogMedia>
          <AlertDialogTitle>{blocked ? "ลบสินค้านี้ไม่ได้" : "ยืนยันการลบสินค้า"}</AlertDialogTitle>
          <AlertDialogDescription>
            {blocked
              ? `สินค้านี้มีประวัติรับเข้า/เบิกจ่ายแล้ว ${transactionCount.toLocaleString("th-TH")} รายการ ระบบจึงไม่อนุญาตให้ลบเพื่อรักษาประวัติไว้`
              : "สินค้านี้ยังไม่มีประวัติรับเข้า/เบิกจ่าย ลบแล้วกู้คืนไม่ได้"}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="flex flex-col rounded-lg border border-border bg-background px-4 py-3">
          <span className="font-semibold">{productName}</span>
          <span className="text-[13px] text-muted-foreground tabular-nums">{sku}</span>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{blocked ? "ปิด" : "ยกเลิก"}</AlertDialogCancel>
          {blocked ? null : (
            <AlertDialogAction variant="destructive" onClick={onConfirm} disabled={pending}>
              {pending ? <Icon icon={Loading03Icon} className="animate-spin" /> : <Icon icon={Delete02Icon} />}
              ลบสินค้า
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
