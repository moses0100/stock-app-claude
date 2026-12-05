---
description: ล้างฐานข้อมูล dev แล้ว migrate + seed ใหม่ (SKU-1001..1007)
allowed-tools: Bash(pnpm db:reset*), Bash(pnpm db:seed), Bash(pnpm prisma migrate status)
---

**คำเตือน:** คำสั่งนี้ลบข้อมูลทั้งหมดในฐานข้อมูลที่ `DATABASE_URL` ชี้อยู่

1. ตรวจว่า `DATABASE_URL` ใน `.env` ชี้ไปที่ฐานข้อมูล **local/dev** (host เป็น `localhost` หรือ `127.0.0.1`) ถ้าไม่ใช่ ให้หยุดและถามผู้ใช้ก่อน ห้ามแสดงรหัสผ่านออกมา
2. รัน `pnpm db:reset --force` (drop → migrate ทุกไฟล์ → seed)
3. รัน `pnpm prisma migrate status` เพื่อยืนยันว่า migration ครบ
4. สรุปว่ามีสินค้ากี่รายการ แบ่งตามสถานะ ปกติ/ใกล้หมด/หมด

$ARGUMENTS
