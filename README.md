# The AI Learning Companion — Teach, Don't Tell

An interactive, Socratic AI tutoring application built for the **PromptWars** hackathon. Instead of immediately giving away answers, the companion guides learners through the **Binary Search** Concept Card using diagnostic evaluation, targeted progressive hints, neutral clarifications, and evidence-based understanding assessments.

---

## Problem Statement

Most learning tools immediately display answers or generic explanations, bypassing active reasoning. **The AI Learning Companion** challenges learners to trace Binary Search on `[3, 8, 12, 17, 23, 31, 38, 42, 56]` for target `31`, evaluates their reasoning in real time with Google Gemini, and enforces strict Socratic interaction rules on the backend.

---

## Key Features

- **Concept-Grounded AI Evaluation**: Uses Google Gemini (`@google/genai`, default `gemini-3.5-flash-lite`) with the official Binary Search Concept Card and reference trace as the sole source of truth. Accepts equivalent prose and table explanations.
- **Backend-Enforced Tutoring State Machine**: Independently enforces a **3-turn maximum**, **2-hint maximum** (capped at **1 hint** if a clarification is used), **1 neutral clarification maximum**, and post-completion locks regardless of AI output.
- **Socratic Hint Progression & Misconception Detection**: Identifies specific gaps and delivers progressively more informative hints without spoiling the final answer.
- **Explicit & Automatic Solution Reveal**: Supports both the **Show Solution** button and plain-text requests (e.g., `"Show me the answer"`), consuming the current turn and completing the run.
- **Prompt-Injection Resistance**: Treats all learner input as untrusted, blocks instruction-override or prompt-extraction attempts with a brief redirect, and never treats injection text as a valid solution request.
- **Permitted Provider-Failure Fallback**: Falls back to a rule-based evaluator **only** on temporary AI service/quota/network/timeout failures (`429`, `500`, `503`, network errors, timeouts), clearly labelled with `fallbackUsed: true` and a UI banner.
- **Understanding Summary & Next Step**: Assigns one of three exact labels (`Demonstrated Understanding`, `Developing`, `Getting Started`) with an evidence-based reason and one personalized next-step recommendation.
- **Responsive & Accessible UI**: React + Vite interface with always-visible practice problem, live turn/hint counters, keyboard navigation, focus indicators, and ARIA live announcements.

---

## Architecture

```mermaid
flowchart LR
    Learner["Learner Browser (React + Vite)"] -->|"HTTPS /api/*"| Express["Express Server (server/src/app.js)"]
    Express -->|"Static & SPA Fallback (prod)"| Dist["client/dist"]
    Express -->|"Zod Validation & Rate Limit"| StateMachine["Tutoring State Machine (tutorStateMachine.js)"]
    StateMachine -->|"Session State"| Store["In-Memory Session Store (Map)"]
    StateMachine -->|"Assessment"| Assess["Understanding Assessment"]
    StateMachine -->|"Bounded History + Untrusted Input"| GeminiEval["Gemini AI Evaluator (@google/genai)"]
    GeminiEval -->|"Structured JSON + Zod"| GeminiAPI["Google Gemini API"]
    GeminiEval -.->|"Only on 429/500/503/Network/Timeout"| Stub["Rule-Based Fallback (fallbackUsed: true)"]
```

---

## Technology Stack

- **Frontend**: React 19, Vite 6, JavaScript (ESM), CSS
- **Backend**: Node.js 22, Express 4, JavaScript (ESM)
- **AI Provider**: Google Gemini (`@google/genai`)
- **Validation & Security**: Zod, `express-rate-limit`, `cors`
- **Testing**: Vitest, Supertest, React Testing Library, jsdom
- **Monorepo**: npm workspaces (`client`, `server`)

---

## Project Directory Structure

```text
.
├── .gitignore
├── package.json                          # npm workspaces & root scripts
├── package-lock.json
├── README.md
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js                    # /api proxy (dev) & Vitest jsdom config
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── components/
│       │   ├── AnswerComposer.jsx
│       │   ├── ConceptCardPanel.jsx
│       │   ├── ConversationFeed.jsx
│       │   ├── Header.jsx
│       │   ├── StatusBar.jsx
│       │   └── UnderstandingSummary.jsx
│       ├── services/
│       │   └── api.js
│       ├── test/
│       │   └── setup.js
│       └── __tests__/
│           └── App.test.jsx
└── server/
    ├── .env.example                      # Safe env template (no secrets)
    ├── package.json
    ├── scripts/
    │   └── gemini-smoke-test.js          # Manual live Gemini verification script
    ├── src/
    │   ├── app.js                        # Express app, rate limiter, static SPA serving
    │   ├── index.js                      # Entry point & AI evaluator initialization
    │   ├── constants/
    │   │   └── binarySearchProblem.js    # Official Concept Card problem & limits
    │   ├── controllers/
    │   │   ├── health.controller.js
    │   │   └── tutor.controller.js
    │   ├── middleware/
    │   │   └── errorHandler.js
    │   ├── prompts/
    │   │   └── tutor.prompt.js           # System prompt & JSON schema instructions
    │   ├── routes/
    │   │   ├── health.routes.js
    │   │   └── tutor.routes.js
    │   ├── schemas/
    │   │   └── tutor.schema.js           # Zod request & Gemini response schemas
    │   └── services/
    │       ├── aiEvaluator.js            # Evaluator interface & fallback stub
    │       ├── geminiEvaluator.js        # Primary @google/genai evaluator
    │       ├── sessionManager.js         # In-memory session store
    │       ├── solutionGenerator.js      # Reference solution & hint formatting
    │       ├── tutorStateMachine.js      # Authoritative tutoring rules engine
    │       └── understandingAssessment.js
    └── tests/
        ├── gemini.test.js
        ├── health.test.js
        ├── production.test.js
        └── tutor.test.js
```

