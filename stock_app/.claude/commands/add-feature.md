---
description: วิเคราะห์ผลกระทบของฟีเจอร์ใหม่ → แสดง plan เป็น checklist → รอยืนยัน → ลงมือ
argument-hint: <ชื่อฟีเจอร์ เช่น "Export CSV" หรือ "ตาราง Supplier">
---

ฟีเจอร์ที่ต้องการ: **$ARGUMENTS**

## บริบท

- Schema: @prisma/schema.prisma
- กฎโปรเจกต์: @CLAUDE.md
- สเปก + Acceptance Criteria: @docs/spec.md

## ขั้นที่ 1 — วิเคราะห์ (ยังไม่แก้ไฟล์ใดๆ)

1. หาว่าฟีเจอร์นี้ตรงกับ AC / Phase / Backlog ข้อไหนใน `docs/spec.md` ถ้าไม่มีในสเปกให้บอกชัดเจน
2. ระบุ model ที่กระทบ แยกเป็น
   - model ที่ต้อง **เพิ่ม/แก้ฟิลด์** (ต้องสร้าง migration ด้วย `pnpm db:migrate --name <ชื่อ>`)
   - model ที่แค่ **อ่าน/เขียนข้อมูล** โดยไม่เปลี่ยน schema
3. เช็กความเสี่ยงต่อกฎธุรกิจใน `CLAUDE.md`: `quantity` ติดลบ, การเปลี่ยน `quantity` นอก `lib/stock-service.ts`, race condition ของ Stock Out, การแก้/ลบ transaction (ต้อง Void), การลบสินค้าที่มี transaction
4. ถ้าใช้ API ของ Next.js ให้อ่าน `node_modules/next/dist/docs/` ส่วนที่เกี่ยวข้อง (Next 16 + `cacheComponents: true`)
5. ดูโค้ดที่มีอยู่ที่ทำคล้ายกัน (เช่น `app/actions/products.ts`, `app/(app)/products/`) เพื่อใช้เป็นแบบ

## ขั้นที่ 2 — แสดง plan แล้ว **หยุดรอการยืนยัน**

แสดงผลตามรูปแบบนี้ แล้วจบ turn เพื่อรอผู้ใช้ตอบ **ห้ามแก้ไฟล์จนกว่าผู้ใช้จะยืนยัน**

```
### ผลกระทบ
- Model ที่เปลี่ยน schema: ...
- Model ที่ใช้งาน: ...
- AC ใน spec ที่เกี่ยวข้อง: ...
- ความเสี่ยงต่อกฎธุรกิจ: ...

### Plan
- [ ] Prisma schema + migration: ...
- [ ] Zod schema ใน lib/validations.ts: ...
- [ ] Query ใน lib/queries.ts: ...
- [ ] Server Action ใน app/actions/<ชื่อ>.ts: ...
- [ ] UI: app/(app)/<route>/... , components/...
- [ ] Test ใน tests/: ...
- [ ] อัปเดต docs/spec.md: เพิ่ม/ติ๊ก AC ...

### คำถามที่ต้องตัดสินใจ (ถ้ามี)
```

⚠️ เตือนผู้ใช้ทุกครั้ง: **ต้องอัปเดต `docs/spec.md`** (เพิ่ม AC ของฟีเจอร์ใหม่ หรือติ๊ก `[x]` ข้อที่ทำเสร็จ) ให้รวมเป็นข้อหนึ่งใน plan เสมอ

## ขั้นที่ 3 — ลงมือ (หลังผู้ใช้ยืนยันแล้วเท่านั้น)

ทำตาม checklist ทีละข้อ และทำตามกฎนี้:

- **TypeScript strict** (`tsconfig.json` เปิด `strict: true` อยู่): ห้ามใช้ `any`, ห้าม `@ts-ignore`/`@ts-expect-error` และห้าม non-null assertion (`!`) โดยไม่จำเป็น รับ input จากภายนอกเป็น `unknown` แล้ว parse ด้วย Zod
- **Server Actions**: ไฟล์ใน `app/actions/` ขึ้นต้นด้วย `"use server"` validate ด้วย Zod schema จาก `lib/validations.ts` (ชุดเดียวกับฝั่ง client) คืนค่า `Promise<ActionResult<T>>` จาก `@/lib/action-result` และ `revalidatePath("/", "layout")` หลัง mutate สำเร็จ
- logic ที่แตะสต็อกต้องอยู่ใน `lib/stock-service.ts` เท่านั้น
- component ที่อ่าน DB/`params`/`searchParams` ต้องอยู่ใน `<Suspense>` และห้ามใช้ `export const dynamic = "force-dynamic"` (ใช้ไม่ได้เมื่อเปิด `cacheComponents`)
- Code style: ตาม `.prettierrc.json` ของโปรเจกต์ (hook PostToolUse format ให้อัตโนมัติ)
- UI/error ภาษาไทย ใช้ design token จาก `app/globals.css` ห้าม hardcode hex ไอคอนใช้ Hugeicons ผ่าน `components/icon`

## ขั้นที่ 4 — ตรวจและสรุป

1. รัน `pnpm typecheck && pnpm lint && pnpm test` แล้วแก้จนผ่าน
2. อัปเดต `docs/spec.md` (ติ๊ก `[x]` เฉพาะข้อที่ทำเสร็จจริง)
3. สรุปไฟล์ที่สร้าง/แก้ AC ที่ทำครบ และสิ่งที่ยังค้าง
