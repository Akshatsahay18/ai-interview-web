"use client";

import { useState, useEffect } from "react";
import { insforge } from "@/lib/insforge";
import { persistAuthHint } from "@/lib/auth-storage";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Zap } from "lucide-react";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    insforge.auth.getCurrentUser().then(({ data }) => {
      if (data.user) {
        persistAuthHint(data.user.id);
        router.replace("/candidate/dashboard");
      }
    });
  }, [router]);

  async function signInWithGoogle() {
    setLoading(true);
    setError(null);
    // InsForge handles the full OAuth flow and redirects back here with ?insforge_code=...
    // The /auth/callback page client SDK then auto-exchanges the code for a session.
    const { error } = await insforge.auth.signInWithOAuth({
      provider: "google",
      redirectTo: `${window.location.origin}/auth/callback`,
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0e0e0e] flex">
      <div className="hidden lg:flex w-1/2 border-r border-[#1c1c1c] flex-col justify-between p-12">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-[#c6ff4e]" />
          <span className="text-sm font-semibold tracking-widest uppercase text-[#f2f2f2]">
            InterviewNinja
          </span>
        </div>
        <div>
          <p className="text-4xl font-extrabold text-[#f2f2f2] leading-tight mb-4">
            Every line of code
            <br />
            tells a story.
          </p>
          <p className="text-sm text-[#444]">Sign in and let AI tell yours.</p>
        </div>
        <p className="text-xs text-[#333] font-mono">v1.0 — 2026</p>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2 mb-12 lg:hidden">
            <Zap className="w-5 h-5 text-[#c6ff4e]" />
            <span className="text-sm font-semibold tracking-widest uppercase">
              InterviewNinja
            </span>
          </div>

          <h1 className="text-3xl font-extrabold text-[#f2f2f2] mb-2">Sign in</h1>
          <p className="text-sm text-[#444] mb-10">Continue your interview prep journey.</p>

          {error && (
            <div className="mb-6 px-4 py-3 border border-red-900 bg-red-950/30 rounded text-red-400 text-sm">
              {error}
            </div>
          )}

          <button
            onClick={signInWithGoogle}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-[#141414] border border-[#222] hover:border-[#333] hover:bg-[#1a1a1a] text-[#f2f2f2] font-medium py-3 px-4 rounded transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed text-sm"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            {loading ? "Signing in..." : "Continue with Google"}
          </button>

          <div className="mt-8 flex items-center gap-3">
            <div className="flex-1 h-px bg-[#1c1c1c]" />
            <span className="text-xs text-[#333]">or</span>
            <div className="flex-1 h-px bg-[#1c1c1c]" />
          </div>

          <p className="text-center text-sm text-[#444] mt-8">
            No account?{" "}
            <Link href="/auth/signup" className="text-[#f2f2f2] hover:text-[#c6ff4e] transition-colors">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
