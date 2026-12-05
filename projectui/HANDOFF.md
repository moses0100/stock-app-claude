# Genius Stock — Design Handoff สำหรับ Claude Code

แพ็กเกจนี้คือดีไซน์ UI ทั้งหมดของ Genius Stock (StockApp) พร้อมให้ Claude Code นำไปเขียนต่อในโปรเจกต์ `stock_app`

## ในแพ็กเกจมีอะไร

| ไฟล์/โฟลเดอร์ | คืออะไร | เอาไปไว้ที่ |
|---|---|---|
| `DESIGN.md` | Design system: สี, ฟอนต์, ไอคอน, รูปทรง, component, responsive, รายการหน้า | รากโปรเจกต์ (`stock_app/DESIGN.md`) |
| `app/globals.css` | token สีแบรนด์ #01787b แบบ shadcn + token สถานะสต็อก | `app/globals.css` (ทับของเดิม) |
| `app/layout.tsx` | ฟอนต์ Inter + Anuphan ผ่าน `next/font` | `app/layout.tsx` (ทับของเดิม) |
| `CLAUDE.md` | CLAUDE.md ที่แก้กฎฟอนต์/ไอคอน/Design แล้ว | รากโปรเจกต์ (ทับของเดิม) |
| `design/*.dc.html` | ต้นฉบับดีไซน์ 8 หน้า (ดูวิธีอ่านด้านล่าง) | วางไว้ที่ `docs/design/` เป็นเอกสารอ้างอิง |

ถ้าโปรเจกต์มีการแก้ `globals.css`, `layout.tsx` หรือ `CLAUDE.md` หลังจากวันที่ 3 ธ.ค. 2569 ให้ merge ด้วยมือ อย่าทับตรง ๆ

## วิธีอ่านไฟล์ `design/*.dc.html`

เป็น HTML ที่เขียนสไตล์แบบ inline ทั้งหมด (สี ขนาด ระยะห่าง อยู่ใน `style="..."` ตรง ๆ) อ่านเป็น spec ได้เลย ส่วนที่เป็นของเครื่องมือออกแบบ ไม่ต้องนำไปใช้:

- `<script src="./support.js">`, `<x-dc>`, `<helmet>` (ใน `<helmet>` มี `<style>` ที่มีคลาส hover/focus และ media query ซึ่งต้องแปลงเป็น Tailwind)
- `{{ชื่อ}}` คือค่าที่ผูกกับ state, `<sc-if>` คือเงื่อนไข, `onClick="{{...}}"` คือ event ส่วนพฤติกรรมอยู่ในบล็อก `<script type="text/x-dc">` ท้ายไฟล์ (เช่น สลับแสดงรหัสผ่าน, เปิด-ปิดเมนู, สถานะ "ส่งลิงก์แล้ว")
- ไฟล์เหล่านี้เปิดดูภาพได้ใน Design artifact ชื่อ "Genius Stock" ที่ claude.ai เท่านั้น เปิดในเบราว์เซอร์ตรง ๆ จะไม่แสดงผลถูกต้อง

## แปลงเป็นโค้ด: แนวทาง

