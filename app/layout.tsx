import type { Metadata } from "next";
import { headers } from "next/headers";
import { JetBrains_Mono, Outfit } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Percy: your course, as a tutor that runs your code",
  description: "Percy turns any programming course into a personal tutor that actually runs your code. Try IITB CS101.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Reading headers makes every page dynamic, which the per-request CSP nonce (proxy.ts) needs:
  // Next adds the nonce to its scripts only when it renders the page for that request.
  await headers();
  return (
    <html lang="en" className={`${outfit.variable} ${jetbrains.variable} antialiased`}>
      <body className="flex min-h-[100dvh] flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
