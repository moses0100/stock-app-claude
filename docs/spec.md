# StockApp — Software Requirements Specification

## 1. ภาพรวมระบบ (System Overview)
StockApp คือเว็บแอปจัดการคลังสินค้าและการเบิกจ่ายสำหรับใช้ภายในองค์กร มีคลังเดียว
- **ผู้ใช้:** ใช้ภายใน ต้อง Login ก่อนใช้งานทุกหน้า (Better Auth) ผู้ใช้ทุกคนมีสิทธิ์เท่ากัน ไม่แบ่ง role
- **ภาษา/อุปกรณ์:** UI ภาษาไทย รองรับ Desktop, Tablet และ Mobile (Responsive)
- **Tech Stack:** Next.js 16 (App Router) + TypeScript, Prisma + PostgreSQL, Tailwind CSS v4 + shadcn/ui, pnpm
- **ขอบเขต:** ระบบยืนยันตัวตน (login / register / forgot-password / reset-password ด้วย Better Auth และ guard ทุกหน้าด้วย proxy ของ Next.js 16), จัดการสินค้า (CRUD + SKU), รับเข้า (Stock In), เบิกจ่าย (Stock Out) ที่กันเบิกเกิน, Dashboard และการแจ้งเตือนสินค้าใกล้หมด
- **นอกขอบเขต (v1):** roles/permissions (แบ่งสิทธิ์ผู้ใช้), หลายคลัง, การอนุมัติใบเบิก, แจ้งเตือนผ่านช่องทางภายนอก (Email/LINE), รูปภาพสินค้า, หลายภาษา

## 2. Data Model

### Product
| Field | Type | หมายเหตุ |
|---|---|---|
| id | Int / cuid | PK |
| sku | String | **unique** ระบบเสนอให้อัตโนมัติ (`SKU-1008`) แก้ไขได้ |
| name | String | |
| category | String | หมวดหมู่ ใช้กรอง |
| unit | String | หน่วยนับ เช่น ชิ้น, กล่อง |
| quantity | Int | ยอดคงเหลือ ≥ 0 (เปลี่ยนผ่าน Stock In/Out เท่านั้น) |
| reorderPoint | Int | จุดสั่งซื้อ / เกณฑ์ใกล้หมด |
| price | Decimal | ราคาต้นทุนต่อหน่วย |
| createdAt | DateTime | default now() |
| updatedAt | DateTime | @updatedAt |

### StockTransaction
| Field | Type | หมายเหตุ |
|---|---|---|
| id | Int / cuid | PK |
| productId | FK → Product | |
| type | enum `TransactionType { IN, OUT }` | |
| quantity | Int | > 0 |
| note | String? | ข้อมูลเอกสาร: Supplier / ผู้เบิก / แผนก / วัตถุประสงค์ / `VOID #id` |
| createdAt | DateTime | default now() |

### กฎทางธุรกิจ
- `quantity` ของสินค้าห้ามติดลบในทุกกรณี
- สถานะสต็อก: **หมด** = `quantity = 0`, **ใกล้หมด** = `0 < quantity <= reorderPoint`, **ปกติ** = `quantity > reorderPoint`
- รายการ transaction แก้ไขหรือลบไม่ได้ ถ้าบันทึกผิดให้ยกเลิก (Void) ด้วยการสร้าง transaction ประเภทตรงข้าม
- สินค้าที่มี transaction แล้วลบไม่ได้

## 3. ฟีเจอร์และ Acceptance Criteria

### F1 — จัดการสินค้า (Product CRUD)
- [x] AC1: หน้ารายการแสดง SKU, ชื่อ, หมวด, หน่วย, คงเหลือ, ราคา และ badge สถานะ (ปกติ/ใกล้หมด/หมด)
- [x] AC2: ค้นหาด้วย SKU/ชื่อ และกรองตามหมวดหมู่ได้
- [x] AC3: ฟอร์มสร้างสินค้ากรอก SKU ถัดไปให้อัตโนมัติ (เช่น `SKU-1008`) และผู้ใช้แก้ไขได้
- [x] AC4: บันทึก SKU ซ้ำไม่ได้ และแสดงข้อความ error ภาษาไทย
- [x] AC5: validate ว่า name, category, unit ห้ามว่าง และ reorderPoint ≥ 0, price ≥ 0
- [x] AC6: แก้ไขข้อมูลสินค้าได้ แต่แก้ `quantity` ตรงๆ ไม่ได้
- [x] AC7: ลบสินค้าที่ยังไม่มี transaction ได้ (มี dialog ยืนยันก่อน) ถ้ามี transaction แล้ว ระบบปฏิเสธพร้อมแจ้งเหตุผล
- [x] AC8: หน้ารายละเอียดสินค้าแสดงประวัติ transaction (วันที่, ประเภท, จำนวน, note) เรียงจากใหม่ไปเก่า

