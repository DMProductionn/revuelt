import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Revuelt ",
  description: "Проект Revuelt",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full bg-paper antialiased">
      <body className="flex min-h-full flex-col bg-paper font-sans font-medium leading-[1.1] text-ink">
        <main className="relative">{children}</main>
      </body>
    </html>
  );
}
