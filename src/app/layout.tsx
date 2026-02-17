import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import React from "react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Smart Bookmark App",
  description: "Private, realtime bookmarks powered by Supabase & Next.js",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-slate-950 text-slate-100 min-h-screen`}
      >
        <div className="min-h-screen flex flex-col">
          <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur">
            <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
              <h1 className="text-lg font-semibold tracking-tight">
                Smart Bookmark App
              </h1>
              <span className="text-xs text-slate-400">
                Next.js + Supabase Realtime
              </span>
            </div>
          </header>
          <main className="flex-1">
            <div className="mx-auto max-w-3xl px-4 py-8">{children}</div>
          </main>
          <footer className="border-t border-slate-800 bg-slate-900/70 text-xs text-slate-400">
            <div className="mx-auto flex max-w-3xl justify-between px-4 py-3">
              <span>Built with Next.js & Supabase</span>
              <span>Bookmarks are private per user</span>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
