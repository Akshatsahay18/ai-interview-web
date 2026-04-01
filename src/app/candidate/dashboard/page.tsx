"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Badge from "@/components/ui/Badge";
import { formatDistanceToNow } from "date-fns";
import { insforge } from "@/lib/insforge";

export default function CandidateDashboard() {
  const [loading, setLoading] = useState(true);
  const [firstName, setFirstName] = useState("there");
  const [sessions, setSessions] = useState<{ id: string; title: string }[] | null>(null);
  const [attempts, setAttempts] = useState<
    {
      id: string;
      score?: number;
      submitted_at: string;
      questions?: { prompt: string; difficulty: string };
    }[]
  >([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: authData } = await insforge.auth.getCurrentUser();
      if (!authData.user || cancelled) {
        setLoading(false);
        return;
      }
      const userId = authData.user.id;

      const [{ data: profile }, { data: sess }, { data: att }] = await Promise.all([
        insforge.database.from("users").select("*").eq("id", userId).maybeSingle(),
        insforge.database
          .from("interview_sessions")
          .select("*")
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(5),
        insforge.database
          .from("candidate_attempts")
          .select("*, questions(prompt, difficulty), interview_sessions(title)")
          .eq("candidate_id", userId)
          .order("submitted_at", { ascending: false })
          .limit(5),
      ]);

      if (cancelled) return;
      const fn = (profile as { full_name?: string } | null)?.full_name?.split(" ")[0];
      if (fn) setFirstName(fn);
      setSessions(sess as { id: string; title: string }[] | null);
      setAttempts((att as typeof attempts) ?? []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const avgScore =
    attempts.length > 0
      ? (attempts.reduce((sum, a) => sum + (a.score ?? 0), 0) / attempts.length).toFixed(1)
      : null;

  if (loading) {
    return (
      <div className="p-8 flex justify-center">
        <div className="w-5 h-5 border-2 border-[#222] border-t-[#c6ff4e] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-10 pb-8 border-b border-[#1c1c1c]">
        <p className="text-xs font-mono text-[#333] uppercase tracking-widest mb-2">Candidate</p>
        <h1 className="text-4xl font-extrabold text-[#f2f2f2]">Hey, {firstName}.</h1>
      </div>

      <div className="grid grid-cols-3 border border-[#1c1c1c] rounded mb-10">
        {[
          { label: "Sessions available", value: sessions?.length ?? 0 },
          { label: "Submissions", value: attempts.length },
          { label: "Avg score", value: avgScore ? `${avgScore} / 10` : "—" },
        ].map((s, i) => (
          <div key={s.label} className={`px-6 py-5 ${i < 2 ? "border-r border-[#1c1c1c]" : ""}`}>
            <p className="text-2xl font-bold text-[#f2f2f2] font-mono mb-1">{s.value}</p>
            <p className="text-xs text-[#444] uppercase tracking-wider font-mono">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-10">
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-[#f2f2f2] uppercase tracking-wider">Available Interviews</h2>
            <Link href="/candidate/session" className="text-xs text-[#444] hover:text-[#c6ff4e] flex items-center gap-1 transition-colors">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {sessions && sessions.length > 0 ? (
              sessions.map((s) => (
                <Link
                  key={s.id}
                  href={`/candidate/session/${s.id}`}
                  className="flex items-center justify-between p-4 border border-[#1c1c1c] rounded hover:border-[#2a2a2a] hover:bg-[#141414] transition-all group"
                >
                  <div>
                    <p className="text-sm font-medium text-[#f2f2f2] mb-1">{s.title}</p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#2a2a2a] group-hover:text-[#c6ff4e] transition-colors" />
                </Link>
              ))
            ) : (
              <div className="py-10 text-center border border-[#1c1c1c] rounded">
                <p className="text-xs text-[#333]">No sessions yet</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-semibold text-[#f2f2f2] uppercase tracking-wider">Recent Submissions</h2>
            <Link href="/candidate/history" className="text-xs text-[#444] hover:text-[#c6ff4e] flex items-center gap-1 transition-colors">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {attempts.length > 0 ? (
              attempts.map((a) => {
                const q = a.questions;
                return (
                  <div key={a.id} className="flex items-center justify-between p-4 border border-[#1c1c1c] rounded">
                    <div className="flex-1 min-w-0 pr-3">
                      <p className="text-sm text-[#888] truncate mb-1">{q?.prompt?.slice(0, 55)}…</p>
                      <div className="flex items-center gap-2">
                        <Badge variant={q?.difficulty === "easy" ? "success" : q?.difficulty === "medium" ? "warning" : "danger"}>
                          {q?.difficulty}
                        </Badge>
                        <span className="text-xs text-[#333] font-mono">
                          {formatDistanceToNow(new Date(a.submitted_at), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                    {a.score != null && (
                      <span
                        className={`text-sm font-bold font-mono shrink-0 ${a.score >= 7 ? "text-[#4ade80]" : a.score >= 4 ? "text-[#fbbf24]" : "text-[#f87171]"}`}
                      >
                        {a.score}/10
                      </span>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="py-10 text-center border border-[#1c1c1c] rounded">
                <p className="text-xs text-[#333] mb-2">No submissions yet</p>
                <Link href="/candidate/session" className="text-xs text-[#444] hover:text-[#c6ff4e] transition-colors">
                  Start your first interview →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
