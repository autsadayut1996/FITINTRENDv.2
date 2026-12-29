import "@fontsource-variable/dm-sans";
import "@fontsource-variable/noto-sans-thai";
import { Suspense } from "react";
import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "FitInTrend • สุขภาพและการออกกำลังกาย",
  description: "ติดตามการออกกำลังกาย บันทึกมื้ออาหาร และดูความก้าวหน้าร่วมกับเทรนเนอร์",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className="h-full">
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          <Suspense><Navbar /></Suspense>
          <main className="flex-1">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
