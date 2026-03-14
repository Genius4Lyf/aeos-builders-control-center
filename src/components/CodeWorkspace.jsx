import { useState, useMemo } from "react";
import { LAYERS, PHASES } from "../constants";
import { rgb } from "../utils";
import { CopyButton } from "./ui";
import ErrorLab from "./ErrorLab";
import PromptBuilder from "./PromptBuilder";

// Sprint grouping: map layer phases to sprint labels
const SPRINT_MAP = {
  plan: { num: 1, label: "Sprint 1 — Plan & Design", desc: "Define data models, API contracts, and project structure before writing code", color: "#E8C547" },
  build: { num: 2, label: "Sprint 2 — Core Development", desc: "Build the frontend, backend, and integrate your core features", color: "#7EE8A2" },
  ship: { num: 3, label: "Sprint 3 — Harden & Ship", desc: "Add security, tests, CI/CD, and deploy to production", color: "#FF8A65" },
};

// Difficulty badge colors
const DIFF_COLORS = {
  "copy-paste": { bg: "rgba(126,232,162,0.1)", border: "rgba(126,232,162,0.25)", text: "#7EE8A2", label: "COPY-PASTE" },
  "follow-along": { bg: "rgba(232,197,71,0.1)", border: "rgba(232,197,71,0.25)", text: "#E8C547", label: "FOLLOW ALONG" },
  "think-first": { bg: "rgba(206,147,216,0.1)", border: "rgba(206,147,216,0.25)", text: "#CE93D8", label: "THINK FIRST" },
};

