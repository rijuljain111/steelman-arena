"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Award,
  Briefcase,
  Flame,
  GraduationCap,
  Lightbulb,
  Loader2,
  RotateCcw,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  Swords,
  Trophy,
} from "lucide-react";
import type {
  MatchVerdict,
  OpponentPersona,
  SparIntensity,
  SparRound,
  SparScores,
} from "@/types/arena";

const SAMPLE_STANCES: Array<{
  label: string;
  persona: OpponentPersona;
  stance: string;
}> = [
  {
    label: "Startup Pitch",
    persona: "vc",
    stance:
      "Our campus app lets students voice-dump messy tasks between classes and automatically turns them into a prioritized daily schedule, saving 4+ hours a week.",
  },
  {
    label: "AI & Education",
    persona: "professor",
    stance:
      "AI-powered interactive tutors will replace traditional university lectures within 5 years because personalized pacing beats one-size-fits-all teaching.",
  },
  {
    label: "Tech Architecture",
    persona: "judge",
    stance:
      "Early-stage startups and hackathon teams should never use microservices; a single monolith ships 3x faster and is easier to debug.",
  },
];

const PERSONAS: Array<{
  id: OpponentPersona;
  name: string;
  tagline: string;
  icon: typeof Briefcase;
}> = [
  {
    id: "vc",
    name: "Skeptical VC",
    tagline: "Moat, market & unit economics",
    icon: Briefcase,
  },
  {
    id: "professor",
    name: "Strict Professor",
    tagline: "Rigor, evidence & edge cases",
    icon: GraduationCap,
  },
  {
    id: "judge",
    name: "Devil's Advocate",
    tagline: "Feasibility, scale & blind spots",
    icon: Scale,
  },
];

