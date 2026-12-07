// 작성일시: 2026-12-07 11:14 (KST)
import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import Footer from "@/components/Footer";
import HeaderAuth from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "공정한 온라인 퀴즈 대회",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>
        <header className="site-header">
          <Link href="/">공정한 온라인 퀴즈 대회</Link>
          <Suspense>
            <HeaderAuth />
          </Suspense>
        </header>
        <main className="site-main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
