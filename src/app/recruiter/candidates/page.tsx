"use client";

import { useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { insforge } from "@/lib/insforge";

type CandidateUser = { id: string; full_name: string | null; email: string; avatar_url: string | null };
type Attempt = {
  candidate_id: string;
  score?: number;
  submitted_at: string;
  session_id: string;
  users?: CandidateUser;
};

export default function RecruiterCandidatesPage() {
  const [loading, setLoading] = useState(true);
  const [candidates, setCandidates] = useState<
    {
      user: CandidateUser;
      totalAttempts: number;
      scoreSum: number;
      sessions: Set<string>;
      lastActive: string;
      avgScore: number;
      sessionCount: number;
    }[]
  >([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: attempts } = await insforge.database
        .from("candidate_attempts")
        .select("*, users(id, full_name, email, avatar_url), questions(prompt, difficulty), interview_sessions(id, title, recruiter_id)")
        .order("submitted_at", { ascending: false });

      if (cancelled) return;

      const candidateMap = new Map<
        string,
        {
          user: CandidateUser;
          totalAttempts: number;
          scoreSum: number;
          sessions: Set<string>;
          lastActive: string;
        }
      >();

      ((attempts as Attempt[] | null) ?? []).forEach((a) => {
        const candidate = a.users;
        if (!candidate) return;
        if (!candidateMap.has(candidate.id)) {
          candidateMap.set(candidate.id, {
            user: candidate,
            totalAttempts: 0,
            scoreSum: 0,
            sessions: new Set(),
            lastActive: a.submitted_at,
          });
        }
        const entry = candidateMap.get(candidate.id)!;
        entry.totalAttempts++;
        entry.scoreSum += a.score ?? 0;
        entry.sessions.add(a.session_id);
        if (new Date(a.submitted_at) > new Date(entry.lastActive)) entry.lastActive = a.submitted_at;
      });

      const list = Array.from(candidateMap.values()).map((c) => ({
        ...c,
        avgScore: c.totalAttempts > 0 ? Math.round(c.scoreSum / c.totalAttempts) : 0,
        sessionCount: c.sessions.size,
      }));

      setCandidates(list);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex justify-center">
        <div className="w-5 h-5 border-2 border-[#222] border-t-[#c6ff4e] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="mb-10 pb-8 border-b border-[#1c1c1c]">
        <p className="text-xs font-mono text-[#333] uppercase tracking-widest mb-2">Recruiter</p>
        <h1 className="text-4xl font-extrabold text-[#f2f2f2]">Candidates</h1>
        <p className="text-sm text-[#444] mt-2">All candidates who submitted to your sessions.</p>
      </div>

      {candidates.length > 0 ? (
        <div className="space-y-2">
          {candidates.map((c) => {
            const displayName = c.user.full_name ?? c.user.email.split("@")[0];
            return (
              <div
                key={c.user.id}
                className="flex items-center gap-4 p-5 border border-[#1c1c1c] rounded hover:bg-[#141414] transition-colors"
              >
                {c.user.avatar_url ? (
                  <img src={c.user.avatar_url} alt={displayName} className="w-9 h-9 rounded-full object-cover grayscale shrink-0" />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-[#1c1c1c] border border-[#2a2a2a] flex items-center justify-center text-[#444] font-bold text-sm shrink-0">
                    {displayName[0].toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[#f2f2f2] text-sm">{displayName}</p>
                  <p className="text-xs text-[#333] font-mono">{c.user.email}</p>
                  <div className="flex items-center gap-4 mt-1">
                    <span className="text-xs text-[#222] font-mono">
                      {c.sessionCount} session{c.sessionCount !== 1 ? "s" : ""}
                    </span>
                    <span className="text-xs text-[#222] font-mono">
                      {c.totalAttempts} submission{c.totalAttempts !== 1 ? "s" : ""}
                    </span>
                    <span className="text-xs text-[#222] font-mono">
                      {formatDistanceToNow(new Date(c.lastActive), { addSuffix: true })}
                    </span>
                  </div>
                </div>
                <span
                  className={`text-2xl font-extrabold font-mono shrink-0 ${c.avgScore >= 7 ? "text-[#4ade80]" : c.avgScore >= 4 ? "text-[#fbbf24]" : "text-[#f87171]"}`}
                >
                  {c.avgScore}
                  <span className="text-sm text-[#333]">/10</span>
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-20 text-center border border-[#1c1c1c] rounded">
          <p className="text-sm text-[#333] mb-3">No candidates yet</p>
          <Link href="/recruiter/sessions" className="text-xs text-[#444] hover:text-[#c6ff4e] transition-colors">
            View your sessions →
          </Link>
        </div>
      )}
    </div>
  );
}