export default function SteelmanArenaApp() {
  const [stance, setStance] = useState<string>(SAMPLE_STANCES[0].stance);
  const [persona, setPersona] = useState<OpponentPersona>("vc");
  const [intensity, setIntensity] = useState<SparIntensity>("tough");

  const [rounds, setRounds] = useState<SparRound[]>([]);
  const [rebuttal, setRebuttal] = useState<string>("");
  const [verdict, setVerdict] = useState<MatchVerdict | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const latestScores: SparScores = rounds[rounds.length - 1]?.scores ?? {
    logic: 50,
    evidence: 50,
    resilience: 50,
  };

  async function handleSpar(isOpening: boolean) {
    const point = isOpening ? stance.trim() : rebuttal.trim();
    if (!stance.trim() || !point || loading) return;

    setError(null);
    setLoading(true);
    setVerdict(null);

    try {
      const res = await fetch("/api/spar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "spar",
          stance: stance.trim(),
          persona,
          intensity,
          userPoint: point,
          rounds: rounds.map((r) => ({
            userPoint: r.userPoint,
            counterArgument: r.counterArgument,
          })),
        }),
      });

      const data = (await res.json()) as {
        counterArgument?: string;
        weakPoint?: string;
        steelmanHint?: string;
        scores?: SparScores;
        error?: string;
      };

      if (!res.ok || !data.counterArgument || !data.scores) {
        throw new Error(data.error || "Failed to generate counter-argument.");
      }

      setRounds((prev) => [
        ...prev,
        {
          roundNumber: prev.length + 1,
          userPoint: point,
          counterArgument: data.counterArgument!,
          weakPoint: data.weakPoint ?? "",
          steelmanHint: data.steelmanHint ?? "",
          scores: data.scores!,
        },
      ]);

      if (!isOpening) {
        setRebuttal("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCallVerdict() {
    if (rounds.length === 0 || loading) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/spar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verdict",
          stance: stance.trim(),
          persona,
          intensity,
          rounds: rounds.map((r) => ({
            userPoint: r.userPoint,
            counterArgument: r.counterArgument,
          })),
        }),
      });

      const data = (await res.json()) as MatchVerdict & { error?: string };
      if (!res.ok || !data.outcome) {
        throw new Error(data.error || "Could not generate match verdict.");
      }
      setVerdict(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function handleResetMatch() {
    setRounds([]);
    setRebuttal("");
    setVerdict(null);
    setError(null);
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/40">
            <Swords className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              Steelman Arena
            </h1>
            <p className="flex items-center gap-1.5 text-xs text-slate-400 sm:text-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Adversarial AI Sparring for Pitches, Debates &amp; Viva Defense
            </p>
          </div>
        </div>

        {/* Intensity Selector */}
        <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950 p-1">
          {(
            [
              { id: "warmup", label: "Warm-up" },
              { id: "tough", label: "Tough" },
              { id: "ruthless", label: "Ruthless" },
            ] as const
          ).map((lvl) => (
            <button
              key={lvl.id}
              type="button"
              disabled={rounds.length > 0}
              onClick={() => setIntensity(lvl.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed sm:text-sm ${
                intensity === lvl.id
                  ? "bg-amber-500 text-slate-950 shadow"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {lvl.label}
            </button>
          ))}
        </div>
      </header>

      {error && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs font-semibold text-rose-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid flex-1 grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Corner Setup & Live Scoreboard */}
        <aside className="flex flex-col gap-5 lg:col-span-5">
          {/* Stance + Opponent Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                1. Your Stance / Pitch
              </h2>
              {rounds.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetMatch}
                  className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  New Match
                </button>
              )}
            </div>

            <div className="mb-3 flex flex-wrap gap-1.5">
              {SAMPLE_STANCES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  disabled={rounds.length > 0}
                  onClick={() => {
                    setStance(s.stance);
                    setPersona(s.persona);
                  }}
                  className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs text-slate-300 transition hover:border-amber-500/60 hover:text-white disabled:opacity-50"
                >
                  {s.label}
                </button>
              ))}
            </div>

            <textarea
              value={stance}
              disabled={rounds.length > 0}
              onChange={(e) => setStance(e.target.value)}
              maxLength={1500}
              rows={4}
              placeholder="State your thesis, startup pitch, or debate position..."
              className="w-full resize-none rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-sm leading-relaxed text-slate-200 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none disabled:opacity-70"
            />

            <h2 className="mb-2.5 mt-4 text-xs font-semibold uppercase tracking-wider text-slate-300">
              2. Choose Your Opponent
            </h2>
            <div className="grid grid-cols-1 gap-2">
              {PERSONAS.map(({ id, name, tagline, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  disabled={rounds.length > 0}
                  onClick={() => setPersona(id)}
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed ${
                    persona === id
                      ? "border-amber-500/70 bg-amber-500/10 text-white"
                      : "border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 shrink-0 ${
                      persona === id ? "text-amber-400" : "text-slate-500"
                    }`}
                  />
                  <div>
                    <div className="text-sm font-semibold">{name}</div>
                    <div className="text-xs opacity-75">{tagline}</div>
                  </div>
                </button>
              ))}
            </div>

            {rounds.length === 0 && (
              <button
                type="button"
                disabled={loading || !stance.trim()}
                onClick={() => void handleSpar(true)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Flame className="h-4 w-4" />
                )}
                Enter the Arena (Round 1)
              </button>
            )}
          </div>

          {/* Live Scoreboard */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <Trophy className="h-4 w-4 text-amber-400" />
                Live Argument Scoreboard
              </h2>
              <span className="text-xs text-slate-500">
                Round {rounds.length}
              </span>
            </div>

            <div className="space-y-3">
              {(
                [
                  { label: "Logic & Coherence", value: latestScores.logic },
                  { label: "Evidence & Depth", value: latestScores.evidence },
                  {
                    label: "Rebuttal Resilience",
                    value: latestScores.resilience,
                  },
                ] as const
              ).map((metric) => (
                <div key={metric.label}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-slate-400">{metric.label}</span>
                    <span className="font-semibold text-white">
                      {metric.value}/100
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-500"
                      style={{ width: `${metric.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {rounds.length > 0 && !verdict && (
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleCallVerdict()}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-50"
              >
                <Award className="h-4 w-4" />
                Call Match &amp; Get Final Verdict
              </button>
            )}
          </div>
        </aside>

        {/* Right Column: Sparring Ring */}
        <section className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-7">
          <h2 className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            Sparring Ring
          </h2>

          {/* Rounds Feed */}
          <div className="mb-4 flex-1 space-y-4 overflow-y-auto pr-1 min-h-[340px] max-h-[520px]">
            {rounds.length === 0 ? (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-6 text-center text-sm text-slate-500">
                <Swords className="mb-3 h-9 w-9 text-slate-600" />
                <p className="font-medium text-slate-300">
                  Ready to stress-test your thinking?
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-500">
                  Pick a stance and opponent on the left, then click{" "}
                  <span className="text-amber-400">Enter the Arena</span>. Your
                  opponent will fire back with one sharp counter-argument at a
                  time.
                </p>
              </div>
            ) : (
              rounds.map((r) => (
                <div
                  key={r.roundNumber}
                  className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <span>Round {r.roundNumber}</span>
                    <span className="text-amber-400/90">
                      Avg Score:{" "}
                      {Math.round(
                        (r.scores.logic +
                          r.scores.evidence +
                          r.scores.resilience) /
                          3
                      )}
                      /100
                    </span>
                  </div>

                  {/* User Point */}
                  <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 text-sm text-slate-200">
                    <span className="mb-1 block text-[11px] font-semibold uppercase text-indigo-300">
                      Your Argument
                    </span>
                    {r.userPoint}
                  </div>

                  {/* Opponent Counter */}
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm leading-relaxed text-amber-50">
                    <span className="mb-1 block text-[11px] font-semibold uppercase text-amber-400">
                      Opponent Counter-Attack
                    </span>
                    {r.counterArgument}
                  </div>

                  {/* Weak Point + Steelman Hint */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-2.5 text-xs text-rose-200">
                      <span className="mb-1 flex items-center gap-1 font-semibold text-rose-300">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Exposed Weak Point
                      </span>
                      {r.weakPoint}
                    </div>
                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
                      <span className="mb-1 flex items-center gap-1 font-semibold text-emerald-300">
                        <Lightbulb className="h-3.5 w-3.5" />
                        Steelman Coaching Tip
                      </span>
                      {r.steelmanHint}
                    </div>
                  </div>
                </div>
              ))
            )}

            {/* Final Verdict Card */}
            {verdict && (
              <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/15 to-slate-950 p-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-300">
                    <Award className="h-5 w-5" />
                    Match Verdict: {verdict.outcome}
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-200">
                    Final Score: {verdict.finalScore}/100
                  </span>
                </div>
                <p className="mb-3 text-sm text-slate-200">{verdict.summary}</p>
                <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  <div className="rounded-lg bg-slate-900/80 p-3 text-slate-300">
                    <strong className="block text-emerald-300">
                      Strongest Point
                    </strong>
                    {verdict.strongestPoint}
                  </div>
                  <div className="rounded-lg bg-slate-900/80 p-3 text-slate-300">
                    <strong className="block text-rose-300">
                      Biggest Vulnerability
                    </strong>
                    {verdict.biggestVulnerability}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Rebuttal Input */}
          {rounds.length > 0 && !verdict && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSpar(false);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={rebuttal}
                onChange={(e) => setRebuttal(e.target.value)}
                maxLength={1500}
                placeholder="Write your rebuttal to defend or refine your stance..."
                className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-200 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !rebuttal.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Counter
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
