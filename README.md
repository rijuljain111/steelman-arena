# Steelman Arena

An adversarial AI debate, hackathon pitch, and viva-defense sparring arena powered by **Next.js (App Router)** and **Google Gemini**.

Unlike generic chat interfaces that agree with you, **Steelman Arena** puts you head-to-head against a chosen opponent (**Skeptical VC**, **Strict Professor**, or **Devil's Advocate Judge**) who:
- Fires **one sharp counter-argument at a time**
- Exposes the **weakest assumption** in your argument
- Gives a **Steelman Coaching Hint** to strengthen your next rebuttal
- Updates a **Live Scoreboard** (`Logic`, `Evidence`, `Resilience`) and delivers a final **Match Verdict**

## Security
- `GEMINI_API_KEY` is read **only on the server** inside `src/lib/gemini.ts` and `src/app/api/spar/route.ts`.
- `.gitignore` excludes `.env*` files except `.env.example`.
- `src/lib/rateLimit.ts` limits requests to 20 per minute per IP.

## Deploy to Vercel
1. Push `steelman-arena` to GitHub.
2. Import the repository in [vercel.com](https://vercel.com).
3. Add `GEMINI_API_KEY` in Vercel **Environment Variables** and deploy.

## Run Locally
```powershell
copy .env.example .env.local
# Add your GEMINI_API_KEY in .env.local

npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).
