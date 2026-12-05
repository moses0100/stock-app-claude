import type { Metadata } from "next";
import { Anuphan, Geist_Mono, Inter } from "next/font/google";
import { AppShell } from "@/components/layout/app-shell";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// Inter ใช้กับภาษาอังกฤษและตัวเลข ส่วน Anuphan รับอักษรไทย
// (Inter ไม่มีอักษรไทย เบราว์เซอร์จึงตกมาใช้ Anuphan ตาม --font-sans ใน globals.css)
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const anuphan = Anuphan({
  variable: "--font-anuphan",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Genius Stock — ระบบจัดการคลังสินค้า",
  description: "จัดการสินค้า รับเข้า เบิกจ่าย และแจ้งเตือนสินค้าใกล้หมด",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="th"
      className={`${inter.variable} ${anuphan.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <AppShell>{children}</AppShell>
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
