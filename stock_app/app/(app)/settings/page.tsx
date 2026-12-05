import { connection } from "next/server";
import { Suspense } from "react";
import { Callout } from "@/components/callout";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/page-header";
import { getCurrentUser } from "@/lib/session";
import { ChangePasswordForm, ProfileForm } from "./settings-forms";

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="ตั้งค่า" description="จัดการข้อมูลบัญชีและรหัสผ่านของคุณ" />
      <Suspense fallback={<Skeleton className="h-[460px] rounded-xl" />}>
        <AccountSettings />
      </Suspense>
    </>
  );
}

async function AccountSettings() {
  await connection();
  const user = await getCurrentUser();

  if (!user) {
    return (
      <Callout tone="warning" title="ไม่พบข้อมูลผู้ใช้">
        เซสชันอาจหมดอายุหรือฐานข้อมูลใช้งานไม่ได้ กรุณาลองใหม่อีกครั้ง หรือออกจากระบบแล้วเข้าสู่ระบบใหม่
      </Callout>
    );
  }

  return (
    <div className="flex flex-wrap items-stretch gap-6">
      <ProfileForm name={user.name} email={user.email} />
      <ChangePasswordForm />
    </div>
  );
}
