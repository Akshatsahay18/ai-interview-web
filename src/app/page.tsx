import Link from "next/link";
import { ArrowRight, Zap } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0e0e0e] text-[#f2f2f2] flex flex-col">
      {/* Nav */}
      <nav className="flex items-center justify-between px-8 py-6 border-b border-[#1c1c1c]">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-[#c6ff4e]" />
          <span className="text-sm font-semibold tracking-widest uppercase text-[#f2f2f2]">
            InterviewNinja
          </span>
        </div>
        <div className="flex items-center gap-6">
          <Link
            href="/auth/login"
            className="text-sm text-[#555] hover:text-[#f2f2f2] transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/auth/signup"
            className="text-sm bg-[#c6ff4e] text-[#0e0e0e] font-semibold px-4 py-2 rounded hover:bg-[#d4ff6e] transition-colors"
          >
            Get started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex-1 flex flex-col justify-center px-8 pt-20 pb-24 max-w-5xl mx-auto w-full">
        <div className="mb-6">
          <span className="inline-block text-xs font-mono text-[#555] border border-[#222] px-3 py-1.5 rounded-sm tracking-wider uppercase">
            v1.0 — AI-Powered
          </span>
        </div>

        <h1 className="text-[clamp(3rem,8vw,7rem)] font-extrabold leading-[0.9] tracking-tight text-[#f2f2f2] mb-8">
          Code.
          <br />
          Submit.
          <br />
          <span className="text-[#c6ff4e]">Get Hired.</span>
        </h1>

        <p className="text-lg text-[#555] max-w-xl mb-12 leading-relaxed font-normal">
          The only platform where every submission gets evaluated by AI — you
          get a score, your strengths, and exactly what to fix. No waiting.
        </p>

        <div className="flex items-center gap-4">
          <Link
            href="/auth/signup"
            className="inline-flex items-center gap-2 bg-[#c6ff4e] text-[#0e0e0e] font-bold px-6 py-3 rounded hover:bg-[#d4ff6e] transition-colors text-sm"
          >
            Start for free <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/auth/signup"
            className="inline-flex items-center gap-2 border border-[#222] text-[#555] hover:text-[#f2f2f2] hover:border-[#333] font-medium px-6 py-3 rounded transition-colors text-sm"
          >
            I&apos;m a recruiter
          </Link>
        </div>
      </section>

      {/* Divider row */}
      <div className="border-t border-[#1c1c1c]">
        <div className="grid grid-cols-2 md:grid-cols-4 max-w-5xl mx-auto">
          {[
            { val: "7", label: "Languages" },
            { val: "Real-time", label: "AI Feedback" },
            { val: "Live", label: "Recruiter View" },
            { val: "OpenAI", label: "Evaluation Model" },
          ].map((s, i) => (
            <div
              key={s.label}
              className={`px-8 py-8 ${i < 3 ? "border-r border-[#1c1c1c]" : ""}`}
            >
              <p className="text-2xl font-bold text-[#f2f2f2] mb-0.5">{s.val}</p>
              <p className="text-xs text-[#444] uppercase tracking-widest font-mono">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Feature rows */}
      <section className="border-t border-[#1c1c1c] max-w-5xl mx-auto w-full">
        {[
          {
            num: "01",
            title: "In-Browser Code Editor",
            desc: "Full Monaco (VS Code) editor with syntax highlighting, autocomplete, and support for JS, TS, Python, Java, C++, Go, and Rust.",
          },
          {
            num: "02",
            title: "AI Evaluation Engine",
            desc: "Submit your code and receive an instant score out of 10, detailed strengths, specific improvements, plus time and space complexity analysis.",
          },
          {
            num: "03",
            title: "Live Recruiter Dashboard",
            desc: "Recruiters watch submissions appear in real time via Supabase Realtime — no refresh needed. Per-candidate scores and AI feedback at a glance.",
          },
        ].map((f) => (
          <div
            key={f.num}
            className="grid md:grid-cols-12 border-b border-[#1c1c1c] group hover:bg-[#141414] transition-colors"
          >
            <div className="md:col-span-2 flex items-start px-8 py-8 border-r border-[#1c1c1c]">
              <span className="font-mono text-xs text-[#333]">{f.num}</span>
            </div>
            <div className="md:col-span-4 flex items-start px-8 py-8 border-r border-[#1c1c1c]">
              <h3 className="font-bold text-[#f2f2f2]">{f.title}</h3>
            </div>
            <div className="md:col-span-6 flex items-start px-8 py-8">
              <p className="text-sm text-[#555] leading-relaxed">{f.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* CTA */}
      <section className="border-t border-[#1c1c1c] px-8 py-20 text-center">
        <h2 className="text-4xl md:text-5xl font-extrabold text-[#f2f2f2] mb-6">
          Ready to go ninja?
        </h2>
        <Link
          href="/auth/signup"
          className="inline-flex items-center gap-2 bg-[#c6ff4e] text-[#0e0e0e] font-bold px-8 py-4 rounded hover:bg-[#d4ff6e] transition-colors"
        >
          Create free account <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1c1c1c] px-8 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#c6ff4e]" />
          <span className="text-xs text-[#333] font-mono uppercase tracking-widest">
            InterviewNinja
          </span>
        </div>
        <p className="text-xs text-[#333]">© 2026</p>
      </footer>
    </div>
  );
}
