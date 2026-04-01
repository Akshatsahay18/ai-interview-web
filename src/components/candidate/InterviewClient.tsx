"use client";

import { useState, useCallback } from "react";
import dynamic from "next/dynamic";
import {
  ChevronLeft,
  ChevronRight,
  Send,
  CheckCircle2,
  Loader2,
  Trophy,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import type {
  InterviewSession,
  Question,
  CandidateAttempt,
  FeedbackResult,
} from "@/types/database";
import clsx from "clsx";
import { insforge } from "@/lib/insforge";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-[#0e0e0e]">
      <Loader2 className="w-4 h-4 text-[#333] animate-spin" />
    </div>
  ),
});

const LANGUAGES = [
  { value: "javascript", label: "JS" },
  { value: "typescript", label: "TS" },
  { value: "python", label: "PY" },
  { value: "java", label: "JAVA" },
  { value: "cpp", label: "C++" },
  { value: "go", label: "GO" },
  { value: "rust", label: "RS" },
];

const STARTER_CODE: Record<string, string> = {
  javascript: "// Write your solution here\nfunction solution() {\n  \n}\n",
  typescript: "// Write your solution here\nfunction solution(): void {\n  \n}\n",
  python: "# Write your solution here\ndef solution():\n    pass\n",
  java: "// Write your solution here\nclass Solution {\n    public void solve() {\n        \n    }\n}\n",
  cpp: "// Write your solution here\n#include <iostream>\nusing namespace std;\n\nvoid solution() {\n    \n}\n",
  go: "// Write your solution here\npackage main\n\nfunc solution() {\n    \n}\n",
  rust: "// Write your solution here\nfn solution() {\n    \n}\n",
};

interface InterviewClientProps {
  session: InterviewSession;
  questions: Question[];
  existingAttempts: CandidateAttempt[];
  userId: string;
}

