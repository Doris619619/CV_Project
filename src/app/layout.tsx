import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "简历面试题生成器 | CV Interview Generator",
  description: "上传简历 PDF，生成面试问题、参考答案与解析。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
