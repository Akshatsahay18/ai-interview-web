"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import Badge from "@/components/ui/Badge";
import type { CandidateAttempt } from "@/types/database";

interface EnrichedAttempt extends CandidateAttempt {
  questions?: { prompt: string; difficulty: string } | null;
  interview_sessions?: { title: string } | null;
  users?: { full_name: string | null; email: string; avatar_url: string | null } | null;
}

interface LiveFeedProps {
  recruiterId: string;
  initialAttempts: EnrichedAttempt[];
}

export default function LiveFeed({ initialAttempts }: LiveFeedProps) {
  const [attempts] = useState<EnrichedAttempt[]>(initialAttempts);

  return (
    <div className="space-y-2">
      {attempts.length > 0 ? (
        attempts.map((a) => {
          const candidate = a.users;
          const displayName =
            candidate?.full_name ?? candidate?.email?.split("@")[0] ?? "Unknown";
          const q = a.questions as { prompt: string; difficulty: string } | null;

          return (
            <div key={a.id} className="flex items-start gap-3 p-4 border border-[#1c1c1c] rounded">
              {candidate?.avatar_url ? (
                <img src={candidate.avatar_url} alt={displayName}
                  className="w-7 h-7 rounded-full object-cover grayscale shrink-0" />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#1c1c1c] border border-[#2a2a2a] flex items-center justify-center text-[#444] text-xs font-bold shrink-0">
                  {displayName[0].toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-xs font-medium text-[#888] truncate">{displayName}</p>
                  {a.score != null && (
                    <span className={`text-xs font-bold font-mono shrink-0 ${a.score >= 7 ? "text-[#4ade80]" : a.score >= 4 ? "text-[#fbbf24]" : "text-[#f87171]"}`}>
                      {a.score}/10
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#333] truncate mb-1.5">{q?.prompt?.slice(0, 55)}…</p>
                <div className="flex items-center gap-2">
                  {q && (
                    <Badge variant={q.difficulty === "easy" ? "success" : q.difficulty === "medium" ? "warning" : "danger"}>
                      {q.difficulty}
                    </Badge>
                  )}
                  <span className="text-xs text-[#222] font-mono">
                    {formatDistanceToNow(new Date(a.submitted_at), { addSuffix: true })}
                  </span>
                </div>
              </div>
            </div>
          );
        })
      ) : (
        <div className="py-12 text-center border border-[#1c1c1c] rounded">
          <div className="flex items-center justify-center gap-1.5 text-xs text-[#333] font-mono">
            <span className="w-1.5 h-1.5 bg-[#1c1c1c] rounded-full animate-pulse" />
            Waiting for submissions…
          </div>
        </div>
      )}
    </div>
  );
}
