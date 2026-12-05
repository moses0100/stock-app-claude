import { AppShell } from "@/components/layout/app-shell"

// หน้าหลักของแอป (ต้อง login) ใช้ AppShell — หน้า auth อยู่ใน app/(auth) ซึ่งไม่มี Sidebar
export default function AppLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>
}
