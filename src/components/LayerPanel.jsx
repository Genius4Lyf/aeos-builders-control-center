import { useState } from "react";
import { rgb } from "../utils";
import { LAYERS, LAYER_CONNECTIONS } from "../constants";
import { CopyButton, ProgressRing, PromptBridgeButton } from "./ui";

const NOTE_TEMPLATES = {
  intent: [
    { label: "Problem Statement", icon: "◎", content: "## Problem Statement\n\nWho is this for:\nWhat problem they face:\nHow they solve it today:\nWhy that's not good enough:\n\n## Success Metrics\n\n- [ ] Metric 1:\n- [ ] Metric 2:\n\n## Non-Goals\n\n- " },
    { label: "User Stories", icon: "👤", content: "## User Stories\n\nAs a [type of user], I want [goal] so that [reason].\n\n1. \n2. \n3. \n\n## Acceptance Criteria\n\n- [ ] \n- [ ] " },
  ],
  architecture: [
    { label: "System Design", icon: "⬡", content: "## System Overview\n\nArchitecture style:\nKey components:\n\n## Component Map\n\n- Frontend:\n- Backend:\n- Database:\n- External services:\n\n## Trade-offs\n\n| Choice | Pros | Cons |\n|--------|------|------|\n| | | |" },
  ],
  data: [
    { label: "Data Model", icon: "⬭", content: "## Core Entities\n\n### Entity 1\n- Field:\n- Relationships:\n\n### Entity 2\n- Field:\n- Relationships:\n\n## Data Flow\n\nInput → Processing → Storage → Output" },
  ],
  documentation: [
    { label: "Doc Plan", icon: "▤", content: "## Documentation Plan\n\n### Must Have\n- [ ] README with setup instructions\n- [ ] API documentation\n- [ ] Environment variables guide\n\n### Should Have\n- [ ] Architecture diagram\n- [ ] Contributing guide" },
  ],
  tooling: [
    { label: "Dev Setup", icon: "⚙", content: "## Development Environment\n\nNode version:\nPackage manager:\nEditor:\n\n## Dev Scripts\n\n| Command | Purpose |\n|---------|--------|\n| npm run dev | |\n| npm run build | |" },
  ],
  ai_workflow: [
    { label: "AI Workflow", icon: "✦", content: "## AI Tool Setup\n\nPrimary tool:\nConfig file location:\n\n## Prompt Patterns That Work\n\n1. \n2. \n\n## Review Checklist for AI Code\n\n- [ ] Logic is correct\n- [ ] No hardcoded secrets\n- [ ] Error handling exists" },
  ],
  build: [
    { label: "Sprint Plan", icon: "◈", content: "## Current Sprint\n\n**Goal:**\n**Duration:**\n\n### Tasks\n- [ ] P0:\n- [ ] P1:\n- [ ] P2:\n\n### Definition of Done\n- [ ] Code reviewed\n- [ ] Tests passing" },
  ],
  testing: [
    { label: "Test Strategy", icon: "⬔", content: "## Test Strategy\n\n### Unit Tests\n- Coverage target: %\n- Key modules:\n\n### E2E Tests\n- Critical flows:\n  1. \n  2. " },
  ],
  security: [
    { label: "Security Audit", icon: "⛨", content: "## Security Checklist\n\n### Authentication\n- [ ] Auth method:\n- [ ] Token storage:\n\n### OWASP Top 10\n- [ ] Injection prevention\n- [ ] XSS protection" },
  ],
  deployment: [
    { label: "Deploy Checklist", icon: "▲", content: "## Deployment Setup\n\nPlatform:\nCI/CD tool:\n\n## Pre-Deploy Checklist\n\n- [ ] Tests pass\n- [ ] Env vars set\n- [ ] Rollback plan ready" },
  ],
  scale: [
    { label: "Scale Plan", icon: "◬", content: "## Current Bottlenecks\n\n1. \n\n## Monitoring\n\n- APM tool:\n- Alerts:\n\n## Performance Targets\n\n| Metric | Current | Target |\n|--------|---------|--------|" },
  ],
  _default: [
    { label: "Free Notes", icon: "✎", content: "## Notes\n\n\n\n## Questions to Research\n\n1. \n\n## Links & References\n\n- " },
  ],
};

const DIFFICULTY_LABELS = {
  "copy-paste": { label: "COPY-PASTE", color: "#7EE8A2", desc: "Just copy the prompt, paste the result" },
  "follow-along": { label: "FOLLOW ALONG", color: "#E8C547", desc: "Run the prompt, then make small adjustments" },
  "think-first": { label: "THINK FIRST", color: "#FF8A65", desc: "Make a decision before prompting" },
};

