"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import Badge from "@/components/ui/Badge";
import LiveFeed from "@/components/recruiter/LiveFeed";
import { insforge } from "@/lib/insforge";
import type { CandidateAttempt } from "@/types/database";

export default function RecruiterDashboard() {
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");
  const [firstName, setFirstName] = useState("there");
  const [sessions, setSessions] = useState<{ id: string; title: string; is_active: boolean }[] | null>(null);
  const [recentAttempts, setRecentAttempts] = useState<CandidateAttempt[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: authData } = await insforge.auth.getCurrentUser();
      if (!authData.user || cancelled) {
        setLoading(false);
        return;
      }
      const uid = authData.user.id;
      setUserId(uid);

      const [{ data: profile }, { data: sess }, { data: attempts }] = await Promise.all([
        insforge.database.from("users").select("*").eq("id", uid).maybeSingle(),
        insforge.database
          .from("interview_sessions")
          .select("*")
          .eq("recruiter_id", uid)
          .order("created_at", { ascending: false })
          .limit(5),
        insforge.database
          .from("candidate_attempts")
          .select("*, questions(prompt, difficulty), interview_sessions(title, recruiter_id), users(full_name, email, avatar_url)")
          .order("submitted_at", { ascending: false })
          .limit(10),
      ]);

      if (cancelled) return;
      const fn = (profile as { full_name?: string } | null)?.full_name?.split(" ")[0];
      if (fn) setFirstName(fn);
      setSessions(sess as typeof sessions);
      setRecentAttempts((attempts as CandidateAttempt[] | null) ?? []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const totalSubmissions = recentAttempts.length;
  const avgScore =
    recentAttempts.length > 0
      ? (recentAttempts.reduce((sum, a) => sum + (a.score ?? 0), 0) / recentAttempts.length).toFixed(1)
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
      <div className="flex items-start justify-between mb-10 pb-8 border-b border-[#1c1c1c]">
        <div>
          <p className="text-xs font-mono text-[#333] uppercase tracking-widest mb-2">Recruiter</p>
          <h1 className="text-4xl font-extrabold text-[#f2f2f2]">Hey, {firstName}.</h1>
        </div>
        <Link
          href="/recruiter/sessions/new"
          className="flex items-center gap-2 bg-[#c6ff4e] text-[#0e0e0e] font-bold text-xs px-4 py-2.5 rounded hover:bg-[#d4ff6e] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> New session
        </Link>
      </div>

      <div className="grid grid-cols-3 border border-[#1c1c1c] rounded mb-10">
        {[
          { label: "Sessions", value: sessions?.length ?? 0 },
          { label: "Submissions", value: totalSubmissions },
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
            <h2 className="text-sm font-semibold text-[#f2f2f2] uppercase tracking-wider">My Sessions</h2>
            <Link href="/recruiter/sessions" className="text-xs text-[#444] hover:text-[#c6ff4e] flex items-center gap-1 transition-colors">
              Manage <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {sessions && sessions.length > 0 ? (
              sessions.map((s) => (
                <Link
                  key={s.id}
                  href={`/recruiter/sessions/${s.id}`}
                  className="flex items-center justify-between p-4 border border-[#1c1c1c] rounded hover:border-[#2a2a2a] hover:bg-[#141414] transition-all group"
                >
                  <div>
                    <p className="text-sm font-medium text-[#f2f2f2] mb-1">{s.title}</p>
                    <Badge variant={s.is_active ? "success" : "muted"}>{s.is_active ? "active" : "closed"}</Badge>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#2a2a2a] group-hover:text-[#c6ff4e] transition-colors" />
                </Link>
              ))
            ) : (
              <div className="py-10 text-center border border-[#1c1c1c] rounded">
                <p className="text-xs text-[#333] mb-2">No sessions yet</p>
                <Link href="/recruiter/sessions/new" className="text-xs text-[#444] hover:text-[#c6ff4e] transition-colors">
                  Create your first →
                </Link>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2 mb-5">
            <h2 className="text-sm font-semibold text-[#f2f2f2] uppercase tracking-wider">Live Activity</h2>
            <span className="flex items-center gap-1 text-xs text-[#4ade80] font-mono border border-[#1a4025] bg-[#0f2a15] px-2 py-0.5 rounded-sm">
              <span className="w-1.5 h-1.5 bg-[#4ade80] rounded-full animate-pulse" />
              live
            </span>
          </div>
          <LiveFeed recruiterId={userId} initialAttempts={recentAttempts} />
        </div>
      </div>
    </div>
  );
}
