# Genius Stock — Design System

เอกสารนี้เป็นแนวทางหน้าตาของ Genius Stock ใช้ร่วมกับ `app/globals.css` (token จริงอยู่ที่นั่น)
ต้นฉบับภาพอยู่ใน Design artifact "Genius Stock" (หน้า Design System, Login, Register, Forgot password, Dashboard, สินค้า, รับเข้า, เบิกจ่าย)

## หลักการ

- ใช้ token ผ่านชื่อ Tailwind/shadcn (`bg-primary`, `text-muted-foreground`, `border-border`) ไม่ใส่ hex ตรงใน component
- สถานะสต็อกต้องมีทั้งไอคอนและข้อความ ไม่พึ่งสีอย่างเดียว
- ปุ่ม/ช่องกรอกสูงอย่างน้อย 44px (ปุ่ม sm 36px ใช้ได้เฉพาะในตารางบน Desktop)
- ข้อความทุกคู่สีต้องได้ contrast อย่างน้อย 4.5:1

## สี

สีหลักของแบรนด์คือ `#01787b` (teal-600) ที่เหลือสร้างต่อจากเฉดสีนี้

| Scale | 50 | 100 | 200 | 300 | 400 | 500 | **600** | 700 | 800 | 900 | 950 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Teal | `#e8fbfc` | `#d4f6f7` | `#b4eaeb` | `#8bd7d9` | `#60bcbf` | `#339a9d` | **`#01787b`** | `#005c5e` | `#004749` | `#023537` | `#002021` |

Neutral เอนไปทาง teal: `#f4f8f8` (50) `#eaf2f2` `#dfe6e6` `#c6d3d3` `#97a9a9` `#6d7e7e` `#4e5e5f` `#364646` `#223131` `#112020` `#061415`
Accent amber: `#fff7ea` (50) `#ffeaca` `#ffcc79` `#efa831` (500) `#a66d00` `#7a4b00` (800)

### Semantic token (ชื่อตาม shadcn/ui)

| Token | ค่า | ใช้กับ |
|---|---|---|
| `--primary` | `#01787b` | ปุ่มหลัก ลิงก์ ไอคอนเน้น (ขาวบน primary = 5.3:1) |
| `--secondary` | `#d4f6f7` | ปุ่มรอง ชิป |
| `--accent` | `#e8fbfc` | พื้น hover ของรายการ |
| `--highlight` | `#efa831` | ประกายโลโก้ badge ใน Sidebar |
| `--background` | `#f4f8f8` | พื้นหลังแอป (card เป็นสีขาว) |
| `--foreground` | `#112020` | ข้อความหลัก |
| `--muted-foreground` | `#5b6b6c` | ข้อความรอง |
| `--border` | `#dfe6e6` | เส้นขอบ card ตาราง |
| `--input` | `#7f9090` | เส้นขอบช่องกรอกและปุ่ม outline (ให้ได้ 3:1) |
| `--ring` | `#339a9d` | วงแหวน focus 3px |
| `--destructive` | `#be222a` | ปุ่มลบ |
| `--sidebar` | `#004749` | พื้น Sidebar (เมนูที่เลือก `#005c5e`) |

### สถานะสต็อก (ตามกฎธุรกิจใน `docs/spec.md`)

| สถานะ | เงื่อนไข | พื้น | ตัวอักษร | ไอคอน |
|---|---|---|---|---|
| ปกติ | `quantity > reorderPoint` | `success-soft` `#e8fbeb` | `success` `#196632` | วงกลมติ๊กถูก |
| ใกล้หมด | `0 < quantity <= reorderPoint` | `warning-soft` `#ffeaca` | `warning` `#7a4b00` | สามเหลี่ยมเตือน |
| หมด | `quantity = 0` | `danger-soft` `#ffe2de` | `danger-text` `#9e141e` | วงกลมกากบาท |
| ข้อมูล | ข้อความทั่วไป, VOID | `info-soft` `#ebf7ff` | `info` `#00579a` | วงกลม i |

