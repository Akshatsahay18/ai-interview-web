"use client";

/**
 * OAuth Callback — InsForge OAuth flow.
 *
 * InsForge redirects here as: /auth/callback?insforge_code=...
 * The SDK auto-exchanges insforge_code on init, but since that exchange
 * is async we poll getCurrentUser() with retries until the session is ready.
 */

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { insforge } from "@/lib/insforge";
import { persistAuthHint } from "@/lib/auth-storage";
import { Zap } from "lucide-react";
import { Suspense } from "react";

function CallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    // If InsForge reports an OAuth error in the URL, bail immediately.
    const insforgeError = searchParams.get("insforge_error");
    if (insforgeError) {
      setErrorMsg(decodeURIComponent(insforgeError));
      setStatus("error");
      setTimeout(() => router.replace(`/auth/login?error=${encodeURIComponent(insforgeError)}`), 3000);
      return;
    }

    async function finish() {
      // The SDK exchanges insforge_code automatically on init.
      // Poll getCurrentUser() until the session is ready (up to ~5 s).
      let user = null;
      for (let attempt = 0; attempt < 10; attempt++) {
        const { data } = await insforge.auth.getCurrentUser();
        if (data.user) { user = data.user; break; }
        await new Promise((r) => setTimeout(r, 500));
      }

      if (!user) {
        setErrorMsg("Could not verify session. Please sign in again.");
        setStatus("error");
        setTimeout(() => router.replace("/auth/login"), 3000);
        return;
      }

      try {
        const userId = user.id;
        const email  = user.email ?? "";

        const chosenRole =
          typeof window !== "undefined"
            ? (localStorage.getItem("signup_role") ?? "candidate")
            : "candidate";
        localStorage.removeItem("signup_role");

        // Check existing profile row.
        const { data: existing } = await insforge.database
          .from("users")
          .select("role")
          .eq("id", userId)
          .maybeSingle();

        if (!existing) {
          await insforge.database.from("users").insert([{
            id:         userId,
            email,
            full_name:  user.profile?.name  ?? null,
            avatar_url: user.profile?.avatar_url ?? null,
            role:       chosenRole,
          }]);
        }

        // Always land on candidate dashboard after OAuth to avoid role flicker; recruiters can switch in-app.
        persistAuthHint(userId);
        router.replace("/candidate/dashboard");
      } catch (err) {
        console.error("Callback profile error:", err);
        persistAuthHint(user.id);
        router.replace("/candidate/dashboard");
      }
    }

    finish();
  }, [router, searchParams]);

  return (
    <div className="min-h-screen bg-[#0e0e0e] flex flex-col items-center justify-center gap-6">
      <div className="flex items-center gap-2">
        <Zap className="w-5 h-5 text-[#c6ff4e]" />
        <span className="text-xs font-semibold tracking-widest uppercase text-[#f2f2f2]">
          InterviewNinja
        </span>
      </div>

      {status === "error" ? (
        <div className="text-sm text-red-400 font-mono px-6 py-3 border border-red-900 bg-red-950/30 rounded max-w-sm text-center">
          {errorMsg ?? "Sign-in failed."} Redirecting…
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div className="w-5 h-5 border-2 border-[#222] border-t-[#c6ff4e] rounded-full animate-spin" />
          <p className="text-xs font-mono text-[#444] animate-pulse">
            Completing sign-in…
          </p>
        </div>
      )}
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0e0e0e] flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-[#222] border-t-[#c6ff4e] rounded-full animate-spin" />
        </div>
      }
    >
      <CallbackInner />
    </Suspense>
  );
}
