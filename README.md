# AEOS — Builder's Control Center

**Stop vibe-coding. Start building with clarity.**

AEOS is an AI-powered engineering blueprint generator that analyzes your project idea and produces structured, hyper-specific guidance across **6 engineering layers**:

| #  | Layer        | Focus                              |
|----|--------------|------------------------------------|
| 01 | **Intent**       | Problem clarity, users, success metrics |
| 02 | **Architecture** | System design, data flow, tech choices  |
| 03 | **Build**        | Shipping strategy, CI/CD, sprints       |
| 04 | **Data**         | Schema design, PII, migrations          |
| 05 | **Security**     | Threat model, auth, secrets management  |
| 06 | **Scale**        | Observability, performance, cost        |

For each layer, AEOS generates:
- **Sharp questions** you must answer before writing code
- **Ready-to-use AI prompt templates** tailored to your project
- **Red flags** specific to your domain and complexity
- **Actionable checklists** to ship with confidence
- **A strategic insight** most developers miss

## Supported AI Models

| Provider | Model | Use Case |
|----------|-------|----------|
| **Google Gemini** | gemini-2.0-flash | Fast, cost-effective analysis |
| **OpenAI** | gpt-4o | Balanced depth and speed |
| **Anthropic Claude** | claude-sonnet-4-20250514 | Deep, nuanced reasoning |

Choose your preferred model at runtime — API keys are stored locally in your browser and never sent to any server except the selected provider.

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- An API key from at least one of: [Google AI Studio](https://aistudio.google.com/apikey), [OpenAI](https://platform.openai.com/api-keys), or [Anthropic](https://console.anthropic.com/)

### Installation

```bash
npm install
```

### Running Locally

```bash
npm run dev
```

Open the URL shown in your terminal (usually `http://localhost:5173`).

### Usage

1. Select your **AI model** (Gemini, OpenAI, or Claude).
2. Enter your **API key** for the selected provider.
3. Enter your **project name** and a detailed **description**.
4. Click **"Generate My Blueprint"** — AEOS calls the selected AI to analyze your project.
5. Explore each of the 6 layers in the dashboard: questions, prompts, red flags, and checklists.
6. Check off tasks as you go; add your own notes per layer.

## Tech Stack

- **React** (via [Vite](https://vite.dev/))
- **Google Gemini API** / **OpenAI API** / **Anthropic Claude API**
- Fonts: [Syne](https://fonts.google.com/specimen/Syne) + [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono)

## Project Structure

```
aeos-app/
├── src/
│   ├── main.jsx        # Entry point
│   ├── App.jsx         # AEOS application (all components)
│   └── index.css       # Minimal reset
├── index.html
├── package.json
└── vite.config.js
```

## License

MIT
