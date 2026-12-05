# A2DSA — Universal AI Learning Companion ("Teach, Don't Tell")

A universal, Socratic AI tutor for **any programming language and any CS/DSA topic** (explanations, coding, debugging, output prediction, complexity, and concepts) that enforces strict 3-turn / 2-hint / 1-clarification limits in application code while keeping answers encrypted until reveal.

---

## Architecture Overview

```text
Browser (/public)
  ├─ Quest Picker: 4 built-in sample quests (GET /api/samples)
  ├─ Universal Binary Search Solver: POST /api/solve-binary
  │     ├─ Deterministic step-by-step trace & array visualizer (standard, bounds, rotated, peak, sqrt)
  │     └─ AI fallback solver for arbitrary binary search word problems
  ├─ AI Chat Assistant (with Voice Commands): POST /api/chat
  │     └─ General ChatGPT-style Q&A + voice transcript & "analyze solution" command
  ├─ Start Quest: POST /api/session
  │     └─ Encrypts { card, state } with AES-256-GCM (2h TTL) -> returns public card + token
  └─ Tutoring Turn: POST /api/turn ({ token, message, showSolution })
        ├─ Per-IP Rate Limiter (lib/rateLimit.js)
        ├─ Decrypt & Verify Token + Finished Guard (lib/session.js)
        ├─ Pre-check (empty / plain solution) -> Stage A: Gemini Assess vs Rubric
        ├─ Pure State Machine (lib/stateMachine.js) -> CLARIFY | HINT_1 | HINT_2 | REDIRECT | REVEAL | ACCEPT
        ├─ Stage B: Gemini Respond (multilingual; solution excluded unless reveal/accept)
        │     └─ Generalized Leak Guard (final_answer_facts + reference chunk check)
        └─ Provider/JSON failure (after 1 retry) -> Card-driven Fallback (lib/fallback.js)
```

---

## Supported Languages & Problem Types

- **Languages**: `C`, `C++`, `Java`, `Python`, `JavaScript`, `C#`, `Go`, `Rust`, `SQL`, `Pseudocode`, `Other`.
- **Problem Types**:
  - `explain` (conceptual explanations & algorithm traces, e.g. Binary Search)
  - `code` (implementing functions/algorithms in any language; judged by mental trace against rubric without executing learner code)
  - `debug` (finding and fixing bugs in broken snippets)
  - `predict_output` (tracing execution and predicting stdout/return values)
- **Built-in Sample Cards**:
  1. **Binary Search Trace** (`Pseudocode`, `explain`, includes animated array-tile replay)
  2. **Python: Reverse a String** (`Python`, `code`)
  3. **C++: Pointers & Dereferencing** (`C++`, `predict_output`)
  4. **Java: Debug Array Sum Loop** (`Java`, `debug`)

---

## Rubric Grading & Interaction Flow

- **Stage A (Assess)** grades the learner's response against **every item** in `card.rubric` (`rubric_status: [{ id, met }]`).
- An answer is marked `correct` **only** when **all** rubric requirements are met (across the current turn or cumulatively across turns). Equivalent prose, tables, pseudocode, or code in any language are accepted.
- **State Machine Limits** (enforced in `lib/stateMachine.js`, never by prompts):
  - Max **4** learner turns (up to 3 progressive hints, then an explicit choice to try once more or view the complete solution; empty, off-topic, and injection attempts count as turns).
  - Max **3** progressive hints (`HINT_1` follows `card.hint_plan.hint1_direction`, `HINT_2` follows `hint2_direction`, `HINT_3` follows `hint3_direction` and asks whether to reveal the complete solution). Hints never include partial/half-written code.
  - Max **1** neutral clarification (`CLARIFY`, zero clues). If used, up to 2 hints are allowed before offering the complete solution.
  - Partial answers count as incorrect for flow progression.
  - Labels: `Demonstrated Understanding` (correct, 0 hints), `Developing` (correct after hint(s)), `Getting Started` (solution revealed). Clarifications and redirects never lower the label.
- **Stage B (Respond)** replies in the same natural language as the learner's message while preserving code and technical terms.

---

## Security & Privacy

- **AES-256-GCM Encrypted Session Tokens** (`lib/session.js`): Both the full Concept Card and the run state are encrypted using a 256-bit key derived via HKDF from `SESSION_SECRET`, with a 2-hour expiration. Reference answers, `final_answer_facts`, and rubric `key_facts` are never readable in the token or browser network responses prior to reveal.
- **Untrusted Input Isolation**: Both `<problem_text>` (max 4000 chars) and `<learner_message>` (max 1500 chars) have control characters stripped and are wrapped in XML data tags. Injection and harmful requests (malware, exploits, exam cheating, personal data) are blocked.
- **Generalized Leak Guard** (`lib/validators.js`): Blocks any non-reveal tutor message containing `card.final_answer_facts`, large chunks of `card.reference_answer`, or worked tables, regenerating once before falling back to a safe `hint_plan` template.
- **Per-IP Rate Limiting** (`lib/rateLimit.js`): Limits burst traffic on `/api/build-card`, `/api/session`, and `/api/turn` (`429 RATE_LIMITED`) to protect Gemini quota.
- **No Code Execution / No PII**: Learner code is never executed on the server; no database, login, or personal data storage is used.

See [`docs/injection-tests.md`](docs/injection-tests.md) for the security test matrix.

---

## Setup & Tests

```bash
npm install
cp .env.example .env   # set GEMINI_API_KEY, GEMINI_MODEL, SESSION_SECRET
npm test               # run Vitest suite (mocked Gemini)
npm run dev            # start local server
```

---

## Deploying to Netlify

The repository includes [`netlify.toml`](netlify.toml) and Netlify Functions in [`netlify/functions/`](netlify/functions/) mapping `/api/*` to `/.netlify/functions/:splat` while serving [`public/`](public/).

- Deploy via **Git integration** or **Netlify CLI** (`netlify deploy --prod`) from the project root—do not use static-only drag-and-drop (Netlify Drop), which skips serverless functions.
- Set `GEMINI_API_KEY`, `GEMINI_MODEL`, and `SESSION_SECRET` in **Site configuration -> Environment variables** on Netlify.

---

## Limitations

- **AI-Generated Reference Answers Can Be Wrong**: Even with two-call verification, both model calls can agree on a subtle mistake—always review generated cards on complex problems.
- **Code Is Never Executed**: Code submissions are evaluated by Gemini tracing logic against the rubric and test cases, so subtle runtime edge cases may occasionally be misjudged compared to a sandboxed compiler/runner.
- **Model & Quota Dependency**: Tutoring quality and latency depend on the configured Gemini model (`GEMINI_MODEL`, free tier); sustained provider outages automatically engage the rule-based fallback using `card.hint_plan` and `rubric[].key_facts`.
- **In-Memory Rate Limiter**: Serverless cold starts reset per-instance rate-limit counters across distributed edge nodes.
