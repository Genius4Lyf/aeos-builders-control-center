import { useState } from "react";
import { MODELS, AI_TOOLS, IDES, TECH_STACKS, SKILL_LEVELS, PROJECT_STAGES, TEAM_SIZES, EXAMPLES, LAYERS } from "../constants";
import { rgb } from "../utils";
import { Label, PillSelector } from "./ui";

function formatTimeAgo(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
}

export default function Onboarding({ onSubmit, error, defaultName, defaultDesc, defaultConfig, projects, onLoadProject, onDeleteProject }) {
  const [step, setStep] = useState(1);

  // Step 1: Project details
  const [name, setName] = useState(defaultName || "");
  const [desc, setDesc] = useState(defaultDesc || "");

  // Step 2: Context
  const [skillLevel, setSkillLevel] = useState(defaultConfig?.skillLevel || "guided");
  const [projectStage, setProjectStage] = useState(defaultConfig?.projectStage || "idea");
  const [teamSize, setTeamSize] = useState(defaultConfig?.teamSize || "solo");
  const [techStack, setTechStack] = useState(defaultConfig?.techStack || { frontend: "", backend: "", database: "", hosting: "" });
  const [aiTool, setAiTool] = useState(defaultConfig?.aiTool || "");
  const [ide, setIde] = useState(defaultConfig?.ide || "");

  // Step 3: Model & API Key
  const [model, setModel] = useState(() => localStorage.getItem("aeos_last_model") || "gemini");
  const [apiKey, setApiKey] = useState(() => {
    const lastModel = localStorage.getItem("aeos_last_model") || "gemini";
    const envKey = import.meta.env[`VITE_${lastModel.toUpperCase()}_API_KEY`];
    return envKey || localStorage.getItem(`aeos_key_${lastModel}`) || "";
  });
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState(false);

  function selectModel(id) {
    setModel(id);
    localStorage.setItem("aeos_last_model", id);
    const envKey = import.meta.env[`VITE_${id.toUpperCase()}_API_KEY`];
    setApiKey(envKey || localStorage.getItem(`aeos_key_${id}`) || "");
  }

  function updateApiKey(v) {
    setApiKey(v);
    localStorage.setItem(`aeos_key_${model}`, v);
  }

  function updateStack(category, value) {
    setTechStack(prev => ({ ...prev, [category]: prev[category] === value ? "" : value }));
  }

  const selectedModel = MODELS.find(m => m.id === model);
  const selectedTool = AI_TOOLS.find(t => t.id === aiTool);
  const selectedIdeObj = IDES.find(t => t.id === ide);
  const ideHasBuiltInAI = !!selectedIdeObj?.builtInAI;

  const canGoStep2 = name.trim() && desc.trim();
  const canGoStep3 = skillLevel && projectStage;

  // API key format validation
  const keyValidation = (() => {
    const key = apiKey.trim();
    if (!key) return { valid: false, message: "", severity: "" };
    if (model === "gemini") {
      if (key.length < 30) return { valid: false, message: "Key looks too short for Gemini", severity: "warning" };
      if (key.startsWith("AIza")) return { valid: true, message: "Format looks correct", severity: "success" };
      return { valid: false, message: "Gemini keys typically start with \"AIza\"", severity: "warning" };
    }
    if (model === "openai") {
      if (key.startsWith("sk-") && key.length > 20) return { valid: true, message: "Format looks correct", severity: "success" };
      if (!key.startsWith("sk-")) return { valid: false, message: "OpenAI keys start with \"sk-\"", severity: "warning" };
      return { valid: false, message: "Key looks too short", severity: "warning" };
    }
    if (model === "claude") {
      if (key.startsWith("sk-ant-") && key.length > 20) return { valid: true, message: "Format looks correct", severity: "success" };
      if (!key.startsWith("sk-ant-")) return { valid: false, message: "Claude keys start with \"sk-ant-\"", severity: "warning" };
      return { valid: false, message: "Key looks too short", severity: "warning" };
    }
    return { valid: true, message: "", severity: "" };
  })();

  const canSubmit = canGoStep2 && apiKey.trim() && !busy;

  async function go() {
    if (!canSubmit) return;
    setBusy(true);
    // Resolve AI tool name: standalone tool > IDE built-in AI > fallback
    const resolvedAiToolName = (selectedTool && aiTool !== "none")
      ? selectedTool.name
      : ideHasBuiltInAI
        ? `${selectedIdeObj.name} (built-in AI)`
        : "AI coding tool";
    const config = {
      skillLevel,
      projectStage,
      teamSize,
      techStack,
      aiTool: (aiTool && aiTool !== "none") ? aiTool : (ideHasBuiltInAI ? ide : ""),
      aiToolName: resolvedAiToolName,
      ide,
      ideName: selectedIdeObj?.name || "code editor",
    };
    await onSubmit(name.trim(), desc.trim(), model, apiKey.trim(), config);
    setBusy(false);
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 24px", position: "relative" }}>
      <div style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", background: "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(232,197,71,0.07) 0%, transparent 70%)" }} />
      <div style={{ width: "100%", maxWidth: 700, position: "relative", zIndex: 1 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 40, animation: "fadeUp 0.7s ease both" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 16, marginBottom: 18 }}>
            <div style={{ width: 56, height: 56, background: "linear-gradient(135deg,#E8C547,#FF8A65)", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 900, color: "#0A0A0F", fontFamily: "Syne,sans-serif", boxShadow: "0 0 40px rgba(232,197,71,0.35)" }}>Æ</div>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontFamily: "Syne,sans-serif", fontSize: 34, fontWeight: 800, color: "#fff", letterSpacing: 3, lineHeight: 1 }}>AEOS</div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.28)", letterSpacing: 3, marginTop: 4 }}>BUILDER'S CONTROL CENTER</div>
            </div>
          </div>
          <p style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.35)", lineHeight: 1.8, maxWidth: 520, margin: "0 auto" }}>
            Stop vibe-coding. Describe your project — AEOS generates your complete engineering blueprint across all 11 layers: planning, building, testing, deployment, and AI workflow mastery.
          </p>
        </div>

        {/* Step Indicator */}
        <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 28, animation: "fadeUp 0.7s 0.1s ease both" }}>
          {[
            { n: 1, label: "Project" },
            { n: 2, label: "Context" },
            { n: 3, label: "Generate" },
          ].map(s => (
            <button
              key={s.n}
              onClick={() => { if (s.n < step || (s.n === 2 && canGoStep2) || (s.n === 3 && canGoStep2 && canGoStep3)) setStep(s.n); }}
              style={{
                display: "flex", alignItems: "center", gap: 8, padding: "8px 16px",
                background: step === s.n ? "rgba(232,197,71,0.12)" : "rgba(255,255,255,0.03)",
                border: `1px solid ${step === s.n ? "rgba(232,197,71,0.4)" : step > s.n ? "rgba(126,232,162,0.3)" : "rgba(255,255,255,0.06)"}`,
                borderRadius: 8, cursor: "pointer", transition: "all 0.2s",
              }}
            >
              <div style={{
                width: 22, height: 22, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                background: step > s.n ? "#7EE8A2" : step === s.n ? "#E8C547" : "rgba(255,255,255,0.1)",
                fontFamily: "JetBrains Mono,monospace", fontSize: 10, fontWeight: 700,
                color: step >= s.n ? "#0A0A0F" : "rgba(255,255,255,0.3)",
              }}>
                {step > s.n ? "✓" : s.n}
              </div>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: step === s.n ? "#E8C547" : step > s.n ? "#7EE8A2" : "rgba(255,255,255,0.3)", letterSpacing: 1 }}>
                {s.label}
              </span>
            </button>
          ))}
        </div>

        {/* Saved Projects */}
        {projects?.length > 0 && step === 1 && (
          <div style={{ marginBottom: 20, animation: "fadeUp 0.5s 0.15s ease both" }}>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 3, marginBottom: 10 }}>MY PROJECTS</div>
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
              {projects.map(p => {
                const totalItems = LAYERS.reduce((s, l) => s + (p.blueprint?.layers?.[l.id]?.checklist?.length || 0), 0);
                const doneItems = LAYERS.reduce((s, l) => s + (p.blueprint?.layers?.[l.id]?.checklist?.filter((_, i) => p.checked?.[`${l.id}-${i}`]).length || 0), 0);
                const pct = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;
                const date = p.updatedAt || p.createdAt;
                const timeAgo = date ? formatTimeAgo(date) : "";
                return (
                  <div key={p.id} style={{ flex: "0 0 200px", padding: "14px 16px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, cursor: "pointer", transition: "all 0.2s", position: "relative" }}
                    onClick={() => onLoadProject(p)}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(232,197,71,0.3)"; e.currentTarget.style.background = "rgba(232,197,71,0.05)"; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
                  >
                    <button onClick={e => { e.stopPropagation(); onDeleteProject(p.id); }}
                      style={{ position: "absolute", top: 8, right: 8, width: 20, height: 20, background: "transparent", border: "none", color: "rgba(255,255,255,0.15)", cursor: "pointer", fontFamily: "JetBrains Mono,monospace", fontSize: 12, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center" }}
                      onMouseEnter={e => e.currentTarget.style.color = "#FF5A5A"}
                      onMouseLeave={e => e.currentTarget.style.color = "rgba(255,255,255,0.15)"}
                    >×</button>
                    <div style={{ fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, color: "#fff", marginBottom: 4, paddingRight: 16, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                    <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", marginBottom: 8 }}>{timeAgo}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ flex: 1, height: 3, background: "rgba(255,255,255,0.07)", borderRadius: 2 }}>
                        <div style={{ width: `${pct}%`, height: "100%", background: pct === 100 ? "#7EE8A2" : "linear-gradient(90deg,#E8C547,#FF8A65)", borderRadius: 2, transition: "width 0.4s ease" }} />
                      </div>
                      <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: pct === 100 ? "#7EE8A2" : "#E8C547", flexShrink: 0 }}>{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Card */}
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: "32px 36px", animation: "fadeUp 0.5s ease both", backdropFilter: "blur(20px)" }}>
          {error && <div style={{ marginBottom: 20, padding: "11px 14px", background: "rgba(255,50,50,0.1)", border: "1px solid rgba(255,80,80,0.2)", borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "#FF8888" }}>{error}</div>}

          {/* ─── STEP 1: Project Details ─── */}
          {step === 1 && (
            <div style={{ animation: "fadeUp 0.3s ease both" }}>
              <div style={{ marginBottom: 22 }}>
                <Label>PROJECT NAME</Label>
                <input value={name} onChange={e => setName(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && canGoStep2 && setStep(2)}
                  placeholder="e.g. NestPay, DevPulse, MindStack…" disabled={busy}
                  style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.05)", border: `1px solid ${name ? "rgba(232,197,71,0.45)" : "rgba(255,255,255,0.08)"}`, borderRadius: 10, padding: "13px 16px", fontFamily: "Syne,sans-serif", fontSize: 20, fontWeight: 700, color: "#fff", outline: "none", transition: "border-color 0.2s", caretColor: "#E8C547" }}
                />
              </div>

              <div style={{ marginBottom: 24 }}>
                <Label>WHAT ARE YOU BUILDING?</Label>
                <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={5} disabled={busy}
                  placeholder="Be specific. What problem does it solve? Who are the users? What's the core mechanic? What makes it hard? The more detail, the more precise AEOS gets."
                  style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.05)", border: `1px solid ${desc ? "rgba(79,196,207,0.4)" : "rgba(255,255,255,0.08)"}`, borderRadius: 10, padding: "13px 16px", fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: "rgba(255,255,255,0.85)", outline: "none", resize: "vertical", lineHeight: 1.7, transition: "border-color 0.2s", caretColor: "#4FC4CF" }}
                />
                <div style={{ textAlign: "right", marginTop: 5, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: desc.length > 60 ? "rgba(79,196,207,0.6)" : "rgba(255,255,255,0.18)" }}>
                  {desc.length} chars {desc.length > 60 ? "✓ good detail" : "· add more context"}
                </div>
              </div>

              {/* Examples */}
              <div style={{ marginBottom: 24 }}>
                <Label>QUICK START WITH AN EXAMPLE</Label>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {EXAMPLES.map(ex => (
                    <button key={ex.name} disabled={busy}
                      onClick={() => { setName(ex.name); setDesc(ex.desc); }}
                      style={{ flex: "1 1 180px", padding: "12px 14px", background: name === ex.name ? "rgba(232,197,71,0.1)" : "rgba(255,255,255,0.03)", border: `1px solid ${name === ex.name ? "rgba(232,197,71,0.35)" : "rgba(255,255,255,0.08)"}`, borderRadius: 10, cursor: "pointer", transition: "all 0.2s", textAlign: "left" }}
                      onMouseEnter={e => { if (name !== ex.name) { e.currentTarget.style.borderColor = "rgba(232,197,71,0.2)"; e.currentTarget.style.background = "rgba(255,255,255,0.05)"; } }}
                      onMouseLeave={e => { if (name !== ex.name) { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; } }}>
                      <div style={{ fontFamily: "Syne,sans-serif", fontSize: 12, fontWeight: 700, color: name === ex.name ? "#E8C547" : "rgba(255,255,255,0.6)", marginBottom: 4 }}>{ex.name}</div>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", lineHeight: 1.5, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{ex.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <button onClick={() => setStep(2)} disabled={!canGoStep2}
                style={{ width: "100%", padding: "14px", background: canGoStep2 ? "linear-gradient(135deg,#E8C547,#FF8A65)" : "rgba(255,255,255,0.06)", border: "none", borderRadius: 12, fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: canGoStep2 ? "#0A0A0F" : "rgba(255,255,255,0.22)", cursor: canGoStep2 ? "pointer" : "not-allowed", transition: "all 0.3s", letterSpacing: 2 }}>
                NEXT: SET YOUR CONTEXT →
              </button>
            </div>
          )}

          {/* ─── STEP 2: Context ─── */}
          {step === 2 && (
            <div style={{ animation: "fadeUp 0.3s ease both" }}>
              {/* Skill Level */}
              <div style={{ marginBottom: 24 }}>
                <Label>YOUR EXPERIENCE LEVEL</Label>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {SKILL_LEVELS.map(sl => (
                    <button key={sl.id} onClick={() => setSkillLevel(sl.id)}
                      style={{
                        flex: "1 1 180px", padding: "14px", borderRadius: 12, cursor: "pointer", textAlign: "left",
                        background: skillLevel === sl.id ? "rgba(232,197,71,0.12)" : "rgba(255,255,255,0.03)",
                        border: `1px solid ${skillLevel === sl.id ? "#E8C547" : "rgba(255,255,255,0.08)"}`,
                        transition: "all 0.2s",
                      }}>
                      <div style={{ fontSize: 20, marginBottom: 6 }}>{sl.icon}</div>
                      <div style={{ fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: skillLevel === sl.id ? "#fff" : "rgba(255,255,255,0.6)", marginBottom: 4 }}>{sl.name}</div>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: skillLevel === sl.id ? "#E8C547" : "rgba(255,255,255,0.25)", lineHeight: 1.5 }}>{sl.tag}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Project Stage + Team Size row */}
              <div style={{ display: "flex", gap: 20, marginBottom: 24, flexWrap: "wrap" }}>
                <div style={{ flex: "1 1 220px" }}>
                  <Label>PROJECT STAGE</Label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {PROJECT_STAGES.map(ps => (
                      <button key={ps.id} onClick={() => setProjectStage(ps.id)}
                        style={{
                          padding: "10px 14px", borderRadius: 8, cursor: "pointer", textAlign: "left",
                          background: projectStage === ps.id ? "rgba(126,232,162,0.1)" : "rgba(255,255,255,0.03)",
                          border: `1px solid ${projectStage === ps.id ? "rgba(126,232,162,0.4)" : "rgba(255,255,255,0.06)"}`,
                          fontFamily: "JetBrains Mono,monospace", fontSize: 11,
                          color: projectStage === ps.id ? "#7EE8A2" : "rgba(255,255,255,0.5)",
                          transition: "all 0.2s", display: "flex", justifyContent: "space-between", alignItems: "center",
                        }}>
                        <span>{ps.name}</span>
                        <span style={{ fontSize: 9, color: "rgba(255,255,255,0.2)" }}>{ps.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ flex: "0 0 160px" }}>
                  <Label>TEAM SIZE</Label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {TEAM_SIZES.map(ts => (
                      <button key={ts.id} onClick={() => setTeamSize(ts.id)}
                        style={{
                          padding: "10px 14px", borderRadius: 8, cursor: "pointer", textAlign: "left",
                          background: teamSize === ts.id ? "rgba(79,196,207,0.1)" : "rgba(255,255,255,0.03)",
                          border: `1px solid ${teamSize === ts.id ? "rgba(79,196,207,0.4)" : "rgba(255,255,255,0.06)"}`,
                          fontFamily: "JetBrains Mono,monospace", fontSize: 11,
                          color: teamSize === ts.id ? "#4FC4CF" : "rgba(255,255,255,0.5)",
                          transition: "all 0.2s",
                        }}>
                        {ts.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tech Stack */}
              <div style={{ marginBottom: 24 }}>
                <Label>TECH STACK <span style={{ color: "rgba(255,255,255,0.15)", fontWeight: 400 }}>· select what you're using</span></Label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  {Object.entries(TECH_STACKS).map(([cat, { label, options }]) => (
                    <div key={cat}>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginBottom: 8 }}>{label.toUpperCase()}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        {options.map(opt => (
                          <button key={opt.id} onClick={() => updateStack(cat, opt.name)}
                            style={{
                              padding: "5px 10px", borderRadius: 6, cursor: "pointer",
                              background: techStack[cat] === opt.name ? "rgba(232,197,71,0.12)" : "rgba(255,255,255,0.03)",
                              border: `1px solid ${techStack[cat] === opt.name ? "rgba(232,197,71,0.4)" : "rgba(255,255,255,0.06)"}`,
                              fontFamily: "JetBrains Mono,monospace", fontSize: 10,
                              color: techStack[cat] === opt.name ? "#E8C547" : "rgba(255,255,255,0.4)",
                              transition: "all 0.2s",
                            }}>
                            {opt.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* IDE / Code Editor */}
              <div style={{ marginBottom: 24 }}>
                <Label>YOUR CODE EDITOR <span style={{ color: "rgba(255,255,255,0.15)", fontWeight: 400 }}>· where do you write code?</span></Label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {IDES.map(t => (
                    <button key={t.id} onClick={() => {
                      const newIde = ide === t.id ? "" : t.id;
                      setIde(newIde);
                      // If deselecting or selecting non-AI IDE, clear "none" AI tool choice
                      if (!newIde || !t.builtInAI) {
                        if (aiTool === "none") setAiTool("");
                      }
                    }}
                      style={{
                        padding: "10px 14px", borderRadius: 10, cursor: "pointer",
                        background: ide === t.id ? `rgba(${rgb(t.color)},0.12)` : "rgba(255,255,255,0.03)",
                        border: `1px solid ${ide === t.id ? t.color : "rgba(255,255,255,0.06)"}`,
                        transition: "all 0.2s", display: "flex", alignItems: "center", gap: 8,
                      }}>
                      <span style={{ fontSize: 16, color: ide === t.id ? t.color : "rgba(255,255,255,0.3)" }}>{t.icon}</span>
                      <div style={{ textAlign: "left" }}>
                        <div style={{ fontFamily: "Syne,sans-serif", fontSize: 11, fontWeight: 700, color: ide === t.id ? "#fff" : "rgba(255,255,255,0.5)", display: "flex", alignItems: "center", gap: 6 }}>
                          {t.name}
                          {t.builtInAI && <span style={{ padding: "1px 5px", borderRadius: 3, background: "rgba(126,232,162,0.12)", border: "1px solid rgba(126,232,162,0.25)", fontFamily: "JetBrains Mono,monospace", fontSize: 7, color: "#7EE8A2", letterSpacing: 1 }}>AI BUILT-IN</span>}
                        </div>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)" }}>{t.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
                {ideHasBuiltInAI && (
                  <div style={{ marginTop: 8, padding: "8px 12px", background: "rgba(126,232,162,0.06)", border: "1px solid rgba(126,232,162,0.15)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(126,232,162,0.7)", lineHeight: 1.6 }}>
                    {selectedIdeObj.name} has built-in AI — AEOS will generate setup and prompts for it. You can also pick a standalone AI tool below if you use one alongside it.
                  </div>
                )}
              </div>

              {/* AI Coding Tool */}
              <div style={{ marginBottom: 28 }}>
                <Label>
                  {ideHasBuiltInAI ? "STANDALONE AI TOOL" : "YOUR AI CODING TOOL"}
                  {" "}<span style={{ color: "rgba(255,255,255,0.15)", fontWeight: 400 }}>
                    {ideHasBuiltInAI ? "· use anything alongside your editor?" : "· what do you build with?"}
                  </span>
                </Label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {AI_TOOLS.filter(t => !ideHasBuiltInAI ? t.id !== "none" : true).map(t => (
                    <button key={t.id} onClick={() => setAiTool(aiTool === t.id ? "" : t.id)}
                      style={{
                        padding: "10px 14px", borderRadius: 10, cursor: "pointer",
                        background: aiTool === t.id ? `rgba(${rgb(t.color)},0.12)` : "rgba(255,255,255,0.03)",
                        border: `1px solid ${aiTool === t.id ? t.color : "rgba(255,255,255,0.06)"}`,
                        transition: "all 0.2s", display: "flex", alignItems: "center", gap: 8,
                      }}>
                      <span style={{ fontSize: 16, color: aiTool === t.id ? t.color : "rgba(255,255,255,0.3)" }}>{t.icon}</span>
                      <div style={{ textAlign: "left" }}>
                        <div style={{ fontFamily: "Syne,sans-serif", fontSize: 11, fontWeight: 700, color: aiTool === t.id ? "#fff" : "rgba(255,255,255,0.5)" }}>{t.name}</div>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)" }}>{t.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", gap: 12 }}>
                <button onClick={() => setStep(1)}
                  style={{ padding: "14px 20px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.4)", cursor: "pointer", letterSpacing: 2 }}>
                  ← BACK
                </button>
                <button onClick={() => setStep(3)} disabled={!canGoStep3}
                  style={{ flex: 1, padding: "14px", background: canGoStep3 ? "linear-gradient(135deg,#E8C547,#FF8A65)" : "rgba(255,255,255,0.06)", border: "none", borderRadius: 12, fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: canGoStep3 ? "#0A0A0F" : "rgba(255,255,255,0.22)", cursor: canGoStep3 ? "pointer" : "not-allowed", transition: "all 0.3s", letterSpacing: 2 }}>
                  NEXT: CONNECT AI →
                </button>
              </div>
            </div>
          )}

          {/* ─── STEP 3: Model & Generate ─── */}
          {step === 3 && (
            <div style={{ animation: "fadeUp 0.3s ease both" }}>
              {/* Summary */}
              <div style={{ padding: "14px 18px", marginBottom: 24, background: "rgba(232,197,71,0.06)", border: "1px solid rgba(232,197,71,0.14)", borderRadius: 12 }}>
                <div style={{ fontFamily: "Syne,sans-serif", fontSize: 16, fontWeight: 700, color: "#fff", marginBottom: 6 }}>{name}</div>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.4)", lineHeight: 1.6 }}>
                  {desc.slice(0, 120)}{desc.length > 120 ? "…" : ""}
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                  {[
                    SKILL_LEVELS.find(s => s.id === skillLevel)?.name,
                    PROJECT_STAGES.find(s => s.id === projectStage)?.name,
                    TEAM_SIZES.find(s => s.id === teamSize)?.name,
                    techStack.frontend, techStack.backend, techStack.database, techStack.hosting,
                    selectedIdeObj?.name,
                    (aiTool && aiTool !== "none") ? (AI_TOOLS.find(t => t.id === aiTool)?.name) : (ideHasBuiltInAI ? `${selectedIdeObj?.name} AI` : null),
                  ].filter(Boolean).map((tag, i) => (
                    <span key={i} style={{ padding: "3px 8px", background: "rgba(255,255,255,0.06)", borderRadius: 4, fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.35)", letterSpacing: 1 }}>{tag}</span>
                  ))}
                </div>
              </div>

              {/* Model Selector */}
              <div style={{ marginBottom: 22 }}>
                <Label>AI MODEL FOR BLUEPRINT GENERATION</Label>
                <div style={{ display: "flex", gap: 8 }}>
                  {MODELS.map(m => (
                    <button key={m.id} onClick={() => selectModel(m.id)} disabled={busy}
                      style={{ flex: 1, padding: "12px 10px", background: model === m.id ? `rgba(${rgb(m.color)},0.15)` : "rgba(255,255,255,0.04)", border: `1px solid ${model === m.id ? m.color : "rgba(255,255,255,0.08)"}`, borderRadius: 10, cursor: "pointer", transition: "all 0.25s", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, boxShadow: model === m.id ? `0 0 20px rgba(${rgb(m.color)},0.15)` : "none" }}>
                      <span style={{ fontSize: 18, lineHeight: 1, color: model === m.id ? m.color : "rgba(255,255,255,0.4)", transition: "color 0.2s" }}>{m.icon}</span>
                      <span style={{ fontFamily: "Syne,sans-serif", fontSize: 12, fontWeight: 700, color: model === m.id ? "#fff" : "rgba(255,255,255,0.5)", transition: "color 0.2s" }}>{m.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* API Key */}
              <div style={{ marginBottom: 28 }}>
                <Label>{selectedModel?.full?.toUpperCase()} API KEY
                  {model === "gemini" && <span style={{ color: "rgba(255,255,255,0.12)", fontWeight: 400 }}> · aistudio.google.com/apikey</span>}
                  {model === "openai" && <span style={{ color: "rgba(255,255,255,0.12)", fontWeight: 400 }}> · platform.openai.com/api-keys</span>}
                  {model === "claude" && <span style={{ color: "rgba(255,255,255,0.12)", fontWeight: 400 }}> · console.anthropic.com/settings/keys</span>}
                </Label>
                {import.meta.env[`VITE_${selectedModel?.id?.toUpperCase()}_API_KEY`] ? (
                  <div style={{ width: "100%", boxSizing: "border-box", background: `rgba(${rgb(selectedModel?.color || "#4FC4CF")},0.1)`, border: `1px solid rgba(${rgb(selectedModel?.color || "#4FC4CF")},0.3)`, borderRadius: 10, padding: "14px 16px", fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: selectedModel?.color || "#4FC4CF", display: "flex", alignItems: "center", gap: 10 }}>
                    ✓ API Key loaded from environment
                  </div>
                ) : (
                  <>
                    <div style={{ position: "relative" }}>
                      <input value={apiKey} onChange={e => updateApiKey(e.target.value)} onKeyDown={e => e.key === "Enter" && go()}
                        type={showKey ? "text" : "password"} placeholder={`Paste your ${selectedModel?.name} API key…`} disabled={busy}
                        style={{
                          width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.05)",
                          border: `1px solid ${
                            apiKey
                              ? keyValidation.severity === "success" ? "rgba(126,232,162,0.4)"
                              : keyValidation.severity === "warning" ? "rgba(255,179,71,0.4)"
                              : `rgba(${rgb(selectedModel?.color || "#fff")},0.4)`
                              : "rgba(255,255,255,0.08)"
                          }`,
                          borderRadius: 10, padding: "13px 50px 13px 16px", fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: "rgba(255,255,255,0.85)", outline: "none", transition: "border-color 0.2s",
                        }}
                      />
                      <button onClick={() => setShowKey(!showKey)}
                        style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", padding: 4, cursor: "pointer", fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.3)" }}>
                        {showKey ? "HIDE" : "SHOW"}
                      </button>
                    </div>
                    <div style={{ marginTop: 6, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.18)" }}>Stored locally · never sent anywhere except {selectedModel?.name}</div>
                      {keyValidation.message && (
                        <div style={{
                          fontFamily: "JetBrains Mono,monospace", fontSize: 10, letterSpacing: 0.5,
                          color: keyValidation.severity === "success" ? "#7EE8A2" : "#FFB347",
                          display: "flex", alignItems: "center", gap: 4,
                        }}>
                          {keyValidation.severity === "success" ? "✓" : "⚠"} {keyValidation.message}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              <div style={{ display: "flex", gap: 12 }}>
                <button onClick={() => setStep(2)}
                  style={{ padding: "14px 20px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.4)", cursor: "pointer", letterSpacing: 2 }}>
                  ← BACK
                </button>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                  <button onClick={go} disabled={!canSubmit}
                    style={{ width: "100%", padding: "16px", background: !canSubmit ? "rgba(255,255,255,0.06)" : "linear-gradient(135deg,#E8C547 0%,#FF8A65 100%)", border: "none", borderRadius: 12, fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: !canSubmit ? "rgba(255,255,255,0.22)" : "#0A0A0F", cursor: !canSubmit ? "not-allowed" : "pointer", transition: "all 0.3s", boxShadow: canSubmit ? "0 0 30px rgba(232,197,71,0.25)" : "none", letterSpacing: 2, display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
                    {busy
                      ? <><span style={{ display: "inline-block", animation: "spin 1s linear infinite", fontSize: 16 }}>◌</span> ANALYZING ACROSS 11 LAYERS…</>
                      : "GENERATE MY BLUEPRINT →"}
                  </button>
                  {canSubmit && keyValidation.severity === "warning" && (
                    <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "#FFB347", textAlign: "center" }}>
                      ⚠ Key format may be incorrect — generation might fail
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
