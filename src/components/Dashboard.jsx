import { useState, useEffect, useRef, useCallback } from "react";
import { LAYERS, PHASES, LAYER_CONNECTIONS } from "../constants";
import { rgb, exportMarkdown, downloadFile, getShareUrl, shouldShowTutorial, resetTutorial } from "../utils";
import { ProgressRing } from "./ui";
import LayerPanel from "./LayerPanel";
import ErrorLab from "./ErrorLab";
import PromptBuilder from "./PromptBuilder";
import BirdEyeView from "./BirdEyeView";
import CompareView from "./CompareView";
import ResearchView from "./ResearchView";
import DiagramsView from "./DiagramsView";
import CodeWorkspace from "./CodeWorkspace";
import TutorialOverlay from "./TutorialOverlay";

export default function Dashboard({ name, blueprint, config, onReset, checked, onToggle, notes, onNote, answers, onAnswer, onDeepenLayer, modelId, apiKey, disciplineMode, onToggleDiscipline, onAddFeature, addingFeature, onRefreshSteps, refreshingSteps }) {
  const [section, setSection] = useState(() => blueprint?.research ? "research" : "blueprint"); // top-level: research | blueprint
  const [activeView, setActiveView] = useState("layers"); // layers | errorlab
  const [activeLayer, setActiveLayer] = useState(() => {
    return blueprint.recommendedPath?.[0] || "intent";
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [guidedMode, setGuidedMode] = useState(() => config?.skillLevel === "guided");
  const [shareModal, setShareModal] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [showTutorial, setShowTutorial] = useState(() => shouldShowTutorial());
  const [menuOpen, setMenuOpen] = useState(false);

  // Guided mode path: use recommendedPath, then append any missing layers to ensure all 11 are shown
  const guidedPath = (() => {
    const base = blueprint.recommendedPath?.length > 0
      ? [...blueprint.recommendedPath]
      : LAYERS.map(l => l.id);
    // Append any layers the AI missed in recommendedPath
    for (const l of LAYERS) {
      if (!base.includes(l.id)) base.push(l.id);
    }
    return base.filter(lid => !!blueprint.layers?.[lid]);
  })();
  const guidedStep = guidedPath.indexOf(activeLayer);
  const guidedCurrent = guidedStep >= 0 ? guidedStep : 0;

  const layer = LAYERS.find(l => l.id === activeLayer);
  const data = blueprint.layers?.[activeLayer] || {};

  function getLayerHealth(lid) {
    const d = blueprint.layers?.[lid];
    if (!d) return { score: 0, checklist: 0, questions: 0, deepened: false, hasNotes: false, signals: [] };

    // Task progress (40% weight) — supports both buildSteps and legacy checklist
    const taskItems = d.buildSteps || d.checklist || [];
    const totalChecklist = taskItems.length;
    const doneChecklist = taskItems.filter((_, i) => checked[`${lid}-${i}`]).length;
    const checklistPct = totalChecklist ? Math.round((doneChecklist / totalChecklist) * 100) : 0;

    // Questions answered (30% weight)
    const totalQuestions = d.questions?.length || 0;
    const answeredQuestions = d.questions?.filter((_, i) => answers[`${lid}-q${i}`]?.trim()).length || 0;
    const questionsPct = totalQuestions ? Math.round((answeredQuestions / totalQuestions) * 100) : 0;

    // Deepened (15% weight)
    const deepened = !!d._deepened;

    // Notes written (15% weight)
    const hasNotes = !!notes[lid]?.trim();

    // Weighted score
    const score = Math.round(
      (checklistPct * 0.4) +
      (questionsPct * 0.3) +
      (deepened ? 15 : 0) +
      (hasNotes ? 15 : 0)
    );

    // Build signal indicators
    const signals = [];
    if (answeredQuestions > 0) signals.push({ icon: "?", done: answeredQuestions === totalQuestions, label: `${answeredQuestions}/${totalQuestions}` });
    if (doneChecklist > 0) signals.push({ icon: "✓", done: doneChecklist === totalChecklist, label: `${doneChecklist}/${totalChecklist}` });
    if (deepened) signals.push({ icon: "◎", done: true, label: "deep" });
    if (hasNotes) signals.push({ icon: "✎", done: true, label: "notes" });

    return { score, checklist: checklistPct, questions: questionsPct, deepened, hasNotes, signals, answeredQuestions, totalQuestions, doneChecklist, totalChecklist };
  }

  function getHealthColor(score) {
    if (score >= 75) return "#7EE8A2";
    if (score >= 40) return "#E8C547";
    if (score > 0) return "#FFB347";
    return "rgba(255,255,255,0.1)";
  }

  // ─── Discipline Mode: Layer Completion & Locking ──────────────────
  function isLayerComplete(lid) {
    const d = blueprint.layers?.[lid];
    if (!d) return false;
    const layerDef = LAYERS.find(l => l.id === lid);

    // 1. For input layers, all questions must be answered
    if (layerDef?.questionMode === "input") {
      const totalQ = d.questions?.length || 0;
      const answeredQ = d.questions?.filter((_, i) => answers[`${lid}-q${i}`]?.trim()).length || 0;
      if (totalQ > 0 && answeredQ < totalQ) return false;
    }

    // 2. All critical/think-first build steps must be checked
    const steps = d.buildSteps || d.checklist || [];
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const isCritical = step.difficulty === "think-first" || step.priority === "critical" || step.priority === "important";
      if (isCritical && !checked[`${lid}-${i}`]) return false;
    }

    // 3. Minimum: at least 1 task checked if there are any tasks
    if (steps.length > 0) {
      const anyDone = steps.some((_, i) => checked[`${lid}-${i}`]);
      if (!anyDone) return false;
    }

    return true;
  }

  function isLayerLocked(lid, orderedPath) {
    if (!disciplineMode) return false;
    const idx = orderedPath.indexOf(lid);
    if (idx <= 0) return false; // first layer always unlocked
    // Check ALL previous layers are complete
    for (let i = 0; i < idx; i++) {
      if (!isLayerComplete(orderedPath[i])) return true;
    }
    return false;
  }

  // Get completion requirements for display
  function getUnlockRequirements(lid) {
    const d = blueprint.layers?.[lid];
    if (!d) return [];
    const layerDef = LAYERS.find(l => l.id === lid);
    const reqs = [];

    if (layerDef?.questionMode === "input") {
      const totalQ = d.questions?.length || 0;
      const answeredQ = d.questions?.filter((_, i) => answers[`${lid}-q${i}`]?.trim()).length || 0;
      if (totalQ > 0 && answeredQ < totalQ) reqs.push(`Answer all questions (${answeredQ}/${totalQ})`);
    }

    const steps = d.buildSteps || d.checklist || [];
    const criticalSteps = steps.filter(s => s.difficulty === "think-first" || s.priority === "critical" || s.priority === "important");
    const criticalDone = criticalSteps.filter((_, i) => {
      const origIdx = steps.indexOf(criticalSteps[i]);
      return checked[`${lid}-${origIdx}`];
    }).length;
    if (criticalSteps.length > 0 && criticalDone < criticalSteps.length) {
      reqs.push(`Complete important tasks (${criticalDone}/${criticalSteps.length})`);
    }

    if (steps.length > 0 && !steps.some((_, i) => checked[`${lid}-${i}`])) {
      reqs.push("Check off at least 1 task");
    }

    return reqs;
  }

  // ─── CODE Workspace Unlock Logic ─────────────────────────────────
  // CODE unlocks after all input layers (intent, architecture, data) have questions answered
  const INPUT_LAYER_IDS = ["intent", "architecture", "data"];
  const isCodeUnlocked = INPUT_LAYER_IDS.every(lid => {
    const d = blueprint.layers?.[lid];
    if (!d?.questions?.length) return true; // no questions = no blocker
    const answered = d.questions.filter((_, i) => answers[`${lid}-q${i}`]?.trim()).length;
    return answered >= d.questions.length;
  });

  // How many input questions remain (for the locked message)
  const inputQuestionsRemaining = INPUT_LAYER_IDS.reduce((sum, lid) => {
    const d = blueprint.layers?.[lid];
    if (!d?.questions?.length) return sum;
    const answered = d.questions.filter((_, i) => answers[`${lid}-q${i}`]?.trim()).length;
    return sum + (d.questions.length - answered);
  }, 0);

  const totalT = LAYERS.reduce((s, l) => { const d = blueprint.layers?.[l.id]; return s + (d?.buildSteps?.length || d?.checklist?.length || 0); }, 0);
  const doneT = LAYERS.reduce((s, l) => { const d = blueprint.layers?.[l.id]; const items = d?.buildSteps || d?.checklist || []; return s + items.filter((_, i) => checked[`${l.id}-${i}`]).length; }, 0);
  const overall = totalT ? Math.round((doneT / totalT) * 100) : 0;

  // Overall health across all layers
  const overallHealth = Math.round(LAYERS.reduce((s, l) => s + getLayerHealth(l.id).score, 0) / LAYERS.length);

  // ─── Smart Recommendations ─────────────────────────────────────
  const recommendations = (() => {
    const recs = [];
    const phaseOrder = { plan: 0, build: 1, ship: 2 };

    // Count how many layers depend on each layer (downstream impact)
    const dependentCount = {};
    for (const [src, conns] of Object.entries(LAYER_CONNECTIONS)) {
      dependentCount[src] = (dependentCount[src] || 0);
      for (const c of conns) dependentCount[c.target] = (dependentCount[c.target] || 0) + 1;
    }

    for (const l of LAYERS) {
      const d = blueprint.layers?.[l.id];
      if (!d) continue;
      const health = getLayerHealth(l.id);
      if (health.score >= 90) continue; // skip nearly-done layers

      // Layers with answered questions but not deepened
      if (health.answeredQuestions > 0 && health.answeredQuestions === health.totalQuestions && !health.deepened) {
        recs.push({
          layerId: l.id, layer: l, type: "deepen",
          title: `Deepen ${l.name}`,
          reason: "All questions answered — deepen for personalized guidance",
          priority: 85 + (dependentCount[l.id] || 0) * 3,
          color: "#CE93D8",
        });
      }

      // Low health layers in early phases that block later ones
      if (health.score < 40) {
        const downstream = (LAYER_CONNECTIONS[l.id] || []).length;
        recs.push({
          layerId: l.id, layer: l, type: "health",
          title: `Strengthen ${l.name}`,
          reason: health.score === 0
            ? `Untouched — ${downstream > 0 ? `${downstream} layers depend on it` : "start with the questions"}`
            : `Only ${health.score}% health${downstream > 0 ? ` and ${downstream} layers depend on it` : ""}`,
          priority: (100 - health.score) + (phaseOrder[l.phase] === 0 ? 20 : 0) + downstream * 5,
          color: health.score === 0 ? "#FF5A5A" : "#FFB347",
        });
      }

      // Layers with unanswered questions
      if (health.answeredQuestions < health.totalQuestions && health.totalQuestions > 0 && health.answeredQuestions > 0) {
        recs.push({
          layerId: l.id, layer: l, type: "questions",
          title: `Finish ${l.name} questions`,
          reason: `${health.answeredQuestions}/${health.totalQuestions} answered — complete them to unlock deepen`,
          priority: 50 + (health.answeredQuestions / health.totalQuestions) * 30,
          color: l.color,
        });
      }

      // Layers with incomplete checklists (above 50% done)
      if (health.doneChecklist > 0 && health.doneChecklist < health.totalChecklist) {
        const pct = health.doneChecklist / health.totalChecklist;
        if (pct >= 0.5) {
          recs.push({
            layerId: l.id, layer: l, type: "checklist",
            title: `Complete ${l.name} tasks`,
            reason: `${health.doneChecklist}/${health.totalChecklist} done — almost there`,
            priority: 40 + pct * 40,
            color: l.color,
          });
        }
      }
    }

    // Sort by priority descending, take top 3
    recs.sort((a, b) => b.priority - a.priority);
    // Deduplicate by layerId — keep highest priority per layer
    const seen = new Set();
    return recs.filter(r => {
      if (seen.has(r.layerId)) return false;
      seen.add(r.layerId);
      return true;
    }).slice(0, 3);
  })();

  // ─── Milestone Toasts ───────────────────────────────────────────
  const [toasts, setToasts] = useState([]);
  const shownMilestones = useRef(new Set());

  const addToast = useCallback((id, title, message, color) => {
    if (shownMilestones.current.has(id)) return;
    shownMilestones.current.add(id);
    const toastId = Date.now();
    setToasts(prev => [...prev, { id: toastId, title, message, color }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== toastId)), 4000);
  }, []);

  useEffect(() => {
    const pending = [];

    // Phase completions
    for (const phase of PHASES) {
      const phaseLayers = LAYERS.filter(l => l.phase === phase.id);
      const phaseHealth = Math.round(phaseLayers.reduce((s, l) => s + getLayerHealth(l.id).score, 0) / phaseLayers.length);
      if (phaseHealth >= 75) {
        pending.push([`phase-${phase.id}`, `${phase.name} Phase Mastered`, `All ${phase.name} layers are in great shape.`, "#7EE8A2"]);
      }
    }

    // Layer questions fully answered
    for (const l of LAYERS) {
      const d = blueprint.layers?.[l.id];
      if (!d?.questions?.length) continue;
      const allAnswered = d.questions.every((_, qi) => answers[`${l.id}-q${qi}`]?.trim());
      if (allAnswered) {
        pending.push([`questions-${l.id}`, `${l.name} Questions Complete`, `You've answered every question. Consider deepening this layer.`, l.color]);
      }
    }

    // First layer deepened
    const anyDeepened = LAYERS.some(l => blueprint.layers?.[l.id]?._deepened);
    if (anyDeepened) {
      pending.push(["first-deepen", "First Layer Deepened", "Your blueprint is now iterative, not one-shot. Keep going.", "#CE93D8"]);
    }

    // All layers touched
    const allTouched = LAYERS.every(l => getLayerHealth(l.id).score > 0);
    if (allTouched) {
      pending.push(["all-touched", "All 11 Layers Active", "You've engaged with every engineering layer. That's rare.", "#E8C547"]);
    }

    // Overall health milestones
    if (overallHealth >= 50) {
      pending.push(["health-50", "Halfway There", "Your project health is above 50%. You're building like an engineer.", "#FFB347"]);
    }
    if (overallHealth >= 90) {
      pending.push(["health-90", "Engineering Excellence", "90%+ project health. You've graduated from vibe coding.", "#7EE8A2"]);
    }

    // Fire toasts outside synchronous effect body
    if (pending.length > 0) {
      const timer = setTimeout(() => {
        for (const args of pending) addToast(...args);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [checked, answers, blueprint, overallHealth, addToast]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleExport() {
    const md = exportMarkdown(name, blueprint, checked, notes, answers, LAYERS, getLayerHealth);
    downloadFile(md, `${name.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase()}-blueprint.md`);
  }

  // Group layers by phase
  const layersByPhase = PHASES.map(phase => ({
    ...phase,
    layers: LAYERS.filter(l => l.phase === phase.id),
  }));

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Topbar */}
      <div className="topbar-inner" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 24px", borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(10,10,15,0.92)", backdropFilter: "blur(20px)", position: "sticky", top: 0, zIndex: 100, gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="sidebar-toggle" style={{ display: "none", width: 36, height: 36, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#fff", fontSize: 18, cursor: "pointer", alignItems: "center", justifyContent: "center" }}>
            {sidebarOpen ? "✕" : "☰"}
          </button>
          <div style={{ width: 32, height: 32, background: "linear-gradient(135deg,#E8C547,#FF8A65)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Syne,sans-serif", fontSize: 15, fontWeight: 800, color: "#0A0A0F" }}>Æ</div>
          <div>
            <div style={{ fontFamily: "Syne,sans-serif", fontSize: 15, fontWeight: 800, color: "#fff", letterSpacing: 1 }}>{name}</div>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 3 }}>AEOS BLUEPRINT</div>
          </div>
        </div>

        {/* Maturity + Health + Progress */}
        <div className="topbar-stats" data-tour="stats" style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {blueprint.maturityScore != null && (
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 14, fontWeight: 500, color: blueprint.maturityScore > 60 ? "#7EE8A2" : blueprint.maturityScore > 30 ? "#FFB347" : "#FF5A5A" }}>
                {blueprint.maturityScore}
              </div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>MATURITY</div>
            </div>
          )}
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 14, fontWeight: 500, color: getHealthColor(overallHealth) }}>
              {overallHealth}
            </div>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>HEALTH</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 16, fontWeight: 500, color: "#E8C547" }}>{overall}%</div>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 2 }}>{doneT}/{totalT} TASKS</div>
          </div>
          <div className="topbar-progress-bar" style={{ width: 80, height: 4, background: "rgba(255,255,255,0.07)", borderRadius: 2 }}>
            <div style={{ width: `${overall}%`, height: "100%", background: "linear-gradient(90deg,#E8C547,#FF8A65)", borderRadius: 2, transition: "width 0.6s ease", boxShadow: "0 0 10px rgba(232,197,71,0.4)" }} />
          </div>
        </div>

        <div className="topbar-actions" data-tour="actions" style={{ position: "relative" }}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            style={{
              width: 36, height: 36, borderRadius: 8, cursor: "pointer",
              background: menuOpen ? "rgba(232,197,71,0.1)" : "rgba(255,255,255,0.06)",
              border: `1px solid ${menuOpen ? "rgba(232,197,71,0.3)" : "rgba(255,255,255,0.1)"}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 16, color: menuOpen ? "#E8C547" : "rgba(255,255,255,0.5)",
              transition: "all 0.2s",
            }}>
            {menuOpen ? "✕" : "☰"}
          </button>
          {menuOpen && (
            <>
              <div onClick={() => setMenuOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 199 }} />
              <div style={{
                position: "absolute", top: "calc(100% + 8px)", right: 0, zIndex: 200,
                width: 220, padding: 6, borderRadius: 12,
                background: "#16161E", border: "1px solid rgba(255,255,255,0.1)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
                animation: "fadeUp 0.15s ease both",
              }}>
                {/* Mode toggle */}
                <button data-tour="mode-toggle" onClick={() => { setGuidedMode(!guidedMode); setMenuOpen(false); }}
                  style={{
                    width: "100%", padding: "10px 14px", borderRadius: 8, cursor: "pointer", textAlign: "left",
                    background: "transparent", border: "none", display: "flex", alignItems: "center", justifyContent: "space-between",
                    fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.6)",
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  <span>Layout Mode</span>
                  <span style={{ color: guidedMode ? "#7EE8A2" : "#E8C547", fontWeight: 700 }}>{guidedMode ? "GUIDED" : "ALL"}</span>
                </button>

                {/* Discipline toggle */}
                <button onClick={() => {
                  onToggleDiscipline();
                  if (!disciplineMode) {
                    const path = guidedMode ? guidedPath : LAYERS.map(l => l.id);
                    const firstIncomplete = path.find(lid => !isLayerComplete(lid));
                    if (firstIncomplete) { setActiveLayer(firstIncomplete); setSection("blueprint"); setActiveView("layers"); }
                  }
                  setMenuOpen(false);
                }}
                  style={{
                    width: "100%", padding: "10px 14px", borderRadius: 8, cursor: "pointer", textAlign: "left",
                    background: "transparent", border: "none", display: "flex", alignItems: "center", justifyContent: "space-between",
                    fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.6)",
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  <span>Discipline</span>
                  <span style={{ color: disciplineMode ? "#FF8A65" : "rgba(255,255,255,0.3)", fontWeight: 700 }}>{disciplineMode ? "ON" : "OFF"}</span>
                </button>

                <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "4px 10px" }} />

                {/* Map */}
                <button onClick={() => { setSection("blueprint"); setActiveView(activeView === "birdseye" ? "layers" : "birdseye"); setMenuOpen(false); }}
                  style={{
                    width: "100%", padding: "10px 14px", borderRadius: 8, cursor: "pointer", textAlign: "left",
                    background: "transparent", border: "none",
                    fontFamily: "JetBrains Mono,monospace", fontSize: 10,
                    color: activeView === "birdseye" ? "#4FC4CF" : "rgba(255,255,255,0.6)",
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  Layer Map
                </button>

                {/* Share */}
                <button onClick={() => { setShareModal(true); setShareCopied(false); setMenuOpen(false); }}
                  style={{
                    width: "100%", padding: "10px 14px", borderRadius: 8, cursor: "pointer", textAlign: "left",
                    background: "transparent", border: "none",
                    fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.6)",
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  Share Blueprint
                </button>

                {/* Export */}
                <button onClick={() => { handleExport(); setMenuOpen(false); }}
                  style={{
                    width: "100%", padding: "10px 14px", borderRadius: 8, cursor: "pointer", textAlign: "left",
                    background: "transparent", border: "none",
                    fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.6)",
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  Export Markdown
                </button>

                <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "4px 10px" }} />

                {/* Tour */}
                <button onClick={() => { resetTutorial(); setShowTutorial(true); setMenuOpen(false); }}
                  style={{
                    width: "100%", padding: "10px 14px", borderRadius: 8, cursor: "pointer", textAlign: "left",
                    background: "transparent", border: "none",
                    fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)",
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  Restart Tour
                </button>

                {/* New Project */}
                <button onClick={() => { onReset(); setMenuOpen(false); }}
                  style={{
                    width: "100%", padding: "10px 14px", borderRadius: 8, cursor: "pointer", textAlign: "left",
                    background: "transparent", border: "none",
                    fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#FF5A5A",
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(255,50,50,0.06)"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  New Project
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ─── Section Switcher: Research | Blueprint ─── */}
      <div style={{
        display: "flex", alignItems: "center", gap: 0, padding: "0 24px",
        borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(10,10,15,0.6)",
        flexShrink: 0,
      }}>
        <button onClick={() => setSection("research")}
          style={{
            padding: "12px 20px", cursor: "pointer", position: "relative",
            background: "transparent", border: "none",
            fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, letterSpacing: 1,
            color: section === "research" ? "#14B8A6" : "rgba(255,255,255,0.3)",
            transition: "color 0.2s",
          }}>
          MY RESEARCH
          {section === "research" && <div style={{ position: "absolute", bottom: 0, left: 12, right: 12, height: 2, background: "#14B8A6", borderRadius: "2px 2px 0 0" }} />}
        </button>
        <button onClick={() => setSection("blueprint")}
          style={{
            padding: "12px 20px", cursor: "pointer", position: "relative",
            background: "transparent", border: "none",
            fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, letterSpacing: 1,
            color: section === "blueprint" ? "#E8C547" : "rgba(255,255,255,0.3)",
            transition: "color 0.2s",
          }}>
          BLUEPRINT
          {section === "blueprint" && <div style={{ position: "absolute", bottom: 0, left: 12, right: 12, height: 2, background: "#E8C547", borderRadius: "2px 2px 0 0" }} />}
        </button>
        {section === "research" && !blueprint?.research && (
          <span style={{ marginLeft: 12, fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.15)" }}>
            Research data will appear after your next blueprint generation
          </span>
        )}
      </div>

      {/* ─── Research Section ─── */}
      {section === "research" ? (
        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px", maxWidth: 960, margin: "0 auto", width: "100%" }}>
          <ResearchView
            blueprint={blueprint}
            skillLevel={config?.skillLevel}
            onNavigateLayer={lid => { setActiveLayer(lid); setSection("blueprint"); setActiveView("layers"); }}
          />
        </div>
      ) : guidedMode ? (
        /* ─── GUIDED MODE ─── */
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
          {/* Progress Trail */}
          <div className="guided-trail" data-tour="guided-trail" style={{ padding: "16px 24px 12px", borderBottom: "1px solid rgba(255,255,255,0.05)", overflowX: "auto", flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 4, minWidth: "max-content" }}>
              {guidedPath.map((lid, i) => {
                const l = LAYERS.find(x => x.id === lid);
                if (!l) return null;
                const health = getLayerHealth(lid);
                const isCurrent = i === guidedCurrent;
                const isPast = i < guidedCurrent;
                const hColor = getHealthColor(health.score);
                const locked = isLayerLocked(lid, guidedPath);
                return (
                  <div key={lid} style={{ display: "flex", alignItems: "center" }}>
                    <button
                      onClick={() => { if (!locked) { setActiveLayer(lid); setActiveView("layers"); } }}
                      title={locked ? `Complete previous layer to unlock` : l.full}
                      style={{
                        display: "flex", alignItems: "center", gap: 6, padding: "6px 12px",
                        background: isCurrent ? `rgba(${rgb(l.color)},0.15)` : "transparent",
                        border: `1px solid ${locked ? "rgba(255,255,255,0.04)" : isCurrent ? l.color : health.score >= 75 ? `rgba(${rgb(hColor)},0.3)` : "rgba(255,255,255,0.06)"}`,
                        borderRadius: 8, cursor: locked ? "not-allowed" : "pointer", transition: "all 0.2s",
                        opacity: locked ? 0.3 : 1,
                      }}
                    >
                      {locked
                        ? <span style={{ fontSize: 8, color: "rgba(255,255,255,0.2)" }}>🔒</span>
                        : <div style={{ width: 6, height: 6, borderRadius: "50%", background: isCurrent ? l.color : health.score > 0 ? hColor : "rgba(255,255,255,0.1)", boxShadow: isCurrent ? `0 0 8px ${l.color}` : "none", transition: "all 0.3s" }} />
                      }
                      <span style={{ fontFamily: "Syne,sans-serif", fontSize: 11, fontWeight: 700, color: locked ? "rgba(255,255,255,0.15)" : isCurrent ? l.color : isPast ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.25)", transition: "color 0.2s" }}>{l.name}</span>
                      {!locked && health.score >= 75 && <span style={{ fontSize: 8, color: "#7EE8A2" }}>✓</span>}
                    </button>
                    {i < guidedPath.length - 1 && (
                      <span style={{ color: "rgba(255,255,255,0.1)", fontSize: 10, margin: "0 2px" }}>→</span>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ marginTop: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>
              STEP {guidedCurrent + 1} OF {guidedPath.length}
              {blueprint.coreRisk && <span style={{ marginLeft: 16, color: "rgba(255,80,80,0.5)" }}>⚠ {blueprint.coreRisk}</span>}
            </div>
          </div>

          {/* Smart Recommendations (guided mode) */}
          {recommendations.length > 0 && activeView === "layers" && (
            <div style={{ padding: "8px 24px", borderBottom: "1px solid rgba(255,255,255,0.04)", display: "flex", alignItems: "center", gap: 8, overflowX: "auto", flexShrink: 0 }}>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)", letterSpacing: 2, flexShrink: 0 }}>NEXT UP</span>
              {recommendations.map(rec => (
                <button
                  key={rec.layerId + rec.type}
                  onClick={() => { setActiveLayer(rec.layerId); setActiveView("layers"); }}
                  style={{
                    padding: "5px 10px", borderRadius: 6, cursor: "pointer", flexShrink: 0,
                    background: `rgba(${rgb(rec.color)},0.06)`, border: `1px solid rgba(${rgb(rec.color)},0.15)`,
                    fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: rec.color,
                    display: "flex", alignItems: "center", gap: 5, transition: "all 0.2s",
                  }}
                >
                  <span style={{ fontSize: 10 }}>{rec.layer.icon}</span> {rec.title}
                </button>
              ))}
            </div>
          )}

          {/* View Switcher Bar (always visible) */}
          <div style={{ padding: "8px 24px", borderBottom: "1px solid rgba(255,255,255,0.04)", display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
            <button onClick={() => { setActiveView("layers"); }}
              style={{
                padding: "6px 14px", borderRadius: 7, cursor: "pointer",
                background: activeView === "layers" ? `rgba(${rgb(layer?.color || "#E8C547")},0.1)` : "rgba(255,255,255,0.03)",
                border: `1px solid ${activeView === "layers" ? `rgba(${rgb(layer?.color || "#E8C547")},0.25)` : "rgba(255,255,255,0.06)"}`,
                fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
                color: activeView === "layers" ? (layer?.color || "#E8C547") : "rgba(255,255,255,0.3)",
                display: "flex", alignItems: "center", gap: 5, transition: "all 0.2s",
              }}>
              <span style={{ fontSize: 10 }}>{layer?.icon || "◎"}</span> {layer?.name?.toUpperCase() || "LAYER"}
            </button>
            <button
              onClick={() => { if (isCodeUnlocked) setActiveView(activeView === "code" ? "layers" : "code"); }}
              title={isCodeUnlocked ? "Open the coding workspace" : `Complete all planning questions first (${inputQuestionsRemaining} remaining)`}
              style={{
                padding: "6px 14px", borderRadius: 7, cursor: isCodeUnlocked ? "pointer" : "not-allowed",
                background: activeView === "code" ? "rgba(126,232,162,0.1)" : "rgba(255,255,255,0.03)",
                border: `1px solid ${activeView === "code" ? "rgba(126,232,162,0.25)" : "rgba(255,255,255,0.06)"}`,
                fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
                color: activeView === "code" ? "#7EE8A2" : isCodeUnlocked ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.15)",
                display: "flex", alignItems: "center", gap: 5, transition: "all 0.2s",
                opacity: isCodeUnlocked ? 1 : 0.5,
              }}>
              <span style={{ fontSize: 10 }}>{isCodeUnlocked ? "◈" : "🔒"}</span> CODE
            </button>
            <button onClick={() => setActiveView(activeView === "promptbuilder" ? "layers" : "promptbuilder")}
              style={{
                padding: "6px 14px", borderRadius: 7, cursor: "pointer",
                background: activeView === "promptbuilder" ? "rgba(206,147,216,0.1)" : "rgba(255,255,255,0.03)",
                border: `1px solid ${activeView === "promptbuilder" ? "rgba(206,147,216,0.25)" : "rgba(255,255,255,0.06)"}`,
                fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
                color: activeView === "promptbuilder" ? "#CE93D8" : "rgba(255,255,255,0.3)",
                display: "flex", alignItems: "center", gap: 5, transition: "all 0.2s",
              }}>
              <span style={{ fontSize: 10 }}>✦</span> PROMPTS
            </button>
            <button onClick={() => setActiveView(activeView === "diagrams" ? "layers" : "diagrams")}
              style={{
                padding: "6px 14px", borderRadius: 7, cursor: "pointer",
                background: activeView === "diagrams" ? "rgba(79,196,207,0.1)" : "rgba(255,255,255,0.03)",
                border: `1px solid ${activeView === "diagrams" ? "rgba(79,196,207,0.25)" : "rgba(255,255,255,0.06)"}`,
                fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
                color: activeView === "diagrams" ? "#4FC4CF" : "rgba(255,255,255,0.3)",
                display: "flex", alignItems: "center", gap: 5, transition: "all 0.2s",
              }}>
              <span style={{ fontSize: 10 }}>⬡</span> DIAGRAMS
            </button>
            <button onClick={() => setActiveView(activeView === "errorlab" ? "layers" : "errorlab")}
              style={{
                padding: "6px 14px", borderRadius: 7, cursor: "pointer",
                background: activeView === "errorlab" ? "rgba(255,138,101,0.1)" : "rgba(255,255,255,0.03)",
                border: `1px solid ${activeView === "errorlab" ? "rgba(255,138,101,0.25)" : "rgba(255,255,255,0.06)"}`,
                fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
                color: activeView === "errorlab" ? "#FF8A65" : "rgba(255,255,255,0.3)",
                display: "flex", alignItems: "center", gap: 5, transition: "all 0.2s",
              }}>
              <span style={{ fontSize: 10 }}>💥</span> ERRORS
            </button>
          </div>

          {/* Guided Content */}
          <div data-tour="main-content" style={{ flex: 1, overflowY: "auto", padding: "24px 28px", maxWidth: 900, margin: "0 auto", width: "100%" }} className="dashboard-main">
            {activeView === "layers" && (
              <>
                {/* Guided tip for current layer */}
                {layer && (
                  <div style={{ padding: "12px 16px", marginBottom: 16, background: `rgba(${rgb(layer.color)},0.05)`, border: `1px solid rgba(${rgb(layer.color)},0.12)`, borderRadius: 12, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.45)", lineHeight: 1.7 }}>
                    <span style={{ color: layer.color, fontSize: 9, letterSpacing: 2, marginRight: 10 }}>FOCUS</span>
                    {layer.desc} Start by answering the questions, then work through the checklist.
                  </div>
                )}
                {layer && <LayerPanel layer={layer} data={data} checked={checked} onToggle={onToggle} notes={notes} onNote={onNote} answers={answers} onAnswer={onAnswer} onDeepenLayer={onDeepenLayer} projectName={name} aiToolName={config?.aiToolName} onNavigateLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }} guidedMode={guidedMode} />}

                {/* Discipline Mode: unlock requirements banner */}
                {disciplineMode && activeLayer && !isLayerComplete(activeLayer) && (() => {
                  const reqs = getUnlockRequirements(activeLayer);
                  return reqs.length > 0 ? (
                    <div style={{ marginTop: 16, padding: "12px 16px", background: "rgba(255,138,101,0.06)", border: "1px solid rgba(255,138,101,0.15)", borderRadius: 10 }}>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "#FF8A65", letterSpacing: 2, marginBottom: 8 }}>🔒 COMPLETE TO UNLOCK NEXT LAYER</div>
                      {reqs.map((r, i) => (
                        <div key={i} style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.45)", lineHeight: 1.6, display: "flex", gap: 8 }}>
                          <span style={{ color: "rgba(255,138,101,0.5)" }}>→</span> {r}
                        </div>
                      ))}
                    </div>
                  ) : null;
                })()}

                {/* Prev/Next Navigation */}
                {(() => {
                  const nextLocked = guidedCurrent < guidedPath.length - 1 && isLayerLocked(guidedPath[guidedCurrent + 1], guidedPath);
                  const atEnd = guidedCurrent >= guidedPath.length - 1;
                  const canGoNext = !atEnd && !nextLocked;
                  return (
                    <div data-tour="guided-nav" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 20, gap: 12 }}>
                      <button
                        onClick={() => { if (guidedCurrent > 0) { setActiveLayer(guidedPath[guidedCurrent - 1]); setActiveView("layers"); } }}
                        disabled={guidedCurrent <= 0}
                        style={{
                          padding: "12px 20px", borderRadius: 10, cursor: guidedCurrent > 0 ? "pointer" : "not-allowed",
                          background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                          fontFamily: "JetBrains Mono,monospace", fontSize: 11, letterSpacing: 2,
                          color: guidedCurrent > 0 ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.15)",
                          transition: "all 0.2s",
                        }}
                      >
                        ← PREV
                      </button>

                      <button
                        onClick={() => { if (canGoNext) { setActiveLayer(guidedPath[guidedCurrent + 1]); setActiveView("layers"); } }}
                        disabled={atEnd || nextLocked}
                        style={{
                          padding: "12px 20px", borderRadius: 10,
                          cursor: canGoNext ? "pointer" : "not-allowed",
                          background: nextLocked ? "rgba(255,138,101,0.08)" : canGoNext ? `linear-gradient(135deg,${layer?.color || "#E8C547"},rgba(${rgb(layer?.color || "#E8C547")},0.6))` : "rgba(255,255,255,0.04)",
                          border: nextLocked ? "1px solid rgba(255,138,101,0.2)" : canGoNext ? "none" : "1px solid rgba(255,255,255,0.08)",
                          fontFamily: "JetBrains Mono,monospace", fontSize: 11, fontWeight: 700, letterSpacing: 2,
                          color: nextLocked ? "rgba(255,138,101,0.5)" : canGoNext ? "#0A0A0F" : "rgba(255,255,255,0.15)",
                          transition: "all 0.3s",
                          boxShadow: canGoNext ? `0 0 15px rgba(${rgb(layer?.color || "#E8C547")},0.2)` : "none",
                        }}
                      >
                        {atEnd ? "COMPLETE" : nextLocked ? "🔒 LOCKED" : "NEXT →"}
                      </button>
                    </div>
                  );
                })()}
              </>
            )}

            {activeView === "promptbuilder" && (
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
                onNavigateLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }}
              />
            )}

            {activeView === "errorlab" && (
              <ErrorLab
                projectName={name}
                techStack={config?.techStack}
                skillLevel={config?.skillLevel}
                modelId={modelId}
                apiKey={apiKey}
                onNavigateLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }}
              />
            )}

            {activeView === "birdseye" && (
              <BirdEyeView
                blueprint={blueprint}
                getLayerHealth={getLayerHealth}
                getHealthColor={getHealthColor}
                onSelectLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }}
              />
            )}

            {activeView === "compare" && (
              <CompareView
                blueprint={blueprint}
                getLayerHealth={getLayerHealth}
                getHealthColor={getHealthColor}
                onSelectLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }}
              />
            )}


            {activeView === "diagrams" && (
              <DiagramsView
                blueprint={blueprint}
                skillLevel={config?.skillLevel}
                onNavigateLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }}
              />
            )}

            {activeView === "code" && (
              <CodeWorkspace
                blueprint={blueprint}
                config={config}
                name={name}
                checked={checked}
                onToggle={onToggle}
                modelId={modelId}
                apiKey={apiKey}
                answers={answers}
                onNavigateLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }}
                onAddFeature={onAddFeature}
                addingFeature={addingFeature}
                onRefreshSteps={onRefreshSteps}
                refreshingSteps={refreshingSteps}
              />
            )}
          </div>
        </div>
      ) : (
        /* ─── FULL MODE ─── */
        <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
          {/* Backdrop */}
          {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} style={{ display: "none", position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 199 }} />}

          {/* Sidebar */}
          <div className={`dashboard-sidebar ${sidebarOpen ? "open" : ""}`} data-tour="sidebar" style={{ width: 230, flexShrink: 0, borderRight: "1px solid rgba(255,255,255,0.05)", padding: "12px 0", display: "flex", flexDirection: "column", gap: 2, overflowY: "auto", background: "#0A0A0F", position: "sticky", top: 57, height: "calc(100vh - 57px)", alignSelf: "flex-start" }}>

            {/* Core Risk */}
            {blueprint.coreRisk && (
              <div style={{ margin: "0 10px 12px", padding: "10px 12px", background: "rgba(255,80,80,0.07)", border: "1px solid rgba(255,80,80,0.15)", borderRadius: 10 }}>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "#FF5A5A", letterSpacing: 2, marginBottom: 5 }}>⚠ CORE RISK</div>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,200,200,0.8)", lineHeight: 1.5 }}>{blueprint.coreRisk}</div>
              </div>
            )}

            {/* Recommended Path */}
            {blueprint.recommendedPath?.length > 0 && (
              <div style={{ margin: "0 10px 12px", padding: "8px 10px", background: "rgba(232,197,71,0.05)", border: "1px solid rgba(232,197,71,0.12)", borderRadius: 8 }}>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#E8C547", letterSpacing: 2, marginBottom: 6 }}>RECOMMENDED ORDER</div>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.3)", lineHeight: 1.6 }}>
                  {blueprint.recommendedPath.map((lid, i) => {
                    const l = LAYERS.find(x => x.id === lid);
                    return l ? <span key={lid}>{i > 0 ? " → " : ""}<span style={{ color: l.color }}>{l.name}</span></span> : null;
                  })}
                </div>
              </div>
            )}

            {/* Smart Recommendations */}
            {recommendations.length > 0 && (
              <div style={{ margin: "0 10px 12px" }}>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)", letterSpacing: 2, marginBottom: 6, padding: "0 2px" }}>NEXT UP</div>
                {recommendations.map(rec => (
                  <button
                    key={rec.layerId + rec.type}
                    onClick={() => { setActiveLayer(rec.layerId); setActiveView("layers"); setSidebarOpen(false); }}
                    style={{
                      width: "100%", padding: "8px 10px", marginBottom: 4, borderRadius: 8, cursor: "pointer", textAlign: "left",
                      background: `rgba(${rgb(rec.color)},0.06)`, border: `1px solid rgba(${rgb(rec.color)},0.15)`,
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = `rgba(${rgb(rec.color)},0.12)`; }}
                    onMouseLeave={e => { e.currentTarget.style.background = `rgba(${rgb(rec.color)},0.06)`; }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                      <span style={{ fontSize: 10, color: rec.color }}>{rec.layer.icon}</span>
                      <span style={{ fontFamily: "Syne,sans-serif", fontSize: 10, fontWeight: 700, color: rec.color }}>{rec.title}</span>
                    </div>
                    <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.3)", lineHeight: 1.4, paddingLeft: 16 }}>
                      {rec.reason}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* View Switcher */}
            <div data-tour="view-switcher" style={{ margin: "0 10px 8px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
              {[
                { id: "layers", label: "LAYERS", color: "#E8C547" },
                { id: "code", label: "CODE", color: "#7EE8A2", locked: !isCodeUnlocked },
                { id: "diagrams", label: "DIAGRAMS", color: "#4FC4CF" },
                { id: "birdseye", label: "MAP", color: "#4FC4CF" },
                { id: "compare", label: "COMPARE", color: "#B39DDB" },
                { id: "promptbuilder", label: "PROMPTS", color: "#CE93D8" },
                { id: "errorlab", label: "ERRORS", color: "#FF8A65" },
              ].map(v => (
                <button key={v.id}
                  onClick={() => { if (!v.locked) setActiveView(v.id); }}
                  title={v.locked ? `Complete planning questions first (${inputQuestionsRemaining} remaining)` : ""}
                  style={{
                    padding: "8px", borderRadius: 6, cursor: v.locked ? "not-allowed" : "pointer",
                    background: activeView === v.id ? `rgba(${rgb(v.color)},0.1)` : "rgba(255,255,255,0.03)",
                    border: `1px solid ${activeView === v.id ? `rgba(${rgb(v.color)},0.3)` : "rgba(255,255,255,0.06)"}`,
                    fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
                    color: activeView === v.id ? v.color : v.locked ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.3)",
                    opacity: v.locked ? 0.5 : 1,
                  }}>
                  {v.locked ? "🔒 " : ""}{v.label}
                </button>
              ))}
            </div>

            {/* Layer Navigation by Phase */}
            {activeView === "layers" && layersByPhase.map(phase => {
              const phaseHealth = Math.round(phase.layers.reduce((s, l) => s + getLayerHealth(l.id).score, 0) / phase.layers.length);
              return (
                <div key={phase.id}>
                  <div style={{ padding: "8px 18px 4px", fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)", letterSpacing: 3, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>{phase.name.toUpperCase()}</span>
                    <span style={{ color: getHealthColor(phaseHealth), letterSpacing: 1 }}>{phaseHealth}%</span>
                  </div>
                  {phase.layers.map(l => {
                    const health = getLayerHealth(l.id);
                    const isA = activeLayer === l.id && activeView === "layers";
                    const hasData = !!blueprint.layers?.[l.id];
                    const hColor = getHealthColor(health.score);
                    const sidebarOrder = LAYERS.map(x => x.id);
                    const locked = isLayerLocked(l.id, sidebarOrder);
                    return (
                      <button key={l.id}
                        onClick={() => { if (!locked) { setActiveLayer(l.id); setActiveView("layers"); setSidebarOpen(false); } }}
                        title={locked ? "Complete previous layer to unlock" : l.full}
                        style={{
                          margin: "0 6px", padding: "10px 12px", width: "calc(100% - 12px)", textAlign: "left",
                          background: isA ? `rgba(${rgb(l.color)},0.12)` : "transparent",
                          border: `1px solid ${locked ? "transparent" : isA ? `rgba(${rgb(l.color)},0.3)` : "transparent"}`,
                          borderRadius: 10, cursor: locked ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 8,
                          transition: "all 0.2s", opacity: locked ? 0.3 : hasData ? 1 : 0.4,
                        }}
                        onMouseEnter={e => { if (!isA && !locked) e.currentTarget.style.background = "rgba(255,255,255,0.04)" }}
                        onMouseLeave={e => { if (!isA && !locked) e.currentTarget.style.background = "transparent" }}
                      >
                        {/* Health dot or lock */}
                        {locked
                          ? <span style={{ fontSize: 9, flexShrink: 0, width: 8, textAlign: "center", color: "rgba(255,255,255,0.15)" }}>🔒</span>
                          : <div style={{ width: 8, height: 8, borderRadius: "50%", flexShrink: 0, background: health.score > 0 ? hColor : "rgba(255,255,255,0.06)", boxShadow: health.score >= 75 ? `0 0 6px ${hColor}` : "none", transition: "all 0.4s" }} />
                        }
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontFamily: "Syne,sans-serif", fontSize: 12, fontWeight: 700, color: locked ? "rgba(255,255,255,0.25)" : isA ? l.color : "rgba(255,255,255,0.6)" }}>{l.name}</div>
                          {/* Signal icons */}
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                            <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)" }}>{l.num}</span>
                            {health.signals.map((sig, si) => (
                              <span key={si} style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 7, color: sig.done ? l.color : "rgba(255,255,255,0.2)", letterSpacing: 0 }} title={sig.label}>
                                {sig.icon}
                              </span>
                            ))}
                          </div>
                        </div>
                        {/* Multi-bar health indicator */}
                        <div style={{ display: "flex", flexDirection: "column", gap: 2, flexShrink: 0, width: 28 }}>
                          <div style={{ width: 28, height: 2, background: "rgba(255,255,255,0.05)", borderRadius: 1 }} title={`Tasks: ${health.checklist}%`}>
                            <div style={{ width: `${health.checklist}%`, height: "100%", background: l.color, borderRadius: 1, transition: "width 0.4s ease" }} />
                          </div>
                          <div style={{ width: 28, height: 2, background: "rgba(255,255,255,0.05)", borderRadius: 1 }} title={`Questions: ${health.questions}%`}>
                            <div style={{ width: `${health.questions}%`, height: "100%", background: "rgba(255,255,255,0.3)", borderRadius: 1, transition: "width 0.4s ease" }} />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Main Content */}
          <div data-tour="main-content" style={{ flex: 1, padding: "24px 28px", overflowY: "auto" }} className="dashboard-main">
            {activeView === "layers" && (
              <>
                {blueprint.projectSummary && (
                  <div style={{ padding: "12px 16px", marginBottom: 18, background: "rgba(232,197,71,0.06)", border: "1px solid rgba(232,197,71,0.14)", borderRadius: 12, fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.55)", lineHeight: 1.7 }}>
                    <span style={{ color: "#E8C547", marginRight: 10, fontSize: 10, letterSpacing: 2 }}>AEOS</span>{blueprint.projectSummary}
                  </div>
                )}
                {layer && <LayerPanel layer={layer} data={data} checked={checked} onToggle={onToggle} notes={notes} onNote={onNote} answers={answers} onAnswer={onAnswer} onDeepenLayer={onDeepenLayer} projectName={name} aiToolName={config?.aiToolName} onNavigateLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }} />}
              </>
            )}

            {activeView === "birdseye" && (
              <BirdEyeView
                blueprint={blueprint}
                getLayerHealth={getLayerHealth}
                getHealthColor={getHealthColor}
                onSelectLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }}
              />
            )}

            {activeView === "compare" && (
              <CompareView
                blueprint={blueprint}
                getLayerHealth={getLayerHealth}
                getHealthColor={getHealthColor}
                onSelectLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }}
              />
            )}


            {activeView === "diagrams" && (
              <DiagramsView
                blueprint={blueprint}
                skillLevel={config?.skillLevel}
                onNavigateLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }}
              />
            )}

            {activeView === "code" && (
              <CodeWorkspace
                blueprint={blueprint}
                config={config}
                name={name}
                checked={checked}
                onToggle={onToggle}
                modelId={modelId}
                apiKey={apiKey}
                answers={answers}
                onNavigateLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }}
                onAddFeature={onAddFeature}
                addingFeature={addingFeature}
                onRefreshSteps={onRefreshSteps}
                refreshingSteps={refreshingSteps}
              />
            )}

            {activeView === "promptbuilder" && (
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
                onNavigateLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }}
              />
            )}

            {activeView === "errorlab" && (
              <ErrorLab
                projectName={name}
                techStack={config?.techStack}
                skillLevel={config?.skillLevel}
                modelId={modelId}
                apiKey={apiKey}
                onNavigateLayer={lid => { setActiveLayer(lid); setActiveView("layers"); }}
              />
            )}
          </div>
        </div>
      )}

      {/* ─── Share Modal ─── */}
      {shareModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div onClick={() => setShareModal(false)} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }} />
          <div style={{ position: "relative", width: "90%", maxWidth: 520, background: "#111118", border: "1px solid rgba(79,196,207,0.25)", borderRadius: 16, padding: "28px 24px", animation: "fadeUp 0.25s ease both", boxShadow: "0 8px 40px rgba(0,0,0,0.6)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
              <div>
                <div style={{ fontFamily: "Syne,sans-serif", fontSize: 18, fontWeight: 800, color: "#fff" }}>Share Blueprint</div>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.3)", marginTop: 4 }}>Anyone with this link can view your blueprint</div>
              </div>
              <button onClick={() => setShareModal(false)} style={{ width: 32, height: 32, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "rgba(255,255,255,0.4)", fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                ✕
              </button>
            </div>

            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginBottom: 8 }}>SHARE LINK</div>
            <div style={{ display: "flex", gap: 8 }}>
              <div style={{
                flex: 1, padding: "10px 14px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)",
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              }}>
                {getShareUrl({ name, desc: "", blueprint, config })}
              </div>
              <button
                onClick={() => {
                  const url = getShareUrl({ name, desc: "", blueprint, config });
                  navigator.clipboard.writeText(url).then(() => {
                    setShareCopied(true);
                    setTimeout(() => setShareCopied(false), 2000);
                  });
                }}
                style={{
                  padding: "10px 18px", borderRadius: 8, cursor: "pointer", flexShrink: 0,
                  background: shareCopied ? "rgba(79,196,207,0.15)" : "rgba(79,196,207,0.1)",
                  border: `1px solid ${shareCopied ? "#4FC4CF" : "rgba(79,196,207,0.3)"}`,
                  fontFamily: "JetBrains Mono,monospace", fontSize: 10, fontWeight: 600, letterSpacing: 2,
                  color: shareCopied ? "#4FC4CF" : "rgba(79,196,207,0.8)",
                  transition: "all 0.2s",
                }}
              >
                {shareCopied ? "COPIED" : "COPY"}
              </button>
            </div>

            <div style={{ marginTop: 16, padding: "10px 14px", background: "rgba(232,197,71,0.05)", border: "1px solid rgba(232,197,71,0.12)", borderRadius: 8 }}>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.35)", lineHeight: 1.7 }}>
                <span style={{ color: "#E8C547", letterSpacing: 1, marginRight: 6 }}>NOTE</span>
                The link contains your full blueprint (project structure, layers, AI insights). It does not include your API keys, checklist progress, answers, or notes.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Tutorial Overlay ─── */}
      {showTutorial && <TutorialOverlay onClose={() => setShowTutorial(false)} />}

      {/* ─── Milestone Toasts ─── */}
      {toasts.length > 0 && (
        <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 999, display: "flex", flexDirection: "column-reverse", gap: 10, pointerEvents: "none" }}>
          {toasts.map(t => (
            <div key={t.id} style={{
              padding: "14px 18px", borderRadius: 12, minWidth: 260, maxWidth: 340,
              background: "rgba(10,10,15,0.95)", border: `1px solid rgba(${rgb(t.color)},0.35)`,
              backdropFilter: "blur(12px)", boxShadow: `0 4px 24px rgba(0,0,0,0.5), 0 0 20px rgba(${rgb(t.color)},0.12)`,
              animation: "fadeUp 0.3s ease both", pointerEvents: "auto",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: t.color, boxShadow: `0 0 8px ${t.color}` }} />
                <div style={{ fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, color: t.color }}>{t.title}</div>
              </div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)", lineHeight: 1.6, paddingLeft: 16 }}>
                {t.message}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