### F2 — รับสินค้าเข้า (Stock In)
- [x] AC1: ฟอร์มเพิ่มได้หลายบรรทัด (สินค้า + จำนวน) และมีช่อง Supplier / หมายเหตุ ซึ่งจะเก็บไว้ใน `note`
- [x] AC2: จำนวนต้องเป็นจำนวนเต็ม > 0 และห้ามเลือกสินค้าซ้ำในฟอร์มเดียวกัน
- [x] AC3: บันทึกทุกบรรทัดใน `prisma.$transaction` เดียว คือสร้าง `StockTransaction(IN)` แล้วเพิ่ม `quantity` ถ้าบรรทัดใดล้มเหลวจะ rollback ทั้งหมด
- [x] AC4: บันทึกสำเร็จแล้วแสดง toast และยอดคงเหลืออัปเดตทันที

### F3 — เบิกจ่ายสินค้า (Stock Out) พร้อมกันเบิกเกิน
- [x] AC1: ฟอร์มเพิ่มได้หลายบรรทัด และมีช่องผู้เบิก (บังคับกรอก), แผนก, วัตถุประสงค์ ซึ่งจะเก็บไว้ใน `note`
- [x] AC2: ฝั่ง client แสดงยอดคงเหลือของแต่ละสินค้า และเตือนทันทีเมื่อกรอกเกิน
- [x] AC3: ฝั่ง server ทำใน `prisma.$transaction` ใช้ conditional update (`updateMany where quantity >= n`) ถ้าบรรทัดใดสต็อกไม่พอ **ปฏิเสธทั้งใบ** และสต็อกไม่เปลี่ยนเลย
- [x] AC4: เบิกพร้อมกัน 2 คำขอ (concurrent) ต้องไม่ทำให้สต็อกติดลบ
- [x] AC5: ข้อความ error ระบุว่าสินค้าตัวไหนไม่พอ และคงเหลืออยู่เท่าไร

### F4 — ยกเลิกรายการ (Void)
- [x] AC1: ในประวัติ transaction มีปุ่ม "ยกเลิก" ซึ่งจะสร้าง transaction ประเภทตรงข้ามพร้อม note `VOID #<id>`
- [x] AC2: Void รายการ IN ที่จะทำให้สต็อกติดลบ (เพราะถูกเบิกไปแล้ว) ระบบต้องปฏิเสธ
- [x] AC3: Void ซ้ำรายการเดิมไม่ได้

### F5 — Dashboard + แจ้งเตือนสินค้าใกล้หมด
- [x] AC1: การ์ดสรุป 4 ใบ ได้แก่ จำนวนสินค้าทั้งหมด, มูลค่าสต็อกรวม (Σ quantity × price, รูปแบบ ฿), จำนวนสินค้าใกล้หมด, จำนวนสินค้าหมดสต็อก
- [x] AC2: คลิกการ์ดใกล้หมด/หมดแล้วไปหน้ารายการสินค้าที่กรองสถานะนั้นไว้
- [x] AC3: เมนู Sidebar แสดง badge จำนวนสินค้าที่ใกล้หมดรวมกับที่หมด ทุกหน้า
- [x] AC4: ตัวเลขอัปเดตหลัง Stock In/Out ทันที (revalidatePath)

### Non-functional
- [x] UI ภาษาไทยทั้งหมด ใช้ฟอนต์ไทย (เช่น IBM Plex Sans Thai) และแสดงวันที่/เงินแบบ `th-TH`
- [x] Responsive: บนมือถือ Sidebar เปลี่ยนเป็น Sheet และตารางเลื่อนแนวนอนได้
- [x] Validation ด้วย Zod ทั้งฝั่ง client และ server
- [x] ใช้ Server Actions เป็นหลัก ส่วน logic สต็อกรวมไว้ที่ `lib/stock-service.ts`

## 4. แผนการพัฒนา (5 Phase)

### Phase 1 — Foundation (วันที่ 1)
- [ ] ตั้งโปรเจกต์ Next.js 16 (App Router) + TypeScript ด้วย pnpm
- [ ] ติดตั้ง Tailwind CSS v4 + shadcn/ui และฟอนต์ไทย
- [ ] เขียน Prisma schema (Product, StockTransaction, enum TransactionType{IN,OUT})
- [ ] เชื่อมต่อ PostgreSQL (`DATABASE_URL` ใน `.env`, `.env.example`)
- [ ] รัน migration ครั้งแรก (`pnpm prisma migrate dev --name init`)
- [ ] Seed ข้อมูลตัวอย่าง SKU-1001 ถึง SKU-1007 (มีทั้งสถานะปกติ/ใกล้หมด/หมด)
- [ ] สร้าง `lib/prisma.ts` (Prisma client singleton)
- [ ] วาง CLAUDE.md สมองของโปรเจกต์ (stack, คำสั่ง, โครงสร้าง, กฎธุรกิจ, conventions)