- **ห้ามใส่ hex ตรง ๆ** ใช้ token: `bg-primary`, `text-muted-foreground`, `border-border`, `bg-sidebar`, `bg-success-soft text-success` ฯลฯ (มีใน `globals.css`) ค่า hex ในดีไซน์ map กับ token ได้ตามตารางใน `DESIGN.md`
- **shadcn/ui (style base-nova = Base UI)**: Button, Input, Label, Checkbox, Select, Table, Badge, Card, Sheet (เมนูมือถือ), Alert, Sonner (toast) เพิ่มผ่าน `pnpm dlx shadcn@latest add <component>` แล้วปรับ class ตามดีไซน์ (ปุ่ม/ช่องกรอกสูง 44–48px, รัศมี 10px, ช่องกรอกขอบ `border-input`)
- **ไอคอน**: Hugeicons Stroke Rounded ตาม `DESIGN.md` ไอคอนในดีไซน์เป็นแบบร่าง ให้แทนด้วยไอคอนจริงจากแพ็กเกจ ตรวจชื่อที่ hugeicons.com ก่อนใช้ ห้ามใช้ lucide ใน component ใหม่
- **โลโก้**: ใช้ SVG ใน `design/Login.dc.html` (กล่องไอโซเมตริก + จุดเหลือง) แยกเป็น `components/brand/logo.tsx` มีสองแบบ พื้นขาว (กล่อง teal เส้นขาว) และพื้นเข้ม (กล่องขาวเส้น teal)
- **ฟอนต์**: ตั้งไว้แล้วใน `layout.tsx` + `globals.css` ไม่ต้องใส่ `font-family` ใน component
- **สถานะสต็อก**: คำนวณฝั่ง server ตามกฎใน `CLAUDE.md` แล้วส่งค่า `"ปกติ" | "ใกล้หมด" | "หมด"` ไป component `StockStatusBadge` (ไอคอน + ข้อความ + สี ตามตารางใน `DESIGN.md`) อย่าให้ client คำนวณซ้ำ
- **ข้อมูลในดีไซน์เป็นตัวอย่าง**: SKU-1001..1007, ชื่อสินค้า, ราคา และยอดรวม ฿57,966.00 ตั้งขึ้นเองเพื่อแสดงผล ไม่ใช่ข้อมูล seed จริง ให้ดึงจากฐานข้อมูล
- **ตัวเลขและเงิน**: `Intl` locale `th-TH`, ตัวเลขในตารางใส่ `tabular-nums`, วันที่ในดีไซน์เป็น พ.ศ. (เช่น 2 ธ.ค. 2569)

## Responsive (ดูรายละเอียดใน `DESIGN.md`)

- ≥ 1024px (`lg`): Sidebar 264px ติดซ้าย
- < 1024px: แถบบน + ปุ่มเมนู เปิด Sidebar เป็น Sheet จากซ้าย
- < 640px (`sm`): หัวข้อเล็กลง ปุ่มหลักเต็มความกว้าง padding ลดลง
- ตารางเลื่อนแนวนอนใน `overflow-x-auto`

## แต่ละหน้า: สิ่งที่ต้องรู้

- **Dashboard (`/`)**: การ์ดสรุป 4 ใบ การ์ด "ใกล้หมด" และ "หมดสต็อก" เป็นลิงก์ไป `/products` พร้อมกรองสถานะนั้น (AC F5-2) ตาราง "สินค้าที่ควรเติมสต็อก" = สินค้าสถานะใกล้หมด/หมด รายการล่าสุด = transaction ล่าสุด
- **รายการสินค้า (`/products`)**: ค้นหา SKU/ชื่อ, กรองหมวดหมู่และสถานะ (ใช้ searchParams) ปุ่มแก้ไข/ลบ ลบต้องมี dialog ยืนยัน และปฏิเสธถ้ามี transaction แล้ว (ดีไซน์ยังไม่ได้วาด dialog และฟอร์มเพิ่ม/แก้ไขสินค้า ให้ใช้ component เดียวกับฟอร์มรับเข้า)
- **รับสินค้าเข้า (`/stock-in`)**: ฟอร์มหลายบรรทัด ห้ามเลือกสินค้าซ้ำ จำนวนเต็ม > 0 แผงขวาแสดงยอดก่อน → หลัง ใช้ `lib/stock-service.ts` ใน `prisma.$transaction` เดียว
- **เบิกจ่ายสินค้า (`/stock-out`)**: ผู้เบิกบังคับกรอก ดีไซน์แสดงตัวอย่างสถานะ error: ช่องจำนวนขอบแดง + "เกินคงเหลือ", กล่อง alert "เบิกไม่ได้ทั้งใบ" ระบุสินค้าและยอดคงเหลือ, ปุ่มยืนยันปิดใช้งาน ฝั่ง server ใช้ conditional update ตามกฎใน `CLAUDE.md`
- **Login / Register / Forgot password**: ดูหัวข้อ "ต้องตัดสินใจก่อน" ด้านล่าง หน้าเหล่านี้ไม่ใช้ AppShell (ใช้ route group `(auth)` หรือ layout แยก)

