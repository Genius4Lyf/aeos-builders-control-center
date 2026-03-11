# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AEOS (Artificial Intelligence Engineering Operating System) is a client-side React SPA that transforms vibe coders and junior developers into professional AI-augmented engineers. It generates AI-powered engineering blueprints across 11 layers organized in 3 phases (Plan, Build, Ship), with an integrated Error Lab for learning from mistakes.

## Commands

```bash
npm run dev       # Start Vite dev server
npm run build     # Production build (vite build)
npm run lint      # ESLint check
npm run preview   # Preview production build locally
```

No test framework is configured.

## Architecture

- **Vanilla JSX (no TypeScript)** — React 19 + Vite 7, ES modules
- **Multi-file component structure** under `src/components/`
- **All styling is inline** via React `style` props
- **State**: `useState` only, no external state library. `stage` controls navigation: "onboard" → "loading" → "dashboard"
- **Persistence**: localStorage for sessions, API keys, error history, multi-project storage

## File Structure

```
src/
  App.jsx              — Root component, stage routing, API calls
  constants.js         — LAYERS (11), MODELS, AI_TOOLS, TECH_STACKS, SKILL_LEVELS, etc.
  utils.js             — rgb(), session persistence, markdown export, file download
  prompts.js           — Dynamic system prompt builder (adapts to skill level, tech stack, AI tool)
  components/
    Onboarding.jsx     — 3-step onboarding (Project → Context → Generate)
    Dashboard.jsx      — Main workspace with phased sidebar, layer nav, Error Lab toggle
    LayerPanel.jsx     — Per-layer content display (questions, prompts, red flags, checklists, AI setup, starter files, blindspots, notes)
    ErrorLab.jsx       — Paste-an-error learning system with structured breakdowns
    ui.jsx             — Shared components (CopyButton, ProgressRing, PillSelector, Label, WhyToggle, SeverityBadge, PriorityBadge)
```

## 11 Engineering Layers (3 Phases)

**Plan:** Intent, Architecture, Data, Documentation
**Build:** Tooling, AI Workflow, Build, Testing
**Ship:** Security, Deployment, Scale

## AI Integration

Three providers, all called via `fetch()` from the browser:
- **Gemini**: `generativelanguage.googleapis.com` (gemini-2.5-flash, 16384 max tokens)
- **OpenAI**: `api.openai.com` (gpt-4o, 16384 max tokens)
- **Claude**: `api.anthropic.com` (claude-sonnet-4-20250514, 16384 max tokens)

API keys: env vars (`VITE_GEMINI_API_KEY`, etc.) with localStorage fallback.

## Dynamic Prompt System

`prompts.js` builds context-aware system prompts using:
- **Skill level** (guided/standard/advanced) — adjusts language complexity and explanation depth
- **Tech stack** (frontend/backend/database/hosting) — generates stack-specific advice
- **AI coding tool** (Claude Code, Antigravity, Cursor, etc.) — generates tool-specific configuration and workflow guidance
- **Project stage** (idea/starting/mvp/scaling) — prioritizes relevant layers
- **Team size** — adjusts process recommendations

## Key Data Structures

Blueprint JSON from AI includes per-layer:
- `questions[]`, `prompts[]` (strings)
- `redFlags[]` — objects with `{text, severity}` (critical/warning/info)
- `checklist[]` — objects with `{text, priority, why}` (critical/important/nice-to-have)
- `insight` (string)
- Layer-specific: `toolConfig` (ai_workflow), `starterConfigs` (tooling/deployment), `blindspots` (testing)
- Top-level: `maturityScore`, `recommendedPath[]`, `projectSummary`, `coreRisk`

## Conventions

- ESLint flat config (v9) with React hooks/refresh plugins
- Components named by feature (Onboarding, Dashboard, LayerPanel, ErrorLab)
- Constants in `constants.js`, utilities in `utils.js`, prompt logic in `prompts.js`
- Fonts: Syne (headings) + JetBrains Mono (UI), loaded via `<link>` in `index.html`
- Backward-compatible: LayerPanel normalizes both string and object formats for checklist/red flag items
