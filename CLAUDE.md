@AGENTS.md

# StockApp

เว็บแอปจัดการคลังสินค้าและการเบิกจ่าย (คลังเดียว ใช้ภายในองค์กร ไม่มี Login)
สเปกเต็ม + Acceptance Criteria + แผน 5 Phase อยู่ที่ `docs/spec.md` อ่านก่อนเริ่มฟีเจอร์ใหม่ทุกครั้ง

## Stack

- Next.js 16.4 (App Router, `cacheComponents: true`) + React 19.3 + TypeScript
- Prisma 7.10 (generator `prisma-client` + `@prisma/adapter-pg`) + PostgreSQL 18
- Tailwind CSS v4 (โหลดผ่าน `@tailwindcss/turbopack` ใน `next.config.ts` ไม่ได้ใช้ PostCSS) + shadcn/ui (style `base-nova` ใช้ Base UI ไม่ใช่ Radix)
- Zod 4, pnpm 12, Node 24
- Design system: `DESIGN.md` (สี, ฟอนต์ Anuphan/Inter, ไอคอน Hugeicons, component)

## คำสั่ง

| คำสั่ง                                     | ใช้ทำอะไร                                            |
| ---------------------------------------- | --------------------------------------------------- |
| `pnpm dev`                               | dev server                                          |
| `pnpm build`                             | production build                                    |
| `pnpm lint`                              | ESLint (flat config; ไม่มี `next lint` แล้วใน Next 16) |
| `pnpm typecheck`                         | `tsc --noEmit`                                      |
| `pnpm db:migrate --name <ชื่อ>`            | สร้าง/รัน migration                                   |
| `pnpm db:seed`                           | seed SKU-1001..1007 (ลบข้อมูลเดิมก่อน)                  |
| `pnpm db:reset`                          | drop DB + migrate + seed                            |
| `pnpm db:studio`                         | Prisma Studio                                       |
| `pnpm dlx shadcn@latest add <component>` | เพิ่ม UI component                                    |

## โครงสร้าง

```
app/                  routes (App Router)
components/ui/        shadcn components (generated, แก้ได้แต่ระวังตอน re-add)
components/           component กลาง: icon (Hugeicons), brand/logo, stock-status-badge, stat-card, callout, page-header
components/layout/    AppShell (Sidebar ≥ lg, แถบบน + Sheet < lg, badge แจ้งเตือน)
lib/queries.ts        query ฝั่งอ่านสำหรับ Server Components (แปลง Decimal → number แล้ว)
lib/prisma.ts         Prisma client singleton — import { prisma } from "@/lib/prisma"
lib/stock-service.ts  logic สต็อกทั้งหมด (stockIn / stockOut / voidTransaction)
lib/generated/prisma  Prisma client ที่ generate แล้ว (gitignored, สร้างใหม่ตอน postinstall)
prisma/schema.prisma  Product, StockTransaction, enum TransactionType
prisma/seed.ts        ข้อมูลตัวอย่าง
prisma.config.ts      config ของ Prisma 7 (DATABASE_URL, seed command)
docs/spec.md          SRS
docs/design/          ต้นฉบับดีไซน์ *.dc.html (อ่านเป็น spec, ดู projectui/HANDOFF.md)
```

## Prisma 7 — ข้อควรรู้

- import types/client จาก `@/lib/generated/prisma/client` ไม่ใช่ `@prisma/client`
- `PrismaClient` ต้องสร้างพร้อม adapter (`new PrismaPg({ connectionString })`) ดู `lib/prisma.ts`
- `.env` ไม่ถูกโหลดอัตโนมัติ — `prisma.config.ts` และ `prisma/seed.ts` ใช้ `import "dotenv/config"`
- `Decimal` (price) ส่งข้าม Server → Client Component ไม่ได้ ให้แปลงเป็น `number`/`string` ก่อน

## กฎธุรกิจ (ห้ามละเมิด)

- `Product.quantity` ห้ามติดลบ และเปลี่ยนผ่าน `lib/stock-service.ts` เท่านั้น ห้าม update quantity ตรงจากฟอร์มแก้ไขสินค้า
- สถานะ: **หมด** `quantity = 0` / **ใกล้หมด** `0 < quantity <= reorderPoint` / **ปกติ** `quantity > reorderPoint`
- Stock In/Out หลายบรรทัดต้องอยู่ใน `prisma.$transaction` เดียว ถ้าบรรทัดใดล้มเหลวให้ rollback ทั้งหมด
- Stock Out ใช้ conditional update `updateMany({ where: { id, quantity: { gte: n } } })` แล้วเช็ก `count === 1` ห้ามใช้วิธี read-then-write (กัน race condition)
- Transaction แก้หรือลบไม่ได้ ให้ Void ด้วยการสร้าง transaction ประเภทตรงข้าม note `VOID #<id>` (void ซ้ำไม่ได้ และ void IN ที่จะทำให้ติดลบไม่ได้)
- สินค้าที่มี transaction แล้วลบไม่ได้ (FK `onDelete: Restrict`)

## Conventions

- UI ภาษาไทยทั้งหมด ข้อความ error ก็เป็นภาษาไทย
- ชื่อผลิตภัณฑ์ที่แสดงบน UI คือ "Genius Stock" (StockApp เป็นชื่อรหัสในสเปก)
- Design: อ่าน `DESIGN.md` ก่อนทำ UI ทุกครั้ง สีหลัก `#01787b` ใช้ token จาก `app/globals.css` (เช่น `bg-primary`, `text-muted-foreground`) ห้ามใส่ hex ตรงใน component
- ฟอนต์: Anuphan (ไทย) + Inter (อังกฤษ/ตัวเลข) โหลดผ่าน `next/font` ใน `app/layout.tsx` และตั้ง `--font-sans` ใน `globals.css` ห้ามใช้ IBM Plex Sans Thai แล้ว
- ไอคอน: Hugeicons Stroke Rounded (`@hugeicons/react` + `@hugeicons/core-free-icons`) เส้นหนา 1.5 ไม่ใช้ lucide ใน component ใหม่
- วันที่/เงินใช้ `Intl` locale `th-TH` สกุลเงินเป็น `฿` (THB)
- ใช้ Server Actions เป็นหลัก หลัง mutate ให้ `revalidatePath` หน้าที่เกี่ยวข้อง (dashboard, products, sidebar badge)
- Validation ใช้ Zod schema ชุดเดียวกันทั้งฝั่ง client และ server
- Responsive: บนมือถือ Sidebar เปลี่ยนเป็น Sheet และตารางอยู่ใน container ที่ `overflow-x-auto`
- ก่อนเขียนโค้ดที่ใช้ API ของ Next.js ให้อ่าน `node_modules/next/dist/docs/` ก่อน (Next 16 มี breaking changes)
