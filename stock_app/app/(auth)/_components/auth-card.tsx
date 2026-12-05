import type { ReactNode } from "react"
import type { IconSvgElement } from "@hugeicons/react"
import { Icon } from "@/components/icon"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

// การ์ดของหน้า auth — mockup วางฟอร์มบนพื้นขาวโดยตรง จึงใช้ Card แบบไม่มีกรอบ/เงา
export function AuthCard({
  title,
  description,
  icon,
  iconTone = "primary",
  children,
}: {
  title: string
  description: ReactNode
  icon?: IconSvgElement
  iconTone?: "primary" | "success" | "danger"
  children: ReactNode
}) {
  return (
    <Card className="gap-8 rounded-none border-0 bg-transparent py-0 shadow-none">
      <CardHeader className="gap-2 px-0">
        {icon ? (
          <span
            className={cn(
              "mb-6 flex size-14 items-center justify-center rounded-2xl",
              iconTone === "primary" && "bg-teal-50 text-primary",
              iconTone === "success" && "bg-success-soft text-success",
              iconTone === "danger" && "bg-danger-soft text-danger-text",
            )}
          >
            <Icon icon={icon} size={28} />
          </span>
        ) : null}
        <CardTitle>
          <h1 className="text-[26px] leading-[1.3] font-bold sm:text-[32px]">{title}</h1>
        </CardTitle>
        <CardDescription className="text-base text-pretty">{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6 px-0">{children}</CardContent>
    </Card>
  )
}
