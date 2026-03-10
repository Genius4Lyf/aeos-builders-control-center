# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AEOS (Builder's Control Center) is a client-side React SPA that generates AI-powered engineering blueprints across 6 layers (Intent, Architecture, Build, Data, Security, Scale). It's a prompt orchestrator that calls Google Gemini, OpenAI, or Anthropic Claude APIs directly from the browser.

## Commands

```bash
npm run dev       # Start Vite dev server
npm run build     # Production build (vite build)
npm run lint      # ESLint check
npm run preview   # Preview production build locally
```

No test framework is configured.

## Architecture

- **Vanilla JSX (no TypeScript)** — React 19 + Vite 7, ES modules throughout
- **Monolithic `src/App.jsx`** (~510 lines) — contains all components: `App` (root/state/routing), `Onboarding`, `Dashboard`, `LayerPanel`, `ProgressRing`
- **All styling is inline** via React `style` props; `App.css` is empty, `index.css` has only resets
- **State**: `useState` only, no external state library. `stage` controls navigation between "onboard" → "loading" → "dashboard"
- **Persistence**: localStorage for API keys per provider; no database or backend

## AI Integration

Three providers configured in the `MODELS` constant, all called via `fetch()`:
- **Gemini**: `generativelanguage.googleapis.com` (gemini-2.5-flash)
- **OpenAI**: `api.openai.com` (gpt-4o)
- **Claude**: `api.anthropic.com` (claude-sonnet-4-20250514)

API keys come from env vars (`VITE_GEMINI_API_KEY`, `VITE_OPENAI_API_KEY`, `VITE_CLAUDE_API_KEY`) with localStorage fallback.

## Data Model

The AI returns a **blueprint** JSON:
```json
{
  "projectSummary": "string",
  "coreRisk": "string",
  "layers": {
    "<layerId>": {
      "questions": [], "prompts": [], "redFlags": [],
      "checklist": [], "insight": "string"
    }
  }
}
```

`LAYERS` constant defines the 6 engineering layers (intent, architecture, build, data, security, scale) with metadata (id, name, icon, color, desc).

## Conventions

- ESLint flat config (v9) with React hooks/refresh plugins
- Component names match feature names (Onboarding, Dashboard, LayerPanel)
- Constants at module level (`LAYERS`, `MODELS`, `SYSTEM_PROMPT`)
- Custom fonts: Syne (headings) and JetBrains Mono (UI) loaded via Google Fonts in `index.html`
- CSS animations (fadeUp, spin, pulse, blink, flash) injected via global `<style>` tag in `App.jsx`
