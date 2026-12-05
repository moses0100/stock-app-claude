import { Alert02Icon, PackageReceiveIcon, Shield01Icon } from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"
import { Icon } from "@/components/icon"
import { Logo, LogoMark } from "@/components/brand/logo"

// หน้า auth (login/register/forgot/reset) — ไม่ใช้ AppShell
// ≥ lg: แผงแบรนด์ teal ด้านซ้าย + ฟอร์มด้านขวา, < lg: ซ่อนแผง แสดงโลโก้เหนือฟอร์ม (ตาม design/Login.dc.html)

type Feature = {
  icon: IconSvgElement
  text: string
  highlight?: boolean
}

const FEATURES: Feature[] = [
  { icon: PackageReceiveIcon, text: "รับเข้าและเบิกจ่ายได้ในไม่กี่ขั้นตอน" },
  { icon: Shield01Icon, text: "กันเบิกเกินให้อัตโนมัติ สต็อกไม่ติดลบ" },
  { icon: Alert02Icon, text: "แจ้งเตือนเมื่อสินค้าใกล้หมด", highlight: true },
]

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-svh w-full bg-card">
      <aside className="relative hidden min-w-0 flex-1 flex-col justify-between gap-12 overflow-hidden bg-teal-800 px-14 py-12 lg:flex">
        <BoxPattern />
        <div className="relative flex items-center gap-3">
          <LogoMark tone="dark" size={44} />
          <span className="text-2xl font-bold tracking-tight text-white">Genius Stock</span>
        </div>
        <div className="relative flex max-w-[460px] flex-col gap-8">
          <h2 className="text-[40px] leading-[1.3] font-bold text-balance text-white">
            คลังสินค้าที่ดูแลง่าย ทุกยอดตรงกับของจริง
          </h2>
          <ul className="flex flex-col gap-4">
            {FEATURES.map((f) => (
              <li key={f.text} className="flex items-center gap-3.5 text-[17px] text-teal-100">
                <span
                  className={
                    f.highlight
                      ? "flex size-10 flex-none items-center justify-center rounded-xl bg-teal-700 text-highlight"
                      : "flex size-10 flex-none items-center justify-center rounded-xl bg-teal-700 text-teal-300"
                  }
                >
                  <Icon icon={f.icon} size={22} />
                </span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>
        <span className="relative text-sm text-teal-200">© Genius Stock</span>
      </aside>

      <main className="flex min-w-0 flex-1 items-center justify-center px-[clamp(16px,5vw,64px)] py-12">
        <div className="flex w-full max-w-[420px] flex-col gap-8">
          <Logo className="lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  )
}

// ลายกล่องไอโซเมตริกจางๆ มุมขวาล่างของแผงแบรนด์ (ตกแต่งเท่านั้น)
function BoxPattern() {
  return (
    <svg
      width="620"
      height="620"
      viewBox="0 0 200 200"
      fill="none"
      strokeWidth="0.8"
      strokeLinejoin="round"
      aria-hidden="true"
      className="pointer-events-none absolute -right-[140px] -bottom-[150px] stroke-teal-700"
    >
      <path d="M100 20 170 60v80l-70 40-70-40V60z" />
      <path d="M30 60l70 40 70-40M100 100v80" />
      <path d="M100 50 140 73v46l-40 23-40-23V73z" />
      <path d="M60 73l40 23 40-23M100 96v46" />
      <path d="M100 80l16 9v19l-16 9-16-9V89z" />
    </svg>
  )
}
