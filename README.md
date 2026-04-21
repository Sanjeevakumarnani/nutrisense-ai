# 🧠 NutriSense AI

> **Smart Food & Health Advisor — powered by Google Gemini**

A production-ready web app with 4 AI features: food analysis, meal planning, habit tracking, and quick health checks. Built with Node.js + Express backend and vanilla JS frontend.

---

## 📁 Vertical

**Food & Health App**

---

## 🎯 Features

| # | Feature | Description |
|---|---------|-------------|
| 1 | **Smart Food Analyzer** | Enter food → get calories, macros, health score (1-10), healthier alternative, and time-of-day tip |
| 2 | **Personalised Meal Planner** | Input goal, budget (₹), diet, location → 3 tailored meal suggestions with prices |
| 3 | **7-Day Habit Tracker** | localStorage streak tracker with CSS progress bar and AI daily nudge |
| 4 | **Quick Health Check** | Answer age, activity level, last meal → personalised health insight |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    CLIENT  (Browser / SPA)                      │
│  ┌──────────┐  ┌──────────┐  ┌────────────┐  ┌──────────────┐  │
│  │ Tab Nav  │  │ CSS      │  │ Vanilla JS │  │ DOMPurify    │  │
│  │ (a11y)   │  │ (tokens) │  │ (debounce, │  │ (sanitise)   │  │
│  │          │  │ dark/    │  │  cache,    │  │              │  │
│  │          │  │ orange   │  │  streak)   │  │              │  │
│  └──────────┘  └──────────┘  └─────┬──────┘  └──────────────┘  │
│                                    │ fetch                      │
└────────────────────────────────────┼────────────────────────────┘
                                     │ HTTPS
┌────────────────────────────────────┼────────────────────────────┐
│             CLOUD RUN  (Node.js 20 + Express)                   │
│                                    │                            │
│  ┌──────────┐  ┌──────────────┐  ┌▼───────────────────┐        │
│  │ Helmet   │  │ validator.js │  │  routes/api.js     │        │
│  │ (CSP)    │  │ (sanitise)   │  │  /api/analyze      │        │
│  └──────────┘  └──────────────┘  │  /api/meal-suggest │        │
│                                  │  /api/habit-nudge  │        │
│  ┌──────────┐                    │  /api/health-check │        │
│  │ /health  │                    └────────┬───────────┘        │
│  └──────────┘                             │                    │
│                                  ┌────────▼───────────┐        │
│                                  │ services/gemini.js │        │
│                                  │ (gemini-2.0-flash) │        │
│                                  └────────────────────┘        │
└─────────────────────────────────────────────────────────────────┘

External Services:
  • Google Fonts (Inter)
  • Google Analytics (gtag.js)
```

---

## 📂 Project Structure

```
nutrisense-ai/
├── src/
│   ├── server.js           Express bootstrap + Helmet CSP
│   ├── routes/
│   │   ├── api.js          4 feature endpoints
│   │   └── health.js       Cloud Run health check
│   ├── services/
│   │   └── gemini.js       Gemini API with feature-specific prompts
│   └── utils/
│       └── validator.js    Input sanitisation & validation
├── public/
│   ├── index.html          SPA with 4 tab panels
│   ├── css/style.css       Dark/orange design system
│   └── js/app.js           Client-side MVC + habit tracker
├── tests/
│   └── app.test.js         16 Jest test cases
├── .env.example
├── .gitignore
├── Dockerfile
├── package.json
└── README.md
```

---

## 🚀 Setup

### Prerequisites
- Node.js 18+ & npm
- [Gemini API key](https://ai.google.dev/)

### Run Locally

```bash
git clone https://github.com/Sanjeevakumarnani/nutrisense-ai.git
cd nutrisense-ai
npm install
cp .env.example .env          # add your GEMINI_API_KEY
npm start                     # → http://localhost:8080
```

### Run Tests

```bash
npm test                      # 16 tests, ~7 s
```

### Deploy to Cloud Run

```bash
gcloud builds submit --tag gcr.io/YOUR_PROJECT/nutrisense-ai
gcloud run deploy nutrisense-ai \
  --image gcr.io/YOUR_PROJECT/nutrisense-ai \
  --platform managed \
  --set-env-vars GEMINI_API_KEY=your_key \
  --allow-unauthenticated
```

---

## 🤖 Google Services Used

| Service | How It's Used |
|---------|---------------|
| **Gemini API** (`@google/generative-ai`) | Powers all 4 AI features with `gemini-2.0-flash` |
| **Google Cloud Run** | Containerised deployment with auto-scaling |
| **Google Fonts** | Inter font family for consistent typography |
| **Google Analytics** | gtag.js tracking page views and events |

---

## 🧪 Testing

16 Jest + Supertest cases covering:
- `/health` endpoint (3 tests)
- `/api/analyze` food analyser (3 tests)
- `/api/meal-suggest` meal planner (3 tests)
- `/api/habit-nudge` habit tracker (2 tests)
- `/api/health-check` health check (2 tests)
- `validator.js` utilities (3 tests)

---

## ♿ Accessibility (WCAG 2.1 AA)

- Full `role="tablist"` / `role="tab"` / `role="tabpanel"` implementation
- Arrow-key navigation between tabs
- `aria-label` on every interactive element
- `aria-live="polite"` on all result containers
- Colour contrast ≥ 4.5:1 (orange #FF6B35 on dark #1A1A2E verified)
- `:focus-visible` rings on all buttons, inputs, and tabs

---

## 🔒 Security

- API keys in `.env` only (never committed)
- Helmet.js with strict CSP
- Server-side HTML tag stripping (`validator.js`)
- Client-side DOMPurify sanitisation
- Request body limited to 10 KB
- Query/input length caps enforced

---

## 📌 Assumptions

1. Users have modern browsers with JavaScript and localStorage support.
2. The Gemini API key has sufficient quota.
3. Responses are **informational only** — not medical advice.
4. Budget values are in Indian Rupees (₹).
5. The Google Analytics Measurement ID (`G-XXXXXXXXXX`) must be replaced before production.