## ตัวอักษร

- ภาษาไทย: **Anuphan** (400/500/600/700) ภาษาอังกฤษและตัวเลข: **Inter** (400/500/600/700)
- `--font-sans` = Inter ก่อน แล้วตามด้วย Anuphan เพราะ Inter ไม่มีอักษรไทย จึงตกมาใช้ Anuphan ทีละตัวอักษร
- โหลดผ่าน `next/font/google` ใน `app/layout.tsx` (ตัวแปร `--font-inter`, `--font-anuphan`)
- ตัวเลขในตารางและยอดเงินใส่ `tabular-nums` (คลาส Tailwind `tabular-nums`)
- ห้ามใช้ letter-spacing ติดลบกับข้อความไทย

| ระดับ | ขนาด / line-height / น้ำหนัก |
|---|---|
| Display | 40 / 1.25 / 700 |
| Heading 1 | 30 / 1.3 / 700 |
| Heading 2 | 24 / 1.35 / 600 |
| Heading 3 | 20 / 1.4 / 600 |
| Body | 16 / 1.65 / 400 |
| Body small | 14 / 1.6 / 400 |
| Caption | 12 / 1.5 / 500 |

## ไอคอน

- Hugeicons **Stroke Rounded** (แพ็กเกจฟรี) เส้นหนา 1.5 ปลายและมุมมน สีใช้ `currentColor`
- ขนาด: 16 ใน badge, 20 ในปุ่มและช่องกรอก, 22–24 ใน Sidebar
- ติดตั้ง: `pnpm add @hugeicons/react @hugeicons/core-free-icons`
- ตัวอย่าง: `import { HugeiconsIcon } from "@hugeicons/react"` แล้ว `import { Home01Icon } from "@hugeicons/core-free-icons"` ใช้เป็น `<HugeiconsIcon icon={Home01Icon} size={20} strokeWidth={1.5} />`
- ชื่อไอคอนที่ใช้ในดีไซน์ (ตรวจชื่อจริงที่ hugeicons.com ก่อนใช้): Home01Icon, PackageIcon, Analytics01Icon, Mail01Icon, LockPasswordIcon, ViewIcon, ViewOffSlashIcon, UserIcon, Search01Icon, Add01Icon, PencilEdit01Icon, Delete02Icon, Notification01Icon, Logout01Icon, ArrowLeft01Icon, Menu01Icon, CheckmarkCircle02Icon, Alert02Icon
- รับเข้า/เบิกจ่าย: เลือกไอคอนลูกศรเข้า/ออกกล่องในแพ็กเกจ
- หมายเหตุ: `components.json` ยังตั้ง `iconLibrary: "lucide"` และ component shadcn ที่ generate ไว้ใช้ lucide อยู่ ถ้าจะเปลี่ยนทั้งโปรเจกต์ให้ตั้งเป็น `hugeicons` แล้ว re-add component ทีละตัว (ตรวจว่าเวอร์ชัน shadcn ที่ใช้รองรับก่อน)

## รูปทรง

- `--radius` = 0.625rem (10px) ช่องกรอกและปุ่ม 10px, card 14px, ปุ่มใหญ่ในหน้า Auth 12px, badge เป็นแคปซูล
- เงา: sm `0 1px 2px rgb(17 32 32 / 0.08)` สำหรับ card, md `0 4px 12px -2px rgb(17 32 32 / 0.14)` สำหรับ hover, lg `0 16px 32px -8px rgb(17 32 32 / 0.22)` สำหรับ dialog
- ระยะห่างใช้หน่วย 4px

## Component

