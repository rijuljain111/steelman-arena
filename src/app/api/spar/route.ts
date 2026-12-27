import { NextRequest, NextResponse } from "next/server";
import { callGeminiJson, MissingApiKeyError } from "@/lib/gemini";
import { checkRateLimit } from "@/lib/rateLimit";
import type {
  MatchVerdict,
  OpponentPersona,
  SparApiRequest,
  SparIntensity,
  SparScores,
} from "@/types/arena";

const MAX_STANCE_LEN = 1_500;
const MAX_POINT_LEN = 1_500;

const PERSONA_PROMPTS: Record<OpponentPersona, string> = {
  vc: "You are a sharp, skeptical Silicon Valley Venture Capitalist. Challenge market size, distribution, customer acquisition cost, defensibility/moat, and why incumbents won't crush this.",
  professor:
    "You are a strict university thesis/viva Professor. Challenge methodology, causal claims, hidden assumptions, edge cases, and lack of empirical evidence.",
  judge:
    "You are a tough Devil's Advocate Hackathon & Debate Judge. Challenge real-world feasibility, ethical/privacy risks, scalability bottlenecks, and second-order consequences.",
};

const INTENSITY_PROMPTS: Record<SparIntensity, string> = {
  warmup: "Be constructive and fair, pointing out clear gaps calmly.",
  tough: "Be direct, incisive, and unforgiving of vague hand-waving.",
  ruthless:
    "Be maximally rigorous and adversarial (intellectually, never rude), exposing the single sharpest flaw immediately.",
};

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

function clampScore(n: number): number {
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export async function POST(req: NextRequest) {
  const limit = checkRateLimit(getClientIp(req));
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit reached. Wait ${limit.retryAfterSeconds}s before the next round.`,
      },
      { status: 429 }
    );
  }

  let body: SparApiRequest;
  try {
    body = (await req.json()) as SparApiRequest;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const stance = body.stance?.trim() ?? "";
  if (!stance) {
    return NextResponse.json(
      { error: "Enter your stance, pitch, or thesis first." },
      { status: 400 }
    );
  }
  if (stance.length > MAX_STANCE_LEN) {
    return NextResponse.json(
      { error: `Stance must be under ${MAX_STANCE_LEN} characters.` },
      { status: 400 }
    );
  }

  const userApiKey = req.headers.get("x-gemini-api-key") || "";
  const userModel = req.headers.get("x-gemini-model") || undefined;

  const personaDesc = PERSONA_PROMPTS[body.persona] ?? PERSONA_PROMPTS.judge;
  const intensityDesc =
    INTENSITY_PROMPTS[body.intensity] ?? INTENSITY_PROMPTS.tough;

  try {
    if (body.action === "spar") {
      const userPoint = body.userPoint?.trim() || stance;
      if (userPoint.length > MAX_POINT_LEN) {
        return NextResponse.json(
          { error: `Rebuttal must be under ${MAX_POINT_LEN} characters.` },
          { status: 400 }
        );
      }

      const historyText = (body.rounds ?? [])
        .slice(-5)
        .map(
          (r, i) =>
            `Round ${i + 1}:\nUser: ${r.userPoint}\nOpponent: ${r.counterArgument}`
        )
        .join("\n\n");

      const result = await callGeminiJson<{
        counterArgument: string;
        weakPoint: string;
        steelmanHint: string;
        scores: SparScores;
      }>({
        apiKey: userApiKey,
        model: userModel,
        systemInstruction: `${personaDesc} ${intensityDesc}
Return ONLY valid JSON with exact keys:
- "counterArgument": One sharp, steelmanned counter-argument (2-4 sentences, no fluff).
- "weakPoint": The single weakest assumption or logical gap in the user's latest point (1 sentence).
- "steelmanHint": A concrete coaching tip on what evidence or angle would make the user's next rebuttal much stronger (1 sentence).
- "scores": Object with integer scores 0-100 for "logic", "evidence", and "resilience" evaluating the user's argument so far.`,
        prompt: [
          `Core Stance / Thesis:\n"${stance}"`,
          historyText ? `Previous Rounds:\n${historyText}` : "",
          `User's Latest Argument:\n"${userPoint}"`,
        ]
          .filter(Boolean)
          .join("\n\n"),
        temperature: 0.5,
      });

      return NextResponse.json({
        counterArgument: result.counterArgument,
        weakPoint: result.weakPoint,
        steelmanHint: result.steelmanHint,
        scores: {
          logic: clampScore(result.scores?.logic),
          evidence: clampScore(result.scores?.evidence),
          resilience: clampScore(result.scores?.resilience),
        },
      });
    }

    if (body.action === "verdict") {
      const rounds = body.rounds ?? [];
      if (rounds.length === 0) {
        return NextResponse.json(
          { error: "Complete at least 1 sparring round before calling a verdict." },
          { status: 400 }
        );
      }

      const transcript = rounds
        .map(
          (r, i) =>
            `Round ${i + 1}:\nUser: ${r.userPoint}\nOpponent: ${r.counterArgument}`
        )
        .join("\n\n");

      const verdict = await callGeminiJson<MatchVerdict>({
        apiKey: userApiKey,
        model: userModel,
        systemInstruction: `${personaDesc} You are now stepping back as an impartial Arena Referee.
Return ONLY valid JSON with exact keys:
- "outcome": Exactly one of "Debate Winner", "Split Decision", or "Needs Stronger Evidence".
- "strongestPoint": The user's best argument or moment (1-2 sentences).
- "biggestVulnerability": The main unresolved flaw in their position (1-2 sentences).
- "summary": Overall coaching verdict (2 sentences).
- "finalScore": Integer 0-100.`,
        prompt: `Core Stance:\n"${stance}"\n\nDebate Transcript:\n${transcript}`,
        temperature: 0.3,
      });

      return NextResponse.json({
        ...verdict,
        finalScore: clampScore(verdict.finalScore),
      });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected server error.";
    const status = err instanceof MissingApiKeyError ? 401 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
