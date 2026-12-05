"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loading03Icon, Undo02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { Callout } from "@/components/callout";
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
import { voidTransactionAction } from "@/app/actions/stock";
import { formatNumber } from "@/lib/format";

/**
 * ยกเลิกรายการ (Void) = สร้าง transaction ประเภทตรงข้าม note "VOID #id" (AC F4-1)
 * dialog แสดงยอดก่อน → หลัง และเตือนล่วงหน้าถ้า void IN แล้วจะติดลบ (server ตรวจซ้ำเสมอ, AC F4-2)
 */
export function VoidButton({
  transactionId,
  type,
  quantity,
  unit,
  productName,
  currentQuantity,
}: {
  transactionId: number;
  type: "IN" | "OUT";
  quantity: number;
  unit: string;
  productName: string;
  currentQuantity: number;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const after = currentQuantity + (type === "IN" ? -quantity : quantity);
  const wouldGoNegative = after < 0;
  const original = `${type === "IN" ? "รับเข้า" : "เบิกออก"} ${formatNumber(quantity)} ${unit}`;

  function onConfirm() {
    startTransition(async () => {
      const result = await voidTransactionAction(transactionId);
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
      setOpen(false);
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="ghost" size="sm" aria-label={`ยกเลิกรายการ #${transactionId}`} />}>
        <Icon icon={Undo02Icon} /> ยกเลิก
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-info-soft text-info">
            <Icon icon={Undo02Icon} size={24} />
          </AlertDialogMedia>
          <AlertDialogTitle>ยกเลิกรายการ #{transactionId}?</AlertDialogTitle>
          <AlertDialogDescription>
            ระบบจะสร้างรายการ{type === "IN" ? "เบิกออก" : "รับเข้า"}จำนวนเท่ากันพร้อมหมายเหตุ “VOID #{transactionId}”
            รายการเดิมยังอยู่ในประวัติ และยกเลิกซ้ำไม่ได้
          </AlertDialogDescription>
        </AlertDialogHeader>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg border border-border bg-background px-4 py-3 text-sm">
          <dt className="text-muted-foreground">สินค้า</dt>
          <dd className="font-semibold">{productName}</dd>
          <dt className="text-muted-foreground">รายการเดิม</dt>
          <dd className="tabular-nums">{original}</dd>
          <dt className="text-muted-foreground">คงเหลือ</dt>
          <dd className="font-semibold tabular-nums">
            {formatNumber(currentQuantity)} → {wouldGoNegative ? "—" : formatNumber(after)} {unit}
          </dd>
        </dl>

        {wouldGoNegative ? (
          <Callout tone="danger">
            ยกเลิกไม่ได้: คงเหลือ {formatNumber(currentQuantity)} {unit} น้อยกว่าจำนวนที่รับเข้า {formatNumber(quantity)} {unit}{" "}
            (สินค้าถูกเบิกไปแล้ว)
          </Callout>
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>ไม่ใช่</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={pending || wouldGoNegative}>
            {pending ? <Icon icon={Loading03Icon} className="animate-spin" /> : <Icon icon={Undo02Icon} />}
            ยืนยันยกเลิกรายการ
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
