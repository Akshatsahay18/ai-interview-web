"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { insforge } from "@/lib/insforge";
import { clearAuthHint } from "@/lib/auth-storage";
import {
  Zap, LayoutDashboard, Code2, History, Users, FolderOpen, LogOut, RefreshCw,
} from "lucide-react";
import clsx from "clsx";
import type { User } from "@/types/database";
import { useState } from "react";

interface NavItem { href: string; label: string; icon: React.ReactNode; }

const candidateNav: NavItem[] = [
  { href: "/candidate/dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
  { href: "/candidate/session",   label: "Interviews", icon: <Code2 className="w-4 h-4" /> },
  { href: "/candidate/history",   label: "History",    icon: <History className="w-4 h-4" /> },
];
const recruiterNav: NavItem[] = [
  { href: "/recruiter/dashboard",  label: "Dashboard",  icon: <LayoutDashboard className="w-4 h-4" /> },
  { href: "/recruiter/sessions",   label: "Sessions",   icon: <FolderOpen className="w-4 h-4" /> },
  { href: "/recruiter/candidates", label: "Candidates", icon: <Users className="w-4 h-4" /> },
];

export default function Sidebar({ user }: { user: User }) {
  const pathname = usePathname();
  const router = useRouter();
  const nav = user.role === "recruiter" ? recruiterNav : candidateNav;
  const [switching, setSwitching] = useState(false);

  async function signOut() {
    await insforge.auth.signOut();
    clearAuthHint();
    router.push("/auth/login");
  }

  async function switchRole() {
    setSwitching(true);
    const newRole = user.role === "candidate" ? "recruiter" : "candidate";
    await insforge.database
      .from("users")
      .update({ role: newRole })
      .eq("id", user.id);
    router.push(`/${newRole}/dashboard`);
    router.refresh();
    setSwitching(false);
  }

  const displayName = user.full_name ?? user.email.split("@")[0];

  return (
    <aside className="w-56 shrink-0 bg-[#0e0e0e] border-r border-[#1c1c1c] flex flex-col h-screen sticky top-0">
      <div className="px-5 py-5 border-b border-[#1c1c1c]">
        <Link href="/" className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#c6ff4e]" />
          <span className="text-xs font-semibold tracking-widest uppercase text-[#f2f2f2]">
            InterviewNinja
          </span>
        </Link>
      </div>

      <div className="px-5 py-4 border-b border-[#1c1c1c]">
        <div className="flex items-center gap-3 mb-3">
          {user.avatar_url ? (
            <img src={user.avatar_url} alt={displayName} className="w-7 h-7 rounded-full object-cover grayscale" />
          ) : (
            <div className="w-7 h-7 rounded-full bg-[#1c1c1c] border border-[#2a2a2a] flex items-center justify-center text-[#555] text-xs font-bold">
              {displayName[0].toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#f2f2f2] truncate">{displayName}</p>
            <p className="text-xs text-[#333] capitalize font-mono">{user.role}</p>
          </div>
        </div>
        <button
          onClick={switchRole}
          disabled={switching}
          className="w-full flex items-center justify-center gap-1.5 text-xs text-[#333] hover:text-[#888] border border-[#1c1c1c] hover:border-[#2a2a2a] rounded px-2 py-1.5 transition-colors font-mono disabled:opacity-40"
        >
          <RefreshCw className={clsx("w-3 h-3", switching && "animate-spin")} />
          Switch to {user.role === "candidate" ? "recruiter" : "candidate"}
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {nav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "flex items-center gap-3 px-3 py-2.5 rounded text-xs font-medium transition-colors",
                active ? "bg-[#1c1c1c] text-[#f2f2f2]" : "text-[#444] hover:text-[#888] hover:bg-[#141414]"
              )}
            >
              <span className={active ? "text-[#c6ff4e]" : ""}>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 py-4 border-t border-[#1c1c1c]">
        <button
          onClick={signOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded text-xs font-medium text-[#333] hover:text-[#888] hover:bg-[#141414] transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
