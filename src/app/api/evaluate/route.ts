import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@insforge/sdk";
import type { FeedbackResult } from "@/types/database";

const insforgeBaseUrl =
  process.env.NEXT_PUBLIC_INSFORGE_URL ?? "https://h558rvpd.us-east.insforge.app";
const insforgeAnonKey = process.env.NEXT_PUBLIC_INSFORGE_ANON_KEY ?? "";

function insforgeForToken(accessToken: string) {
  return createClient({
    baseUrl: insforgeBaseUrl,
    anonKey: insforgeAnonKey,
    edgeFunctionToken: accessToken,
    isServerMode: true,
  });
}

interface EvaluateRequest {
  questionId: string;
  sessionId: string;
  candidateId: string;
  code: string;
  language: string;
  prompt: string;
  expectedConcepts: string[];
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableError(error: unknown): boolean {
  if (error instanceof Anthropic.APIError) {
    return error.status === 429 || error.status === 529 || error.status === 503;
  }
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes("529") ||
    message.includes("overloaded_error") ||
    message.includes("429") ||
    message.includes("rate_limit_error") ||
    message.includes("RATE_LIMIT_EXCEEDED") ||
    message.includes("RESOURCE_EXHAUSTED") ||
    message.includes("Quota exceeded")
  );
}

function buildFallbackFeedback(
  code: string,
  expectedConcepts: string[],
): FeedbackResult {
  const lineCount = code.split("\n").filter((l) => l.trim().length > 0).length;
  const mentionsConcept = expectedConcepts.some((c) =>
    code.toLowerCase().includes(c.toLowerCase()),
  );
  const hasErrorHandling =
    /try\s*\{|catch\s*\(|if\s*\(.*(null|undefined|length)/i.test(code);

  const base = Math.min(
    8,
    Math.max(4, Math.floor(lineCount / 8) + (mentionsConcept ? 1 : 0)),
  );
  const score = hasErrorHandling ? Math.min(10, base + 1) : base;

  return {
    score,
    summary:
      "AI evaluation is temporarily unavailable (server overloaded). This provisional score reflects code length, expected concept coverage, and basic error-handling patterns.",
    strengths: [
      lineCount > 6
        ? "Solution has substantive implementation detail."
        : "Concise and focused implementation.",
      mentionsConcept
        ? "Submission addresses expected concepts."
        : "Attempts to solve the given prompt directly.",
    ],
    improvements: [
      "Resubmit in a moment for a full AI evaluation.",
      "Consider adding edge-case handling and documenting complexity trade-offs.",
    ],
    time_complexity: "Pending full AI evaluation",
    space_complexity: "Pending full AI evaluation",
  };
}

/** Call Claude with exponential-backoff retries on 429 / 529 / 503. */
async function callClaudeWithRetry(
  anthropic: Anthropic,
  evaluationPrompt: string,
  maxAttempts = 4,
): Promise<FeedbackResult> {
  let lastError: unknown = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const response = await anthropic.messages.create({
        model: "claude-opus-4-6",
        max_tokens: 512,
        temperature: 0.2,
        messages: [{ role: "user", content: evaluationPrompt }],
      });

      const rawText = response.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();

      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();

      return JSON.parse(cleaned) as FeedbackResult;
    } catch (err) {
      lastError = err;
      if (!isRetryableError(err) || attempt === maxAttempts - 1) break;

      // Exponential back-off: 1 s, 2 s, 4 s …
      const delay = 1000 * Math.pow(2, attempt);
      console.warn(
        `Claude attempt ${attempt + 1} failed — retrying in ${delay}ms`,
      );
      await sleep(delay);
    }
  }

  throw lastError;
}

export async function POST(request: Request) {
  try {
    const body: EvaluateRequest = await request.json();
    const {
      questionId,
      sessionId,
      candidateId,
      code,
      language,
      prompt,
      expectedConcepts,
    } = body;

    if (!code || !questionId || !sessionId || !candidateId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    const anthropicApiKey =
      process.env.ANTHROPIC_API_KEY ?? process.env.CLAUDE_API_KEY;
    if (!anthropicApiKey) {
      return NextResponse.json(
        {
          error:
            "ANTHROPIC_API_KEY (or CLAUDE_API_KEY) is not set in .env.local",
        },
        { status: 500 },
      );
    }

    const authHeader = request.headers.get("Authorization");
    const bearer =
      authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    if (!bearer) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const insforge = insforgeForToken(bearer);
    const { data: authData } = await insforge.auth.getCurrentUser();
    if (!authData.user || authData.user.id !== candidateId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const anthropic = new Anthropic({ apiKey: anthropicApiKey });

    const evaluationPrompt = `You are an expert technical interviewer.
Evaluate the ${language} code below and return ONLY valid JSON — no markdown, no extra text.

Question: ${prompt}
Expected concepts: ${expectedConcepts.length ? expectedConcepts.join(", ") : "general programming skills"}

Code:
\`\`\`${language}
${code}
\`\`\`

JSON schema to return:
{
  "score": <0-10 integer>,
  "summary": "<2-3 sentence assessment>",
  "strengths": ["<strength>", "<strength>"],
  "improvements": ["<improvement>", "<improvement>"],
  "time_complexity": "<e.g. O(n)>",
  "space_complexity": "<e.g. O(1)>"
}
Scoring: 9-10 optimal, 7-8 minor issues, 5-6 partially correct, 3-4 major issues, 0-2 incorrect.`;

    let feedback: FeedbackResult;
    let usedFallback = false;

    try {
      feedback = await callClaudeWithRetry(anthropic, evaluationPrompt);
    } catch (err) {
      if (!isRetryableError(err)) throw err;
      usedFallback = true;
      feedback = buildFallbackFeedback(code, expectedConcepts);
      console.warn(
        "Claude overloaded after retries — using heuristic fallback.",
      );
    }

    // Persist code to InsForge Storage (non-fatal)
    let storagePath: string | null = null;
    try {
      const fileName = `${candidateId}/${sessionId}/${questionId}/${Date.now()}.${language}`;
      const { data: uploaded } = await insforge.storage
        .from("code-submissions")
        .upload(fileName, new Blob([code], { type: "text/plain" }));
      if (uploaded) storagePath = uploaded.key;
    } catch {
      // non-fatal
    }

    // Check for existing attempt (InsForge SDK doesn't support onConflict, so upsert manually)
    const { data: existing } = await insforge.database
      .from("candidate_attempts")
      .select("id")
      .eq("candidate_id", candidateId)
      .eq("question_id", questionId)
      .maybeSingle();

    let dbError = null;
    if (existing) {
      const { error } = await insforge.database
        .from("candidate_attempts")
        .update({
          code_submitted: code,
          language,
          score: feedback.score,
          feedback: feedback as unknown as Record<string, unknown>,
          storage_path: storagePath,
          submitted_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
      dbError = error;
    } else {
      const { error } = await insforge.database
        .from("candidate_attempts")
        .insert([{
          candidate_id: candidateId,
          question_id: questionId,
          session_id: sessionId,
          code_submitted: code,
          language,
          score: feedback.score,
          feedback: feedback as unknown as Record<string, unknown>,
          storage_path: storagePath,
          submitted_at: new Date().toISOString(),
        }]);
      dbError = error;
    }

    if (dbError) {
      console.error("DB upsert error:", (dbError as { message?: string }).message);
      return NextResponse.json(
        { error: "Evaluation complete but failed to save." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      score: feedback.score,
      feedback,
      degraded: usedFallback,
      degradedReason: usedFallback ? "claude_overloaded" : null,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("Evaluation error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
