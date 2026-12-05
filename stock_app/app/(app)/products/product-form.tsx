"use client";

import { useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertCircleIcon, FloppyDiskIcon, Loading03Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createProduct, updateProduct } from "@/app/actions/products";
import { productSchema, toFieldErrors } from "@/lib/validations";

type Values = {
  sku: string;
  name: string;
  category: string;
  unit: string;
  reorderPoint: string;
  price: string;
};

/**
 * ฟอร์มเพิ่ม/แก้ไขสินค้า (AC F1-3..F1-6) — ไม่มีช่อง quantity: ยอดคงเหลือเปลี่ยนผ่านรับเข้า/เบิกจ่ายเท่านั้น
 */
export function ProductForm({
  mode,
  productId,
  defaultValues,
  categories,
  aside,
}: {
  mode: "create" | "edit";
  productId?: number;
  defaultValues: Values;
  categories: string[];
  aside?: ReactNode;
}) {
  const [values, setValues] = useState<Values>(defaultValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  const set = (key: keyof Values) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = productSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }
    startTransition(async () => {
      const result = mode === "create" ? await createProduct(values) : await updateProduct(productId, values);
      // สำเร็จ = server redirect ไปหน้ารายละเอียด (โค้ดด้านล่างจะไม่ทำงาน)
      if (result && !result.ok) {
        setErrors(result.fieldErrors ?? {});
        toast.error(result.error);
      }
    });
  }

  const field = (
    key: keyof Values,
    label: string,
    input: ReactNode,
    opts: { required?: boolean; hint?: ReactNode } = {},
  ) => (
    <div className="flex flex-col gap-2">
      <Label htmlFor={key} className="text-sm font-semibold">
        {label} {opts.required ? <span className="text-danger-text">*</span> : null}
      </Label>
      {input}
      {errors[key] ? (
        <span id={`${key}-error`} className="flex items-center gap-1 text-[13px] font-medium text-danger-text">
          <Icon icon={AlertCircleIcon} size={14} strokeWidth={2} className="flex-none" />
          {errors[key]}
        </span>
      ) : opts.hint ? (
        <span className="text-[13px] text-muted-foreground">{opts.hint}</span>
      ) : null}
    </div>
  );

  const inputProps = (key: keyof Values) => ({
    id: key,
    name: key,
    value: values[key],
    onChange: set(key),
    "aria-invalid": Boolean(errors[key]) || undefined,
    "aria-describedby": errors[key] ? `${key}-error` : undefined,
    disabled: pending,
  });

  const cancelHref = mode === "create" ? "/products" : `/products/${productId}`;

  return (
    <div className="flex flex-wrap items-start gap-6">
      <form
        onSubmit={onSubmit}
        noValidate
        className="flex min-w-0 flex-[2_1_min(560px,100%)] flex-col gap-6 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          {field("sku", "SKU", <Input {...inputProps("sku")} className="tabular-nums" autoComplete="off" />, {
            required: true,
            hint: mode === "create" ? "ระบบเสนอ SKU ถัดไปให้ แก้ไขได้" : undefined,
          })}
          {field("name", "ชื่อสินค้า", <Input {...inputProps("name")} autoFocus={mode === "create"} />, {
            required: true,
          })}
          {field(
            "category",
            "หมวดหมู่",
            <>
              <Input
                {...inputProps("category")}
                list="category-options"
                autoComplete="off"
                placeholder="เลือกหรือพิมพ์หมวดใหม่"
              />
              <datalist id="category-options">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </>,
            { required: true },
          )}
          {field("unit", "หน่วยนับ", <Input {...inputProps("unit")} placeholder="เช่น ชิ้น, กล่อง, รีม" />, {
            required: true,
          })}
          {field(
            "reorderPoint",
            "จุดสั่งซื้อ (เกณฑ์ใกล้หมด)",
            <Input
              {...inputProps("reorderPoint")}
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              className="tabular-nums"
            />,
            { hint: "คงเหลือ ≤ ค่านี้ จะแสดงสถานะ “ใกล้หมด”" },
          )}
          {field(
            "price",
            "ราคาต้นทุน/หน่วย (บาท)",
            <Input
              {...inputProps("price")}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              className="tabular-nums"
            />,
          )}
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-muted pt-6 sm:flex-row sm:justify-end">
          <Link href={cancelHref} className={buttonVariants({ variant: "outline" })}>
            ยกเลิก
          </Link>
          <Button type="submit" disabled={pending}>
            {pending ? <Icon icon={Loading03Icon} className="animate-spin" /> : <Icon icon={FloppyDiskIcon} />}
            {mode === "create" ? "บันทึกสินค้า" : "บันทึกการแก้ไข"}
          </Button>
        </div>
      </form>

      {aside ? <aside className="flex min-w-0 flex-[1_1_min(320px,100%)] flex-col gap-4">{aside}</aside> : null}
    </div>
  );
}