export default function LayerPanel({ layer, data, checked, onToggle, notes, onNote, answers, onAnswer, onDeepenLayer, projectName, aiToolName, onNavigateLayer, guidedMode }) {
  const isEducateLayer = layer.questionMode === "educate";
  const isInputLayer = layer.questionMode === "input";
  const [tab, setTab] = useState(isEducateLayer ? "learn" : "questions");
  const [deepening, setDeepening] = useState(false);
  const [deepenError, setDeepenError] = useState(null);
  const [viewMode, setViewMode] = useState("current");
  const [verifyingStep, setVerifyingStep] = useState(null); // step index being verified
  const [expandedStep, setExpandedStep] = useState(null); // which step is expanded in full mode
  const [expandedLearnQ, setExpandedLearnQ] = useState(null); // which learn Q is expanded
  const [prevLayerId, setPrevLayerId] = useState(layer.id);

  // Reset tab when switching layers
  if (layer.id !== prevLayerId) {
    setPrevLayerId(layer.id);
    setTab(isEducateLayer ? "learn" : "questions");
    setViewMode("current");
    setVerifyingStep(null);
    setExpandedStep(null);
    setExpandedLearnQ(null);
  }

  const hasOriginal = !!data._original;
  const viewData = (viewMode === "original" && hasOriginal) ? { ...data, ...data._original } : data;

  // Detect if blueprint uses new buildSteps format or legacy prompts+checklist
  const hasBuildSteps = !!(data.buildSteps?.length);
  const steps = hasBuildSteps ? (viewData.buildSteps || []) : [];

  // Legacy compatibility: build steps from old prompts+checklist format
  const legacySteps = !hasBuildSteps ? buildLegacySteps(viewData) : [];
  const allSteps = hasBuildSteps ? steps : legacySteps;

  // Build tabs based on question mode
  const tabs = isEducateLayer
    ? [
        { id: "learn", label: "Learn", icon: "📖" },
        { id: "tasks", label: "Tasks", icon: "⚡" },
      ]
    : [
        { id: "questions", label: "Questions", icon: "?" },
        { id: "tasks", label: "Tasks", icon: "⚡" },
      ];

  // Keep extra tabs for layer-specific content
  if (data.toolConfig || data._original?.toolConfig) tabs.push({ id: "toolConfig", label: "AI Setup", icon: "⚙" });
  if (data.starterConfigs?.length || data._original?.starterConfigs?.length) tabs.push({ id: "starterConfigs", label: "Starter Files", icon: "📄" });
  if (data.blindspots?.length || data._original?.blindspots?.length) tabs.push({ id: "blindspots", label: "Blindspots", icon: "◎" });
  tabs.push({ id: "notes", label: "Notes", icon: "✎" });

  // Task completion tracking
  const totalTasks = allSteps.length;
  const doneTasks = allSteps.filter((_, i) => checked[`${layer.id}-${i}`]).length;
  const pct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

  // Guided mode: lock tasks tab until at least 1 question answered (input layers only)
  const totalQuestions = data.questions?.length || 0;
  const answeredQuestions = isEducateLayer ? 0 : (data.questions?.filter((_, i) => answers[`${layer.id}-q${i}`]?.trim()).length || 0);
  const tasksLocked = !isEducateLayer && guidedMode && totalQuestions > 0 && answeredQuestions === 0;

  // Find the first incomplete step (for guided sequential flow)
  const firstIncomplete = allSteps.findIndex((_, i) => !checked[`${layer.id}-${i}`]);

  // Handle verification flow
  function handleMarkDone(stepIdx) {
    const step = allSteps[stepIdx];
    if (step.verifyQuestion) {
      setVerifyingStep(stepIdx);
    } else {
      onToggle(`${layer.id}-${stepIdx}`);
    }
  }

  function handleVerifySubmit(stepIdx) {
    const vKey = `${layer.id}-v${stepIdx}`;
    if (answers[vKey]?.trim()) {
      onToggle(`${layer.id}-${stepIdx}`);
      setVerifyingStep(null);
    }
  }

  function handleSkipVerify(stepIdx) {
    onToggle(`${layer.id}-${stepIdx}`);
    setVerifyingStep(null);
  }

  return (
    <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 18, overflow: "hidden", animation: "fadeUp 0.4s ease both" }}>
      {/* Header */}
      <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)", background: `linear-gradient(135deg,rgba(${rgb(layer.color)},0.1) 0%,transparent 100%)`, display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: 28, lineHeight: 1 }}>{layer.icon}</span>
          <div>
            <div style={{ fontFamily: "Syne,sans-serif", fontSize: 19, fontWeight: 700, color: "#fff" }}>{layer.full}</div>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: layer.color, letterSpacing: 2, marginTop: 3, display: "flex", alignItems: "center", gap: 8 }}>
              {layer.tag}
              {data._deepened && <span style={{ padding: "1px 6px", background: `rgba(${rgb(layer.color)},0.15)`, border: `1px solid rgba(${rgb(layer.color)},0.3)`, borderRadius: 4, fontSize: 8, letterSpacing: 1 }}>DEEPENED</span>}
            </div>
            {hasOriginal && (
              <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
                <button onClick={() => setViewMode("current")} style={{ padding: "3px 8px", borderRadius: 4, cursor: "pointer", border: "none", background: viewMode === "current" ? `rgba(${rgb(layer.color)},0.2)` : "rgba(255,255,255,0.04)", fontFamily: "JetBrains Mono,monospace", fontSize: 8, letterSpacing: 1, color: viewMode === "current" ? layer.color : "rgba(255,255,255,0.25)", transition: "all 0.2s" }}>CURRENT</button>
                <button onClick={() => setViewMode("original")} style={{ padding: "3px 8px", borderRadius: 4, cursor: "pointer", border: "none", background: viewMode === "original" ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.04)", fontFamily: "JetBrains Mono,monospace", fontSize: 8, letterSpacing: 1, color: viewMode === "original" ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.25)", transition: "all 0.2s" }}>ORIGINAL</button>
              </div>
            )}
          </div>
        </div>
        {viewData.insight && (
          <div style={{ flex: 1, minWidth: 220, maxWidth: 400, padding: "10px 14px", background: `rgba(${rgb(layer.color)},0.08)`, border: `1px solid rgba(${rgb(layer.color)},0.2)`, borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.65)", lineHeight: 1.6 }}>
            <span style={{ color: layer.color, marginRight: 8 }}>◎ INSIGHT</span>{viewData.insight}
          </div>
        )}
        <ProgressRing pct={pct} color={layer.color} />
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid rgba(255,255,255,0.05)", overflowX: "auto" }}>
        {tabs.map(t => {
          const isLocked = tasksLocked && t.id === "tasks";
          return (
            <button key={t.id} onClick={() => !isLocked && setTab(t.id)} style={{ flex: "0 0 auto", padding: "11px 16px", background: "transparent", border: "none", borderBottom: `2px solid ${tab === t.id && !isLocked ? layer.color : "transparent"}`, color: isLocked ? "rgba(255,255,255,0.12)" : tab === t.id ? layer.color : "rgba(255,255,255,0.3)", fontFamily: "JetBrains Mono,monospace", fontSize: 11, letterSpacing: 1, cursor: isLocked ? "not-allowed" : "pointer", transition: "all 0.2s", whiteSpace: "nowrap" }}>
              {isLocked ? "🔒" : t.icon} {t.label}
              {t.id === "tasks" && totalTasks > 0 && (
                <span style={{ marginLeft: 6, fontSize: 9, color: "rgba(255,255,255,0.2)" }}>{doneTasks}/{totalTasks}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div style={{ padding: "20px 24px", maxHeight: 600, overflowY: "auto" }}>

        {/* ─── Learn Tab (educate layers) ─── */}
        {tab === "learn" && isEducateLayer && (
          <>
            <div style={{ marginBottom: 14, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", lineHeight: 1.6 }}>
              {viewMode === "original"
                ? "These were the original lessons before deepening."
                : "Understand the WHY behind each task before you build. Click any question to expand."}
            </div>
            {(viewData.questions || []).map((item, i) => {
              // Support Q&A format {q,a,tip}, input format {text,hint,example}, and plain strings
              const isQA = typeof item === "object" && item.q;
              const isRichInput = typeof item === "object" && item.text;
              const question = isQA ? item.q : isRichInput ? item.text : (typeof item === "string" ? item : JSON.stringify(item));
              const answer = isQA ? item.a : null;
              const tip = isQA ? item.tip : null;
              const isOpen = expandedLearnQ === i;

              return (
                <div key={i} style={{ marginBottom: 8 }}>
                  <div
                    onClick={() => setExpandedLearnQ(isOpen ? null : i)}
                    style={{
                      padding: "13px 16px",
                      background: isOpen ? `rgba(${rgb(layer.color)},0.06)` : "rgba(255,255,255,0.03)",
                      border: `1px solid ${isOpen ? `rgba(${rgb(layer.color)},0.2)` : "rgba(255,255,255,0.06)"}`,
                      borderRadius: isOpen ? "10px 10px 0 0" : 10,
                      cursor: "pointer",
                      display: "flex", alignItems: "center", gap: 10,
                      transition: "all 0.2s",
                    }}
                  >
                    <span style={{ color: isOpen ? layer.color : "rgba(255,255,255,0.3)", fontSize: 10, fontWeight: "bold", flexShrink: 0, transition: "transform 0.2s", transform: isOpen ? "rotate(90deg)" : "none" }}>▶</span>
                    <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 13, lineHeight: 1.6, color: "rgba(255,255,255,0.82)", flex: 1 }}>{question}</span>
                    {answer && <span style={{ fontSize: 9, color: layer.color, fontFamily: "JetBrains Mono,monospace", flexShrink: 0 }}>EXPLAINED</span>}
                  </div>
                  {isOpen && answer && (
                    <div style={{
                      padding: "14px 16px", borderRadius: "0 0 10px 10px",
                      background: `rgba(${rgb(layer.color)},0.04)`,
                      border: `1px solid rgba(${rgb(layer.color)},0.15)`,
                      borderTop: "none",
                      animation: "fadeUp 0.2s ease both",
                    }}>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.7)", lineHeight: 1.7, marginBottom: tip ? 10 : 0 }}>
                        {answer}
                      </div>
                      {tip && (
                        <div style={{ padding: "8px 12px", background: "rgba(232,197,71,0.06)", border: "1px solid rgba(232,197,71,0.15)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(232,197,71,0.8)", lineHeight: 1.6 }}>
                          <span style={{ letterSpacing: 1, marginRight: 6 }}>💡 TIP</span> {tip}
                        </div>
                      )}
                    </div>
                  )}
                  {isOpen && !answer && (
                    <div style={{
                      padding: "14px 16px", borderRadius: "0 0 10px 10px",
                      background: "rgba(255,255,255,0.02)",
                      border: "1px solid rgba(255,255,255,0.06)",
                      borderTop: "none",
                      fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.3)", lineHeight: 1.6,
                    }}>
                      This lesson was generated in an older format. Re-generate your blueprint to get full Q&A lessons.
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}

        {/* Guided mode lock banner */}
        {tasksLocked && tab === "tasks" && (
          <div style={{ padding: "20px", textAlign: "center", animation: "fadeUp 0.3s ease both" }}>
            <div style={{ fontSize: 32, marginBottom: 12, opacity: 0.4 }}>🔒</div>
            <div style={{ fontFamily: "Syne,sans-serif", fontSize: 15, fontWeight: 700, color: "rgba(255,255,255,0.5)", marginBottom: 8 }}>Answer the questions first</div>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.25)", lineHeight: 1.7, maxWidth: 380, margin: "0 auto 16px" }}>
              Your answers shape every task, prompt, and warning in this section. AEOS builds your tasks based on what you tell it about your project.
            </div>
            <button onClick={() => setTab("questions")} style={{ padding: "8px 18px", borderRadius: 8, cursor: "pointer", background: `rgba(${rgb(layer.color)},0.1)`, border: `1px solid rgba(${rgb(layer.color)},0.3)`, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: layer.color, letterSpacing: 2, transition: "all 0.2s" }}>
              GO TO QUESTIONS →
            </button>
          </div>
        )}

        {/* Original mode banner */}
        {viewMode === "original" && hasOriginal && (
          <div style={{ marginBottom: 14, padding: "8px 14px", background: "rgba(255,255,255,0.04)", border: "1px dashed rgba(255,255,255,0.12)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.35)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>Viewing original blueprint before deepening</span>
            <button onClick={() => setViewMode("current")} style={{ padding: "2px 8px", background: `rgba(${rgb(layer.color)},0.15)`, border: `1px solid rgba(${rgb(layer.color)},0.3)`, borderRadius: 4, fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: layer.color, cursor: "pointer", letterSpacing: 1 }}>
              VIEW CURRENT →
            </button>
          </div>
        )}

        {/* ─── Questions Tab ─── */}
        {tab === "questions" && (
          <>
            <div style={{ marginBottom: 14, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", lineHeight: 1.6 }}>
              {viewMode === "original"
                ? "These were the original questions before deepening."
                : guidedMode
                  ? `Answer these questions to unlock your build tasks. Your answers tell AEOS what to focus on.${!tasksLocked ? " All sections are now unlocked." : ""}`
                  : "Answer these questions to deepen your thinking. Your answers are saved automatically."}
            </div>
            {guidedMode && tasksLocked && viewMode === "current" && (
              <div style={{ marginBottom: 14, padding: "10px 14px", background: `rgba(${rgb(layer.color)},0.06)`, border: `1px solid rgba(${rgb(layer.color)},0.15)`, borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: layer.color, display: "flex", alignItems: "center", gap: 8, lineHeight: 1.6 }}>
                🔒 Answer at least 1 question to unlock Tasks
              </div>
            )}
            {(viewData.questions || []).map((q, i) => {
              const aKey = `${layer.id}-q${i}`;
              const hasAnswer = !!answers[aKey]?.trim();
              // Support {text, hint, example} (input), {q, a, tip} (educate), and plain strings
              const isRich = typeof q === "object" && q.text;
              const isQA = typeof q === "object" && q.q;
              const qText = isRich ? q.text : isQA ? q.q : (typeof q === "string" ? q : JSON.stringify(q));
              const hint = isRich ? q.hint : null;
              const example = isRich ? q.example : null;
              const showHint = answers[`${layer.id}-hint${i}`] === "open";
              return (
                <div key={i} style={{ marginBottom: 12 }}>
                  <div style={{ padding: "13px 16px", background: hasAnswer ? `rgba(${rgb(layer.color)},0.06)` : "rgba(255,255,255,0.03)", border: `1px solid ${hasAnswer ? `rgba(${rgb(layer.color)},0.2)` : "rgba(255,255,255,0.06)"}`, borderRadius: "10px 10px 4px 4px", fontFamily: "JetBrains Mono,monospace", fontSize: 13, lineHeight: 1.6, color: "rgba(255,255,255,0.82)", display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <span style={{ color: hasAnswer ? layer.color : "rgba(255,255,255,0.3)", fontSize: 10, fontWeight: "bold", marginTop: 2, flexShrink: 0 }}>{hasAnswer ? "✓" : "Q" + (i + 1)}</span>
                    <span style={{ flex: 1 }}>{qText}</span>
                    {hint && viewMode === "current" && (
                      <button
                        onClick={() => onAnswer(`${layer.id}-hint${i}`, showHint ? "" : "open")}
                        title="Explain this question"
                        style={{
                          padding: "3px 8px", borderRadius: 6, cursor: "pointer", flexShrink: 0,
                          background: showHint ? `rgba(${rgb(layer.color)},0.15)` : "rgba(255,255,255,0.05)",
                          border: `1px solid ${showHint ? `rgba(${rgb(layer.color)},0.3)` : "rgba(255,255,255,0.08)"}`,
                          fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
                          color: showHint ? layer.color : "rgba(255,255,255,0.35)",
                          transition: "all 0.2s",
                        }}
                      >
                        {showHint ? "HIDE" : "EXPLAIN"}
                      </button>
                    )}
                    {hasAnswer && <PromptBridgeButton question={qText} answer={answers[aKey]} layerName={layer.full} projectName={projectName} aiToolName={aiToolName} color={layer.color} />}
                  </div>
                  {showHint && hint && viewMode === "current" && (
                    <div style={{
                      padding: "10px 16px 10px 38px",
                      background: `rgba(${rgb(layer.color)},0.04)`,
                      border: `1px solid rgba(${rgb(layer.color)},0.12)`,
                      borderTop: "none",
                      fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.55)", lineHeight: 1.7,
                      animation: "fadeUp 0.2s ease both",
                    }}>
                      <span style={{ color: layer.color, fontSize: 9, letterSpacing: 1, marginRight: 8 }}>💡 WHAT THIS MEANS</span>
                      {hint}
                    </div>
                  )}
                  {viewMode === "current" && (
                    <div style={{ position: "relative" }}>
                      <textarea
                        value={answers[aKey] || ""}
                        onChange={e => onAnswer(aKey, e.target.value)}
                        placeholder={example ? `e.g., ${example}` : "Type your answer here..."}
                        rows={2}
                        style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.02)", border: `1px solid ${hasAnswer ? `rgba(${rgb(layer.color)},0.15)` : "rgba(255,255,255,0.04)"}`, borderTop: "none", borderRadius: "0 0 10px 10px", padding: "10px 16px 10px 38px", fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.7)", lineHeight: 1.6, resize: "vertical", outline: "none", caretColor: layer.color, transition: "border-color 0.2s" }}
                      />
                      {example && !hasAnswer && (
                        <button
                          onClick={() => onAnswer(aKey, example)}
                          title="Use the AI-suggested answer — you can edit it after"
                          style={{
                            position: "absolute", right: 8, bottom: 8,
                            padding: "4px 10px", borderRadius: 6, cursor: "pointer",
                            background: `rgba(${rgb(layer.color)},0.08)`, border: `1px solid rgba(${rgb(layer.color)},0.2)`,
                            fontFamily: "JetBrains Mono,monospace", fontSize: 8, letterSpacing: 1,
                            color: layer.color, transition: "all 0.2s",
                          }}
                        >
                          USE SUGGESTION
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {viewMode === "current" && isInputLayer && (() => {
              // Check if there are unanswered questions with examples
              const unansweredWithExamples = (viewData.questions || []).filter((q, i) => {
                const aKey = `${layer.id}-q${i}`;
                return !answers[aKey]?.trim() && typeof q === "object" && q.example;
              });
              if (unansweredWithExamples.length === 0) return null;
              return (
                <button
                  onClick={() => {
                    (viewData.questions || []).forEach((q, i) => {
                      const aKey = `${layer.id}-q${i}`;
                      if (!answers[aKey]?.trim() && typeof q === "object" && q.example) {
                        onAnswer(aKey, q.example);
                      }
                    });
                  }}
                  style={{
                    marginTop: 8, marginBottom: 4, padding: "8px 14px", borderRadius: 8, cursor: "pointer", width: "100%",
                    background: `rgba(${rgb(layer.color)},0.05)`, border: `1px dashed rgba(${rgb(layer.color)},0.2)`,
                    fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: layer.color,
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 6, transition: "all 0.2s",
                  }}
                >
                  <span style={{ fontSize: 12 }}>✦</span> USE ALL AI SUGGESTIONS ({unansweredWithExamples.length} remaining)
                </button>
              );
            })()}
            {viewMode === "current" && data.questions?.length > 0 && (() => {
              const canDeepen = answeredQuestions > 0;

              async function handleDeepen() {
                setDeepening(true);
                setDeepenError(null);
                try {
                  await onDeepenLayer(layer.id);
                } catch (e) {
                  setDeepenError(e.message || "Failed to deepen layer");
                } finally {
                  setDeepening(false);
                }
              }

              return (
                <div style={{ marginTop: 14, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: answeredQuestions === totalQuestions ? layer.color : "rgba(255,255,255,0.2)", letterSpacing: 1 }}>
                    {answeredQuestions}/{totalQuestions} ANSWERED
                    {data._deepened && <span style={{ marginLeft: 10, color: layer.color }}>· DEEPENED</span>}
                  </div>
                  <button
                    onClick={handleDeepen}
                    disabled={!canDeepen || deepening}
                    style={{
                      padding: "9px 18px",
                      background: canDeepen && !deepening ? `linear-gradient(135deg,${layer.color},rgba(${rgb(layer.color)},0.7))` : "rgba(255,255,255,0.04)",
                      border: canDeepen && !deepening ? "none" : "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, fontWeight: 700, letterSpacing: 2,
                      color: canDeepen && !deepening ? "#0A0A0F" : "rgba(255,255,255,0.2)",
                      cursor: canDeepen && !deepening ? "pointer" : "not-allowed",
                      transition: "all 0.3s", display: "flex", alignItems: "center", gap: 8,
                      boxShadow: canDeepen && !deepening ? `0 0 20px rgba(${rgb(layer.color)},0.25)` : "none",
                    }}
                  >
                    {deepening ? (
                      <><span style={{ display: "inline-block", animation: "spin 1s linear infinite" }}>◌</span> DEEPENING…</>
                    ) : (
                      <>{data._deepened ? "RE-DEEPEN" : "DEEPEN THIS LAYER"} →</>
                    )}
                  </button>
                  {deepenError && (
                    <div style={{ width: "100%", padding: "8px 12px", marginTop: 4, background: "rgba(255,50,50,0.08)", border: "1px solid rgba(255,80,80,0.15)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#FF8888" }}>
                      {deepenError}
                    </div>
                  )}
                </div>
              );
            })()}
          </>
        )}

        {/* ─── Tasks Tab (merged prompts + checklist) ─── */}
        {tab === "tasks" && !tasksLocked && (
          <>
            {/* Progress summary */}
            <div style={{ marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", letterSpacing: 1 }}>
                {doneTasks}/{totalTasks} TASKS COMPLETE
              </div>
              <div style={{ width: 120, height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2 }}>
                <div style={{ width: `${pct}%`, height: "100%", background: layer.color, borderRadius: 2, transition: "width 0.4s ease" }} />
              </div>
            </div>

            {allSteps.map((step, i) => {
              const key = `${layer.id}-${i}`;
              const isDone = !!checked[key];
              const isVerifying = verifyingStep === i;
              const vKey = `${layer.id}-v${i}`;
              const isCurrentStep = i === firstIncomplete;
              const isFutureStep = guidedMode && i > firstIncomplete && firstIncomplete >= 0;
              const isExpanded = !guidedMode ? expandedStep === i : (isCurrentStep || isDone || isVerifying);
              const diff = DIFFICULTY_LABELS[step.difficulty] || DIFFICULTY_LABELS["follow-along"];

              return (
                <div key={i} style={{
                  marginBottom: 10,
                  border: `1px solid ${isDone ? `rgba(${rgb(layer.color)},0.25)` : isCurrentStep && guidedMode ? `rgba(${rgb(layer.color)},0.35)` : "rgba(255,255,255,0.06)"}`,
                  borderRadius: 14,
                  background: isDone ? `rgba(${rgb(layer.color)},0.04)` : isCurrentStep && guidedMode ? `rgba(${rgb(layer.color)},0.03)` : "rgba(255,255,255,0.02)",
                  transition: "all 0.3s",
                  opacity: isFutureStep ? 0.4 : 1,
                  overflow: "hidden",
                }}>
                  {/* Step header — always visible */}
                  <div
                    onClick={() => {
                      if (!guidedMode) setExpandedStep(expandedStep === i ? null : i);
                    }}
                    style={{
                      padding: "14px 16px",
                      cursor: guidedMode ? "default" : "pointer",
                      display: "flex", alignItems: "center", gap: 12,
                    }}
                  >
                    {/* Step number / done indicator */}
                    <div style={{
                      width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                      background: isDone ? layer.color : `rgba(${rgb(layer.color)},0.1)`,
                      border: `1px solid ${isDone ? layer.color : `rgba(${rgb(layer.color)},0.25)`}`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontFamily: "JetBrains Mono,monospace", fontSize: 11, fontWeight: 700,
                      color: isDone ? "#0A0A0F" : layer.color,
                      transition: "all 0.3s",
                    }}>
                      {isDone ? "✓" : i + 1}
                    </div>

                    {/* Task text */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontFamily: "JetBrains Mono,monospace", fontSize: 13, fontWeight: 500,
                        color: isDone ? `rgba(${rgb(layer.color)},0.7)` : "rgba(255,255,255,0.82)",
                        textDecoration: isDone ? "line-through" : "none",
                        lineHeight: 1.5,
                      }}>
                        {step.task}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                        {/* Difficulty badge */}
                        <span style={{
                          padding: "2px 7px", borderRadius: 4,
                          background: `rgba(${rgb(diff.color)},0.1)`,
                          border: `1px solid rgba(${rgb(diff.color)},0.25)`,
                          fontFamily: "JetBrains Mono,monospace", fontSize: 8, letterSpacing: 1,
                          color: diff.color,
                        }}>
                          {diff.label}
                        </span>
                        {/* Warning indicator */}
                        {step.warning && (
                          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#FF5A5A", display: "flex", alignItems: "center", gap: 3 }}>
                            ⚠ WARNING
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Expand indicator (full mode only) */}
                    {!guidedMode && (
                      <span style={{ color: "rgba(255,255,255,0.15)", fontSize: 12, flexShrink: 0, transition: "transform 0.2s", transform: isExpanded ? "rotate(90deg)" : "none" }}>▶</span>
                    )}
                  </div>

                  {/* Expanded content */}
                  {isExpanded && !isFutureStep && (
                    <div style={{ padding: "0 16px 16px", animation: "fadeUp 0.2s ease both" }}>

                      {/* Why this matters */}
                      {step.why && (
                        <div style={{ padding: "8px 12px", marginBottom: 10, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.35)", lineHeight: 1.6 }}>
                          <span style={{ color: "rgba(255,255,255,0.15)", marginRight: 6 }}>WHY</span> {step.why}
                        </div>
                      )}

                      {/* Warning (inline red flag) */}
                      {step.warning && (
                        <div style={{ padding: "10px 12px", marginBottom: 10, background: "rgba(255,50,50,0.06)", border: "1px solid rgba(255,80,80,0.15)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,200,200,0.85)", lineHeight: 1.5, display: "flex", gap: 8 }}>
                          <span style={{ color: "#FF5A5A", flexShrink: 0 }}>⚠</span>
                          <span>{step.warning}</span>
                        </div>
                      )}

                      {/* AI Prompt */}
                      {step.prompt && !isDone && (
                        <div style={{ padding: "14px", marginBottom: 10, background: `rgba(${rgb(layer.color)},0.06)`, border: `1px solid rgba(${rgb(layer.color)},0.18)`, borderRadius: 10 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                            <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: layer.color, letterSpacing: 2 }}>✦ PASTE INTO {(aiToolName || "YOUR AI TOOL").toUpperCase()}</span>
                            <CopyButton text={step.prompt} color={layer.color} />
                          </div>
                          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.65)", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
                            {step.prompt}
                          </div>
                        </div>
                      )}

                      {/* Senior tip */}
                      {step.seniorTip && !isDone && (
                        <div style={{ padding: "8px 12px", marginBottom: 10, background: "rgba(232,197,71,0.04)", border: "1px solid rgba(232,197,71,0.12)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(232,197,71,0.7)", lineHeight: 1.6 }}>
                          <span style={{ letterSpacing: 1, marginRight: 6 }}>💡 TIP</span> {step.seniorTip}
                        </div>
                      )}

                      {/* Verification flow */}
                      {isVerifying && (
                        <div style={{ padding: "14px", marginBottom: 10, background: `rgba(${rgb(layer.color)},0.06)`, border: `1px solid rgba(${rgb(layer.color)},0.25)`, borderRadius: 10, animation: "fadeUp 0.2s ease both" }}>
                          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: layer.color, letterSpacing: 2, marginBottom: 8 }}>VERIFY YOUR WORK</div>
                          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.75)", lineHeight: 1.6, marginBottom: 10 }}>
                            {step.verifyQuestion}
                          </div>
                          <textarea
                            value={answers[vKey] || ""}
                            onChange={e => onAnswer(vKey, e.target.value)}
                            placeholder="Your answer (one sentence is enough)..."
                            rows={2}
                            style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.03)", border: `1px solid rgba(${rgb(layer.color)},0.15)`, borderRadius: 8, padding: "10px 14px", fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.7)", lineHeight: 1.6, resize: "vertical", outline: "none", caretColor: layer.color }}
                          />
                          <div style={{ display: "flex", gap: 8, marginTop: 8, justifyContent: "flex-end" }}>
                            <button onClick={() => handleSkipVerify(i)} style={{ padding: "6px 14px", borderRadius: 6, cursor: "pointer", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", letterSpacing: 1 }}>
                              SKIP
                            </button>
                            <button
                              onClick={() => handleVerifySubmit(i)}
                              disabled={!answers[vKey]?.trim()}
                              style={{
                                padding: "6px 16px", borderRadius: 6, cursor: answers[vKey]?.trim() ? "pointer" : "not-allowed",
                                background: answers[vKey]?.trim() ? layer.color : "rgba(255,255,255,0.04)",
                                border: "none", fontFamily: "JetBrains Mono,monospace", fontSize: 9, fontWeight: 700,
                                color: answers[vKey]?.trim() ? "#0A0A0F" : "rgba(255,255,255,0.15)", letterSpacing: 1,
                              }}
                            >
                              VERIFY ✓
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Verified answer display (after done) */}
                      {isDone && answers[vKey]?.trim() && (
                        <div style={{ padding: "8px 12px", marginBottom: 10, background: `rgba(${rgb(layer.color)},0.04)`, border: `1px solid rgba(${rgb(layer.color)},0.12)`, borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.35)", lineHeight: 1.6 }}>
                          <span style={{ color: layer.color, marginRight: 6 }}>✓ VERIFIED</span> {answers[vKey]}
                        </div>
                      )}

                      {/* Action buttons */}
                      {viewMode === "current" && !isDone && !isVerifying && (
                        <div style={{ display: "flex", justifyContent: "flex-end" }}>
                          <button
                            onClick={() => handleMarkDone(i)}
                            style={{
                              padding: "9px 20px", borderRadius: 8, cursor: "pointer",
                              background: `linear-gradient(135deg,${layer.color},rgba(${rgb(layer.color)},0.7))`,
                              border: "none", fontFamily: "JetBrains Mono,monospace", fontSize: 10, fontWeight: 700,
                              color: "#0A0A0F", letterSpacing: 2,
                              boxShadow: `0 0 15px rgba(${rgb(layer.color)},0.2)`,
                              transition: "all 0.2s",
                            }}
                          >
                            MARK DONE ✓
                          </button>
                        </div>
                      )}

                      {/* Undo (when done) */}
                      {isDone && viewMode === "current" && (
                        <div style={{ display: "flex", justifyContent: "flex-end" }}>
                          <button
                            onClick={() => onToggle(key)}
                            style={{ padding: "6px 12px", borderRadius: 6, cursor: "pointer", background: "transparent", border: "1px solid rgba(255,255,255,0.06)", fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 1, transition: "all 0.2s" }}
                          >
                            UNDO
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}

        {/* ─── AI Tool Configuration (ai_workflow layer) ─── */}
        {tab === "toolConfig" && viewData.toolConfig && (
          <div>
            {viewData.toolConfig.setupSteps?.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: layer.color, letterSpacing: 2, marginBottom: 12 }}>SETUP STEPS</div>
                {viewData.toolConfig.setupSteps.map((s, i) => (
                  <div key={i} style={{ padding: "12px 16px", marginBottom: 6, background: `rgba(${rgb(layer.color)},0.05)`, border: `1px solid rgba(${rgb(layer.color)},0.12)`, borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 12, lineHeight: 1.6, color: "rgba(255,255,255,0.75)", display: "flex", gap: 12 }}>
                    <span style={{ color: layer.color, fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>
                    <span>{s}</span>
                  </div>
                ))}
              </div>
            )}
            {viewData.toolConfig.featuresYouShouldUse?.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: layer.color, letterSpacing: 2, marginBottom: 12 }}>FEATURES YOU SHOULD BE USING</div>
                {viewData.toolConfig.featuresYouShouldUse.map((f, i) => (
                  <div key={i} style={{ padding: "14px 16px", marginBottom: 8, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                      <span style={{ fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, color: "#fff" }}>{f.feature}</span>
                      <span style={{ padding: "2px 8px", borderRadius: 4, fontSize: 9, fontFamily: "JetBrains Mono,monospace", background: f.impact === "high" ? "rgba(232,197,71,0.15)" : "rgba(255,255,255,0.06)", color: f.impact === "high" ? "#E8C547" : "rgba(255,255,255,0.3)", border: `1px solid ${f.impact === "high" ? "rgba(232,197,71,0.3)" : "rgba(255,255,255,0.08)"}` }}>
                        {f.impact?.toUpperCase()} IMPACT
                      </span>
                    </div>
                    <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.55)", lineHeight: 1.6, marginBottom: 6 }}>{f.reason}</div>
                    {f.howTo && <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: layer.color, lineHeight: 1.5 }}>→ {f.howTo}</div>}
                  </div>
                ))}
              </div>
            )}
            {viewData.toolConfig.promptPatterns?.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: layer.color, letterSpacing: 2, marginBottom: 12 }}>PROMPT PATTERNS</div>
                {viewData.toolConfig.promptPatterns.map((p, i) => (
                  <div key={i} style={{ padding: "16px", marginBottom: 10, background: `rgba(${rgb(layer.color)},0.06)`, border: `1px solid rgba(${rgb(layer.color)},0.18)`, borderRadius: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <span style={{ fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, color: "#fff" }}>{p.name}</span>
                      <CopyButton text={p.template} color={layer.color} />
                    </div>
                    <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.5)", lineHeight: 1.5, marginBottom: 10 }}>{p.description}</div>
                    <div style={{ padding: "10px 14px", background: "rgba(0,0,0,0.3)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.65)", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{p.template}</div>
                  </div>
                ))}
              </div>
            )}
            {viewData.toolConfig.dontDelegate?.length > 0 && (
              <div>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#FF5A5A", letterSpacing: 2, marginBottom: 12 }}>WRITE THESE YOURSELF</div>
                {viewData.toolConfig.dontDelegate.map((item, i) => (
                  <div key={i} style={{ padding: "10px 16px", marginBottom: 6, background: "rgba(255,50,50,0.05)", border: "1px solid rgba(255,80,80,0.12)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,200,200,0.75)", display: "flex", gap: 10 }}>
                    <span style={{ color: "#FF5A5A" }}>✋</span>{item}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Starter Configs */}
        {tab === "starterConfigs" && (viewData.starterConfigs || []).map((cfg, i) => (
          <div key={i} style={{ marginBottom: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <div>
                <span style={{ fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, color: "#fff" }}>{cfg.filename}</span>
                <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.3)", marginLeft: 12 }}>{cfg.description}</span>
              </div>
              <CopyButton text={cfg.content} color={layer.color} />
            </div>
            <pre style={{ padding: "14px 16px", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.65)", lineHeight: 1.6, overflow: "auto", maxHeight: 300, whiteSpace: "pre-wrap" }}>
              {cfg.content}
            </pre>
          </div>
        ))}

        {/* Blindspots */}
        {tab === "blindspots" && (viewData.blindspots || []).map((bs, i) => (
          <div key={i} style={{ padding: "13px 16px", marginBottom: 8, background: "rgba(128,222,234,0.06)", border: "1px solid rgba(128,222,234,0.15)", borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 13, lineHeight: 1.6, color: "rgba(255,255,255,0.8)", display: "flex", gap: 12, alignItems: "flex-start" }}>
            <span style={{ color: "#80DEEA", flexShrink: 0, marginTop: 1, fontSize: 11, fontWeight: 700 }}>◎</span>{bs}
          </div>
        ))}

        {/* Notes */}
        {tab === "notes" && (
          <>
            {!notes[layer.id]?.trim() && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginBottom: 8 }}>START FROM A TEMPLATE</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {(NOTE_TEMPLATES[layer.id] || NOTE_TEMPLATES._default).map((tpl, i) => (
                    <button key={i} onClick={() => onNote(layer.id, tpl.content)} style={{ padding: "6px 12px", borderRadius: 7, cursor: "pointer", background: `rgba(${rgb(layer.color)},0.06)`, border: `1px solid rgba(${rgb(layer.color)},0.15)`, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: layer.color, transition: "all 0.2s", display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 11 }}>{tpl.icon}</span> {tpl.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <textarea value={notes[layer.id] || ""} onChange={e => onNote(layer.id, e.target.value)}
              placeholder={`Capture your decisions, blockers, and context for the ${layer.full}...\n\nThis is your engineering journal.`}
              style={{ width: "100%", boxSizing: "border-box", minHeight: 240, background: "rgba(255,255,255,0.04)", border: `1px solid rgba(${rgb(layer.color)},0.2)`, borderRadius: 10, padding: "14px 16px", resize: "vertical", fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: "rgba(255,255,255,0.8)", lineHeight: 1.7, outline: "none" }} />
          </>
        )}
      </div>

      {/* Layer Connections */}
      {LAYER_CONNECTIONS[layer.id]?.length > 0 && (
        <div style={{ padding: "14px 24px 16px", borderTop: "1px solid rgba(255,255,255,0.04)", background: "rgba(255,255,255,0.01)" }}>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginBottom: 10 }}>CONNECTED LAYERS</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {LAYER_CONNECTIONS[layer.id].map(conn => {
              const target = LAYERS.find(l => l.id === conn.target);
              if (!target) return null;
              return (
                <button key={conn.target} onClick={() => onNavigateLayer && onNavigateLayer(conn.target)} title={conn.reason} style={{ padding: "8px 12px", borderRadius: 8, cursor: onNavigateLayer ? "pointer" : "default", background: "rgba(255,255,255,0.03)", border: `1px solid rgba(${rgb(target.color)},0.15)`, transition: "all 0.2s", display: "flex", alignItems: "center", gap: 8, maxWidth: 320 }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = `rgba(${rgb(target.color)},0.4)`; e.currentTarget.style.background = `rgba(${rgb(target.color)},0.06)`; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = `rgba(${rgb(target.color)},0.15)`; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
                >
                  <span style={{ fontSize: 14, flexShrink: 0 }}>{target.icon}</span>
                  <div style={{ textAlign: "left", minWidth: 0 }}>
                    <div style={{ fontFamily: "Syne,sans-serif", fontSize: 11, fontWeight: 700, color: target.color }}>{target.name}</div>
                    <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.3)", lineHeight: 1.4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{conn.reason}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Legacy Compatibility ─────────────────────────────────────────
// Convert old prompts[] + checklist[] format into buildSteps[]
function buildLegacySteps(data) {
  const steps = [];
  const checklist = data.checklist || [];
  const prompts = data.prompts || [];
  const redFlags = data.redFlags || [];

  for (let i = 0; i < checklist.length; i++) {
    const item = typeof checklist[i] === "object" ? checklist[i] : { text: String(checklist[i]), priority: "important", why: "" };
    // Match a prompt to this checklist item if available
    const prompt = prompts[i] || null;
    // Match a red flag if available
    const rf = redFlags[i] ? (typeof redFlags[i] === "object" ? redFlags[i] : { text: String(redFlags[i]), severity: "warning" }) : null;

    steps.push({
      task: item.text,
      prompt: prompt || "",
      why: item.why || "",
      difficulty: item.priority === "critical" ? "think-first" : item.priority === "nice-to-have" ? "copy-paste" : "follow-along",
      verifyQuestion: null,
      warning: rf && rf.severity === "critical" ? rf.text : null,
      seniorTip: null,
    });
  }

  // Add remaining red flags as warnings on the last step
  // Add remaining prompts as standalone steps
  for (let i = checklist.length; i < prompts.length; i++) {
    steps.push({
      task: `Use this prompt template in your AI tool`,
      prompt: prompts[i],
      why: "",
      difficulty: "copy-paste",
      verifyQuestion: null,
      warning: null,
      seniorTip: null,
    });
  }

  return steps;
}
