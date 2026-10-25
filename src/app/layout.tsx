import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Host_Grotesk } from "next/font/google";
import { MotionRoot } from "@/components/ui/motion-root";
import "./globals.css";

const sans = Host_Grotesk({ variable: "--font-sans-brand", subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "MarichiInvoice", template: "%s | MarichiInvoice" },
  description: "MarichiInvoice: invoice financing for enterprises and the suppliers who sell to them.",
};

// Motion hides things only when this class is present, and it is never set under reduced motion: so a page with no script, or for a
// person who asked for less movement, is simply visible.
const JS_FLAG = "if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('js')";

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // An explicit choice is saved in a cookie so the server can render it: no script, no flash. With no cookie the page follows the device.
  const choice = (await cookies()).get("marichi-theme")?.value;
  const theme = choice === "light" || choice === "dark" ? choice : undefined;
  return (
    <html lang="en" className={`${sans.variable} h-full`} data-theme={theme} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: JS_FLAG }} /></head>
      <body className="min-h-full">{children}<MotionRoot /></body>
    </html>
  );
}
