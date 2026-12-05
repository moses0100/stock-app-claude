import { cn } from "@/lib/utils";

/**
 * โลโก้ Genius Stock: กล่องไอโซเมตริก + จุด highlight มุมขวาบน
 * - tone="light" (บนพื้นขาว): กล่อง teal เส้นขาว
 * - tone="dark"  (บนพื้นเข้ม เช่น Sidebar): กล่องขาวเส้น teal
 */
export function LogoMark({
  tone = "light",
  size = 40,
  className,
}: {
  tone?: "light" | "dark";
  size?: number;
  className?: string;
}) {
  const box = tone === "light" ? "fill-primary" : "fill-white";
  const line = tone === "light" ? "stroke-white" : "stroke-primary";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      role="img"
      aria-label="โลโก้ Genius Stock"
      className={cn("shrink-0", className)}
    >
      <rect width="40" height="40" rx="11" className={box} />
      <path
        d="M20 9.5 29.5 15v10L20 30.5 10.5 25V15z"
        fill="none"
        strokeWidth="1.8"
        strokeLinejoin="round"
        className={line}
      />
      <path
        d="M10.8 15.2 20 20.5l9.2-5.3M20 20.5v9.7"
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={line}
      />
      <circle cx="31" cy="9.5" r="3" className="fill-highlight" />
    </svg>
  );
}

/** โลโก้ + ชื่อแอป (บนพื้นเข้มใช้ตัวอักษรขาวทั้งหมด) */
export function Logo({
  tone = "light",
  tagline = false,
  className,
}: {
  tone?: "light" | "dark";
  tagline?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <LogoMark tone={tone} />
      <span className="flex flex-col leading-[1.35]">
        <span className="text-[17px] font-bold">
          {tone === "dark" ? (
            <span className="text-white">Genius Stock</span>
          ) : (
            <>
              <span className="text-foreground">Genius</span> <span className="text-primary">Stock</span>
            </>
          )}
        </span>
        {tagline ? (
          <span className={cn("text-xs", tone === "dark" ? "text-teal-200" : "text-muted-foreground")}>
            ระบบคลังสินค้าและเบิกจ่าย
          </span>
        ) : null}
      </span>
    </span>
  );
}
