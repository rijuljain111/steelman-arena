# Steelman Arena — Adversarial AI Debate & Pitch Sparring

[![Live App](https://img.shields.io/badge/Live%20Demo-steelman--arena--six.vercel.app-f59e0b?style=for-the-badge&logo=vercel&logoColor=white)](https://steelman-arena-six.vercel.app)

> **Live App:** [https://steelman-arena-six.vercel.app](https://steelman-arena-six.vercel.app)

**Steelman Arena** is an adversarial sparring simulator designed to stress-test **startup pitches, research theses, debate positions, and viva defenses** before you face real judges or professors. Instead of sycophantic validation, an AI opponent attacks your weakest assumption each round, scores your rebuttal live, teaches you how to steelman the counter-argument, and delivers a final match verdict.

---

## Design Theory & Sparring Mechanics

### 1. Steelmanning & Adversarial Evaluation Loop
Generic chatbots tend to agree with user premises. Steelman Arena reverses that dynamic via a structured multi-round protocol (`POST /api/spar`, JSON mode, `server-only` Gemini client):

1. **Setup Lock:** Choose your stance/pitch (≤ `1,500` chars), **opponent persona**, and **difficulty intensity**. Settings lock once Round 1 begins until you start a new match so scoring stays consistent across rounds.
2. **Round-by-Round Spar (`action: "spar"`, `temp = 0.5`):** Passes your stance, latest rebuttal (≤ `1,500` chars), and the **last 5 rounds** of context. Returns:
   - `counterArgument` — strongest targeted objection from the chosen persona.
   - `weakPoint` — the exact logical gap, missing evidence, or hidden assumption exposed.
   - `steelmanHint` — coaching hint on how to fortify your next rebuttal.
   - `scores: { logic, evidence, resilience }` — each sanitized via `clampScore` into an integer **`0–100`** (defaults to `50` if non-finite).
3. **Final Match Verdict (`action: "verdict"`, `temp = 0.3`):** Evaluates the **full transcript** (`≥ 1` round required) and returns:
   - `outcome`: `"Debate Winner"` | `"Split Decision"` | `"Needs Stronger Evidence"`
   - `strongestPoint`, `biggestVulnerability`, `summary`, and `finalScore` (`0–100`).

### 2. Opponent Personas (`OpponentPersona`)

| Persona | Focus Areas |
| --- | --- |
| **Skeptical VC** (`vc`) | Market size, distribution, CAC, defensibility/moat, incumbent response |
| **Strict Professor** (`professor`) | Methodology, causal claims, hidden assumptions, edge cases, empirical evidence |
| **Devil's Advocate** (`judge`) | Real-world feasibility, ethics/privacy risks, scalability bottlenecks, second-order effects |

### 3. Difficulty / Intensity Levels (`SparIntensity`)
- **Warm-up (`warmup`):** constructive, calm gap-pointing to refine rough ideas.
- **Tough (`tough`, default):** direct, incisive pushback intolerant of vague hand-waving.
- **Ruthless (`ruthless`):** maximally rigorous adversarial critique exposing your sharpest flaw immediately.

---

## Tech Stack & Security

- **Framework:** Next.js `15` (App Router), React `19`, TypeScript `5.8`, Tailwind CSS, Lucide React
- **AI & Limits:** Google Gemini REST API (`gemini-3.5-flash-lite` default, `maxOutputTokens: 1500`), `server-only` `GEMINI_API_KEY`, `1,500`-char stance/rebuttal caps, in-memory per-IP rate limit of **`20` requests / `60 s`** (`HTTP 429`).
- **Zero Persistence:** Matches live in browser memory with instant reset via **New Match**.

---

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Required | Server-side Gemini API key (never sent to client) |
| `GEMINI_MODEL` | Optional | Overrides default model (`gemini-3.5-flash-lite`) |

---

## Run Locally

```bash
copy .env.example .env.local
# Add GEMINI_API_KEY
npm install
npm run dev
```

Build & lint: `npm run build && npm run start && npm run lint`.

---

## Author

Built by **Rijul Jain** · Computer Science & Bioscience, Uka Tarsadia University, Bardoli  
Portfolio: [https://rijul-jain.vercel.app](https://rijul-jain.vercel.app)