- **Button**: primary (พื้น `--primary`), secondary (`--secondary`), outline (ขอบ `--input`), ghost (ตัวอักษร primary), destructive สูง 44px (lg 52px ในหน้า Auth)
- **Input**: สูง 48px ในฟอร์ม, ขอบ `--input`, focus = ขอบ `--primary` + วงแหวน `--ring` 3px, error = ขอบ `--destructive` + ข้อความแดงพร้อมไอคอน
- **Badge สถานะ**: แคปซูล ไอคอน 14–16px + ข้อความ ตามตารางสถานะด้านบน
- **Card**: พื้นขาว ขอบ `--border` รัศมี 14px เงา sm
- **Sidebar**: พื้น `--sidebar` กว้าง 264px เมนูสูง 44px เมนูที่เลือกใช้ `--sidebar-accent` badge จำนวนสินค้าใกล้หมด+หมดใช้ `--highlight` ตัวอักษรเข้ม บนมือถือเปลี่ยนเป็น Sheet
- **Alert**: พื้นอ่อน + ขอบ 1px สีเดียวกัน + ไอคอน ไม่ใช้เส้นสีด้านข้าง

## โลโก้

กล่องสินค้าทรงไอโซเมตริกเส้นสีขาวบนสี่เหลี่ยมมุมมน teal-600 มีจุดสีเหลือง `#efa831` มุมขวาบน ชื่อ "Genius Stock" ตัวหนา (Genius = `--foreground`, Stock = `--primary`) บนพื้นเข้าใช้ชื่อสีขาวทั้งหมด และสลับโลโก้เป็นกล่องขาวเส้น teal

## Responsive

- จุดเปลี่ยนในดีไซน์: **1000px** (tablet และต่ำกว่า) และ **640px** (มือถือ) ตอน implement ให้ใช้ Tailwind `lg` (1024px) และ `sm` (640px)
- ≥ `lg`: Sidebar กว้าง 264px ติดด้านซ้ายเสมอ
- < `lg`: ซ่อน Sidebar แสดงแถบบน (สูง 60px, พื้น `--sidebar`, โลโก้ + ปุ่มเมนู 44px) กดแล้วเปิด Sidebar เป็น Sheet จากซ้าย (กว้าง 280px, สูงสุด 86vw) พร้อมฉากมืด `rgb(6 20 21 / 0.5)` ปิดได้ด้วยปุ่ม ✕ และการกดฉากมืด
- < `sm`: หัวข้อหน้า 30px → 24px (หน้า Auth 32px → 26px), ปุ่มหลักในหัวหน้าเต็มความกว้าง, card/ฟอร์มลด padding 24 → 16
- หน้า Auth: แผงแบรนด์ด้านซ้ายแสดงเฉพาะ ≥ `lg` ต่ำกว่านั้นโลโก้ย้ายไปอยู่เหนือฟอร์ม
- ตารางอยู่ใน container `overflow-x-auto` มี `min-width` (สินค้า 900px, Dashboard 520px) เลื่อนแนวนอนบนมือถือ ไม่เปลี่ยนเป็นการ์ด
- ฟอร์มรับเข้า/เบิกจ่าย: แต่ละบรรทัด (สินค้า + จำนวน + ปุ่มลบ) ใช้ flex-wrap ช่องสินค้าเต็มแถวบนมือถือ

## หน้าที่ออกแบบไว้ (ไฟล์ใน design/)

| ไฟล์ | หน้า | route ที่แนะนำ |
|---|---|---|
| DesignSystem.dc.html | Design System | (เอกสารอ้างอิง ไม่ต้องทำเป็นหน้า) |
| Login.dc.html | เข้าสู่ระบบ | `/login` |
| Register.dc.html | สมัครสมาชิก | `/register` |
| ForgotPassword.dc.html | ลืมรหัสผ่าน (มีสถานะส่งลิงก์แล้ว) | `/forgot-password` |
| Dashboard.dc.html | แดชบอร์ด | `/` |
| Products.dc.html | รายการสินค้า | `/products` |
| StockIn.dc.html | รับสินค้าเข้า | `/stock-in` |
| StockOut.dc.html | เบิกจ่ายสินค้า (แสดงสถานะ error เบิกเกิน) | `/stock-out` |
