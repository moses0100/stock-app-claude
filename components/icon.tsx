import { HugeiconsIcon, type HugeiconsIconProps } from "@hugeicons/react";

/**
 * ไอคอนกลางของแอป — Hugeicons Stroke Rounded เส้นหนา 1.5 (ดู DESIGN.md)
 * ขนาด: 16 ใน badge, 20 ในปุ่ม/ช่องกรอก (ค่าเริ่มต้น), 22–24 ใน Sidebar
 */
export function Icon({ size = 20, strokeWidth = 1.5, ...props }: HugeiconsIconProps) {
  return <HugeiconsIcon size={size} strokeWidth={strokeWidth} aria-hidden="true" {...props} />;
}