## ต้องตัดสินใจก่อน / ยังไม่ได้ทำ

1. **ระบบ Auth**: `docs/spec.md` ระบุว่า "ไม่มี Login" และให้ Login อยู่นอกขอบเขต v1 แต่ดีไซน์มีหน้า Login/Register/Forgot password แล้ว ต้องอัปเดตสเปกและเลือกวิธี auth (และการส่งอีเมลรีเซ็ตรหัสผ่าน) ก่อนทำ backend ทำ UI ล่วงหน้าได้โดยยังไม่ต่อ backend
2. **ยังไม่ได้ออกแบบ**: หน้ารายละเอียดสินค้า + ประวัติ transaction + ปุ่ม Void (F4), ฟอร์มเพิ่ม/แก้ไขสินค้า, dialog ยืนยันลบ, dark mode (ใน `globals.css` เป็นค่าเริ่มต้นเท่านั้น)
3. **`components.json`** ยังตั้ง `iconLibrary: "lucide"` ถ้าจะใช้ Hugeicons ทั้งโปรเจกต์ ให้ตรวจว่า shadcn เวอร์ชันที่ใช้รองรับ `hugeicons` แล้วค่อยเปลี่ยน
4. **ชื่อไอคอน Hugeicons** ใน `DESIGN.md` เป็นแนวทาง ต้องตรวจชื่อจริงก่อนใช้

## ลำดับการทำที่แนะนำ

1. วางไฟล์จากแพ็กเกจ แล้วรัน `pnpm dev` ตรวจว่าฟอนต์และสีเปลี่ยนแล้ว
2. `pnpm add @hugeicons/react @hugeicons/core-free-icons`
3. เพิ่ม shadcn component ที่ต้องใช้ ทำ component กลาง: `Logo`, `StockStatusBadge`, `PageHeader`, `StatCard`
4. ทำ `AppShell` ใหม่ตามดีไซน์ (Sidebar teal + badge `--highlight` + Sheet บนจอเล็ก)
5. ทำหน้า Dashboard → สินค้า → รับเข้า → เบิกจ่าย ทีละหน้า รัน `pnpm lint && pnpm typecheck` ทุกหน้า
6. ทำหน้า Auth (UI ก่อน) หลังตัดสินใจเรื่อง auth
7. ทดสอบที่ความกว้าง 390, 820 และ 1440px

## Prompt ที่แนะนำ (วางใน Claude Code)

```
อ่าน HANDOFF.md, DESIGN.md และ docs/spec.md ก่อน แล้วทำ UI ของ Genius Stock ตามดีไซน์ใน docs/design/*.dc.html
เริ่มจาก: (1) ติดตั้ง Hugeicons และสร้าง component กลาง Logo, StockStatusBadge, PageHeader, StatCard
(2) ทำ AppShell ใหม่ (Sidebar teal, แถบบน + Sheet บนจอเล็ก) (3) ทำหน้า Dashboard
ใช้ token จาก app/globals.css เท่านั้น ห้ามใส่ hex ตรง ใช้ shadcn/ui และ Hugeicons ตามกฎใน CLAUDE.md
ห้ามละเมิดกฎธุรกิจในสเปก ทำทีละหน้า รัน pnpm lint และ pnpm typecheck หลังเสร็จแต่ละหน้า แล้วสรุปให้ฉันตรวจก่อนทำหน้าถัดไป
ยังไม่ต้องทำ backend ของ Login/Register/Forgot password (ต้องตัดสินใจเรื่อง auth ก่อน)
```