export default function CodeWorkspace({
  blueprint, config, name, checked, onToggle,
  modelId, apiKey, answers,
  onNavigateLayer, onAddFeature, addingFeature,
  onRefreshSteps, refreshingSteps,
}) {
  const [activeSprint, setActiveSprint] = useState("all");
  const [expandedStep, setExpandedStep] = useState(null);
  const [activeToolTab, setActiveToolTab] = useState(null); // "prompt" | "error" | null
  const [showAddFeature, setShowAddFeature] = useState(false);
  const [newFeatureDesc, setNewFeatureDesc] = useState("");
  const [featureCodeContext, setFeatureCodeContext] = useState("");
  const [verifyAnswers, setVerifyAnswers] = useState({});
  const [skippedSteps, setSkippedSteps] = useState({});
  const [editingPrompt, setEditingPrompt] = useState(null); // globalIdx being edited
  const [editedPrompts, setEditedPrompts] = useState({}); // globalIdx → edited prompt text
  const [setupChecks, setSetupChecks] = useState({ init: false, config: false, aiTool: false });
  const [expandedSetup, setExpandedSetup] = useState("init"); // "init" | "config" | "aiTool" | null

  // ─── Project Init Prompt ────────────────────────────────────────────
  const initPrompt = useMemo(() => {
    const stack = config?.techStack || {};
    const desc = blueprint?.projectSummary || "";
    const configs = blueprint?.layers?.tooling?.starterConfigs || [];

    let p = `I'm starting a new project called "${name}"`;
    if (desc) p += ` — ${desc}`;
    p += `\n\nTech Stack:`;
    if (stack.frontend) p += `\n- Frontend: ${stack.frontend}`;
    if (stack.backend) p += `\n- Backend: ${stack.backend}`;
    if (stack.database) p += `\n- Database: ${stack.database}`;
    if (stack.hosting) p += `\n- Hosting/Deploy: ${stack.hosting}`;

    p += `\n\nPlease initialize this project from scratch:`;
    p += `\n1. Create the project using the appropriate scaffolding tool for the stack above`;
    p += `\n2. Install all necessary dependencies (including dev dependencies for linting, formatting, testing)`;
    if (stack.backend) p += `\n3. Set up the backend server with ${stack.backend} and basic routing`;
    if (stack.database) p += `\n${stack.backend ? "4" : "3"}. Install and configure the ${stack.database} ORM/driver with a connection setup`;
    p += `\n${stack.backend && stack.database ? "5" : stack.backend || stack.database ? "4" : "3"}. Create a professional folder structure:`;
    p += `\n   - Separate concerns (components, pages/routes, utils, services, config)`;
    if (stack.backend) p += `\n   - Backend: routes, controllers/handlers, models, middleware, config`;
    p += `\n   - Shared: types, constants, validation schemas`;

    if (configs.length) {
      p += `\n\nCreate these configuration files:`;
      configs.forEach(c => {
        p += `\n- ${c.filename} — ${c.description}`;
      });
    }

    // AI tool context files
    const contextFiles = blueprint?.layers?.ai_workflow?.toolConfig?.contextFiles || [];
    if (contextFiles.length) {
      p += `\n\nCreate these AI tool context files:`;
      contextFiles.forEach(c => {
        p += `\n- ${c.filename}`;
      });
    }

    p += `\n\nAlso:`;
    p += `\n- Initialize git with a proper .gitignore`;
    p += `\n- Add useful npm scripts (dev, build, lint, format${stack.backend ? ", start" : ""})`;
    p += `\n- Set up environment variables (.env.example with all needed vars)`;
    p += `\n\nAfter setup, verify the dev server starts successfully. I should see a working blank app.`;

    return p;
  }, [config, blueprint, name]);

  // ─── Workspace Configs (tooling + deployment merged) ─────────────
  const starterConfigs = useMemo(() => {
    const toolingConfigs = (blueprint?.layers?.tooling?.starterConfigs || []).map(c => ({ ...c, source: "tooling" }));
    const deployConfigs = (blueprint?.layers?.deployment?.starterConfigs || []).map(c => ({ ...c, source: "deployment" }));
    return [...toolingConfigs, ...deployConfigs];
  }, [blueprint]);
  const toolConfig = useMemo(() => blueprint?.layers?.ai_workflow?.toolConfig || null, [blueprint]);
  const setupSteps = toolConfig?.setupSteps || [];
  const allSetupDone = setupChecks.init && setupChecks.config && setupChecks.aiTool;

  // Aggregate all buildSteps from all layers into a flat, ordered sequence
  const allSteps = useMemo(() => {
    if (!blueprint?.layers) return [];
    const steps = [];
    // Use recommendedPath for ordering if available, else default layer order
    const order = blueprint.recommendedPath?.length === 11
      ? blueprint.recommendedPath
      : LAYERS.map(l => l.id);

    for (const lid of order) {
      const layerData = blueprint.layers[lid];
      const layerDef = LAYERS.find(l => l.id === lid);
      if (!layerData?.buildSteps?.length || !layerDef) continue;

      layerData.buildSteps.forEach((step, idx) => {
        steps.push({
          ...step,
          layerId: lid,
          layerName: layerDef.name,
          layerFull: layerDef.full,
          layerColor: layerDef.color,
          layerIcon: layerDef.icon,
          phase: layerDef.phase,
          globalIdx: steps.length,
          localIdx: idx,
          checkKey: `${lid}-${idx}`,
        });
      });
    }
    return steps;
  }, [blueprint]);

  // Added features (stored in blueprint.features)
  const features = useMemo(() => blueprint?.features || [], [blueprint?.features]);

  // Feature steps come after the main steps
  const featureSteps = useMemo(() => {
    if (!features.length) return [];
    const steps = [];
    features.forEach((feat, fi) => {
      (feat.steps || []).forEach((step, si) => {
        steps.push({
          ...step,
          layerId: "feature",
          layerName: `Feature ${fi + 1}`,
          layerFull: feat.name,
          layerColor: "#14B8A6",
          layerIcon: "✦",
          phase: "feature",
          globalIdx: allSteps.length + steps.length,
          localIdx: si,
          checkKey: `feature-${fi}-${si}`,
          featureIdx: fi,
        });
      });
    });
    return steps;
  }, [features, allSteps.length]);

  const combinedSteps = [...allSteps, ...featureSteps];

  // Group steps by sprint
  const sprints = useMemo(() => {
    const groups = {};
    for (const step of allSteps) {
      const sprint = SPRINT_MAP[step.phase];
      if (!sprint) continue;
      if (!groups[step.phase]) groups[step.phase] = { ...sprint, steps: [] };
      groups[step.phase].steps.push(step);
    }
    // Add feature sprint if features exist
    if (featureSteps.length) {
      groups.feature = {
        num: Object.keys(groups).length + 1,
        label: `Sprint ${Object.keys(groups).length + 1} — New Features`,
        desc: "Features added after the initial build",
        color: "#14B8A6",
        steps: featureSteps,
      };
    }
    return groups;
  }, [allSteps, featureSteps]);

  // Progress stats (skipped steps count as handled)
  const totalSteps = combinedSteps.length;
  const doneSteps = combinedSteps.filter(s => checked[s.checkKey]).length;
  const skippedCount = combinedSteps.filter(s => skippedSteps[s.checkKey]).length;
  const handledSteps = doneSteps + skippedCount;
  const progressPct = totalSteps ? Math.round((handledSteps / totalSteps) * 100) : 0;

  // Filter steps by active sprint
  const visibleSteps = activeSprint === "all"
    ? combinedSteps
    : sprints[activeSprint]?.steps || [];

  if (!blueprint?.layers || totalSteps === 0) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 400, gap: 16, opacity: 0.5 }}>
        <div style={{ fontSize: 40 }}>◈</div>
        <div style={{ fontFamily: "Syne,sans-serif", fontSize: 18, fontWeight: 700, color: "#fff" }}>No Build Steps Yet</div>
        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.3)", textAlign: "center", maxWidth: 360, lineHeight: 1.7 }}>
          Build steps are generated automatically with your blueprint. They'll appear here as an ordered coding sequence.
        </div>
      </div>
    );
  }

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: "linear-gradient(135deg, rgba(126,232,162,0.15), rgba(79,196,207,0.15))",
              border: "1px solid rgba(126,232,162,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 20, fontFamily: "Syne,sans-serif", fontWeight: 900, color: "#7EE8A2",
            }}>◈</div>
            <div>
              <div style={{ fontFamily: "Syne,sans-serif", fontSize: 22, fontWeight: 800, color: "#fff" }}>CODE</div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", letterSpacing: 2, marginTop: 2 }}>
                {totalSteps} STEPS · {Object.keys(sprints).length} SPRINTS · {doneSteps} DONE{skippedCount > 0 ? ` · ${skippedCount} SKIPPED` : ""}
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowAddFeature(!showAddFeature)}
            style={{
              padding: "8px 16px", borderRadius: 8, cursor: "pointer",
              background: showAddFeature ? "rgba(20,184,166,0.15)" : "rgba(20,184,166,0.08)",
              border: "1px solid rgba(20,184,166,0.3)",
              fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#14B8A6",
              display: "flex", alignItems: "center", gap: 6,
            }}>
            <span style={{ fontSize: 14 }}>+</span> ADD FEATURE
          </button>
        </div>
        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.35)", lineHeight: 1.7 }}>
          {config?.skillLevel === "guided"
            ? "Follow this from top to bottom — initialize your project, configure your workspace, then work through each coding step. Every prompt is ready to paste into your AI tool."
            : "Full development sequence: project init → workspace setup → coding steps. Each prompt is ready to paste into your AI tool."
          }
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          GETTING STARTED — Phase 0: Init + Configure + AI Tool Setup
          ═══════════════════════════════════════════════════════════════ */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.15)", letterSpacing: 3, marginBottom: 10 }}>
          GETTING STARTED {allSetupDone ? <span style={{ color: "#7EE8A2", letterSpacing: 1 }}>✓ COMPLETE</span> : ""}
        </div>

        {/* ── Step 0: Initialize Project ── */}
        <div style={{
          marginBottom: 8, borderRadius: 12, overflow: "hidden",
          background: setupChecks.init ? "rgba(126,232,162,0.03)" : "rgba(79,196,207,0.03)",
          border: `1px solid ${setupChecks.init ? "rgba(126,232,162,0.12)" : expandedSetup === "init" ? "rgba(79,196,207,0.2)" : "rgba(255,255,255,0.06)"}`,
          transition: "all 0.2s",
        }}>
          <div
            onClick={() => setExpandedSetup(expandedSetup === "init" ? null : "init")}
            style={{ padding: "14px 16px", cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}
          >
            <button
              onClick={e => { e.stopPropagation(); setSetupChecks(p => ({ ...p, init: !p.init })); }}
              style={{
                width: 22, height: 22, borderRadius: 6, cursor: "pointer", flexShrink: 0,
                background: setupChecks.init ? "#4FC4CF" : "rgba(255,255,255,0.04)",
                border: `1.5px solid ${setupChecks.init ? "#4FC4CF" : "rgba(255,255,255,0.15)"}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: setupChecks.init ? "#0A0A0F" : "transparent", fontSize: 12, fontWeight: 700,
              }}>
              {setupChecks.init ? "✓" : ""}
            </button>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)" }}>STEP 0</span>
                <span style={{ fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: setupChecks.init ? "rgba(255,255,255,0.4)" : "#4FC4CF" }}>
                  Initialize Project
                </span>
              </div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>
                Paste this prompt into {config?.aiToolName || "your AI tool"} to scaffold the entire project
              </div>
            </div>
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.2)", transform: expandedSetup === "init" ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>▾</span>
          </div>
          {expandedSetup === "init" && (
            <div style={{ padding: "0 16px 16px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#4FC4CF", letterSpacing: 2 }}>
                  INITIALIZATION PROMPT FOR {(config?.aiToolName || "AI TOOL").toUpperCase()}
                </span>
                <CopyButton text={initPrompt} color="#4FC4CF" />
              </div>
              <pre style={{
                padding: 14, borderRadius: 10,
                background: "rgba(0,0,0,0.35)", border: "1px solid rgba(79,196,207,0.12)",
                fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.65)",
                whiteSpace: "pre-wrap", wordBreak: "break-word", lineHeight: 1.7,
                maxHeight: 350, overflow: "auto",
              }}>{initPrompt}</pre>
              {config?.skillLevel === "guided" && (
                <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 8, background: "rgba(232,197,71,0.04)", border: "1px solid rgba(232,197,71,0.1)" }}>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#E8C547", letterSpacing: 2, marginBottom: 4 }}>HOW TO USE THIS</div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)", lineHeight: 1.7 }}>
                    1. Open {config?.aiToolName || "your AI tool"} in your terminal or IDE{"\n"}
                    2. Copy the prompt above and paste it{"\n"}
                    3. Let the AI create everything — it will set up folders, install packages, and create config files{"\n"}
                    4. When it's done, check the checkbox above and move to workspace configuration
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Step 1: Configure Workspace ── */}
        <div style={{
          marginBottom: 8, borderRadius: 12, overflow: "hidden",
          background: setupChecks.config ? "rgba(126,232,162,0.03)" : "rgba(255,213,79,0.03)",
          border: `1px solid ${setupChecks.config ? "rgba(126,232,162,0.12)" : expandedSetup === "config" ? "rgba(255,213,79,0.2)" : "rgba(255,255,255,0.06)"}`,
          transition: "all 0.2s",
        }}>
          <div
            onClick={() => setExpandedSetup(expandedSetup === "config" ? null : "config")}
            style={{ padding: "14px 16px", cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}
          >
            <button
              onClick={e => { e.stopPropagation(); setSetupChecks(p => ({ ...p, config: !p.config })); }}
              style={{
                width: 22, height: 22, borderRadius: 6, cursor: "pointer", flexShrink: 0,
                background: setupChecks.config ? "#FFD54F" : "rgba(255,255,255,0.04)",
                border: `1.5px solid ${setupChecks.config ? "#FFD54F" : "rgba(255,255,255,0.15)"}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: setupChecks.config ? "#0A0A0F" : "transparent", fontSize: 12, fontWeight: 700,
              }}>
              {setupChecks.config ? "✓" : ""}
            </button>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)" }}>STEP 1</span>
                <span style={{ fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: setupChecks.config ? "rgba(255,255,255,0.4)" : "#FFD54F" }}>
                  Configure Workspace
                </span>
              </div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>
                {starterConfigs.length} config files — dev tools + deployment
              </div>
            </div>
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.2)", transform: expandedSetup === "config" ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>▾</span>
          </div>
          {expandedSetup === "config" && (
            <div style={{ padding: "0 16px 16px" }}>
              {starterConfigs.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {starterConfigs.map((cfg, i) => {
                    const isDeploy = cfg.source === "deployment";
                    const cfgColor = isDeploy ? "#A5D6A7" : "#FFD54F";
                    return (
                    <div key={i} style={{ borderRadius: 10, background: "rgba(0,0,0,0.2)", border: `1px solid rgba(${isDeploy ? "165,214,167" : "255,213,79"},0.08)`, overflow: "hidden" }}>
                      <div style={{ padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, fontWeight: 600, color: cfgColor }}>{cfg.filename}</span>
                            <span style={{ padding: "1px 6px", borderRadius: 4, fontFamily: "JetBrains Mono,monospace", fontSize: 7, letterSpacing: 1, background: isDeploy ? "rgba(165,214,167,0.1)" : "rgba(255,213,79,0.1)", border: `1px solid rgba(${isDeploy ? "165,214,167" : "255,213,79"},0.2)`, color: cfgColor }}>
                              {isDeploy ? "DEPLOY" : "DEV"}
                            </span>
                          </div>
                          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>{cfg.description}</div>
                        </div>
                        <CopyButton text={cfg.content} color={cfgColor} />
                      </div>
                      <pre style={{
                        padding: 12, margin: 0,
                        fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)",
                        whiteSpace: "pre-wrap", wordBreak: "break-word", lineHeight: 1.6,
                        maxHeight: 200, overflow: "auto",
                      }}>{cfg.content}</pre>
                    </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.2)", padding: 12 }}>
                  No starter configs generated yet. Deepen the Workspace layer in your blueprint to generate config files.
                </div>
              )}
              {config?.skillLevel === "guided" && (
                <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 8, background: "rgba(232,197,71,0.04)", border: "1px solid rgba(232,197,71,0.1)" }}>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#E8C547", letterSpacing: 2, marginBottom: 4 }}>HOW TO USE THESE</div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)", lineHeight: 1.7 }}>
                    These are professional configuration files for your project. If the init prompt already created them, review and adjust. If not, create each file in your project root and paste the content.
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Step 2: Set Up AI Tool ── */}
        <div style={{
          marginBottom: 0, borderRadius: 12, overflow: "hidden",
          background: setupChecks.aiTool ? "rgba(126,232,162,0.03)" : "rgba(206,147,216,0.03)",
          border: `1px solid ${setupChecks.aiTool ? "rgba(126,232,162,0.12)" : expandedSetup === "aiTool" ? "rgba(206,147,216,0.2)" : "rgba(255,255,255,0.06)"}`,
          transition: "all 0.2s",
        }}>
          <div
            onClick={() => setExpandedSetup(expandedSetup === "aiTool" ? null : "aiTool")}
            style={{ padding: "14px 16px", cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}
          >
            <button
              onClick={e => { e.stopPropagation(); setSetupChecks(p => ({ ...p, aiTool: !p.aiTool })); }}
              style={{
                width: 22, height: 22, borderRadius: 6, cursor: "pointer", flexShrink: 0,
                background: setupChecks.aiTool ? "#CE93D8" : "rgba(255,255,255,0.04)",
                border: `1.5px solid ${setupChecks.aiTool ? "#CE93D8" : "rgba(255,255,255,0.15)"}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                color: setupChecks.aiTool ? "#0A0A0F" : "transparent", fontSize: 12, fontWeight: 700,
              }}>
              {setupChecks.aiTool ? "✓" : ""}
            </button>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)" }}>STEP 2</span>
                <span style={{ fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: setupChecks.aiTool ? "rgba(255,255,255,0.4)" : "#CE93D8" }}>
                  Set Up {config?.aiToolName || "AI Tool"}
                </span>
              </div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>
                Configure {config?.aiToolName || "your AI tool"} for optimal results on this project
              </div>
            </div>
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.2)", transform: expandedSetup === "aiTool" ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>▾</span>
          </div>
          {expandedSetup === "aiTool" && (
            <div style={{ padding: "0 16px 16px" }}>
              {setupSteps.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#CE93D8", letterSpacing: 2, marginBottom: 8 }}>SETUP STEPS</div>
                  {setupSteps.map((step, i) => (
                    <div key={i} style={{ display: "flex", gap: 10, marginBottom: 6, alignItems: "flex-start" }}>
                      <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "#CE93D8", flexShrink: 0, marginTop: 1 }}>{i + 1}.</span>
                      <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.5)", lineHeight: 1.6 }}>{step}</span>
                    </div>
                  ))}
                </div>
              )}
              {toolConfig?.featuresYouShouldUse?.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#CE93D8", letterSpacing: 2, marginBottom: 8 }}>KEY FEATURES TO ENABLE</div>
                  {toolConfig.featuresYouShouldUse.map((feat, i) => (
                    <div key={i} style={{ padding: "8px 12px", marginBottom: 4, borderRadius: 8, background: "rgba(0,0,0,0.2)", border: "1px solid rgba(206,147,216,0.08)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                        <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,0.6)" }}>{feat.feature}</span>
                        <span style={{ padding: "1px 6px", borderRadius: 4, fontFamily: "JetBrains Mono,monospace", fontSize: 7, letterSpacing: 1, background: feat.impact === "high" ? "rgba(126,232,162,0.1)" : "rgba(232,197,71,0.1)", border: `1px solid ${feat.impact === "high" ? "rgba(126,232,162,0.2)" : "rgba(232,197,71,0.2)"}`, color: feat.impact === "high" ? "#7EE8A2" : "#E8C547" }}>
                          {feat.impact?.toUpperCase()}
                        </span>
                      </div>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.3)", lineHeight: 1.5 }}>{feat.reason}</div>
                      {feat.howTo && <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(206,147,216,0.6)", marginTop: 3 }}>→ {feat.howTo}</div>}
                    </div>
                  ))}
                </div>
              )}
              {toolConfig?.dontDelegate?.length > 0 && (
                <div style={{ padding: "10px 12px", borderRadius: 8, background: "rgba(255,80,80,0.04)", border: "1px solid rgba(255,80,80,0.1)", marginBottom: 12 }}>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#FF5A5A", letterSpacing: 2, marginBottom: 6 }}>WRITE THESE YOURSELF — DON'T DELEGATE TO AI</div>
                  {toolConfig.dontDelegate.map((item, i) => (
                    <div key={i} style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,200,200,0.6)", lineHeight: 1.6, display: "flex", gap: 6 }}>
                      <span style={{ color: "rgba(255,80,80,0.4)" }}>×</span> {item}
                    </div>
                  ))}
                </div>
              )}
              {/* Claude Code Skills */}
              {toolConfig?.recommendedSkills?.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#D4A574", letterSpacing: 2, marginBottom: 8 }}>RECOMMENDED SKILLS — .claude/skills/</div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", marginBottom: 10, lineHeight: 1.6 }}>
                    Save each skill as .claude/skills/{"<name>"}/SKILL.md in your project. Claude Code will use them automatically.
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {toolConfig.recommendedSkills.map((skill, i) => (
                      <div key={i} style={{ borderRadius: 10, background: "rgba(0,0,0,0.2)", border: "1px solid rgba(212,165,116,0.1)", overflow: "hidden" }}>
                        <div style={{ padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, fontWeight: 600, color: "#D4A574" }}>{skill.name}</span>
                              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)" }}>.claude/skills/{skill.name}/SKILL.md</span>
                            </div>
                            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>{skill.description}</div>
                          </div>
                          <CopyButton text={skill.skillMd} color="#D4A574" />
                        </div>
                        <pre style={{
                          padding: 12, margin: 0,
                          fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)",
                          whiteSpace: "pre-wrap", wordBreak: "break-word", lineHeight: 1.6,
                          maxHeight: 200, overflow: "auto",
                        }}>{skill.skillMd}</pre>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* Gemini CLI Config */}
              {toolConfig?.geminiConfig && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#4285F4", letterSpacing: 2, marginBottom: 8 }}>GEMINI CLI — PROJECT CONFIG</div>
                  {toolConfig.geminiConfig.settingsContent && (
                    <div style={{ borderRadius: 10, background: "rgba(0,0,0,0.2)", border: "1px solid rgba(66,133,244,0.1)", overflow: "hidden", marginBottom: 8 }}>
                      <div style={{ padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                        <div>
                          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, fontWeight: 600, color: "#4285F4" }}>GEMINI.md</span>
                          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>Project context file — save to your project root</div>
                        </div>
                        <CopyButton text={toolConfig.geminiConfig.settingsContent} color="#4285F4" />
                      </div>
                      <pre style={{
                        padding: 12, margin: 0,
                        fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)",
                        whiteSpace: "pre-wrap", wordBreak: "break-word", lineHeight: 1.6,
                        maxHeight: 250, overflow: "auto",
                      }}>{toolConfig.geminiConfig.settingsContent}</pre>
                    </div>
                  )}
                  {toolConfig.geminiConfig.recommendedExtensions?.length > 0 && (
                    <div style={{ padding: "10px 12px", borderRadius: 8, background: "rgba(66,133,244,0.04)", border: "1px solid rgba(66,133,244,0.1)" }}>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#4285F4", letterSpacing: 2, marginBottom: 6 }}>RECOMMENDED EXTENSIONS</div>
                      {toolConfig.geminiConfig.recommendedExtensions.map((ext, i) => (
                        <div key={i} style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)", lineHeight: 1.6, display: "flex", gap: 6 }}>
                          <span style={{ color: "#4285F4" }}>→</span> {ext}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {/* Cursor Rules */}
              {toolConfig?.cursorRules && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#6E7681", letterSpacing: 2, marginBottom: 8 }}>CURSOR RULES — .cursorrules</div>
                  <div style={{ borderRadius: 10, background: "rgba(0,0,0,0.2)", border: "1px solid rgba(110,118,129,0.1)", overflow: "hidden" }}>
                    <div style={{ padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                      <div>
                        <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, fontWeight: 600, color: "#6E7681" }}>.cursorrules</span>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>Project-specific rules Cursor uses for all AI suggestions</div>
                      </div>
                      <CopyButton text={toolConfig.cursorRules} color="#6E7681" />
                    </div>
                    <pre style={{
                      padding: 12, margin: 0,
                      fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)",
                      whiteSpace: "pre-wrap", wordBreak: "break-word", lineHeight: 1.6,
                      maxHeight: 250, overflow: "auto",
                    }}>{toolConfig.cursorRules}</pre>
                  </div>
                </div>
              )}
              {/* Context Files (all tools) */}
              {toolConfig?.contextFiles?.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#E8C547", letterSpacing: 2, marginBottom: 8 }}>PROJECT CONTEXT FILES</div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", marginBottom: 10, lineHeight: 1.6 }}>
                    These files give {config?.aiToolName || "your AI tool"} deep context about your project. It reads them automatically so every response is tailored to your codebase.
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {toolConfig.contextFiles.map((file, i) => (
                      <div key={i} style={{ borderRadius: 10, background: "rgba(0,0,0,0.2)", border: "1px solid rgba(232,197,71,0.08)", overflow: "hidden" }}>
                        <div style={{ padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, fontWeight: 600, color: "#E8C547" }}>{file.filename}</span>
                            {file.why && (
                              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.35)", marginTop: 3, lineHeight: 1.5 }}>
                                <span style={{ color: "#E8C547", fontSize: 8, letterSpacing: 1, marginRight: 6 }}>WHY</span>{file.why}
                              </div>
                            )}
                          </div>
                          <CopyButton text={file.content} color="#E8C547" />
                        </div>
                        <pre style={{
                          padding: 12, margin: 0,
                          fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)",
                          whiteSpace: "pre-wrap", wordBreak: "break-word", lineHeight: 1.6,
                          maxHeight: 220, overflow: "auto",
                        }}>{file.content}</pre>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* WHY THIS SETUP — Learning Section */}
              {toolConfig && (
                <div style={{ padding: "14px 16px", borderRadius: 10, background: "rgba(79,196,207,0.04)", border: "1px solid rgba(79,196,207,0.1)" }}>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#4FC4CF", letterSpacing: 2, marginBottom: 10 }}>WHY THIS SETUP MATTERS</div>
                  {[
                    {
                      q: "Why do I need context files?",
                      a: `Without context files, ${config?.aiToolName || "your AI tool"} treats every prompt like a blank slate — it doesn't know your tech stack, coding conventions, or project structure. With them, it acts like a senior engineer who has read your entire codebase. The difference is generic boilerplate vs. code that actually fits your project.`,
                    },
                    {
                      q: "Why separate config from code?",
                      a: "Configuration files (.eslintrc, .prettierrc, .env.example) enforce standards automatically. Instead of remembering rules, your tools catch mistakes for you. Senior engineers set these up first because fixing bad patterns later costs 10x more time than preventing them.",
                    },
                    {
                      q: "What's the difference between a vibe coder and an engineer here?",
                      a: "A vibe coder opens the terminal and starts prompting immediately. An engineer spends 15 minutes setting up context files, coding rules, and folder structure — then every AI interaction for the rest of the project is faster, more accurate, and produces code that doesn't need rewriting.",
                    },
                    ...(config?.aiToolName?.toLowerCase()?.includes("claude") ? [{
                      q: "Why do I need CLAUDE.md and skills?",
                      a: "CLAUDE.md is read before every response — it's like onboarding a new team member once instead of explaining your project every time. Skills turn repetitive workflows (generating components, running migrations, reviewing PRs) into one-command automations that follow your project's exact patterns.",
                    }] : []),
                    ...(config?.aiToolName?.toLowerCase()?.includes("gemini") ? [{
                      q: "Why GEMINI.md and .geminiignore?",
                      a: "GEMINI.md is loaded as system prompt context — Gemini reads it automatically before every interaction. The .geminiignore prevents Gemini from wasting its context window on node_modules, build artifacts, and secrets. Together they turn Gemini from a generic assistant into a project-aware engineer.",
                    }] : []),
                    ...(config?.aiToolName?.toLowerCase()?.includes("cursor") ? [{
                      q: "Why .cursorrules?",
                      a: "Cursor reads .cursorrules before every AI suggestion — inline completions, chat responses, and code generation all follow your rules. Without it, Cursor generates code that works but doesn't match your conventions, leading to inconsistent codebases.",
                    }] : []),
                  ].map((item, i) => (
                    <div key={i} style={{ marginBottom: i < 3 ? 10 : 0 }}>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,0.55)", marginBottom: 3 }}>{item.q}</div>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.3)", lineHeight: 1.7 }}>{item.a}</div>
                    </div>
                  ))}
                </div>
              )}
              {!toolConfig && (
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.2)", padding: 12 }}>
                  No AI tool configuration generated yet. Deepen the AI Workflow layer in your blueprint to generate tool-specific setup.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Divider between setup and coding */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "8px 0 20px" }}>
        <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.06)" }} />
        <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.15)", letterSpacing: 3 }}>CODING STEPS</span>
        <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.06)" }} />
      </div>

      {/* Progress Bar */}
      <div style={{ marginBottom: 20, padding: "14px 18px", borderRadius: 12, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.3)", letterSpacing: 2 }}>OVERALL PROGRESS</span>
          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, fontWeight: 700, color: progressPct >= 75 ? "#7EE8A2" : progressPct >= 40 ? "#E8C547" : "rgba(255,255,255,0.4)" }}>{progressPct}%</span>
        </div>
        <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${progressPct}%`, borderRadius: 3, background: progressPct >= 75 ? "#7EE8A2" : progressPct >= 40 ? "#E8C547" : "#FF8A65", transition: "width 0.4s ease" }} />
        </div>
        {/* Sprint mini-progress */}
        <div style={{ display: "flex", gap: 12, marginTop: 10 }}>
          {Object.entries(sprints).map(([key, sprint]) => {
            const sDone = sprint.steps.filter(s => checked[s.checkKey] || skippedSteps[s.checkKey]).length;
            const sPct = sprint.steps.length ? Math.round((sDone / sprint.steps.length) * 100) : 0;
            return (
              <div key={key} style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                  <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: sprint.color, letterSpacing: 1 }}>S{sprint.num}</span>
                  <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)" }}>{sDone}/{sprint.steps.length}</span>
                </div>
                <div style={{ height: 3, borderRadius: 2, background: "rgba(255,255,255,0.04)" }}>
                  <div style={{ height: "100%", width: `${sPct}%`, borderRadius: 2, background: sprint.color, transition: "width 0.3s ease" }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Refresh steps banner — shows when input questions answered but steps not yet refreshed */}
      {(() => {
        const INPUT_IDS = ["intent", "architecture", "data"];
        const needsRefresh = INPUT_IDS.some(lid => {
          const d = blueprint?.layers?.[lid];
          if (!d?.questions?.length || d._deepened) return false;
          return d.questions.some((_, i) => answers[`${lid}-q${i}`]?.trim());
        });
        if (!needsRefresh) return null;
        return (
          <div style={{
            marginBottom: 16, padding: "12px 16px", borderRadius: 12,
            background: "rgba(232,197,71,0.06)", border: "1px solid rgba(232,197,71,0.15)",
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
          }}>
            <div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#E8C547", fontWeight: 700, marginBottom: 3 }}>
                Steps can be personalized
              </div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.35)", lineHeight: 1.5 }}>
                You've answered planning questions — refresh to get coding prompts tailored to your specific answers.
              </div>
            </div>
            <button
              onClick={onRefreshSteps}
              disabled={refreshingSteps}
              style={{
                padding: "8px 16px", borderRadius: 8, cursor: refreshingSteps ? "not-allowed" : "pointer", flexShrink: 0,
                background: refreshingSteps ? "rgba(232,197,71,0.05)" : "rgba(232,197,71,0.12)",
                border: "1px solid rgba(232,197,71,0.3)",
                fontFamily: "JetBrains Mono,monospace", fontSize: 9, fontWeight: 700, letterSpacing: 1,
                color: "#E8C547",
              }}>
              {refreshingSteps ? "REFRESHING..." : "⟳ REFRESH STEPS"}
            </button>
          </div>
        );
      })()}

      {/* Add Feature Panel */}
      {showAddFeature && (
        <div style={{
          marginBottom: 20, padding: 18, borderRadius: 14,
          background: "rgba(20,184,166,0.04)", border: "1px solid rgba(20,184,166,0.15)",
        }}>
          <div style={{ fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: "#14B8A6", marginBottom: 10 }}>Add New Feature</div>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.3)", marginBottom: 12, lineHeight: 1.6 }}>
            Describe the feature you want to add. AEOS will generate new coding steps, update diagrams, and sync everything.
          </div>
          <textarea
            value={newFeatureDesc}
            onChange={e => setNewFeatureDesc(e.target.value)}
            placeholder="e.g., Add a real-time chat feature using WebSockets where users can create chat rooms and send messages..."
            style={{
              width: "100%", minHeight: 80, padding: 12, borderRadius: 10,
              background: "rgba(0,0,0,0.3)", border: "1px solid rgba(20,184,166,0.2)",
              fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "#E8E8F0",
              resize: "vertical", lineHeight: 1.6, outline: "none",
            }}
          />
          <details style={{ marginTop: 10, cursor: "pointer" }}>
            <summary style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", letterSpacing: 1 }}>
              PASTE CODE CONTEXT (optional — helps AI understand your actual project)
            </summary>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", marginTop: 6, marginBottom: 6, lineHeight: 1.6 }}>
              Paste your file tree, key component code, or relevant files. This helps the AI generate steps that match your actual codebase instead of guessing.
            </div>
            <textarea
              value={featureCodeContext}
              onChange={e => setFeatureCodeContext(e.target.value)}
              placeholder={"e.g., paste your file structure:\nsrc/\n  components/\n    Chat.jsx\n    MessageList.jsx\n  api/\n    routes.js\n\nOr paste relevant code snippets..."}
              style={{
                width: "100%", minHeight: 100, padding: 12, borderRadius: 10,
                background: "rgba(0,0,0,0.3)", border: "1px solid rgba(20,184,166,0.12)",
                fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#E8E8F0",
                resize: "vertical", lineHeight: 1.6, outline: "none",
              }}
            />
          </details>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 10 }}>
            <button
              onClick={() => { setShowAddFeature(false); setNewFeatureDesc(""); }}
              style={{
                padding: "8px 16px", borderRadius: 8, cursor: "pointer",
                background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
                fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)",
              }}>
              CANCEL
            </button>
            <button
              onClick={() => {
                if (newFeatureDesc.trim() && onAddFeature) {
                  onAddFeature(newFeatureDesc.trim(), featureCodeContext.trim() || null);
                  setNewFeatureDesc("");
                  setFeatureCodeContext("");
                  setShowAddFeature(false);
                }
              }}
              disabled={!newFeatureDesc.trim() || addingFeature}
              style={{
                padding: "8px 20px", borderRadius: 8, cursor: newFeatureDesc.trim() && !addingFeature ? "pointer" : "not-allowed",
                background: newFeatureDesc.trim() && !addingFeature ? "rgba(20,184,166,0.15)" : "rgba(255,255,255,0.03)",
                border: "1px solid rgba(20,184,166,0.3)",
                fontFamily: "JetBrains Mono,monospace", fontSize: 10, fontWeight: 700,
                color: newFeatureDesc.trim() && !addingFeature ? "#14B8A6" : "rgba(255,255,255,0.2)",
              }}>
              {addingFeature ? "GENERATING..." : "GENERATE STEPS"}
            </button>
          </div>
        </div>
      )}

      {/* Tool Tabs: Prompt Builder + Error Lab */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button
          onClick={() => setActiveToolTab(activeToolTab === "prompt" ? null : "prompt")}
          style={{
            padding: "8px 14px", borderRadius: 8, cursor: "pointer",
            background: activeToolTab === "prompt" ? "rgba(206,147,216,0.1)" : "rgba(255,255,255,0.03)",
            border: `1px solid ${activeToolTab === "prompt" ? "rgba(206,147,216,0.25)" : "rgba(255,255,255,0.06)"}`,
            fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
            color: activeToolTab === "prompt" ? "#CE93D8" : "rgba(255,255,255,0.3)",
            display: "flex", alignItems: "center", gap: 5,
          }}>
          <span style={{ fontSize: 10 }}>✦</span> PROMPT BUILDER
        </button>
        <button
          onClick={() => setActiveToolTab(activeToolTab === "error" ? null : "error")}
          style={{
            padding: "8px 14px", borderRadius: 8, cursor: "pointer",
            background: activeToolTab === "error" ? "rgba(255,138,101,0.1)" : "rgba(255,255,255,0.03)",
            border: `1px solid ${activeToolTab === "error" ? "rgba(255,138,101,0.25)" : "rgba(255,255,255,0.06)"}`,
            fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
            color: activeToolTab === "error" ? "#FF8A65" : "rgba(255,255,255,0.3)",
            display: "flex", alignItems: "center", gap: 5,
          }}>
          <span style={{ fontSize: 10 }}>💥</span> ERROR LAB
        </button>
      </div>

      {/* Embedded Tool */}
      {activeToolTab === "prompt" && (
        <div style={{ marginBottom: 20, borderRadius: 14, border: "1px solid rgba(206,147,216,0.15)", overflow: "hidden" }}>
          <PromptBuilder
            projectName={name}
            projectDesc={blueprint?.projectSummary || ""}
            techStack={config?.techStack}
            skillLevel={config?.skillLevel}
            aiTool={config?.aiToolName}
            ide={config?.ideName}
            modelId={modelId}
            apiKey={apiKey}
            blueprint={blueprint}
            answers={answers}
            onNavigateLayer={onNavigateLayer}
          />
        </div>
      )}

      {activeToolTab === "error" && (
        <div style={{ marginBottom: 20, borderRadius: 14, border: "1px solid rgba(255,138,101,0.15)", overflow: "hidden" }}>
          <ErrorLab
            projectName={name}
            techStack={config?.techStack}
            skillLevel={config?.skillLevel}
            modelId={modelId}
            apiKey={apiKey}
            onNavigateLayer={onNavigateLayer}
          />
        </div>
      )}

      {/* Sprint Filter */}
      <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
        <button
          onClick={() => setActiveSprint("all")}
          style={{
            padding: "6px 12px", borderRadius: 6, cursor: "pointer",
            background: activeSprint === "all" ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.02)",
            border: `1px solid ${activeSprint === "all" ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.06)"}`,
            fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
            color: activeSprint === "all" ? "#fff" : "rgba(255,255,255,0.3)",
          }}>
          ALL ({totalSteps})
        </button>
        {Object.entries(sprints).map(([key, sprint]) => (
          <button key={key}
            onClick={() => setActiveSprint(key)}
            style={{
              padding: "6px 12px", borderRadius: 6, cursor: "pointer",
              background: activeSprint === key ? `rgba(${rgb(sprint.color)},0.1)` : "rgba(255,255,255,0.02)",
              border: `1px solid ${activeSprint === key ? `rgba(${rgb(sprint.color)},0.25)` : "rgba(255,255,255,0.06)"}`,
              fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
              color: activeSprint === key ? sprint.color : "rgba(255,255,255,0.3)",
            }}>
            S{sprint.num} ({sprint.steps.length})
          </button>
        ))}
      </div>

      {/* Features changelog */}
      {features.length > 0 && (
        <div style={{ marginBottom: 16, padding: "10px 14px", borderRadius: 10, background: "rgba(20,184,166,0.04)", border: "1px solid rgba(20,184,166,0.1)" }}>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#14B8A6", letterSpacing: 2, marginBottom: 6 }}>ADDED FEATURES</div>
          {features.map((feat, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "#14B8A6" }}>✦</span>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)" }}>{feat.name}</span>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)" }}>{feat.steps?.length || 0} steps</span>
            </div>
          ))}
        </div>
      )}

      {/* Steps List */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {visibleSteps.map((step, i) => {
          const isDone = checked[step.checkKey];
          const isSkipped = skippedSteps[step.checkKey];
          const isExpanded = expandedStep === step.globalIdx;
          const diff = DIFF_COLORS[step.difficulty] || DIFF_COLORS["follow-along"];
          const isVerified = verifyAnswers[step.globalIdx]?.trim();
          const isEditing = editingPrompt === step.globalIdx;
          const currentPrompt = editedPrompts[step.globalIdx] || step.prompt;

          // Sprint header when entering a new sprint
          const prevStep = i > 0 ? visibleSteps[i - 1] : null;
          const showSprintHeader = activeSprint === "all" && (!prevStep || prevStep.phase !== step.phase);
          const sprintInfo = SPRINT_MAP[step.phase] || (step.phase === "feature" ? sprints.feature : null);

          return (
            <div key={step.checkKey}>
              {/* Sprint divider */}
              {showSprintHeader && sprintInfo && (
                <div style={{
                  padding: "12px 16px", marginBottom: 8, marginTop: i > 0 ? 16 : 0,
                  borderRadius: 10, background: `rgba(${rgb(sprintInfo.color)},0.04)`,
                  border: `1px solid rgba(${rgb(sprintInfo.color)},0.1)`,
                }}>
                  <div style={{ fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: sprintInfo.color }}>{sprintInfo.label}</div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>{sprintInfo.desc}</div>
                </div>
              )}

              {/* Step Card */}
              <div style={{
                borderRadius: 12, overflow: "hidden",
                background: isSkipped ? "rgba(255,255,255,0.01)" : isDone ? "rgba(126,232,162,0.03)" : "rgba(255,255,255,0.02)",
                border: `1px solid ${isSkipped ? "rgba(255,255,255,0.04)" : isDone ? "rgba(126,232,162,0.12)" : isExpanded ? `rgba(${rgb(step.layerColor)},0.2)` : "rgba(255,255,255,0.06)"}`,
                transition: "all 0.2s", opacity: isSkipped ? 0.5 : 1,
              }}>
                {/* Step header */}
                <div
                  onClick={() => setExpandedStep(isExpanded ? null : step.globalIdx)}
                  style={{
                    padding: "12px 16px", cursor: "pointer", display: "flex", alignItems: "flex-start", gap: 10,
                  }}
                >
                  {/* Checkbox */}
                  <button
                    onClick={e => { e.stopPropagation(); onToggle(step.checkKey); }}
                    style={{
                      width: 20, height: 20, borderRadius: 5, cursor: "pointer", flexShrink: 0, marginTop: 1,
                      background: isDone ? step.layerColor : "rgba(255,255,255,0.04)",
                      border: `1.5px solid ${isDone ? step.layerColor : "rgba(255,255,255,0.15)"}`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      color: isDone ? "#0A0A0F" : "transparent", fontSize: 11, fontWeight: 700,
                    }}>
                    {isDone ? "✓" : ""}
                  </button>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    {/* Step number + layer tag */}
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                      <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)" }}>#{step.globalIdx + 1}</span>
                      <button
                        onClick={e => { e.stopPropagation(); if (step.layerId !== "feature") onNavigateLayer?.(step.layerId); }}
                        style={{
                          padding: "1px 6px", borderRadius: 4, cursor: step.layerId !== "feature" ? "pointer" : "default",
                          background: `rgba(${rgb(step.layerColor)},0.08)`, border: `1px solid rgba(${rgb(step.layerColor)},0.2)`,
                          fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: step.layerColor,
                          display: "inline-flex", alignItems: "center", gap: 3,
                        }}>
                        <span style={{ fontSize: 9 }}>{step.layerIcon}</span> {step.layerName}
                      </button>
                      <span style={{
                        padding: "1px 6px", borderRadius: 4,
                        background: diff.bg, border: `1px solid ${diff.border}`,
                        fontFamily: "JetBrains Mono,monospace", fontSize: 7, letterSpacing: 1, color: diff.text,
                      }}>{diff.label}</span>
                    </div>
                    {/* Task description */}
                    <div style={{
                      fontFamily: "JetBrains Mono,monospace", fontSize: 12, fontWeight: 600,
                      color: isSkipped ? "rgba(255,255,255,0.25)" : isDone ? "rgba(255,255,255,0.4)" : "#E8E8F0",
                      lineHeight: 1.5, textDecoration: isDone || isSkipped ? "line-through" : "none",
                    }}>
                      {isSkipped && <span style={{ fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 1, marginRight: 6 }}>SKIPPED</span>}
                      {step.task}
                    </div>
                  </div>

                  {/* Expand chevron */}
                  <span style={{
                    fontSize: 12, color: "rgba(255,255,255,0.2)", marginTop: 4,
                    transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s",
                  }}>▾</span>
                </div>

                {/* Expanded content */}
                {isExpanded && (
                  <div style={{ padding: "0 16px 16px" }}>
                    {/* Why */}
                    {step.why && (
                      <div style={{ padding: "10px 12px", marginBottom: 10, borderRadius: 8, background: "rgba(232,197,71,0.04)", border: "1px solid rgba(232,197,71,0.1)" }}>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#E8C547", letterSpacing: 2, marginBottom: 4 }}>WHY THIS MATTERS</div>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)", lineHeight: 1.6 }}>{step.why}</div>
                      </div>
                    )}

                    {/* Warning */}
                    {step.warning && (
                      <div style={{ padding: "10px 12px", marginBottom: 10, borderRadius: 8, background: "rgba(255,80,80,0.06)", border: "1px solid rgba(255,80,80,0.15)" }}>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#FF5A5A", letterSpacing: 2, marginBottom: 4 }}>⚠ WARNING</div>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,200,200,0.7)", lineHeight: 1.6 }}>{step.warning}</div>
                      </div>
                    )}

                    {/* Action buttons: Skip + Edit */}
                    <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                      <button
                        onClick={() => setSkippedSteps(p => ({ ...p, [step.checkKey]: !isSkipped }))}
                        style={{
                          padding: "5px 12px", borderRadius: 6, cursor: "pointer",
                          background: isSkipped ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.03)",
                          border: "1px solid rgba(255,255,255,0.1)",
                          fontFamily: "JetBrains Mono,monospace", fontSize: 8, letterSpacing: 1,
                          color: isSkipped ? "#E8C547" : "rgba(255,255,255,0.3)",
                        }}>
                        {isSkipped ? "↩ UNSKIP" : "⏭ SKIP"}
                      </button>
                      <button
                        onClick={() => {
                          if (isEditing) {
                            setEditingPrompt(null);
                          } else {
                            if (!editedPrompts[step.globalIdx]) {
                              setEditedPrompts(p => ({ ...p, [step.globalIdx]: step.prompt }));
                            }
                            setEditingPrompt(step.globalIdx);
                          }
                        }}
                        style={{
                          padding: "5px 12px", borderRadius: 6, cursor: "pointer",
                          background: isEditing ? `rgba(${rgb(step.layerColor)},0.1)` : "rgba(255,255,255,0.03)",
                          border: `1px solid ${isEditing ? `rgba(${rgb(step.layerColor)},0.25)` : "rgba(255,255,255,0.1)"}`,
                          fontFamily: "JetBrains Mono,monospace", fontSize: 8, letterSpacing: 1,
                          color: isEditing ? step.layerColor : "rgba(255,255,255,0.3)",
                        }}>
                        {isEditing ? "✓ DONE EDITING" : "✎ EDIT PROMPT"}
                      </button>
                      {editedPrompts[step.globalIdx] && !isEditing && editedPrompts[step.globalIdx] !== step.prompt && (
                        <button
                          onClick={() => setEditedPrompts(p => { const n = { ...p }; delete n[step.globalIdx]; return n; })}
                          style={{
                            padding: "5px 12px", borderRadius: 6, cursor: "pointer",
                            background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)",
                            fontFamily: "JetBrains Mono,monospace", fontSize: 8, letterSpacing: 1,
                            color: "rgba(255,255,255,0.3)",
                          }}>
                          ↩ RESET PROMPT
                        </button>
                      )}
                    </div>

                    {/* Prompt — the main event */}
                    <div style={{ position: "relative", marginBottom: 10 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                        <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: step.layerColor, letterSpacing: 2 }}>
                          PROMPT FOR YOUR AI TOOL{editedPrompts[step.globalIdx] && editedPrompts[step.globalIdx] !== step.prompt ? " (EDITED)" : ""}
                        </span>
                        <CopyButton text={currentPrompt} color={step.layerColor} />
                      </div>
                      {isEditing ? (
                        <textarea
                          value={editedPrompts[step.globalIdx] || ""}
                          onChange={e => setEditedPrompts(p => ({ ...p, [step.globalIdx]: e.target.value }))}
                          style={{
                            width: "100%", minHeight: 180, padding: 14, borderRadius: 10,
                            background: "rgba(0,0,0,0.35)", border: `1px solid rgba(${rgb(step.layerColor)},0.25)`,
                            fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.75)",
                            whiteSpace: "pre-wrap", lineHeight: 1.7, resize: "vertical", outline: "none",
                            caretColor: step.layerColor,
                          }}
                        />
                      ) : (
                        <pre style={{
                          padding: 14, borderRadius: 10,
                          background: "rgba(0,0,0,0.35)", border: `1px solid rgba(${rgb(step.layerColor)},0.12)`,
                          fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.65)",
                          whiteSpace: "pre-wrap", wordBreak: "break-word", lineHeight: 1.7,
                          maxHeight: 300, overflow: "auto",
                        }}>{currentPrompt}</pre>
                      )}
                    </div>

                    {/* Senior Tip */}
                    {step.seniorTip && (
                      <div style={{ padding: "10px 12px", marginBottom: 10, borderRadius: 8, background: "rgba(79,196,207,0.04)", border: "1px solid rgba(79,196,207,0.1)" }}>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#4FC4CF", letterSpacing: 2, marginBottom: 4 }}>SENIOR TIP</div>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)", lineHeight: 1.6 }}>{step.seniorTip}</div>
                      </div>
                    )}

                    {/* Verification Checkpoint */}
                    {step.verifyQuestion && (
                      <div style={{ padding: "12px 14px", borderRadius: 10, background: "rgba(206,147,216,0.04)", border: "1px solid rgba(206,147,216,0.12)" }}>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#CE93D8", letterSpacing: 2, marginBottom: 6 }}>✓ CHECKPOINT — VERIFY YOU UNDERSTAND</div>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.5)", lineHeight: 1.6, marginBottom: 8 }}>{step.verifyQuestion}</div>
                        <textarea
                          value={verifyAnswers[step.globalIdx] || ""}
                          onChange={e => setVerifyAnswers(p => ({ ...p, [step.globalIdx]: e.target.value }))}
                          placeholder="Type your answer to prove you understand this step..."
                          style={{
                            width: "100%", minHeight: 50, padding: 10, borderRadius: 8,
                            background: "rgba(0,0,0,0.2)", border: "1px solid rgba(206,147,216,0.1)",
                            fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#E8E8F0",
                            resize: "vertical", lineHeight: 1.5, outline: "none",
                          }}
                        />
                        {isVerified && (
                          <div style={{ marginTop: 6, fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "#7EE8A2" }}>
                            ✓ Answered — you're building understanding, not just copying code
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Completion message */}
      {progressPct === 100 && (
        <div style={{
          marginTop: 24, padding: 20, borderRadius: 14, textAlign: "center",
          background: "rgba(126,232,162,0.06)", border: "1px solid rgba(126,232,162,0.2)",
        }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🎉</div>
          <div style={{ fontFamily: "Syne,sans-serif", fontSize: 18, fontWeight: 800, color: "#7EE8A2", marginBottom: 6 }}>All Steps Complete!</div>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.4)", lineHeight: 1.7 }}>
            You've worked through every coding step. You can add new features to keep building, or review the layers for deeper insights.
          </div>
        </div>
      )}
    </div>
  );
}
