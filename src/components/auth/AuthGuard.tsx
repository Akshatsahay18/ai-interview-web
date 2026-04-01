"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { insforge } from "@/lib/insforge";
import Sidebar from "@/components/ui/Sidebar";
import type { User } from "@/types/database";
import { clearAuthHint, hasAuthHint } from "@/lib/auth-storage";

type GuardState =
  | { status: "loading" }
  | { status: "unauth" }
  | { status: "setup" }
  | { status: "ready"; profile: User };

export default function AuthGuard({
  children,
  requiredRole,
}: {
  children: React.ReactNode;
  requiredRole: "candidate" | "recruiter";
}) {
  const router = useRouter();
  const [state, setState] = useState<GuardState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const { data, error } = await insforge.auth.getCurrentUser();
      if (cancelled) return;

      if (error || !data.user) {
        clearAuthHint();
        setState({ status: "unauth" });
        router.replace("/auth/login");
        return;
      }

      const userId = data.user.id;
      let { data: profile } = await insforge.database
        .from("users")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (!profile) {
        const { data: created } = await insforge.database
          .from("users")
          .insert([
            {
              id: userId,
              email: data.user.email ?? "",
              full_name: data.user.profile?.name ?? null,
              avatar_url: data.user.profile?.avatar_url ?? null,
              role: requiredRole,
            },
          ])
          .select("*")
          .maybeSingle();
        profile = created;
      }

      if (cancelled) return;

      if (!profile) {
        setState({ status: "setup" });
        return;
      }

      if (profile.role !== requiredRole) {
        router.replace(`/${profile.role}/dashboard`);
        return;
      }

      setState({ status: "ready", profile: profile as User });
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [router, requiredRole]);

  if (state.status === "loading") {
    const showHint = hasAuthHint();
    return (
      <div className="min-h-screen bg-[#0e0e0e] flex flex-col items-center justify-center gap-4">
        <div className="w-5 h-5 border-2 border-[#222] border-t-[#c6ff4e] rounded-full animate-spin" />
        {showHint && (
          <p className="text-xs font-mono text-[#333]">Restoring session…</p>
        )}
      </div>
    );
  }

  if (state.status === "unauth") {
    return null;
  }

  if (state.status === "setup") {
    return (
      <div className="min-h-screen bg-[#0e0e0e] flex items-center justify-center p-8">
        <div className="max-w-md text-center">
          <p className="text-xs font-mono text-[#c6ff4e] uppercase tracking-widest mb-4">
            Setup Required
          </p>
          <h1 className="text-2xl font-extrabold text-[#f2f2f2] mb-3">
            Database not configured
          </h1>
          <p className="text-sm text-[#555]">
            Run the schema SQL on your InsForge backend, then{" "}
            <a href="/auth/login" className="text-[#f2f2f2] underline">
              sign in again
            </a>
            .
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#0e0e0e]">
      <Sidebar user={state.profile} />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
