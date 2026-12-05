---
description: Review ไฟล์ที่ระบุ (Correctness, Convention, Error Handling, Performance, Security) แสดงผลเป็น ✅ / ⚠️ / ❌
argument-hint: <@path ของไฟล์ เช่น @app/actions/products.ts> (เว้นว่าง = review ไฟล์ที่แก้ใน git diff)
---

ไฟล์ที่ต้อง review: $ARGUMENTS

## เตรียม

1. ถ้าเนื้อหาไฟล์ยังไม่อยู่ใน context ให้อ่านทุก path ที่ระบุด้านบน (ตัด `@` นำหน้าออก) ถ้าไม่ได้ระบุไฟล์ ให้ review ไฟล์ที่เปลี่ยนใน `git diff` และ `git status`
2. อ่าน `CLAUDE.md` (กฎธุรกิจ + conventions) และไฟล์ที่ไฟล์เป้าหมาย import ถึงเท่าที่จำเป็นต่อการตัดสิน เช่น `lib/validations.ts`, `lib/action-result.ts`, `lib/stock-service.ts`, `prisma/schema.prisma`
3. **review อย่างเดียว ห้ามแก้ไฟล์** ผู้ใช้จะสั่งแก้เองหลังเห็นผล

## หัวข้อที่ต้องตรวจ

### 1. Correctness

- logic ถูกต้องตามกฎธุรกิจใน `CLAUDE.md`: `quantity` ห้ามติดลบและเปลี่ยนผ่าน `lib/stock-service.ts` เท่านั้น, Stock In/Out หลายบรรทัดอยู่ใน `prisma.$transaction` เดียว, Stock Out ใช้ `updateMany({ where: { id, quantity: { gte: n } } })` + เช็ก `count === 1` (ห้าม read-then-write), transaction แก้/ลบไม่ได้ต้อง Void, void ซ้ำไม่ได้
- สถานะสต็อก: หมด `= 0` / ใกล้หมด `0 < q <= reorderPoint` / ปกติ `> reorderPoint`
- edge case: ค่าว่าง, 0, ติดลบ, id ไม่มีอยู่จริง, ข้อมูลซ้ำ

### 2. Convention

- Code style ตรงกับ `.prettierrc.json` ของโปรเจกต์ (ไฟล์ทั่วไป `semi: true`, ไฟล์ auth ใน `overrides` เป็น `semi: false`) ให้รายงานเฉพาะไฟล์ที่ไม่ตรงกับ config ของมันเอง
- Server Action: ขึ้นต้นด้วย `"use server"`, รับ `input: unknown` แล้ว `safeParse` ด้วย schema จาก `lib/validations.ts`, คืน `Promise<ActionResult<T>>` จาก `@/lib/action-result`, `revalidatePath` หลัง mutate สำเร็จ
- **deletedAt filter**: ถ้า model ใน `prisma/schema.prisma` มีฟิลด์ `deletedAt` ทุก query ที่อ่าน model นั้นต้องมี `deletedAt: null` (ถ้าไม่มี model ไหนมี `deletedAt` ให้ระบุว่าไม่เกี่ยวข้อง)
- import Prisma จาก `@/lib/generated/prisma/client` ไม่ใช่ `@prisma/client`
- UI/error เป็นภาษาไทย, ใช้ design token ไม่ hardcode hex, ไอคอน Hugeicons ไม่ใช่ lucide, วันที่/เงินใช้ `th-TH` / `฿`
- Next 16 + `cacheComponents`: ไม่มี `export const dynamic`, component ที่อ่าน DB/params อยู่ใน `<Suspense>`, `Decimal` ไม่ถูกส่งข้ามไป Client Component
- TypeScript strict: ไม่มี `any`, `@ts-ignore`, non-null assertion ที่ไม่จำเป็น

### 3. Error Handling

- ดัก Prisma error ที่คาดได้ (`P2002` unique ซ้ำ, `P2003` ติด FK, `P2025` ไม่พบ record) และคืนข้อความไทยที่เข้าใจได้
- error ที่ไม่คาดคิด: `console.error` แล้วคืนข้อความทั่วไป ไม่ส่ง stack/ข้อความภายในให้ client
- ฝั่ง client แสดง `fieldErrors` และ toast, ปุ่มถูก disable ระหว่าง pending

### 4. Performance

- N+1 query (query ใน loop), `findMany` ที่ไม่ใช้ `select` ดึงฟิลด์เกินจำเป็น, ไม่มี pagination/limit บนตารางที่โตได้
- query ที่ filter/sort ด้วยคอลัมน์ที่ไม่มี index ใน schema
- `"use client"` ที่ไม่จำเป็น ทำให้ bundle ใหญ่, re-render ที่เลี่ยงได้

### 5. Security

- input จาก client ทุกตัวผ่าน Zod ฝั่ง server (ไม่เชื่อ validation ฝั่ง client อย่างเดียว)
- `$queryRawUnsafe` / string concatenation ใน SQL
- secret/env รั่วไปฝั่ง client (`NEXT_PUBLIC_` ที่ไม่ควรเป็น, ส่ง env ใน props)
- action/route ที่ต้อง login ตรวจ session แล้ว (ดู `lib/session.ts`, `proxy.ts`) ไม่พึ่ง proxy อย่างเดียว
- XSS: `dangerouslySetInnerHTML` กับข้อมูลจากผู้ใช้

## รูปแบบผลลัพธ์

แยกตามไฟล์ ทุก finding ต้องอ้าง `path:line` และบอกวิธีแก้สั้นๆ ห้ามแต่ง finding ที่ไม่ได้ยืนยันจากโค้ดจริง

```
## <path>

### Correctness
- ✅ ดีแล้ว: ...
- ⚠️ ควรปรับ: `path:line` — ปัญหา → วิธีแก้
- ❌ ต้องแก้ด่วน: `path:line` — ปัญหา → วิธีแก้

### Convention
...
### Error Handling
...
### Performance
...
### Security
...
```

ความหมายระดับ:

- ✅ **ดีแล้ว** — ถูกต้องตามกฎ (ใส่สั้นๆ ไม่ต้องลิสต์ทุกบรรทัด)
- ⚠️ **ควรปรับ** — ไม่ทำให้ระบบพังหรือข้อมูลผิด แต่ผิด convention หรือมีโอกาสเป็นปัญหาในอนาคต
- ❌ **ต้องแก้ด่วน** — บั๊กที่ทำให้ข้อมูลผิด/สต็อกติดลบ/ละเมิดกฎธุรกิจ/ช่องโหว่ security/build พัง

ปิดท้ายด้วยตารางสรุป:

| ไฟล์ | ✅  | ⚠️  | ❌  |
| --- | --- | --- | --- |

และลิสต์ ❌ ทั้งหมดเรียงตามความรุนแรง เพื่อให้ผู้ใช้สั่งแก้ต่อได้ทันที