---

## Local Installation & Environment Configuration

### Prerequisites
- Node.js `>= 20` (tested on `v22.19.0`)
- A Google Gemini API key from Google AI Studio (free tier supported)

### Setup
1. **Install dependencies** using the lockfile:
   ```bash
   npm ci
   ```
2. **Configure server environment variables**:
   ```bash
   cp server/.env.example server/.env
   ```
   Edit `server/.env`:
   ```env
   PORT=5001
   CLIENT_ORIGIN=http://localhost:5173
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
3. **Run development servers**:
   ```bash
   npm run dev:server   # Backend on http://localhost:5001
   npm run dev:client   # Frontend on http://localhost:5173 (proxies /api -> 5001)
   ```

---

## Gemini Integration & System Prompt Approach

- **Primary Evaluator**: [geminiEvaluator.js](file:///Users/alokkumarmahato/Desktop/promptwars/server/src/services/geminiEvaluator.js) initializes `@google/genai` on the server using `process.env.GEMINI_API_KEY` and `process.env.GEMINI_MODEL` (`gemini-3.5-flash-lite`).
- **System Prompt** ([tutor.prompt.js](file:///Users/alokkumarmahato/Desktop/promptwars/server/src/prompts/tutor.prompt.js)): Embeds the official Binary Search Concept Card, practice problem, reference trace (`mid = 4, 6, 5`, `low = 5`, `high = 5`, final index `5`, `3` inspected elements), evaluation checkpoints, Socratic hint rules, neutral clarification rules, and prompt-injection defenses.
- **Structured Output & Validation**: Gemini is configured with `responseMimeType: 'application/json'`. Every response is parsed and strictly validated with Zod (`geminiResponseSchema`). Malformed JSON or schema mismatches return a controlled `502` error and do **not** silently fall back.
- **Bounded Context**: Only the most recent 6 conversation entries are sent to Gemini, and learner messages are bounded to `2000` characters and clearly delimited as untrusted input.

---

## Tutoring Rules & Interaction Workflow

1. **Three-Turn Maximum**: Every submitted learner message (including empty, off-topic, prompt-injection, clarification, or Show Solution requests) consumes 1 turn. No submissions are permitted after completion or Turn 3 (`409 Conflict`).
2. **Two-Hint Maximum**: Incorrect and partially correct answers receive progressive hints (`Hint 1`, then `Hint 2`).
3. **One-Clarification Maximum**: Only one neutral clarifying question is permitted per run (never counts as a hint or lowers understanding). If a clarification is used, only **Hint 1** is allowed for the remainder of the run.
4. **Automatic & Explicit Solution Reveal**: An explicit **Show Solution** request (UI button or plain-text `"Show me the answer"`) or an unsuccessful Turn 3 immediately reveals the worked reference solution and completes the run.
5. **Understanding Labels**:
   - `Demonstrated Understanding`: Correct before receiving any hint.
   - `Developing`: Correct after receiving one or more hints.
   - `Getting Started`: Required the worked reference solution.

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check (`{ status, service, timestamp }`) |
| `POST` | `/api/tutor/sessions` | Creates a new tutoring session and returns the Binary Search problem |
| `GET` | `/api/tutor/sessions/:id` | Retrieves current session state and conversation history |
| `POST` | `/api/tutor/sessions/:id/answer` | Submits `{ message }` (`<= 2000` chars) for evaluation |
| `POST` | `/api/tutor/sessions/:id/solution` | Explicitly reveals the worked solution and completes the run |
| `POST` | `/api/tutor/sessions/:id/reset` | Resets the session back to Turn 0 for a fresh run |

---

## Automated Testing & Smoke Test

- **Run all backend and frontend tests** (offline; Gemini client is mocked):
  ```bash
  npm test
  ```
- **Run the live Gemini API smoke test** (requires `GEMINI_API_KEY` in `server/.env`):
  ```bash
  node server/scripts/gemini-smoke-test.js
  ```

---

## Production Build & Deployment (Render)

The application deploys as a **single Express service** serving both `client/dist` and `/api/*` routes.

1. **Build & test locally in production mode**:
   ```bash
   npm ci
   npm test
   npm run build
   NODE_ENV=production npm start
   ```
2. **Render Web Service Settings**:
   - **Build Command**: `npm ci && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
   - **Environment Variables**:
     - `NODE_ENV=production`
     - `GEMINI_API_KEY=<your-key>`
     - `GEMINI_MODEL=gemini-3.5-flash-lite`
     - `CLIENT_ORIGIN=https://<your-render-subdomain>.onrender.com`

---

## Security Considerations

- **Server-Only Secrets**: `GEMINI_API_KEY` is stored solely in `server/.env` (gitignored) or hosting environment variables—never in `client/`, `VITE_*`, logs, or error responses.
- **Request & Rate Limits**: JSON bodies are capped at `16kb`, learner messages at `2000` characters, and `/api/tutor/*` routes are rate-limited to `60` requests/minute per IP (`trust proxy` enabled).
- **Production Error Handling**: Stack traces and internal `500` error messages are masked in production (`NODE_ENV=production`).
- **No Personal Data**: Sessions use random UUIDs and store no student personal information.

---

## Known Limitations

- **In-Memory Session Storage**: Sessions are stored in process memory (`Map`) and are cleared when the server restarts or spins down.
- **Free-Tier Hosting Cold Starts**: On Render's free tier, inactive services spin down and may take 30–60 seconds to wake on the first request.
- **Free-Tier AI Quotas**: Heavy concurrent traffic may hit Google AI Studio free-tier rate limits, triggering the clearly labelled rule-based fallback mode.
