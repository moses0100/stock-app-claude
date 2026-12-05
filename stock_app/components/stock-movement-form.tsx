"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Add01Icon,
  AlertCircleIcon,
  Delete02Icon,
  Download04Icon,
  Loading03Icon,
  Upload04Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { stockInAction, stockOutAction } from "@/app/actions/stock";
import { formatNumber } from "@/lib/format";
import { stockInSchema, stockOutSchema, toFieldErrors } from "@/lib/validations";
import { cn } from "@/lib/utils";

export type ProductOption = { id: number; sku: string; name: string; unit: string; quantity: number };

type Line = { key: number; productId: string; quantity: string };

type Mode = "in" | "out";

type HeaderField = { key: string; label: string; placeholder: string; required?: boolean; wide?: boolean };

const HEADER_FIELDS: Record<Mode, HeaderField[]> = {
  in: [
    { key: "supplier", label: "Supplier", placeholder: "เช่น ชื่อซัพพลายเออร์ หรือเลขที่ใบสั่งซื้อ" },
    { key: "note", label: "หมายเหตุ", placeholder: "รายละเอียดเพิ่มเติม" },
  ],
  out: [
    { key: "requester", label: "ผู้เบิก", placeholder: "ชื่อผู้เบิก", required: true },
    { key: "department", label: "แผนก", placeholder: "เช่น ฝ่ายผลิต" },
    { key: "purpose", label: "วัตถุประสงค์", placeholder: "เบิกไปใช้ทำอะไร", wide: true },
  ],
};

const TEXT: Record<Mode, { qtyLabel: string; submit: string; total: string; fail: string }> = {
  in: { qtyLabel: "จำนวน", submit: "ยืนยันรับเข้า", total: "รวมที่รับเข้า", fail: "บันทึกรับเข้าไม่สำเร็จ" },
  out: { qtyLabel: "จำนวนที่เบิก", submit: "ยืนยันการเบิก", total: "รวมที่เบิก", fail: "บันทึกเบิกจ่ายไม่สำเร็จ" },
};

let nextKey = 1;
const newLine = (): Line => ({ key: nextKey++, productId: "", quantity: "" });

/** แยกข้อความ error จาก server: บรรทัดแรกเป็นหัวข้อ ที่เหลือ ("• ...") เป็นรายละเอียด */
function splitError(message: string) {
  const [first, ...rest] = message.split("\n");
  return {
    title: first.replace(/:$/, ""),
    details: rest.map((l) => l.replace(/^•\s*/, "")).filter(Boolean),
  };
}

