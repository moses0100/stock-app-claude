---
description: ตรวจคุณภาพโค้ดทั้งหมด (typecheck + lint + build) แล้วสรุปผล
allowed-tools: Bash(pnpm typecheck), Bash(pnpm lint), Bash(pnpm build), Bash(pnpm test*)
---

รันการตรวจต่อไปนี้ตามลำดับที่โฟลเดอร์โปรเจกต์ และ**อย่าหยุดกลางทาง** แม้ขั้นใดล้มเหลว:

1. `pnpm typecheck`
2. `pnpm lint`
3. `pnpm test` (ถ้ามี script `test` ใน package.json)
4. `pnpm build`

จากนั้นสรุปเป็นตาราง: ขั้นตอน | ผ่าน/ไม่ผ่าน | จำนวน error/warning
ถ้ามีปัญหา ให้แสดงข้อความ error ที่สำคัญพร้อม `file:line` และเสนอวิธีแก้ (ยังไม่ต้องแก้ จนกว่าผู้ใช้จะสั่ง)

$ARGUMENTS
