import Link from "next/link";
import { PackageRemoveIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-accent text-primary">
        <Icon icon={PackageRemoveIcon} size={32} />
      </span>
      <h1 className="text-2xl font-bold">ไม่พบหน้าที่ต้องการ</h1>
      <p className="text-[15px] text-muted-foreground">ข้อมูลอาจถูกลบไปแล้ว หรือลิงก์ไม่ถูกต้อง</p>
      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        กลับหน้าแดชบอร์ด
      </Link>
    </div>
  );
}
