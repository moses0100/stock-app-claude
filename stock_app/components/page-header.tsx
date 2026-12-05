import type { ReactNode } from "react";

/** หัวหน้า: H1 30px (มือถือ 24px) + คำอธิบาย + ปุ่ม (มือถือเต็มความกว้าง) */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-2xl leading-[1.3] font-bold sm:text-[30px]">{title}</h1>
        {description ? <div className="text-[15px] text-muted-foreground">{description}</div> : null}
      </div>
      {actions ? <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap *:max-sm:w-full">{actions}</div> : null}
    </header>
  );
}
