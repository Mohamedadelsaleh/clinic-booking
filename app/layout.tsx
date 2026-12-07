import type { Metadata } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import { Fraunces } from "next/font/google";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geist = localFont({ src: "./fonts/GeistVF.woff", variable: "--font-geist-sans", weight: "100 900" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: "Northside Clinic — book an appointment",
  description: "Pick a service, choose who you want to see, and take a slot that is really free.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable, fraunces.variable)}>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
            <Link href="/" className="flex shrink-0 items-center gap-2 text-sm font-semibold tracking-tight sm:text-base">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">N</span>
              <span className="hidden whitespace-nowrap sm:inline">Northside Clinic</span>
            </Link>
            <nav className="flex items-center gap-0.5 text-[13px] sm:gap-1 sm:text-sm">
              <Link className="whitespace-nowrap rounded-md px-2 py-2 hover:bg-muted sm:px-3" href="/">Services</Link>
              <Link className="whitespace-nowrap rounded-md px-2 py-2 hover:bg-muted sm:px-3" href="/my-bookings">My bookings</Link>
              <Link className="whitespace-nowrap rounded-md px-2 py-2 hover:bg-muted sm:px-3" href="/admin">Reception</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">{children}</main>
        <footer className="border-t py-8 text-sm text-muted-foreground">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            Northside Clinic · 14 El-Nasr Street, Cairo · Open Saturday to Thursday, 9am to 5pm
          </div>
        </footer>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