### Phase 2 — Core Features (วันที่ 2)
- [x] Layout + Sidebar responsive + badge แจ้งเตือน
- [x] CRUD สินค้าครบวงจร (Create/Read/Update/Delete) + SKU อัตโนมัติ + ค้นหา/กรอง
- [x] `lib/stock-service.ts`: stockIn / stockOut / voidTransaction
- [x] Stock In (ฟอร์มหลายบรรทัด) ด้วย prisma.$transaction
- [x] Stock Out พร้อมกันเบิกเกินด้วย prisma.$transaction (conditional update)
- [x] หน้าประวัติ transaction ต่อสินค้า + Void
- [x] Dashboard + แจ้งเตือนสินค้าใกล้หมด
- [x] Custom Slash Commands สำหรับงานที่ทำบ่อย (เช่น `/db-reset`, `/new-feature`, `/check`)
- [ ] ระบบ Auth (Better Auth): login/register/forgot-password/reset-password + guard ทุกหน้าด้วย proxy (Next.js 16)
- [x] หน้ารายงาน (`/reports`): สรุปรับเข้า-เบิกออกสุทธิตามช่วง 7/30/90 วัน, สินค้าที่เบิกมากที่สุด, รายการเคลื่อนไหว, มูลค่าสต็อกตามหมวดหมู่
- [ ] หน้าผู้ใช้งาน (`/users`): รายชื่อผู้ใช้ วันที่สมัคร และใช้งานล่าสุด (ดูอย่างเดียว ไม่แบ่งสิทธิ์)
- [ ] หน้าตั้งค่า (`/settings`): แก้ไขชื่อ และเปลี่ยนรหัสผ่าน (ออกจากระบบอุปกรณ์อื่นอัตโนมัติ)
- [x] เมนู Sidebar: เพิ่มรายงาน และกลุ่ม "ระบบ" (ผู้ใช้งาน, ตั้งค่า) + ลิงก์ "ตั้งค่าบัญชี" ในเมนู avatar

### Phase 3 — Agentic Quality (วันที่ 3)
- [ ] Sub-agent `code-reviewer` (`.claude/agents/code-reviewer.md`)
- [ ] Sub-agent `test-writer` เขียน Vitest สำหรับ stock-service และ actions
- [ ] Sub-agent `security-auditor` ตรวจ input validation, SQL/env leaks
- [ ] เขียน test สำหรับกรณีเบิกเกิน, concurrent stock out และ void
- [ ] MCP integration: PostgreSQL MCP (`.mcp.json`)
- [ ] MCP integration: GitHub MCP
- [ ] Hooks: lint/format/test อัตโนมัติหลังแก้ไขโค้ด (PostToolUse ใน `.claude/settings.json`)

### Phase 4 — Team & Containerization (วันที่ 4)
- [ ] แชร์ `.claude/` config ผ่าน Git ให้ทีมใช้ร่วมกัน (แยก `settings.local.json` ไว้ใน `.gitignore`)
- [ ] Git workflow: commit message convention (Conventional Commits)
- [ ] PR template (`.github/pull_request_template.md`)
- [ ] กำหนดขั้นตอน code review / branch protection
- [ ] ตั้ง `output: "standalone"` ใน `next.config.ts`
- [ ] Dockerfile multi-stage build (deps → build → runner, standalone output)
- [ ] Docker Compose (app + postgres + volume + healthcheck)
- [ ] CI ด้วย GitHub Actions: lint + test + build
- [ ] CI: build + push image ไป ghcr.io (tag `latest` + git SHA)

### Phase 5 — Production (วันที่ 5)
- [ ] เตรียม VPS Ubuntu: สร้าง user แยกที่ไม่ใช่ root
- [ ] SSH hardening (key-only, ปิด root login/password auth)
- [ ] UFW firewall (เปิดเฉพาะ 22, 80, 443)
- [ ] ติดตั้ง Docker + Docker Compose บน VPS
- [ ] Nginx reverse proxy
- [ ] HTTPS ด้วย Let's Encrypt (certbot + auto-renew)
- [ ] CD อัตโนมัติ: pull image ใหม่ + zero-downtime restart
- [ ] รัน `prisma migrate deploy` ใน pipeline การ deploy
- [ ] Backup strategy: `pg_dump` ตาม cron + เก็บย้อนหลัง N วัน + ทดสอบ restore
- [ ] Rollback strategy: deploy ด้วย image tag เดิม (SHA) + ขั้นตอนกู้ DB
- [ ] Monitoring: endpoint `/api/health` (เช็ค DB) + health check
- [ ] Alert เมื่อ health check ล้มเหลว (เช่น Uptime Kuma / healthchecks.io)

## 5. Future / Backlog
- เพิ่มฟิลด์ `Product.isActive` เพื่อทำ soft delete สินค้าที่มีประวัติแล้ว
- ตาราง Document สำหรับใบรับ/ใบเบิกที่มีเลขที่เอกสาร
- กราฟแนวโน้มรับเข้า-เบิกออก และ Export CSV
