---
description: สร้าง CRUD ครบชุด (action + Zod + query + หน้า list + ฟอร์ม dialog) จาก Prisma model
argument-hint: <ชื่อ Prisma model เช่น Supplier>
---

Model ที่ต้องสร้าง CRUD: **$ARGUMENTS**

## บริบท (อ่านก่อนเขียนโค้ด)

- Schema: @prisma/schema.prisma
- กฎโปรเจกต์: @CLAUDE.md
- ตัวอย่างที่ใช้เป็นแบบ: `app/actions/products.ts`, `app/(app)/products/page.tsx`, `lib/validations.ts`, `lib/queries.ts`, `lib/action-result.ts`
- อ่าน `node_modules/next/dist/docs/` ส่วนที่เกี่ยวข้องก่อนใช้ API ของ Next.js (Next 16 + `cacheComponents: true`)

ในคำสั่งนี้ `<model>` = ชื่อ model ตัวพิมพ์เล็ก (เช่น `Supplier` → `supplier`) และ `<Model>` = ชื่อเดิม

## ขั้นที่ 0 — ตรวจก่อนเริ่ม (หยุดและแจ้งผู้ใช้ถ้าข้อใดไม่ผ่าน)

1. ต้องมี `model $ARGUMENTS` ใน schema ถ้าไม่มีให้บอกชื่อ model ที่มีอยู่แล้วหยุด
2. ห้ามสร้าง CRUD ให้ `StockTransaction` (แก้/ลบไม่ได้ ใช้ Void ผ่าน `lib/stock-service.ts`) และ model ของ Better Auth (`User`, `Session`, `Account`, `Verification`)
3. ถ้ามีไฟล์ปลายทางอยู่แล้ว ห้ามเขียนทับ ให้ถามผู้ใช้ก่อน
4. สรุปให้ผู้ใช้เห็น: ฟิลด์ที่จะอยู่ในฟอร์ม, ฟิลด์ที่ตัดออก, มี `deletedAt` หรือไม่ (soft/hard delete) และรายชื่อไฟล์ที่จะสร้าง/แก้

ฟิลด์ที่**ไม่ใส่ในฟอร์ม**: `id`, `createdAt`, `updatedAt`, `deletedAt`, ฟิลด์ relation (object/list) และ `quantity` ของ `Product` (เปลี่ยนผ่าน stock-service เท่านั้น)

## ขั้นที่ 1 — Zod schema ใน `lib/validations.ts`

- เพิ่ม `<model>Schema` (และ `export type <Model>Input = z.infer<...>`) ต่อท้ายไฟล์ ใช้ร่วมกันทั้ง client และ server
- map ชนิด Prisma → Zod: `String` → `z.string().trim().min(1, "...")`, `String?` → optional/nullable, `Int` → `z.coerce.number().int()`, `Decimal` → `z.coerce.number()` (เช็กทศนิยม 2 ตำแหน่ง), `Boolean` → `z.boolean()`, `DateTime` → `z.coerce.date()`, enum → `z.enum([...])`
- ข้อความ error เป็นภาษาไทย ใช้ `toFieldErrors` ที่มีอยู่แล้ว

## ขั้นที่ 2 — Read query ใน `lib/queries.ts`

- เพิ่ม `list<Model>s()` และ `get<Model>(id)` ตามรูปแบบเดิมของไฟล์
- ถ้า model มี `deletedAt` ให้ใส่ `where: { deletedAt: null }` **ทุก** query
- แปลง `Decimal` → `number` ก่อน return (ส่งข้าม Server → Client Component ไม่ได้)

## ขั้นที่ 3 — Server Actions ใน `app/actions/<model>.ts`

- บรรทัดแรกเป็น `"use server"`
- export `create<Model>`, `update<Model>`, `delete<Model>` รับ `input: unknown` แล้ว `safeParse` ด้วย schema จากขั้นที่ 1 (id ใช้ `z.coerce.number().int().positive()` ถ้า id เป็น Int)
- คืนค่า `Promise<ActionResult<...>>` โดย `import type { ActionResult } from "@/lib/action-result"`
- delete:
  - มี `deletedAt` → soft delete: `update({ data: { deletedAt: new Date() } })`
  - ไม่มี → hard delete และดัก `Prisma.PrismaClientKnownRequestError` code `P2003` (ติด FK `onDelete: Restrict`) คืนข้อความไทยที่อ่านเข้าใจ
