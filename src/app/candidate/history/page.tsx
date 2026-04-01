"use client";

import { useEffect, useState } from "react";
import Badge from "@/components/ui/Badge";
import { formatDistanceToNow } from "date-fns";
import type { FeedbackResult } from "@/types/database";
import { insforge } from "@/lib/insforge";

type Attempt = {
  id: string;
  score?: number;
  submitted_at: string;
  language: string;
  code_submitted: string;
  feedback?: unknown;
  questions?: { prompt: string; difficulty: string };
  interview_sessions?: { title: string };
};

export default function CandidateHistoryPage() {
  const [loading, setLoading] = useState(true);
  const [typedAttempts, setTypedAttempts] = useState<Attempt[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: authData } = await insforge.auth.getCurrentUser();
      if (!authData.user || cancelled) {
        setLoading(false);
        return;
      }
      const { data: attempts } = await insforge.database
        .from("candidate_attempts")
        .select("*, questions(prompt, difficulty), interview_sessions(title)")
        .eq("candidate_id", authData.user.id)
        .order("submitted_at", { ascending: false });

      if (cancelled) return;
      setTypedAttempts((attempts as Attempt[] | null) ?? []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const avgScore =
    typedAttempts && typedAttempts.length > 0
      ? (typedAttempts.reduce((sum, a) => sum + (a.score ?? 0), 0) / typedAttempts.length).toFixed(1)
      : null;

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
        <p className="text-xs font-mono text-[#333] uppercase tracking-widest mb-2">Candidate</p>
        <h1 className="text-4xl font-extrabold text-[#f2f2f2]">History</h1>
      </div>

      {avgScore && typedAttempts && (
        <div className="grid grid-cols-3 border border-[#1c1c1c] rounded mb-10">
          {[
            { label: "Submissions", value: typedAttempts.length },
            { label: "Avg score", value: `${avgScore} / 10` },
            { label: "High scores (7+)", value: typedAttempts.filter((a) => (a.score ?? 0) >= 7).length },
          ].map((s, i) => (
            <div key={s.label} className={`px-6 py-5 ${i < 2 ? "border-r border-[#1c1c1c]" : ""}`}>
              <p className="text-2xl font-bold text-[#f2f2f2] font-mono mb-1">{s.value}</p>
              <p className="text-xs text-[#444] uppercase tracking-wider font-mono">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {typedAttempts && typedAttempts.length > 0 ? (
        <div className="space-y-3">
          {typedAttempts.map((a) => {
            const fb = a.feedback as FeedbackResult | null;
            const q = a.questions;
            const s = a.interview_sessions;
            return (
              <div key={a.id} className="border border-[#1c1c1c] rounded overflow-hidden">
                <div className="flex items-start justify-between gap-4 px-5 py-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-[#444] font-mono mb-1">{s?.title}</p>
                    <p className="text-sm font-medium text-[#f2f2f2]">{q?.prompt}</p>
                  </div>
                  {a.score != null && (
                    <span
                      className={`text-2xl font-extrabold font-mono shrink-0 ${a.score >= 7 ? "text-[#4ade80]" : a.score >= 4 ? "text-[#fbbf24]" : "text-[#f87171]"}`}
                    >
                      {a.score}
                      <span className="text-sm text-[#333]">/10</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 px-5 pb-4">
                  <Badge variant={q?.difficulty === "easy" ? "success" : q?.difficulty === "medium" ? "warning" : "danger"}>
                    {q?.difficulty}
                  </Badge>
                  <Badge variant="muted">{a.language}</Badge>
                  <span className="text-xs text-[#333] font-mono ml-auto">
                    {formatDistanceToNow(new Date(a.submitted_at), { addSuffix: true })}
                  </span>
                </div>
                {fb && (
                  <div className="border-t border-[#1c1c1c] px-5 py-4 bg-[#141414]">
                    <p className="text-xs text-[#888] leading-relaxed mb-3">{fb.summary}</p>
                    {fb.strengths.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {fb.strengths.slice(0, 3).map((str, i) => (
                          <span key={i} className="text-xs bg-[#0f2a15] text-[#4ade80] border border-[#1a4025] px-2 py-0.5 rounded-sm font-mono">
                            + {str}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <details className="border-t border-[#1c1c1c]">
                  <summary className="px-5 py-3 text-xs text-[#333] cursor-pointer hover:text-[#555] font-mono select-none">
                    View code
                  </summary>
                  <pre className="px-5 pb-4 text-xs text-[#555] font-mono overflow-auto max-h-36 bg-[#0e0e0e]">
                    {a.code_submitted}
                  </pre>
                </details>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-20 text-center border border-[#1c1c1c] rounded">
          <p className="text-sm text-[#333]">No submissions yet.</p>
        </div>
      )}
    </div>
  );
}
