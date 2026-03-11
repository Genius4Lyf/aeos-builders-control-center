import { useState } from "react";
import { rgb } from "../utils";
import { LAYERS, LAYER_CONNECTIONS } from "../constants";
import { CopyButton, ProgressRing, WhyToggle, SeverityBadge, PriorityBadge, PromptBridgeButton, ChecklistBridgeButton } from "./ui";

const NOTE_TEMPLATES = {
  intent: [
    { label: "Problem Statement", icon: "◎", content: "## Problem Statement\n\nWho is this for:\nWhat problem they face:\nHow they solve it today:\nWhy that's not good enough:\n\n## Success Metrics\n\n- [ ] Metric 1:\n- [ ] Metric 2:\n\n## Non-Goals\n\n- " },
    { label: "User Stories", icon: "👤", content: "## User Stories\n\nAs a [type of user], I want [goal] so that [reason].\n\n1. \n2. \n3. \n\n## Acceptance Criteria\n\n- [ ] \n- [ ] " },
    { label: "Decisions Log", icon: "📋", content: "## Key Decisions\n\n| Decision | Reasoning | Date |\n|----------|-----------|------|\n| | | |\n\n## Open Questions\n\n1. \n2. " },
  ],
  architecture: [
    { label: "System Design", icon: "⬡", content: "## System Overview\n\nArchitecture style:\nKey components:\n\n## Component Map\n\n- Frontend:\n- Backend:\n- Database:\n- External services:\n\n## API Design\n\nEndpoints:\n- \n\n## Trade-offs\n\n| Choice | Pros | Cons |\n|--------|------|------|\n| | | |" },
    { label: "ADR", icon: "📄", content: "## Architecture Decision Record\n\n**Title:**\n**Status:** Proposed / Accepted / Deprecated\n**Date:**\n\n### Context\n\n\n### Decision\n\n\n### Consequences\n\nPositive:\n- \n\nNegative:\n- \n\n### Alternatives Considered\n\n1. " },
  ],
  data: [
    { label: "Data Model", icon: "⬭", content: "## Core Entities\n\n### Entity 1\n- Field:\n- Field:\n- Relationships:\n\n### Entity 2\n- Field:\n- Relationships:\n\n## Data Flow\n\nInput → Processing → Storage → Output\n\n## Sensitive Data\n\n- PII fields:\n- Encryption needs:\n- Retention policy:" },
    { label: "Schema Notes", icon: "📋", content: "## Schema Decisions\n\n| Table/Collection | Key Fields | Notes |\n|-----------------|------------|-------|\n| | | |\n\n## Migrations Plan\n\n1. \n\n## Data Validation Rules\n\n- " },
  ],
  documentation: [
    { label: "Doc Plan", icon: "▤", content: "## Documentation Plan\n\n### Must Have\n- [ ] README with setup instructions\n- [ ] API documentation\n- [ ] Environment variables guide\n\n### Should Have\n- [ ] Architecture diagram\n- [ ] Contributing guide\n- [ ] Changelog\n\n### Nice to Have\n- [ ] Video walkthrough\n- [ ] FAQ\n\n## Doc Tooling\n\nGenerator:\nHosting:" },
  ],
  tooling: [
    { label: "Dev Setup", icon: "⚙", content: "## Development Environment\n\nNode version:\nPackage manager:\nEditor:\n\n## Linting & Formatting\n\n- ESLint config:\n- Prettier config:\n- Pre-commit hooks:\n\n## Dev Scripts\n\n| Command | Purpose |\n|---------|--------|\n| npm run dev | |\n| npm run build | |\n| npm run test | |\n| npm run lint | |" },
  ],
  ai_workflow: [
    { label: "AI Workflow", icon: "✦", content: "## AI Tool Setup\n\nPrimary tool:\nConfig file location:\n\n## Prompt Patterns That Work\n\n1. \n2. \n\n## Things AI Gets Wrong\n\n- \n\n## Review Checklist for AI Code\n\n- [ ] Logic is correct\n- [ ] No hardcoded secrets\n- [ ] Error handling exists\n- [ ] Types are accurate\n- [ ] Tests cover the change" },
  ],
  build: [
    { label: "Sprint Plan", icon: "◈", content: "## Current Sprint\n\n**Goal:**\n**Duration:**\n\n### Tasks\n- [ ] P0:\n- [ ] P0:\n- [ ] P1:\n- [ ] P2:\n\n### Definition of Done\n- [ ] Code reviewed\n- [ ] Tests passing\n- [ ] Docs updated\n- [ ] No lint errors\n\n## Blockers\n\n- " },
  ],
  testing: [
    { label: "Test Strategy", icon: "⬔", content: "## Test Strategy\n\n### Unit Tests\n- Coverage target: %\n- Key modules to test:\n\n### Integration Tests\n- API endpoints:\n- Database queries:\n\n### E2E Tests\n- Critical user flows:\n  1. \n  2. \n\n## Test Data\n\nFixtures location:\nSeeding strategy:\n\n## Known Gaps\n\n- " },
  ],
  security: [
    { label: "Security Audit", icon: "⛨", content: "## Security Checklist\n\n### Authentication\n- [ ] Auth method:\n- [ ] Token storage:\n- [ ] Session management:\n\n### Data Protection\n- [ ] Encryption at rest:\n- [ ] Encryption in transit:\n- [ ] PII handling:\n\n### OWASP Top 10\n- [ ] Injection prevention\n- [ ] Broken auth\n- [ ] XSS protection\n- [ ] CSRF tokens\n\n## Secrets Management\n\nWhere stored:\nRotation policy:" },
  ],
  deployment: [
    { label: "Deploy Checklist", icon: "▲", content: "## Deployment Setup\n\nPlatform:\nCI/CD tool:\nDeploy trigger:\n\n## Environments\n\n| Env | URL | Branch | Purpose |\n|-----|-----|--------|---------|\n| Dev | | | |\n| Staging | | | |\n| Production | | | |\n\n## Pre-Deploy Checklist\n\n- [ ] Tests pass\n- [ ] Env vars set\n- [ ] Migrations run\n- [ ] Rollback plan ready\n\n## Rollback Plan\n\n1. " },
  ],
  scale: [
    { label: "Scale Plan", icon: "◬", content: "## Current Bottlenecks\n\n1. \n2. \n\n## Monitoring\n\n- APM tool:\n- Alerts set for:\n- Dashboard URL:\n\n## Scaling Strategy\n\n### Short-term (now)\n- \n\n### Medium-term (3 months)\n- \n\n### Long-term (1 year)\n- \n\n## Performance Targets\n\n| Metric | Current | Target |\n|--------|---------|--------|\n| Response time | | |\n| Throughput | | |\n| Error rate | | |" },
  ],
  _default: [
    { label: "Decisions Log", icon: "📋", content: "## Key Decisions\n\n| Decision | Reasoning | Date |\n|----------|-----------|------|\n| | | |\n\n## Open Questions\n\n1. \n2. \n\n## Blockers\n\n- \n\n## Action Items\n\n- [ ] \n- [ ] " },
    { label: "Free Notes", icon: "✎", content: "## Notes\n\n\n\n## Questions to Research\n\n1. \n\n## Links & References\n\n- " },
  ],
};

