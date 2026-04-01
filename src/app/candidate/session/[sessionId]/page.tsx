"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import InterviewClient from "@/components/candidate/InterviewClient";
import { insforge } from "@/lib/insforge";
import type { InterviewSession, Question, CandidateAttempt } from "@/types/database";

export default function InterviewSessionPage() {
  const params = useParams();
  const sessionId = params.sessionId as string;
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "notfound" }
    | { status: "empty" }
    | {
        status: "ready";
        session: InterviewSession;
        questions: Question[];
        attempts: CandidateAttempt[];
        userId: string;
      }
  >({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: authData } = await insforge.auth.getCurrentUser();
      if (!authData.user) {
        if (!cancelled) setState({ status: "notfound" });
        return;
      }
      const userId = authData.user.id;

      const { data: session } = await insforge.database
        .from("interview_sessions")
        .select("*")
        .eq("id", sessionId)
        .eq("is_active", true)
        .maybeSingle();

      if (!session) {
        if (!cancelled) setState({ status: "notfound" });
        return;
      }

      const { data: questions } = await insforge.database
        .from("questions")
        .select("*")
        .eq("session_id", sessionId)
        .order("order_index", { ascending: true });

      if (!questions || questions.length === 0) {
        if (!cancelled) setState({ status: "empty" });
        return;
      }

      const { data: attempts } = await insforge.database
        .from("candidate_attempts")
        .select("*")
        .eq("candidate_id", userId)
        .eq("session_id", sessionId);

      if (cancelled) return;
      setState({
        status: "ready",
        session: session as InterviewSession,
        questions: questions as Question[],
        attempts: (attempts ?? []) as CandidateAttempt[],
        userId,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  if (state.status === "loading") {
    return (
      <div className="flex items-center justify-center h-full min-h-[40vh]">
        <div className="w-5 h-5 border-2 border-[#222] border-t-[#c6ff4e] rounded-full animate-spin" />
      </div>
    );
  }

  if (state.status === "notfound") {
    return (
      <div className="flex items-center justify-center h-full p-8">
        <p className="text-sm text-[#444]">Session not found.</p>
      </div>
    );
  }

  if (state.status === "empty") {
    return (
      <div className="flex items-center justify-center h-full p-8">
        <div className="text-center">
          <p className="text-sm text-[#444]">This session has no questions yet. Check back later.</p>
        </div>
      </div>
    );
  }

  return (
    <InterviewClient
      session={state.session}
      questions={state.questions}
      existingAttempts={state.attempts}
      userId={state.userId}
    />
  );
}