export default function InterviewClient({
  session,
  questions,
  existingAttempts,
  userId,
}: InterviewClientProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, FeedbackResult>>(
    () => {
      const map: Record<string, FeedbackResult> = {};
      existingAttempts.forEach((a) => {
        if (a.feedback) map[a.question_id] = a.feedback as FeedbackResult;
      });
      return map;
    }
  );
  const [scores, setScores] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    existingAttempts.forEach((a) => {
      if (a.score !== null) map[a.question_id] = a.score;
    });
    return map;
  });

  const currentQuestion = questions[currentIdx];
  const currentCode =
    code[currentQuestion.id] ??
    existingAttempts.find((a) => a.question_id === currentQuestion.id)
      ?.code_submitted ??
    STARTER_CODE[language] ??
    "";
  const currentFeedback = feedback[currentQuestion.id];
  const currentScore = scores[currentQuestion.id];
  const allAnswered = questions.every((q) => feedback[q.id]);

  const handleCodeChange = useCallback(
    (val: string | undefined) => {
      setCode((prev) => ({ ...prev, [currentQuestion.id]: val ?? "" }));
    },
    [currentQuestion.id]
  );

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang);
    if (!code[currentQuestion.id]) {
      setCode((prev) => ({
        ...prev,
        [currentQuestion.id]: STARTER_CODE[lang] ?? "",
      }));
    }
  };

  async function handleSubmit() {
    if (!currentCode.trim()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const auth = insforge.getHttpClient().getHeaders().Authorization;
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(auth ? { Authorization: auth } : {}),
        },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          sessionId: session.id,
          candidateId: userId,
          code: currentCode,
          language,
          prompt: currentQuestion.prompt,
          expectedConcepts: currentQuestion.expected_concepts,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error ?? "Evaluation failed");
      setFeedback((prev) => ({ ...prev, [currentQuestion.id]: result.feedback }));
      setScores((prev) => ({ ...prev, [currentQuestion.id]: result.score }));
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col h-screen bg-[#0e0e0e]">
      {/* Top bar */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-[#1c1c1c] shrink-0">
        <div className="flex items-center gap-4">
          <h1 className="text-xs font-semibold text-[#888] uppercase tracking-widest">
            {session.title}
          </h1>
          <span className="text-xs text-[#333] font-mono">
            {currentIdx + 1} / {questions.length}
          </span>
        </div>

        {/* Progress dots */}
        <div className="flex items-center gap-1.5">
          {questions.map((q, i) => (
            <button
              key={q.id}
              onClick={() => setCurrentIdx(i)}
              title={`Question ${i + 1}`}
              className={clsx(
                "w-2 h-2 rounded-full transition-all",
                i === currentIdx
                  ? "bg-[#c6ff4e]"
                  : scores[q.id] !== undefined
                  ? scores[q.id] >= 7
                    ? "bg-[#4ade80]"
                    : scores[q.id] >= 4
                    ? "bg-[#fbbf24]"
                    : "bg-[#f87171]"
                  : "bg-[#222] hover:bg-[#333]"
              )}
            />
          ))}
        </div>

        {/* Language selector */}
        <div className="flex items-center gap-1">
          {LANGUAGES.map((l) => (
            <button
              key={l.value}
              onClick={() => handleLanguageChange(l.value)}
              className={clsx(
                "px-2 py-1 text-xs font-mono rounded transition-colors",
                language === l.value
                  ? "bg-[#1c1c1c] text-[#c6ff4e]"
                  : "text-[#333] hover:text-[#555]"
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      </header>

      {/* Split layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: question + feedback */}
        <div className="w-[380px] shrink-0 border-r border-[#1c1c1c] flex flex-col overflow-auto bg-[#0e0e0e]">
          <div className="p-6 flex-1">
            {/* Difficulty + score */}
            <div className="flex items-center gap-2 mb-4">
              <Badge
                variant={
                  currentQuestion.difficulty === "easy"
                    ? "success"
                    : currentQuestion.difficulty === "medium"
                    ? "warning"
                    : "danger"
                }
              >
                {currentQuestion.difficulty}
              </Badge>
              {currentScore !== undefined && (
                <span
                  className={clsx(
                    "text-xs font-bold font-mono",
                    currentScore >= 7
                      ? "text-[#4ade80]"
                      : currentScore >= 4
                      ? "text-[#fbbf24]"
                      : "text-[#f87171]"
                  )}
                >
                  {currentScore}/10
                </span>
              )}
            </div>

            {/* Question */}
            <p className="text-sm text-[#f2f2f2] leading-relaxed font-medium mb-5">
              {currentQuestion.prompt}
            </p>

            {/* Concepts */}
            {currentQuestion.expected_concepts.length > 0 && (
              <div className="mb-6">
                <p className="text-xs text-[#333] font-mono uppercase tracking-widest mb-2">
                  Concepts tested
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {currentQuestion.expected_concepts.map((c) => (
                    <span
                      key={c}
                      className="text-xs border border-[#1c1c1c] text-[#444] px-2 py-0.5 rounded-sm font-mono"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* AI Feedback */}
            {currentFeedback && (
              <div className="mt-4 space-y-4 border-t border-[#1c1c1c] pt-5">
                <p className="text-xs text-[#333] font-mono uppercase tracking-widest">
                  AI Feedback
                </p>

                <p className="text-xs text-[#888] leading-relaxed">
                  {currentFeedback.summary}
                </p>

                {currentFeedback.strengths.length > 0 && (
                  <div>
                    <p className="text-xs text-[#4ade80] font-mono mb-2">
                      + Strengths
                    </p>
                    <ul className="space-y-1">
                      {currentFeedback.strengths.map((s, i) => (
                        <li key={i} className="text-xs text-[#666] flex gap-2">
                          <span className="text-[#2a4025] mt-0.5">—</span>
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {currentFeedback.improvements.length > 0 && (
                  <div>
                    <p className="text-xs text-[#fbbf24] font-mono mb-2">
                      △ Improve
                    </p>
                    <ul className="space-y-1">
                      {currentFeedback.improvements.map((s, i) => (
                        <li key={i} className="text-xs text-[#666] flex gap-2">
                          <span className="text-[#3a2c10] mt-0.5">—</span>
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(currentFeedback.time_complexity ||
                  currentFeedback.space_complexity) && (
                  <div className="flex gap-3 pt-1">
                    {currentFeedback.time_complexity && (
                      <div className="flex-1 border border-[#1c1c1c] rounded px-3 py-2">
                        <p className="text-xs text-[#333] font-mono mb-0.5">
                          Time
                        </p>
                        <p className="text-xs font-mono text-[#c6ff4e]">
                          {currentFeedback.time_complexity}
                        </p>
                      </div>
                    )}
                    {currentFeedback.space_complexity && (
                      <div className="flex-1 border border-[#1c1c1c] rounded px-3 py-2">
                        <p className="text-xs text-[#333] font-mono mb-0.5">
                          Space
                        </p>
                        <p className="text-xs font-mono text-[#c6ff4e]">
                          {currentFeedback.space_complexity}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="px-5 py-3 border-t border-[#1c1c1c] flex items-center justify-between">
            <button
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              disabled={currentIdx === 0}
              className="flex items-center gap-1 text-xs text-[#333] hover:text-[#888] disabled:opacity-20 transition-colors font-mono"
            >
              <ChevronLeft className="w-3 h-3" /> prev
            </button>
            <button
              onClick={() =>
                setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
              }
              disabled={currentIdx === questions.length - 1}
              className="flex items-center gap-1 text-xs text-[#333] hover:text-[#888] disabled:opacity-20 transition-colors font-mono"
            >
              next <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Right: editor */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <MonacoEditor
            height="100%"
            language={language}
            theme="vs-dark"
            value={currentCode}
            onChange={handleCodeChange}
            options={{
              fontSize: 13,
              fontFamily: "var(--font-mono), 'JetBrains Mono', monospace",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              padding: { top: 20, bottom: 20 },
              wordWrap: "on",
              lineNumbers: "on",
              renderLineHighlight: "gutter",
              suggestOnTriggerCharacters: true,
              tabSize: 2,
              lineHeight: 1.7,
              overviewRulerBorder: false,
              hideCursorInOverviewRuler: true,
              scrollbar: { verticalScrollbarSize: 4, horizontalScrollbarSize: 4 },
            }}
          />

          {/* Error banner */}
          {submitError && (
            <div className="px-6 py-2.5 bg-red-950/40 border-t border-red-900/50 text-red-400 text-xs font-mono flex items-center justify-between">
              <span>⚠ {submitError}</span>
              <button onClick={() => setSubmitError(null)} className="text-red-600 hover:text-red-400 ml-4">✕</button>
            </div>
          )}

          {/* Submit bar */}
          <div className="flex items-center justify-between px-6 py-3 border-t border-[#1c1c1c] bg-[#0e0e0e] shrink-0">
            <div className="flex items-center gap-3">
              {currentFeedback ? (
                <span className="flex items-center gap-1.5 text-xs text-[#4ade80] font-mono">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Submitted
                </span>
              ) : (
                <span className="text-xs text-[#333] font-mono">Not submitted</span>
              )}
              {allAnswered && (
                <span className="flex items-center gap-1.5 text-xs text-[#c6ff4e] font-mono">
                  <Trophy className="w-3.5 h-3.5" /> All complete
                </span>
              )}
            </div>

            <button
              onClick={handleSubmit}
              disabled={submitting || !currentCode.trim()}
              className="flex items-center gap-2 px-5 py-2 bg-[#c6ff4e] text-[#0e0e0e] font-bold text-xs rounded hover:bg-[#d4ff6e] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Evaluating…
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Submit
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