export default function LayerPanel({ layer, data, checked, onToggle, notes, onNote, answers, onAnswer, onDeepenLayer, projectName, aiToolName, onNavigateLayer }) {
  const [tab, setTab] = useState("questions");
  const [deepening, setDeepening] = useState(false);
  const [deepenError, setDeepenError] = useState(null);
  const [viewMode, setViewMode] = useState("current"); // "current" | "original"

  const hasOriginal = !!data._original;
  // When viewing original, swap in the original data for display-only tabs (questions, prompts, redFlags, checklist, insight, toolConfig, starterConfigs, blindspots)
  // Notes, answers, and checked state always use current
  const viewData = (viewMode === "original" && hasOriginal) ? { ...data, ...data._original } : data;

  const baseTabs = [
    { id: "questions", label: "Questions", icon: "?" },
    { id: "prompts", label: "AI Prompts", icon: "✦" },
    { id: "redFlags", label: "Red Flags", icon: "⚠" },
    { id: "checklist", label: "Checklist", icon: "✓" },
  ];

  // Add extra tabs based on layer data (check both current and original)
  const extraTabs = [];
  if (data.toolConfig || data._original?.toolConfig) extraTabs.push({ id: "toolConfig", label: "AI Setup", icon: "⚙" });
  if (data.starterConfigs?.length || data._original?.starterConfigs?.length) extraTabs.push({ id: "starterConfigs", label: "Starter Files", icon: "📄" });
  if (data.blindspots?.length || data._original?.blindspots?.length) extraTabs.push({ id: "blindspots", label: "Blindspots", icon: "◎" });
  extraTabs.push({ id: "notes", label: "My Notes", icon: "✎" });

  const tabs = [...baseTabs, ...extraTabs];

  const total = data.checklist?.length || 0;
  const done = data.checklist?.filter((_, i) => checked[`${layer.id}-${i}`]).length || 0;
  const pct = total ? Math.round((done / total) * 100) : 0;

  // Normalize checklist items (support both string and object format)
  function getChecklistItem(item) {
    if (typeof item === "object" && item.text) return item;
    return { text: String(item), priority: "important", why: "" };
  }

  // Normalize red flags
  function getRedFlag(rf) {
    if (typeof rf === "object" && rf.text) return rf;
    return { text: String(rf), severity: "warning" };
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
                <button onClick={() => setViewMode("current")} style={{
                  padding: "3px 8px", borderRadius: 4, cursor: "pointer", border: "none",
                  background: viewMode === "current" ? `rgba(${rgb(layer.color)},0.2)` : "rgba(255,255,255,0.04)",
                  fontFamily: "JetBrains Mono,monospace", fontSize: 8, letterSpacing: 1,
                  color: viewMode === "current" ? layer.color : "rgba(255,255,255,0.25)",
                  transition: "all 0.2s",
                }}>CURRENT</button>
                <button onClick={() => setViewMode("original")} style={{
                  padding: "3px 8px", borderRadius: 4, cursor: "pointer", border: "none",
                  background: viewMode === "original" ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.04)",
                  fontFamily: "JetBrains Mono,monospace", fontSize: 8, letterSpacing: 1,
                  color: viewMode === "original" ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.25)",
                  transition: "all 0.2s",
                }}>ORIGINAL</button>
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
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: "0 0 auto", padding: "11px 16px", background: "transparent", border: "none", borderBottom: `2px solid ${tab === t.id ? layer.color : "transparent"}`, color: tab === t.id ? layer.color : "rgba(255,255,255,0.3)", fontFamily: "JetBrains Mono,monospace", fontSize: 11, letterSpacing: 1, cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap" }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ padding: "20px 24px", maxHeight: 520, overflowY: "auto" }}>

        {/* Original mode banner */}
        {viewMode === "original" && hasOriginal && (
          <div style={{ marginBottom: 14, padding: "8px 14px", background: "rgba(255,255,255,0.04)", border: "1px dashed rgba(255,255,255,0.12)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.35)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>Viewing original blueprint before deepening</span>
            <button onClick={() => setViewMode("current")} style={{ padding: "2px 8px", background: `rgba(${rgb(layer.color)},0.15)`, border: `1px solid rgba(${rgb(layer.color)},0.3)`, borderRadius: 4, fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: layer.color, cursor: "pointer", letterSpacing: 1 }}>
              VIEW CURRENT →
            </button>
          </div>
        )}

        {/* Questions */}
        {tab === "questions" && (
          <>
            <div style={{ marginBottom: 14, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", lineHeight: 1.6 }}>
              {viewMode === "original" ? "These were the original questions before deepening." : "Answer these questions to deepen your thinking. Your answers are saved automatically."}
            </div>
            {(viewData.questions || []).map((q, i) => {
              const aKey = `${layer.id}-q${i}`;
              const hasAnswer = !!answers[aKey]?.trim();
              return (
                <div key={i} style={{ marginBottom: 12 }}>
                  <div style={{ padding: "13px 16px", background: hasAnswer ? `rgba(${rgb(layer.color)},0.06)` : "rgba(255,255,255,0.03)", border: `1px solid ${hasAnswer ? `rgba(${rgb(layer.color)},0.2)` : "rgba(255,255,255,0.06)"}`, borderRadius: "10px 10px 4px 4px", fontFamily: "JetBrains Mono,monospace", fontSize: 13, lineHeight: 1.6, color: "rgba(255,255,255,0.82)", display: "flex", alignItems: "flex-start", gap: 10 }}>
                    <span style={{ color: hasAnswer ? layer.color : "rgba(255,255,255,0.3)", fontSize: 10, fontWeight: "bold", marginTop: 2, flexShrink: 0 }}>{hasAnswer ? "✓" : "Q" + (i + 1)}</span>
                    <span style={{ flex: 1 }}>{q}</span>
                    {hasAnswer && <PromptBridgeButton question={q} answer={answers[aKey]} layerName={layer.full} projectName={projectName} aiToolName={aiToolName} color={layer.color} />}
                  </div>
                  {viewMode === "current" && (
                    <textarea
                      value={answers[aKey] || ""}
                      onChange={e => onAnswer(aKey, e.target.value)}
                      placeholder="Type your answer here..."
                      rows={2}
                      style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.02)", border: `1px solid ${hasAnswer ? `rgba(${rgb(layer.color)},0.15)` : "rgba(255,255,255,0.04)"}`, borderTop: "none", borderRadius: "0 0 10px 10px", padding: "10px 16px 10px 38px", fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.7)", lineHeight: 1.6, resize: "vertical", outline: "none", caretColor: layer.color, transition: "border-color 0.2s" }}
                    />
                  )}
                </div>
              );
            })}
            {viewMode === "current" && data.questions?.length > 0 && (() => {
              const answered = data.questions.filter((_, i) => answers[`${layer.id}-q${i}`]?.trim()).length;
              const canDeepen = answered > 0;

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
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: answered === data.questions.length ? layer.color : "rgba(255,255,255,0.2)", letterSpacing: 1 }}>
                    {answered}/{data.questions.length} ANSWERED
                    {data._deepened && <span style={{ marginLeft: 10, color: layer.color }}>· DEEPENED</span>}
                  </div>
                  <button
                    onClick={handleDeepen}
                    disabled={!canDeepen || deepening}
                    style={{
                      padding: "9px 18px",
                      background: canDeepen && !deepening ? `linear-gradient(135deg,${layer.color},rgba(${rgb(layer.color)},0.7))` : "rgba(255,255,255,0.04)",
                      border: canDeepen && !deepening ? "none" : "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 8,
                      fontFamily: "JetBrains Mono,monospace",
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: 2,
                      color: canDeepen && !deepening ? "#0A0A0F" : "rgba(255,255,255,0.2)",
                      cursor: canDeepen && !deepening ? "pointer" : "not-allowed",
                      transition: "all 0.3s",
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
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

        {/* AI Prompts */}
        {tab === "prompts" && (viewData.prompts || []).map((p, i) => (
          <div key={i} style={{ padding: "16px", marginBottom: 12, background: `rgba(${rgb(layer.color)},0.07)`, border: `1px solid rgba(${rgb(layer.color)},0.2)`, borderRadius: 12, fontFamily: "JetBrains Mono,monospace", fontSize: 12, lineHeight: 1.7, color: "rgba(255,255,255,0.75)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <span style={{ fontSize: 9, color: layer.color, letterSpacing: 3 }}>✦ PROMPT TEMPLATE {i + 1}</span>
              <CopyButton text={p} color={layer.color} />
            </div>
            {p}
          </div>
        ))}

        {/* Red Flags */}
        {tab === "redFlags" && (viewData.redFlags || []).map((rfRaw, i) => {
          const rf = getRedFlag(rfRaw);
          return (
            <div key={i} style={{ padding: "12px 16px", marginBottom: 8, background: "rgba(255,50,50,0.06)", border: "1px solid rgba(255,80,80,0.15)", borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 13, lineHeight: 1.5, color: "rgba(255,200,200,0.85)" }}>
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <span style={{ color: "#FF5A5A", flexShrink: 0, marginTop: 1 }}>⚠</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <span>{rf.text}</span>
                    {rf.severity && <SeverityBadge severity={rf.severity} />}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Checklist */}
        {tab === "checklist" && (viewData.checklist || []).map((itemRaw, i) => {
          const item = getChecklistItem(itemRaw);
          const key = `${layer.id}-${i}`, isDone = checked[key];
          return (
            <div key={i} style={{ marginBottom: 8 }}>
              <div onClick={() => viewMode === "current" && onToggle(key)} style={{ padding: "12px 16px", background: isDone ? `rgba(${rgb(layer.color)},0.1)` : "rgba(255,255,255,0.03)", border: `1px solid ${isDone ? `rgba(${rgb(layer.color)},0.3)` : "rgba(255,255,255,0.06)"}`, borderRadius: item.why ? "10px 10px 4px 4px" : 10, cursor: viewMode === "current" ? "pointer" : "default", display: "flex", gap: 12, alignItems: "center", fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: isDone ? layer.color : "rgba(255,255,255,0.72)", textDecoration: isDone ? "line-through" : "none", transition: "all 0.2s", opacity: viewMode === "original" ? 0.7 : 1 }}>
                <div style={{ width: 20, height: 20, borderRadius: 6, flexShrink: 0, border: `2px solid ${isDone ? layer.color : "rgba(255,255,255,0.2)"}`, background: isDone ? layer.color : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#0A0A0F", fontWeight: "bold", transition: "all 0.2s" }}>{isDone ? "✓" : ""}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {item.priority && <PriorityBadge priority={item.priority} />}
                    <span style={{ flex: 1 }}>{item.text}</span>
                    {viewMode === "current" && !isDone && <ChecklistBridgeButton task={item.text} why={item.why} layerName={layer.full} projectName={projectName} aiToolName={aiToolName} color={layer.color} />}
                  </div>
                </div>
              </div>
              {item.why && <WhyToggle text={item.why} color={layer.color} />}
            </div>
          );
        })}

        {/* AI Tool Configuration (ai_workflow layer) */}
        {tab === "toolConfig" && viewData.toolConfig && (
          <div>
            {/* Setup Steps */}
            {viewData.toolConfig.setupSteps?.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: layer.color, letterSpacing: 2, marginBottom: 12 }}>SETUP STEPS</div>
                {viewData.toolConfig.setupSteps.map((step, i) => (
                  <div key={i} style={{ padding: "12px 16px", marginBottom: 6, background: `rgba(${rgb(layer.color)},0.05)`, border: `1px solid rgba(${rgb(layer.color)},0.12)`, borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 12, lineHeight: 1.6, color: "rgba(255,255,255,0.75)", display: "flex", gap: 12 }}>
                    <span style={{ color: layer.color, fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Features You Should Use */}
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

            {/* Prompt Patterns */}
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

            {/* Don't Delegate */}
            {viewData.toolConfig.dontDelegate?.length > 0 && (
              <div>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#FF5A5A", letterSpacing: 2, marginBottom: 12 }}>WRITE THESE YOURSELF — DON'T DELEGATE TO AI</div>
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

        {/* Blindspots (testing layer) */}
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
                    <button
                      key={i}
                      onClick={() => onNote(layer.id, tpl.content)}
                      style={{
                        padding: "6px 12px", borderRadius: 7, cursor: "pointer",
                        background: `rgba(${rgb(layer.color)},0.06)`, border: `1px solid rgba(${rgb(layer.color)},0.15)`,
                        fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: layer.color,
                        transition: "all 0.2s", display: "flex", alignItems: "center", gap: 6,
                      }}
                    >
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
                <button
                  key={conn.target}
                  onClick={() => onNavigateLayer && onNavigateLayer(conn.target)}
                  title={conn.reason}
                  style={{
                    padding: "8px 12px", borderRadius: 8, cursor: onNavigateLayer ? "pointer" : "default",
                    background: "rgba(255,255,255,0.03)", border: `1px solid rgba(${rgb(target.color)},0.15)`,
                    transition: "all 0.2s", display: "flex", alignItems: "center", gap: 8, maxWidth: 320,
                  }}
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