export function StockMovementForm({ mode, products }: { mode: Mode; products: ProductOption[] }) {
  const [header, setHeader] = useState<Record<string, string>>({});
  const [lines, setLines] = useState<Line[]>(() => [newLine()]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const text = TEXT[mode];

  const byId = useMemo(() => new Map(products.map((p) => [String(p.id), p])), [products]);
  const items = useMemo(
    () => products.map((p) => ({ value: String(p.id), label: `${p.sku} · ${p.name} (${p.unit})` })),
    [products],
  );

  const clearError = (key: string) =>
    setErrors((e) => {
      if (!(key in e)) return e;
      const next = { ...e };
      delete next[key];
      return next;
    });

  function updateLine(index: number, patch: Partial<Line>) {
    setLines((ls) => ls.map((l, i) => (i === index ? { ...l, ...patch } : l)));
    Object.keys(patch).forEach((k) => clearError(`lines.${index}.${k}`));
    setServerError(null);
  }

  function removeLine(index: number) {
    setLines((ls) => (ls.length === 1 ? ls : ls.filter((_, i) => i !== index)));
    setErrors({});
    setServerError(null);
  }

  // ---------- เตือนฝั่ง client ทันที (AC F2-2, F3-2) ----------
  const chosenCount = new Map<string, number>();
  lines.forEach((l) => l.productId && chosenCount.set(l.productId, (chosenCount.get(l.productId) ?? 0) + 1));

  const qtyOf = (l: Line) => {
    const n = Number(l.quantity);
    return l.quantity !== "" && Number.isInteger(n) && n > 0 ? n : null;
  };
  const overLimit = (l: Line) => {
    const p = byId.get(l.productId);
    const qty = qtyOf(l);
    return mode === "out" && p !== undefined && qty !== null && qty > p.quantity;
  };
  const overLines = lines.filter(overLimit);
  const hasOverLimit = overLines.length > 0;

  // ---------- สรุปรายการ (แผงขวา) ----------
  const summary = lines.flatMap((l) => {
    const p = byId.get(l.productId);
    const qty = qtyOf(l);
    if (!p || qty === null) return [];
    return [{ key: l.key, product: p, qty, after: p.quantity + (mode === "in" ? qty : -qty), over: overLimit(l) }];
  });
  const totalQty = summary.reduce((sum, s) => sum + s.qty, 0);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    const payload = {
      ...header,
      lines: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
    };
    const parsed = (mode === "in" ? stockInSchema : stockOutSchema).safeParse(payload);
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error));
      return;
    }
    if (hasOverLimit) return; // ปุ่มถูกปิดอยู่แล้ว กันกด Enter

    startTransition(async () => {
      const result = mode === "in" ? await stockInAction(payload) : await stockOutAction(payload);
      if (result.ok) {
        toast.success(result.message);
        setHeader({});
        setLines([newLine()]);
        setErrors({});
      } else {
        setErrors(result.fieldErrors ?? {});
        setServerError(result.error);
        toast.error(text.fail);
      }
    });
  }

  if (products.length === 0) {
    return (
      <Callout tone="info" title="ยังไม่มีสินค้าในระบบ" className="max-w-xl">
        <span>
          กรุณา{" "}
          <Link href="/products/new" className="font-semibold underline underline-offset-4">
            เพิ่มสินค้า
          </Link>{" "}
          ก่อนบันทึกรายการ
        </span>
      </Callout>
    );
  }

  const serverErr = serverError ? splitError(serverError) : null;

  return (
    <div className="flex flex-wrap items-start gap-6">
      <form
        onSubmit={onSubmit}
        noValidate
        className="flex min-w-0 flex-[2_1_min(560px,100%)] flex-col gap-6 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6"
      >
        {/* ข้อมูลเอกสาร → เก็บใน note */}
        <div className="grid gap-4 sm:grid-cols-2">
          {HEADER_FIELDS[mode].map((f) => (
            <div key={f.key} className={cn("flex flex-col gap-2", f.wide && "sm:col-span-2")}>
              <Label htmlFor={f.key} className="text-sm font-semibold">
                {f.label}{" "}
                {f.required ? (
                  <span className="text-danger-text">*</span>
                ) : (
                  <span className="font-normal text-muted-foreground">(ไม่บังคับ)</span>
                )}
              </Label>
              <Input
                id={f.key}
                value={header[f.key] ?? ""}
                placeholder={f.placeholder}
                disabled={pending}
                required={f.required}
                aria-invalid={Boolean(errors[f.key]) || undefined}
                aria-describedby={errors[f.key] ? `${f.key}-error` : undefined}
                onChange={(e) => {
                  setHeader((h) => ({ ...h, [f.key]: e.target.value }));
                  clearError(f.key);
                }}
              />
              {errors[f.key] ? <FieldError id={`${f.key}-error`}>{errors[f.key]}</FieldError> : null}
            </div>
          ))}
        </div>

        {/* รายการสินค้า */}
        <fieldset className="flex min-w-0 flex-col gap-3">
          <legend className="mb-3 text-sm font-semibold">รายการสินค้า</legend>

          {lines.map((line, i) => {
            const product = byId.get(line.productId);
            const duplicate = line.productId !== "" && (chosenCount.get(line.productId) ?? 0) > 1;
            const over = overLimit(line);
            const productError = errors[`lines.${i}.productId`] ?? (duplicate ? "เลือกสินค้าซ้ำในใบเดียวกันไม่ได้" : undefined);
            const qtyError = errors[`lines.${i}.quantity`] ?? (over ? "เกินคงเหลือ" : undefined);
            const qtyId = `qty-${line.key}`;

            return (
              <div key={line.key} className="flex flex-wrap items-start gap-3">
                <div className="flex min-w-0 flex-[3_1_260px] flex-col gap-1.5">
                  <span className="text-[13px] text-muted-foreground" aria-hidden="true">
                    สินค้า
                  </span>
                  <Select
                    items={items}
                    value={line.productId || null}
                    onValueChange={(v) => updateLine(i, { productId: v ? String(v) : "" })}
                    disabled={pending}
                  >
                    <SelectTrigger
                      className="w-full"
                      aria-label={`สินค้าบรรทัดที่ ${i + 1}`}
                      aria-invalid={Boolean(productError) || undefined}
                    >
                      <SelectValue placeholder="เลือกสินค้า" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          {p.sku} · {p.name} ({p.unit})
                          <span className="ml-auto pl-3 text-xs text-muted-foreground tabular-nums">
                            คงเหลือ {formatNumber(p.quantity)}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {productError ? (
                    <FieldError>{productError}</FieldError>
                  ) : product ? (
                    <span
                      className={cn(
                        "text-[13px] text-muted-foreground tabular-nums",
                        over && "font-medium text-danger-text",
                      )}
                    >
                      {mode === "in" ? "คงเหลือปัจจุบัน" : "คงเหลือ"} {formatNumber(product.quantity)} {product.unit}
                    </span>
                  ) : null}
                </div>

                <div className="flex min-w-0 flex-[1_1_120px] flex-col gap-1.5">
                  <Label htmlFor={qtyId} className="text-[13px] font-normal text-muted-foreground">
                    {text.qtyLabel}
                  </Label>
                  <Input
                    id={qtyId}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    placeholder="0"
                    value={line.quantity}
                    onChange={(e) => updateLine(i, { quantity: e.target.value })}
                    aria-invalid={Boolean(qtyError) || undefined}
                    aria-describedby={qtyError ? `${qtyId}-error` : undefined}
                    disabled={pending}
                    className="tabular-nums"
                  />
                  {qtyError ? <FieldError id={`${qtyId}-error`}>{qtyError}</FieldError> : null}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="icon-lg"
                  onClick={() => removeLine(i)}
                  disabled={pending || lines.length === 1}
                  aria-label={`ลบบรรทัดที่ ${i + 1}`}
                  className="mt-7 flex-none text-destructive hover:bg-danger-soft hover:text-destructive"
                >
                  <Icon icon={Delete02Icon} />
                </Button>
              </div>
            );
          })}
          {errors.lines ? <FieldError>{errors.lines}</FieldError> : null}

          <Button
            type="button"
            variant="outline"
            onClick={() => setLines((ls) => [...ls, newLine()])}
            disabled={pending}
            className="self-start border-dashed px-4 text-primary"
          >
            <Icon icon={Add01Icon} /> เพิ่มบรรทัด
          </Button>
        </fieldset>

        <Button type="submit" size="lg" disabled={pending || hasOverLimit} className="w-full">
          {pending ? (
            <Icon icon={Loading03Icon} className="animate-spin" />
          ) : (
            <Icon icon={mode === "in" ? Download04Icon : Upload04Icon} />
          )}
          {text.submit}
        </Button>
      </form>

      <aside className="flex min-w-0 flex-[1_1_min(320px,100%)] flex-col gap-4">
        {hasOverLimit ? (
          <Callout tone="danger" role="alert" title="เบิกไม่ได้ทั้งใบ">
            {overLines.map((l) => {
              const p = byId.get(l.productId)!;
              return (
                <span key={l.key}>
                  {p.name} ({p.sku}) คงเหลือ {formatNumber(p.quantity)} {p.unit} แต่ต้องการเบิก{" "}
                  {formatNumber(Number(l.quantity))} {p.unit}
                </span>
              );
            })}
          </Callout>
        ) : null}

        {serverErr ? (
          <Callout tone="danger" role="alert" title={serverErr.title}>
            {serverErr.details.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </Callout>
        ) : null}

        <section className="flex flex-col gap-5 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
          <h2 className="text-xl leading-[1.4] font-semibold">สรุปรายการ</h2>
          {summary.length === 0 ? (
            <p className="text-sm text-muted-foreground">เลือกสินค้าและกรอกจำนวน เพื่อดูยอดก่อน → หลังบันทึก</p>
          ) : (
            <ul className="flex flex-col gap-3.5">
              {summary.map((s) => (
                <li key={s.key} className="flex flex-col gap-0.5">
                  <div className="flex justify-between gap-3 text-[15px]">
                    <span className="font-semibold">{s.product.name}</span>
                    <span
                      className={cn(
                        "font-semibold tabular-nums",
                        mode === "in" ? "text-success" : s.over ? "text-danger-text" : "text-warning",
                      )}
                    >
                      {mode === "in" ? "+" : "−"}
                      {formatNumber(s.qty)}
                    </span>
                  </div>
                  <span
                    className={cn(
                      "text-[13px] text-muted-foreground tabular-nums",
                      s.over && "font-medium text-danger-text",
                    )}
                  >
                    {s.product.sku} ·{" "}
                    {s.over
                      ? `คงเหลือไม่พอ (${formatNumber(s.product.quantity)} ${s.product.unit})`
                      : `${formatNumber(s.product.quantity)} → ${formatNumber(s.after)} ${s.product.unit}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="h-px bg-border" />
          <div className="flex justify-between text-[15px]">
            <span className="text-muted-foreground">จำนวนบรรทัด</span>
            <span className="font-semibold tabular-nums">{formatNumber(lines.length)}</span>
          </div>
          <div className="flex justify-between text-[15px]">
            <span className="text-muted-foreground">{text.total}</span>
            <span className="font-bold text-primary tabular-nums">{formatNumber(totalQty)}</span>
          </div>
          {mode === "in" ? (
            <Callout tone="info">ระบบบันทึกทุกบรรทัดใน Transaction เดียว หากบรรทัดใดผิดพลาดจะยกเลิกทั้งหมด</Callout>
          ) : (
            <Callout tone="info">ถ้ามีรายการใดสต็อกไม่พอ ระบบจะปฏิเสธทั้งใบและไม่ตัดสต็อกเลย</Callout>
          )}
        </section>
      </aside>
    </div>
  );
}

function FieldError({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <span id={id} className="flex items-center gap-1 text-[13px] font-medium text-danger-text">
      <Icon icon={AlertCircleIcon} size={14} strokeWidth={2} className="flex-none" />
      {children}
    </span>
  );
}
