---
description: เริ่มฟีเจอร์ใหม่ตาม spec — วางแผน → ลงมือ → ตรวจ
argument-hint: <รหัสฟีเจอร์หรือคำอธิบาย เช่น F2 หรือ "export CSV">
---

ฟีเจอร์ที่ต้องทำ: **$ARGUMENTS**

ทำตามขั้นตอนนี้:

1. **อ่านบริบท:** อ่าน `docs/spec.md` (หา Acceptance Criteria ที่เกี่ยวข้อง) และ `CLAUDE.md` (กฎธุรกิจ + conventions)
   ถ้าใช้ API ของ Next.js ให้อ่านเอกสารใน `node_modules/next/dist/docs/` ก่อน
2. **วางแผน:** สรุปให้ผู้ใช้เห็นก่อนลงมือ:
   - AC ที่จะทำ (checklist)
   - ไฟล์ที่จะสร้าง/แก้
   - ถ้าเปลี่ยน schema: migration ที่ต้องสร้าง
   - ความเสี่ยงต่อกฎธุรกิจ (สต็อกติดลบ, race condition, การ void)
3. **ลงมือ** ตาม conventions:
   - logic สต็อกอยู่ใน `lib/stock-service.ts` เท่านั้น
   - Server Actions ใน `app/actions/*` validate ด้วย Zod schema ใน `lib/validations.ts` และ `revalidatePath` หลัง mutate
   - component ที่อ่าน DB หรือ params ต้องอยู่ใน `<Suspense>` (เปิด cacheComponents อยู่)
   - ข้อความใน UI และข้อความ error เป็นภาษาไทย
4. **ตรวจ:** รัน `pnpm typecheck && pnpm lint && pnpm build` แล้วแก้จนผ่าน
5. **สรุป:** บอกว่าทำ AC ข้อไหนครบแล้ว และติ๊ก `[x]` ใน `docs/spec.md` เฉพาะข้อที่ทำเสร็จจริง
