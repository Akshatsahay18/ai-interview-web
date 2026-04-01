"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Badge from "@/components/ui/Badge";
import { formatDistanceToNow } from "date-fns";
import type { FeedbackResult } from "@/types/database";
import { insforge } from "@/lib/insforge";

type CandidateUser = { id: string; full_name: string | null; email: string; avatar_url: string | null };
type Attempt = {
  id: string;
  score?: number;
  submitted_at: string;
  code_submitted: string;
  feedback?: unknown;
  users?: CandidateUser;
  questions?: { prompt: string; difficulty: string };
};

type Question = { id: string; prompt: string; difficulty: string; expected_concepts: string[] };

export default function SessionDetailPage() {
  const params = useParams();
  const sessionId = params.sessionId as string;
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [session, setSession] = useState<{
    title: string;
    description?: string;
    is_active: boolean;
  } | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [candidates, setCandidates] = useState<{ user: CandidateUser; attempts: Attempt[] }[]>([]);
  const [attemptsLen, setAttemptsLen] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: authData } = await insforge.auth.getCurrentUser();
      if (!authData.user || cancelled) {
        setLoading(false);
        return;
      }
      const userId = authData.user.id;

      const { data: sess } = await insforge.database
        .from("interview_sessions")
        .select("*")
        .eq("id", sessionId)
        .eq("recruiter_id", userId)
        .maybeSingle();

      if (!sess) {
        if (!cancelled) {
          setNotFound(true);
          setLoading(false);
        }
        return;
      }

      const [{ data: qlist }, { data: attempts }] = await Promise.all([
        insforge.database
          .from("questions")
          .select("*")
          .eq("session_id", sessionId)
          .order("order_index", { ascending: true }),
        insforge.database
          .from("candidate_attempts")
          .select("*, users(id, full_name, email, avatar_url), questions(prompt, difficulty)")
          .eq("session_id", sessionId)
          .order("submitted_at", { ascending: false }),
      ]);

      if (cancelled) return;

      const att = (attempts as Attempt[] | null) ?? [];
      const candidateMap = new Map<string, { user: CandidateUser; attempts: Attempt[] }>();
      att.forEach((a) => {
        const candidate = a.users;
        if (!candidate) return;
        if (!candidateMap.has(candidate.id)) candidateMap.set(candidate.id, { user: candidate, attempts: [] });
        candidateMap.get(candidate.id)!.attempts.push(a);
      });

      setSession(sess as typeof session);
      setQuestions((qlist as Question[]) ?? []);
      setCandidates(Array.from(candidateMap.values()));
      setAttemptsLen(att.length);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  if (loading) {
    return (
      <div className="p-8 flex justify-center">
        <div className="w-5 h-5 border-2 border-[#222] border-t-[#c6ff4e] rounded-full animate-spin" />
      </div>
    );
  }

  if (notFound || !session) {
    return (
      <div className="p-8">
        <p className="text-sm text-[#444]">Session not found.</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <Link
        href="/recruiter/sessions"
        className="inline-flex items-center gap-1.5 text-xs text-[#333] hover:text-[#888] mb-8 font-mono transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </Link>

      <div className="mb-10 pb-8 border-b border-[#1c1c1c]">
        <div className="flex items-center gap-3 mb-1">
          <h1 className="text-4xl font-extrabold text-[#f2f2f2]">{session.title}</h1>
          <Badge variant={session.is_active ? "success" : "muted"}>{session.is_active ? "active" : "closed"}</Badge>
        </div>
        {session.description && <p className="text-sm text-[#444] mt-2">{session.description}</p>}
      </div>

      <div className="grid grid-cols-3 border border-[#1c1c1c] rounded mb-10">
        {[
          { label: "Questions", value: questions.length },
          { label: "Candidates", value: candidates.length },
          { label: "Submissions", value: attemptsLen },
        ].map((s, i) => (
          <div key={s.label} className={`px-6 py-5 ${i < 2 ? "border-r border-[#1c1c1c]" : ""}`}>
            <p className="text-2xl font-bold text-[#f2f2f2] font-mono mb-1">{s.value}</p>
            <p className="text-xs text-[#444] uppercase tracking-wider font-mono">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-10">
        <div>
          <h2 className="text-xs font-mono text-[#444] uppercase tracking-widest mb-5">Questions</h2>
          <div className="space-y-2">
            {questions.map((q, i) => (
              <div key={q.id} className="p-4 border border-[#1c1c1c] rounded">
                <div className="flex items-start gap-3">
                  <span className="text-xs text-[#222] font-mono shrink-0 mt-0.5 w-5">{i + 1}.</span>
                  <div className="flex-1">
                    <p className="text-sm text-[#f2f2f2] mb-2">{q.prompt}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant={q.difficulty === "easy" ? "success" : q.difficulty === "medium" ? "warning" : "danger"}>
                        {q.difficulty}
                      </Badge>
                      {q.expected_concepts.map((c: string) => (
                        <span key={c} className="text-xs border border-[#1c1c1c] text-[#333] px-2 py-0.5 rounded-sm font-mono">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-xs font-mono text-[#444] uppercase tracking-widest mb-5">
            Candidates ({candidates.length})
          </h2>
          <div className="space-y-3">
            {candidates.length > 0 ? (
              candidates.map(({ user: c, attempts: cAttempts }) => {
                const avgScore =
                  cAttempts.length > 0
                    ? Math.round(cAttempts.reduce((sum, a) => sum + (a.score ?? 0), 0) / cAttempts.length)
                    : null;
                const displayName = c.full_name ?? c.email.split("@")[0];
                return (
                  <div key={c.id} className="border border-[#1c1c1c] rounded overflow-hidden">
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3">
                        {c.avatar_url ? (
                          <img src={c.avatar_url} alt={displayName} className="w-7 h-7 rounded-full grayscale object-cover" />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-[#1c1c1c] border border-[#2a2a2a] flex items-center justify-center text-[#444] text-xs font-bold">
                            {displayName[0].toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-medium text-[#f2f2f2]">{displayName}</p>
                          <p className="text-xs text-[#333] font-mono">{c.email}</p>
                        </div>
                      </div>
                      {avgScore !== null && (
                        <span
                          className={`text-lg font-extrabold font-mono ${avgScore >= 7 ? "text-[#4ade80]" : avgScore >= 4 ? "text-[#fbbf24]" : "text-[#f87171]"}`}
                        >
                          {avgScore}
                          <span className="text-xs text-[#333]">/10</span>
                        </span>
                      )}
                    </div>
                    <div className="border-t border-[#1c1c1c]">
                      {cAttempts.map((a) => {
                        const fb = a.feedback as FeedbackResult | null;
                        const q = a.questions;
                        return (
                          <details key={a.id} className="border-b border-[#141414] last:border-0">
                            <summary className="flex items-center justify-between px-4 py-2.5 cursor-pointer list-none hover:bg-[#141414] transition-colors">
                              <p className="text-xs text-[#444] truncate flex-1 pr-3 font-mono">{q?.prompt?.slice(0, 45)}…</p>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-xs text-[#222] font-mono">
                                  {formatDistanceToNow(new Date(a.submitted_at), { addSuffix: true })}
                                </span>
                                {a.score != null && (
                                  <span
                                    className={`text-xs font-bold font-mono ${a.score >= 7 ? "text-[#4ade80]" : a.score >= 4 ? "text-[#fbbf24]" : "text-[#f87171]"}`}
                                  >
                                    {a.score}/10
                                  </span>
                                )}
                              </div>
                            </summary>
                            {fb && (
                              <div className="px-4 pb-3 bg-[#0e0e0e]">
                                <p className="text-xs text-[#555] mb-2">{fb.summary}</p>
                                <pre className="text-xs text-[#333] font-mono overflow-auto max-h-20 bg-[#141414] rounded px-3 py-2">
                                  {a.code_submitted}
                                </pre>
                              </div>
                            )}
                          </details>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center border border-[#1c1c1c] rounded">
                <p className="text-xs text-[#333]">No submissions yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
