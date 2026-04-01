"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { insforge } from "@/lib/insforge";
import { Plus, Trash2, Loader2 } from "lucide-react";
import type { Difficulty } from "@/types/database";

interface QuestionDraft {
  prompt: string;
  difficulty: Difficulty;
  expected_concepts: string;
  order_index: number;
}

export default function CreateSessionForm() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<QuestionDraft[]>([
    { prompt: "", difficulty: "medium", expected_concepts: "", order_index: 0 },
  ]);

  function addQuestion() {
    setQuestions((prev) => [
      ...prev,
      { prompt: "", difficulty: "medium", expected_concepts: "", order_index: prev.length },
    ]);
  }

  function removeQuestion(idx: number) {
    setQuestions((prev) =>
      prev.filter((_, i) => i !== idx).map((q, i) => ({ ...q, order_index: i }))
    );
  }

  function updateQuestion(idx: number, field: keyof QuestionDraft, value: string) {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, [field]: value } : q))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError("Session title is required.");
    if (questions.some((q) => !q.prompt.trim())) return setError("All questions need a prompt.");

    setSaving(true);
    setError(null);
    try {
      const { data: authData } = await insforge.auth.getCurrentUser();
      if (!authData.user) throw new Error("Not authenticated");

      const { data: session, error: sessionErr } = await insforge.database
        .from("interview_sessions")
        .insert([{
          recruiter_id: authData.user.id,
          title: title.trim(),
          description: description.trim() || null,
          is_active: true,
        }])
        .select();

      if (sessionErr) throw new Error((sessionErr as { message?: string }).message);
      const createdSession = Array.isArray(session) ? session[0] : session;
      if (!createdSession) throw new Error("Session creation failed");

      const { error: qErr } = await insforge.database
        .from("questions")
        .insert(questions.map((q) => ({
          session_id: createdSession.id,
          prompt: q.prompt.trim(),
          difficulty: q.difficulty,
          expected_concepts: q.expected_concepts.split(",").map((c) => c.trim()).filter(Boolean),
          order_index: q.order_index,
        })));

      if (qErr) throw new Error((qErr as { message?: string }).message);
      router.push(`/recruiter/sessions/${createdSession.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full bg-[#141414] border border-[#1c1c1c] text-[#f2f2f2] text-sm rounded px-4 py-3 focus:outline-none focus:border-[#2a2a2a] placeholder:text-[#2a2a2a] transition-colors";

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div className="px-4 py-3 border border-red-900 bg-red-950/30 rounded text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="border border-[#1c1c1c] rounded p-6 space-y-4">
        <h2 className="text-xs font-mono text-[#444] uppercase tracking-widest">Session Details</h2>
        <div>
          <label className="block text-xs text-[#444] mb-2 font-mono uppercase tracking-wider">
            Title <span className="text-[#f87171]">*</span>
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Senior Frontend Engineer"
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-xs text-[#444] mb-2 font-mono uppercase tracking-wider">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of this session's focus…"
            rows={2}
            className={`${inputClass} resize-none`}
          />
        </div>
      </div>

      <div>
        <h2 className="text-xs font-mono text-[#444] uppercase tracking-widest mb-4">
          Questions ({questions.length})
        </h2>
        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div key={idx} className="border border-[#1c1c1c] rounded p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#333] font-mono">Q{idx + 1}</span>
                {questions.length > 1 && (
                  <button type="button" onClick={() => removeQuestion(idx)}
                    className="p-1 text-[#2a2a2a] hover:text-[#f87171] transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <div>
                <label className="block text-xs text-[#444] mb-2 font-mono uppercase tracking-wider">
                  Prompt <span className="text-[#f87171]">*</span>
                </label>
                <textarea
                  value={q.prompt}
                  onChange={(e) => updateQuestion(idx, "prompt", e.target.value)}
                  placeholder="Describe the coding problem…"
                  rows={3}
                  className={`${inputClass} resize-none`}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#444] mb-2 font-mono uppercase tracking-wider">Difficulty</label>
                  <select value={q.difficulty} onChange={(e) => updateQuestion(idx, "difficulty", e.target.value)} className={inputClass}>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#444] mb-2 font-mono uppercase tracking-wider">Concepts</label>
                  <input
                    type="text"
                    value={q.expected_concepts}
                    onChange={(e) => updateQuestion(idx, "expected_concepts", e.target.value)}
                    placeholder="e.g. recursion, BFS"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={addQuestion}
          className="mt-3 w-full flex items-center justify-center gap-2 py-3 border border-dashed border-[#1c1c1c] hover:border-[#2a2a2a] text-[#333] hover:text-[#555] rounded text-xs font-mono transition-colors">
          <Plus className="w-3.5 h-3.5" /> Add question
        </button>
      </div>

      <button type="submit" disabled={saving}
        className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#c6ff4e] text-[#0e0e0e] font-bold text-sm rounded hover:bg-[#d4ff6e] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
        {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating…</> : "Create Session"}
      </button>
    </form>
  );
}
