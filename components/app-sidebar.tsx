
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const menuItems = [
  { label: "Dashboard", href: "/", icon: "▦" },
  { label: "Upload Material", href: "/study", icon: "☁" },
  { label: "Document Library", href: "/documents", icon: "▤" },
  { label: "AI Assessment", href: "/assessment", icon: "▣" },
  { label: "Knowledge Gaps", href: "/knowledge-gaps", icon: "◎" },
  { label: "Study Plan", href: "/study-plan", icon: "▦" },
  { label: "AI Tutor", href: "/tutor", icon: "✧" },
  { label: "Analytics", href: "/analytics", icon: "▥" },
  { label: "Profile", href: "/profile", icon: "♙" },
];

export function AppSidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigation = (
    <>
      <Link
        href="/"
        onClick={() => setMobileOpen(false)}
        className="mb-9 flex items-center gap-3 px-2 pt-2"
      >
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-500 font-bold text-[#071820]">
          G
        </div>
        <span className="text-lg font-bold tracking-tight">
          GapFinder AI
        </span>
      </Link>

      <nav className="flex-1 space-y-2">
        {menuItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                active
                  ? "border border-emerald-400/20 bg-emerald-500/15 font-semibold text-emerald-300"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span className="w-5 text-center text-base">
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 border-t border-white/10 pt-4">
        <p className="text-xs text-slate-500">
          Intelligent Learning Platform
        </p>
        <p className="mt-1 text-xs text-emerald-400">
          Learn smarter with AI
        </p>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile menu button */}
      <button
        type="button"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={mobileOpen}
        className="fixed left-4 top-4 z-50 grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-[#0D172B] text-xl text-white shadow-lg md:hidden"
      >
        {mobileOpen ? "✕" : "☰"}
      </button>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
        />
      )}

      {/* Desktop sidebar */}
      <aside className="hidden min-h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-[#0D172B] p-4 text-white md:flex">
        {navigation}
      </aside>

      {/* Mobile sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/10 bg-[#0D172B] p-4 text-white shadow-2xl transition-transform duration-300 md:hidden ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {navigation}
      </aside>
    </>
  );
}
