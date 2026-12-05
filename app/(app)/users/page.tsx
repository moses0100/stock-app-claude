import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { UserGroupIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { Callout } from "@/components/callout";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/page-header";
import { formatDateTime, formatNumber, initialOf } from "@/lib/format";
import { listUsers } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";

export default function UsersPage() {
  return (
    <>
      <PageHeader title="ผู้ใช้งาน" description="รายชื่อผู้ที่มีบัญชีเข้าใช้ Genius Stock" />
      <Callout tone="info" title="ผู้ใช้ทุกคนมีสิทธิ์เท่ากัน">
        <span>
          ระบบยังไม่แบ่งบทบาทหรือสิทธิ์การใช้งาน ผู้ใช้ใหม่สร้างบัญชีเองได้ที่หน้า <span className="font-semibold">สมัครสมาชิก</span>{" "}
          และแก้ไขชื่อหรือรหัสผ่านของตัวเองได้ที่{" "}
          <Link href="/settings" className="font-semibold underline underline-offset-4">
            ตั้งค่า
          </Link>
        </span>
      </Callout>
      <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
        <UserTable />
      </Suspense>
    </>
  );
}

async function UserTable() {
  await connection();
  const [users, me] = await Promise.all([listUsers(), getCurrentUser()]);

  return (
    <section className="min-w-0 rounded-xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-muted px-5 py-5 sm:px-6">
        <h2 className="text-xl leading-[1.4] font-semibold">ผู้ใช้ทั้งหมด</h2>
        <span className="text-[15px] text-muted-foreground tabular-nums">{formatNumber(users.length)} คน</span>
      </div>
      {users.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center text-muted-foreground">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted">
            <Icon icon={UserGroupIcon} size={24} />
          </span>
          ยังไม่มีผู้ใช้ในระบบ
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อ</TableHead>
                <TableHead>อีเมล</TableHead>
                <TableHead>สมัครเมื่อ</TableHead>
                <TableHead>ใช้งานล่าสุด</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id} className="last:border-0">
                  <TableCell className="py-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-9 flex-none items-center justify-center rounded-full bg-teal-100 text-[15px] font-bold text-teal-800"
                      >
                        {initialOf(u.name)}
                      </span>
                      <span className="font-semibold">{u.name}</span>
                      {me?.id === u.id ? (
                        <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-primary">
                          คุณ
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="text-[13px] text-muted-foreground tabular-nums">
                    {formatDateTime(u.createdAt)}
                  </TableCell>
                  <TableCell className="text-[13px] text-muted-foreground tabular-nums">
                    {u.lastActiveAt ? formatDateTime(u.lastActiveAt) : "ยังไม่เคยเข้าสู่ระบบ"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
