import { useState } from "react";
import { LAYERS, PHASES } from "../constants";
import { rgb, exportMarkdown, downloadFile } from "../utils";
import { ProgressRing } from "./ui";
import LayerPanel from "./LayerPanel";
import ErrorLab from "./ErrorLab";

export default function Dashboard({ name, blueprint, config, onReset, checked, onToggle, notes, onNote, answers, onAnswer, onDeepenLayer, modelId, apiKey }) {
  const [activeView, setActiveView] = useState("layers"); // layers | errorlab
  const [activeLayer, setActiveLayer] = useState(() => {
    // Start with first recommended layer or "intent"
    return blueprint.recommendedPath?.[0] || "intent";
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const layer = LAYERS.find(l => l.id === activeLayer);
  const data = blueprint.layers?.[activeLayer] || {};

  function getLayerHealth(lid) {
    const d = blueprint.layers?.[lid];
    if (!d) return { score: 0, checklist: 0, questions: 0, deepened: false, hasNotes: false, signals: [] };

    // Checklist progress (40% weight)
    const totalChecklist = d.checklist?.length || 0;
    const doneChecklist = d.checklist?.filter((_, i) => checked[`${lid}-${i}`]).length || 0;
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

  const totalT = LAYERS.reduce((s, l) => s + (blueprint.layers?.[l.id]?.checklist?.length || 0), 0);
  const doneT = LAYERS.reduce((s, l) => s + (blueprint.layers?.[l.id]?.checklist?.filter((_, i) => checked[`${l.id}-${i}`]).length || 0), 0);
  const overall = totalT ? Math.round((doneT / totalT) * 100) : 0;

  // Overall health across all layers
  const overallHealth = Math.round(LAYERS.reduce((s, l) => s + getLayerHealth(l.id).score, 0) / LAYERS.length);

  function handleExport() {
    const md = exportMarkdown(name, blueprint, checked, notes, answers, LAYERS);
    downloadFile(md, `${name.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase()}-blueprint.md`);
  }

  // Group layers by phase
  const layersByPhase = PHASES.map(phase => ({
    ...phase,
    layers: LAYERS.filter(l => l.phase === phase.id),
  }));

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Topbar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 24px", borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(10,10,15,0.92)", backdropFilter: "blur(20px)", position: "sticky", top: 0, zIndex: 100, gap: 12, flexWrap: "wrap" }}>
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
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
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
          <div style={{ width: 80, height: 4, background: "rgba(255,255,255,0.07)", borderRadius: 2 }}>
            <div style={{ width: `${overall}%`, height: "100%", background: "linear-gradient(90deg,#E8C547,#FF8A65)", borderRadius: 2, transition: "width 0.6s ease", boxShadow: "0 0 10px rgba(232,197,71,0.4)" }} />
          </div>
        </div>

        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={handleExport} style={{ padding: "7px 14px", background: "rgba(232,197,71,0.08)", border: "1px solid rgba(232,197,71,0.2)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "#E8C547", cursor: "pointer", letterSpacing: 2, transition: "all 0.2s" }}>
            EXPORT
          </button>
          <button onClick={onReset} style={{ padding: "7px 14px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.4)", cursor: "pointer", letterSpacing: 2, transition: "all 0.2s" }}>
            NEW
          </button>
        </div>
      </div>

      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {/* Backdrop */}
        {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} style={{ display: "none", position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 199 }} />}

        {/* Sidebar */}
        <div className={`dashboard-sidebar ${sidebarOpen ? "open" : ""}`} style={{ width: 230, flexShrink: 0, borderRight: "1px solid rgba(255,255,255,0.05)", padding: "12px 0", display: "flex", flexDirection: "column", gap: 2, overflowY: "auto", background: "#0A0A0F" }}>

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

          {/* View Switcher */}
          <div style={{ margin: "0 10px 8px", display: "flex", gap: 4 }}>
            <button onClick={() => setActiveView("layers")}
              style={{
                flex: 1, padding: "8px", borderRadius: 6, cursor: "pointer",
                background: activeView === "layers" ? "rgba(232,197,71,0.1)" : "rgba(255,255,255,0.03)",
                border: `1px solid ${activeView === "layers" ? "rgba(232,197,71,0.3)" : "rgba(255,255,255,0.06)"}`,
                fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
                color: activeView === "layers" ? "#E8C547" : "rgba(255,255,255,0.3)",
              }}>
              LAYERS
            </button>
            <button onClick={() => setActiveView("errorlab")}
              style={{
                flex: 1, padding: "8px", borderRadius: 6, cursor: "pointer",
                background: activeView === "errorlab" ? "rgba(255,138,101,0.1)" : "rgba(255,255,255,0.03)",
                border: `1px solid ${activeView === "errorlab" ? "rgba(255,138,101,0.3)" : "rgba(255,255,255,0.06)"}`,
                fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
                color: activeView === "errorlab" ? "#FF8A65" : "rgba(255,255,255,0.3)",
              }}>
              ERROR LAB
            </button>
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
                  return (
                    <button key={l.id}
                      onClick={() => { setActiveLayer(l.id); setActiveView("layers"); setSidebarOpen(false); }}
                      style={{
                        margin: "0 6px", padding: "10px 12px", width: "calc(100% - 12px)", textAlign: "left",
                        background: isA ? `rgba(${rgb(l.color)},0.12)` : "transparent",
                        border: `1px solid ${isA ? `rgba(${rgb(l.color)},0.3)` : "transparent"}`,
                        borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", gap: 8,
                        transition: "all 0.2s", opacity: hasData ? 1 : 0.4,
                      }}
                      onMouseEnter={e => { if (!isA) e.currentTarget.style.background = "rgba(255,255,255,0.04)" }}
                      onMouseLeave={e => { if (!isA) e.currentTarget.style.background = "transparent" }}
                    >
                      {/* Health dot */}
                      <div style={{ width: 8, height: 8, borderRadius: "50%", flexShrink: 0, background: health.score > 0 ? hColor : "rgba(255,255,255,0.06)", boxShadow: health.score >= 75 ? `0 0 6px ${hColor}` : "none", transition: "all 0.4s" }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontFamily: "Syne,sans-serif", fontSize: 12, fontWeight: 700, color: isA ? l.color : "rgba(255,255,255,0.6)" }}>{l.name}</div>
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
        <div style={{ flex: 1, padding: "24px 28px", overflowY: "auto" }} className="dashboard-main">
          {activeView === "layers" && (
            <>
              {blueprint.projectSummary && (
                <div style={{ padding: "12px 16px", marginBottom: 18, background: "rgba(232,197,71,0.06)", border: "1px solid rgba(232,197,71,0.14)", borderRadius: 12, fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.55)", lineHeight: 1.7 }}>
                  <span style={{ color: "#E8C547", marginRight: 10, fontSize: 10, letterSpacing: 2 }}>AEOS</span>{blueprint.projectSummary}
                </div>
              )}
              {layer && <LayerPanel layer={layer} data={data} checked={checked} onToggle={onToggle} notes={notes} onNote={onNote} answers={answers} onAnswer={onAnswer} onDeepenLayer={onDeepenLayer} projectName={name} aiToolName={config?.aiToolName} />}
            </>
          )}

          {activeView === "errorlab" && (
            <ErrorLab
              projectName={name}
              techStack={config?.techStack}
              skillLevel={config?.skillLevel}
              modelId={modelId}
              apiKey={apiKey}
            />
          )}
        </div>
      </div>
    </div>
  );
}