- ดัก `P2002` (unique ซ้ำ) เป็นข้อความไทยระบุฟิลด์
- หลัง mutation สำเร็จทุกครั้ง: `revalidatePath("/", "layout")` (เหมือน `revalidateAll()` ใน `app/actions/products.ts` เพราะ sidebar badge อยู่ใน layout)
- error ที่ไม่คาดคิด: `console.error` แล้วคืน `"เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง"`

## ขั้นที่ 4 — หน้า list ที่ `app/(app)/<model>/page.tsx`

- เป็น Server Component อยู่ใต้ route group `(app)` ซึ่ง `app/(app)/layout.tsx` ครอบ `AppShell` ให้อยู่แล้ว **ห้ามครอบ `AppShell` ซ้ำในหน้า**
- **ห้ามใส่ `export const dynamic = "force-dynamic"`** — โปรเจกต์เปิด `cacheComponents` ซึ่งไม่รองรับ route segment config นี้ ให้ทำหน้าให้ dynamic ด้วยการแยกส่วนที่อ่าน DB/`searchParams` เป็น async component แล้วครอบด้วย `<Suspense fallback={<Skeleton .../>}>` แบบ `app/(app)/products/page.tsx`
- ใช้ `PageHeader` (ปุ่ม "เพิ่ม..." เปิด dialog), `Table` จาก `components/ui/table` ภายใน container `overflow-x-auto`, ไอคอนผ่าน `components/icon` (Hugeicons) และ format ตัวเลข/เงิน/วันที่ผ่าน `lib/format.ts`
- แสดงสถานะว่างเมื่อไม่มีข้อมูล

## ขั้นที่ 5 — ฟอร์ม dialog ใน `components/<model>/`

- `<model>-form-dialog.tsx` (`"use client"`): ใช้ `Dialog` จาก `components/ui/dialog` (Base UI) ใช้ทั้งสร้างและแก้ไข (รับ `initial` เป็น optional)
- validate ฝั่ง client ด้วย `<model>Schema` ตัวเดียวกับ server แสดง `fieldErrors` ใต้ช่อง และแจ้งผลด้วย toast (`sonner`)
- `<model>-delete-button.tsx`: ยืนยันด้วย `AlertDialog` ก่อนเรียก `delete<Model>`
- ปิด dialog และรีเซ็ตฟอร์มเมื่อสำเร็จ ปุ่ม submit disabled ระหว่าง pending (`useTransition`)

## ขั้นที่ 6 — เมนู

เพิ่มลิงก์ไปหน้าใหม่ใน sidebar ของ `components/layout/` (ข้อความเมนูภาษาไทย ไอคอน Hugeicons)

## กฎที่ต้องทำตามทุกไฟล์

- Code style: ตาม Prettier ของโปรเจกต์ (`.prettierrc.json`) — hook PostToolUse จะ format ให้อัตโนมัติ ไม่ต้องจัดเอง
- สี: ใช้ design token จาก `app/globals.css` เท่านั้น (`bg-primary`, `text-muted-foreground`, `border-border`, `text-destructive` ฯลฯ) **ห้าม hardcode hex** หรือ arbitrary color อย่าง `bg-[#...]`
- UI และ error ภาษาไทยทั้งหมด ชื่อแอปบน UI คือ "Genius Stock"
- import Prisma types จาก `@/lib/generated/prisma/client` ไม่ใช่ `@prisma/client`

## ขั้นสุดท้าย — ตรวจ

รัน `pnpm typecheck && pnpm lint` แล้วแก้จนผ่าน จากนั้นสรุปไฟล์ที่สร้าง/แก้ และสิ่งที่ผู้ใช้ต้องทำต่อ (เช่น ถ้า model ยังไม่มี migration ให้รัน `pnpm db:migrate --name <ชื่อ>`)
