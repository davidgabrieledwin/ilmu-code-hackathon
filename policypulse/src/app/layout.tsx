import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "PolicyPulse — AI Political News & Policy Analysis",
  description:
    "AI-curated political news and policy analysis. Ingests coverage, summarizes, classifies topics, and detects bias.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
              <span className="rounded bg-blue-600 px-2 py-0.5 text-white">Policy</span>Pulse
            </Link>
            <nav className="flex items-center gap-6 text-sm font-medium text-slate-600">
              <Link href="/" className="hover:text-blue-600">News</Link>
              <Link href="/topics" className="hover:text-blue-600">Topics</Link>
              <Link href="/assistant" className="hover:text-blue-600">Ask PolicyPulse</Link>
              <Link href="/dashboard" className="rounded bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-700">
                Dashboard
              </Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mt-16 border-t border-slate-200 py-6 text-center text-xs text-slate-400">
          PolicyPulse — AI news company for politics & policy. Hackathon build.
        </footer>
      </body>
    </html>
  );
}
