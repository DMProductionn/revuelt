import type { Metadata } from "next";
import { Header } from "@/widgets";
import "./globals.css";

export const metadata: Metadata = {
  title: "Revuelt ",
  description: "Проект Revuelt",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full bg-paper antialiased">
      <body className="flex min-h-full flex-col bg-paper font-sans font-medium leading-[1.1] text-ink">
        <div className="relative">
          <Header />
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}
