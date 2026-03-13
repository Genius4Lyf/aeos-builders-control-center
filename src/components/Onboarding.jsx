import { useState, useRef, useEffect } from "react";
import { MODELS, AI_TOOLS, IDES, TECH_STACKS, SKILL_LEVELS, PROJECT_STAGES, TEAM_SIZES, EXAMPLES, LAYERS, PLATFORMS } from "../constants";
import { rgb } from "../utils";
import { buildStackRecommendPrompt } from "../prompts";
import { BrandIcon } from "./icons";

// Look up tech stack ID from name (for BrandIcon in AI recommendations)
function findStackId(cat, name) {
  if (!name) return null;
  const opts = TECH_STACKS[cat]?.options;
  if (!opts) return null;
  const n = name.toLowerCase();
  const match = opts.find(o => o.name.toLowerCase() === n || o.id === n);
  return match?.id || null;
}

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

// ─── Reusable micro-components ────────────────────────────────────

function Pill({ selected, color, onClick, children, style: extra }) {
  const c = color || "#E8C547";
  return (
    <button onClick={onClick} style={{
      padding: "6px 12px", borderRadius: 6, cursor: "pointer", whiteSpace: "nowrap",
      background: selected ? `rgba(${rgb(c)},0.15)` : "rgba(255,255,255,0.03)",
      border: `1px solid ${selected ? c : "rgba(255,255,255,0.06)"}`,
      fontFamily: "JetBrains Mono,monospace", fontSize: 10,
      color: selected ? c : "rgba(255,255,255,0.4)",
      transition: "all 0.2s", ...extra,
    }}>
      {children}
    </button>
  );
}

function SectionLabel({ children }) {
  return (
    <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginBottom: 8, fontWeight: 600 }}>
      {children}
    </div>
  );
}

function Card({ children, style: extra }) {
  return (
    <div style={{ padding: "16px 18px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 12, ...extra }}>
      {children}
    </div>
  );
}

function StackDropdown({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function close(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const selected = options.find(o => o.name === value);

  return (
    <div ref={ref} style={{ flex: "1 1 0", position: "relative" }}>
      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)", letterSpacing: 1, marginBottom: 4 }}>{label}</div>
      <button onClick={() => setOpen(!open)} style={{
        width: "100%", boxSizing: "border-box", padding: "8px 28px 8px 10px", borderRadius: 6, cursor: "pointer", textAlign: "left",
        background: value ? "rgba(232,197,71,0.08)" : "rgba(255,255,255,0.03)",
        border: `1px solid ${open ? "rgba(232,197,71,0.4)" : value ? "rgba(232,197,71,0.25)" : "rgba(255,255,255,0.06)"}`,
        fontFamily: "JetBrains Mono,monospace", fontSize: 10,
        color: value ? "#E8C547" : "rgba(255,255,255,0.3)",
        transition: "all 0.2s", position: "relative",
      }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          {selected && <BrandIcon id={selected.id} size={14} color="#E8C547" />}
          {selected?.name || "Select..."}
        </span>
        <span style={{ position: "absolute", right: 8, top: "50%", transform: `translateY(-50%) rotate(${open ? "180deg" : "0"})`, fontSize: 8, color: "rgba(255,255,255,0.2)", transition: "transform 0.2s" }}>▼</span>
      </button>
      {open && (
        <div style={{
          position: "absolute", top: "100%", left: 0, right: 0, marginTop: 4, zIndex: 50,
          background: "rgba(15,15,25,0.98)", border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 8, overflow: "hidden", boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
          backdropFilter: "blur(12px)", maxHeight: 220, overflowY: "auto",
        }}>
          {value && (
            <button onClick={() => { onChange(""); setOpen(false); }} style={{
              width: "100%", padding: "7px 12px", border: "none", borderBottom: "1px solid rgba(255,255,255,0.04)", cursor: "pointer", textAlign: "left",
              background: "transparent", fontFamily: "JetBrains Mono,monospace", fontSize: 9,
              color: "rgba(255,255,255,0.2)", transition: "all 0.15s",
            }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.04)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}>
              Clear selection
            </button>
          )}
          {options.map(opt => {
            const isSelected = opt.name === value;
            return (
              <button key={opt.id} onClick={() => { onChange(opt.name); setOpen(false); }} style={{
                width: "100%", padding: "8px 12px", border: "none", cursor: "pointer", textAlign: "left",
                background: isSelected ? "rgba(232,197,71,0.1)" : "transparent",
                fontFamily: "JetBrains Mono,monospace", fontSize: 10,
                color: isSelected ? "#E8C547" : "rgba(255,255,255,0.6)",
                transition: "all 0.15s", display: "flex", alignItems: "center", justifyContent: "space-between",
              }}
                onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = "rgba(255,255,255,0.05)"; }}
                onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = "transparent"; }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <BrandIcon id={opt.id} size={14} color={isSelected ? "#E8C547" : "rgba(255,255,255,0.4)"} />
                  {opt.name}
                </span>
                {isSelected && <span style={{ fontSize: 9, color: "#E8C547" }}>✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────

export default function Onboarding({ onSubmit, error, defaultName, defaultDesc, defaultConfig, projects, onLoadProject, onDeleteProject }) {
  const [step, setStep] = useState(1);

  const [name, setName] = useState(defaultName || "");
  const [desc, setDesc] = useState(defaultDesc || "");
  const [skillLevel, setSkillLevel] = useState(defaultConfig?.skillLevel || "guided");
  const [projectStage, setProjectStage] = useState(defaultConfig?.projectStage || "idea");
  const [teamSize, setTeamSize] = useState(defaultConfig?.teamSize || "solo");
  const [techStack, setTechStack] = useState(defaultConfig?.techStack || { frontend: "", backend: "", database: "", hosting: "" });
  const [aiTool, setAiTool] = useState(defaultConfig?.aiTool || "");
  const [ide, setIde] = useState(defaultConfig?.ide || "");
  const [model, setModel] = useState(() => localStorage.getItem("aeos_last_model") || "gemini");
  const [apiKey, setApiKey] = useState(() => {
    const lastModel = localStorage.getItem("aeos_last_model") || "gemini";
    const envKey = import.meta.env[`VITE_${lastModel.toUpperCase()}_API_KEY`];
    return envKey || localStorage.getItem(`aeos_key_${lastModel}`) || "";
  });
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(null);
  const [hoveredExample, setHoveredExample] = useState(null);

  // AI Stack Recommender
  const [showStackModal, setShowStackModal] = useState(false);
  const [stackPlatform, setStackPlatform] = useState("web");
  const [stackLoading, setStackLoading] = useState(false);
  const [stackResult, setStackResult] = useState(null);
  const [stackError, setStackError] = useState(null);
  const [swappedAlts, setSwappedAlts] = useState({});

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

  const selectedModel = MODELS.find(m => m.id === model);
  const selectedTool = AI_TOOLS.find(t => t.id === aiTool);
  const selectedIdeObj = IDES.find(t => t.id === ide);
  const ideHasBuiltInAI = !!selectedIdeObj?.builtInAI;

  const canGoStep2 = name.trim() && desc.trim();
  const hasApiKey = !!apiKey.trim() || !!import.meta.env[`VITE_${model.toUpperCase()}_API_KEY`];
  const canGoStep3 = skillLevel && projectStage && hasApiKey;
  const canSubmit = canGoStep2 && hasApiKey && !busy;

  const keyValidation = (() => {
    const key = apiKey.trim();
    if (!key) return { valid: false, message: "", severity: "" };
    if (model === "gemini") {
      if (key.length < 30) return { valid: false, message: "Too short", severity: "warning" };
      if (key.startsWith("AIza")) return { valid: true, message: "Looks good", severity: "success" };
      return { valid: false, message: "Should start with \"AIza\"", severity: "warning" };
    }
    if (model === "openai") {
      if (key.startsWith("sk-") && key.length > 20) return { valid: true, message: "Looks good", severity: "success" };
      if (!key.startsWith("sk-")) return { valid: false, message: "Should start with \"sk-\"", severity: "warning" };
      return { valid: false, message: "Too short", severity: "warning" };
    }
    if (model === "claude") {
      if (key.startsWith("sk-ant-") && key.length > 20) return { valid: true, message: "Looks good", severity: "success" };
      if (!key.startsWith("sk-ant-")) return { valid: false, message: "Should start with \"sk-ant-\"", severity: "warning" };
      return { valid: false, message: "Too short", severity: "warning" };
    }
    return { valid: true, message: "", severity: "" };
  })();

  const resolvedAiToolName = (selectedTool && aiTool !== "none")
    ? selectedTool.name
    : ideHasBuiltInAI
      ? `${selectedIdeObj.name} (built-in AI)`
      : "AI coding tool";

  async function go() {
    if (!canSubmit) return;
    setBusy(true);
    const config = {
      skillLevel, projectStage, teamSize, techStack,
      aiTool: (aiTool && aiTool !== "none") ? aiTool : (ideHasBuiltInAI ? ide : ""),
      aiToolName: resolvedAiToolName,
      ide, ideName: selectedIdeObj?.name || "code editor",
    };
    await onSubmit(name.trim(), desc.trim(), model, apiKey.trim(), config);
    setBusy(false);
  }

  async function recommendStack() {
    if (!name.trim() || !desc.trim()) return;
    setStackLoading(true);
    setStackError(null);
    setStackResult(null);
    setSwappedAlts({});

    const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;
    if (!openaiKey) {
      setStackError("OpenAI API key not configured. Please set VITE_OPENAI_API_KEY.");
      setStackLoading(false);
      return;
    }

    const systemPrompt = buildStackRecommendPrompt({
      projectName: name.trim(),
      projectDesc: desc.trim(),
      platform: stackPlatform,
    });

    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: "gpt-4o", max_tokens: 2048, temperature: 0, seed: 42,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Recommend the best tech stack for "${name.trim()}": ${desc.trim()}` }
          ]
        })
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error.message);
      const text = d.choices?.[0]?.message?.content || "";
      if (!text) throw new Error("No response from AI");
      const parsed = JSON.parse(text.replace(/```json\s*|```\s*/g, "").trim());
      if (!parsed.recommendations) throw new Error("Invalid response format");
      setStackResult(parsed);
    } catch (e) {
      setStackError(e.message);
    }
    setStackLoading(false);
  }

  function applyStackRecommendations() {
    if (!stackResult?.recommendations) return;
    const recs = stackResult.recommendations;
    const alts = stackResult.alternatives || {};
    setTechStack({
      frontend: (swappedAlts.frontend ? alts.frontend?.pick : recs.frontend?.pick) || "",
      backend: (swappedAlts.backend ? alts.backend?.pick : recs.backend?.pick) || "",
      database: (swappedAlts.database ? alts.database?.pick : recs.database?.pick) || "",
      hosting: (swappedAlts.hosting ? alts.hosting?.pick : recs.hosting?.pick) || "",
    });
    setShowStackModal(false);
    setStackResult(null);
    setSwappedAlts({});
  }

  // ─── Step indicator (shared) ────────────────────────────────────
  const stepIndicator = (
    <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 24 }}>
      {[{ n: 1, label: "Project" }, { n: 2, label: "Context" }, { n: 3, label: "Review" }].map(s => (
        <button key={s.n}
          onClick={() => { if (s.n < step || (s.n === 2 && canGoStep2) || (s.n === 3 && canGoStep2 && canGoStep3)) setStep(s.n); }}
          style={{
            display: "flex", alignItems: "center", gap: 6, padding: "5px 14px",
            background: step === s.n ? "rgba(232,197,71,0.12)" : "transparent",
            border: `1px solid ${step === s.n ? "rgba(232,197,71,0.4)" : step > s.n ? "rgba(126,232,162,0.25)" : "rgba(255,255,255,0.05)"}`,
            borderRadius: 8, cursor: "pointer", transition: "all 0.2s",
          }}>
          <div style={{
            width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
            background: step > s.n ? "#7EE8A2" : step === s.n ? "#E8C547" : "rgba(255,255,255,0.08)",
            fontFamily: "JetBrains Mono,monospace", fontSize: 8, fontWeight: 700,
            color: step >= s.n ? "#0A0A0F" : "rgba(255,255,255,0.25)",
          }}>
            {step > s.n ? "✓" : s.n}
          </div>
          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: step === s.n ? "#E8C547" : step > s.n ? "#7EE8A2" : "rgba(255,255,255,0.25)", letterSpacing: 1 }}>
            {s.label}
          </span>
        </button>
      ))}
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 5vw", position: "relative" }}>
      <div style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", background: "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(232,197,71,0.06) 0%, transparent 70%)" }} />

      <div style={{ width: "100%", maxWidth: "80vw", position: "relative", zIndex: 1, animation: "fadeUp 0.5s ease both" }}>

        {/* Hero — persistent logo + tagline above all steps */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16, maxWidth: 680, margin: "0 auto 16px" }}>
          <div style={{ width: 44, height: 44, background: "linear-gradient(135deg,#E8C547,#FF8A65)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 900, color: "#0A0A0F", fontFamily: "Syne,sans-serif", boxShadow: "0 0 30px rgba(232,197,71,0.25)", flexShrink: 0 }}>Æ</div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <span style={{ fontFamily: "Syne,sans-serif", fontSize: 24, fontWeight: 800, color: "#fff", letterSpacing: 3 }}>AEOS</span>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)", letterSpacing: 3 }}>BUILDER'S CONTROL CENTER</span>
            </div>
            <p style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", lineHeight: 1.6, margin: "4px 0 0" }}>
              Stop vibe-coding. Describe your project and get a complete engineering blueprint across 11 layers.
            </p>
          </div>
        </div>

        {stepIndicator}

        {error && <div style={{ marginBottom: 16, padding: "10px 14px", background: "rgba(255,50,50,0.1)", border: "1px solid rgba(255,80,80,0.2)", borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "#FF8888", maxWidth: 600, margin: "0 auto 16px" }}>{error}</div>}

        {/* ════════════════════════════════════════════════════════════════
            STEP 1: PROJECT
            ════════════════════════════════════════════════════════════════ */}
        {step === 1 && (
          <>
            <div style={{ maxWidth: 680, margin: "0 auto", animation: "fadeUp 0.4s ease both" }}>

              {/* Saved projects — horizontal cards */}
              {projects?.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                  <SectionLabel>MY PROJECTS</SectionLabel>
                  <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
                    {projects.map(p => {
                      const totalItems = LAYERS.reduce((s, l) => s + (p.blueprint?.layers?.[l.id]?.buildSteps?.length || p.blueprint?.layers?.[l.id]?.checklist?.length || 0), 0);
                      const doneItems = LAYERS.reduce((s, l) => {
                        const count = p.blueprint?.layers?.[l.id]?.buildSteps?.length || p.blueprint?.layers?.[l.id]?.checklist?.length || 0;
                        return s + Array.from({ length: count }).filter((_, i) => p.checked?.[`${l.id}-${i}`]).length;
                      }, 0);
                      const pct = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;
                      const isConfirming = confirmingDelete === p.id;
                      const stackTags = [p.config?.techStack?.frontend, p.config?.techStack?.backend].filter(Boolean);
                      const modelObj = MODELS.find(m => m.id === p.modelId);
                      return (
                        <div key={p.id} onClick={() => !isConfirming && onLoadProject(p)}
                          style={{
                            flex: "0 0 auto", minWidth: 170, maxWidth: 220, padding: "12px 14px",
                            background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10,
                            cursor: isConfirming ? "default" : "pointer", transition: "all 0.2s", position: "relative",
                            borderLeft: `3px solid ${modelObj?.color || "rgba(255,255,255,0.1)"}`,
                          }}
                          onMouseEnter={e => { if (!isConfirming) e.currentTarget.style.borderColor = `rgba(${rgb(modelObj?.color || "#E8C547")},0.4)`; e.currentTarget.style.borderLeftColor = modelObj?.color || "#E8C547"; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)"; e.currentTarget.style.borderLeftColor = modelObj?.color || "rgba(255,255,255,0.1)"; }}>

                          {/* Top row: name + delete */}
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                            <div style={{ fontFamily: "Syne,sans-serif", fontSize: 12, fontWeight: 700, color: "#fff", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                            {isConfirming ? (
                              <div onClick={e => e.stopPropagation()} style={{ display: "flex", gap: 3, flexShrink: 0, animation: "fadeUp 0.15s ease both" }}>
                                <button onClick={() => { onDeleteProject(p.id); setConfirmingDelete(null); }}
                                  style={{ padding: "2px 6px", borderRadius: 4, cursor: "pointer", background: "rgba(255,90,90,0.15)", border: "1px solid rgba(255,90,90,0.35)", fontFamily: "JetBrains Mono,monospace", fontSize: 7, color: "#FF5A5A", letterSpacing: 1 }}>
                                  DELETE
                                </button>
                                <button onClick={(e) => { e.stopPropagation(); setConfirmingDelete(null); }}
                                  style={{ padding: "2px 6px", borderRadius: 4, cursor: "pointer", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", fontFamily: "JetBrains Mono,monospace", fontSize: 7, color: "rgba(255,255,255,0.3)", letterSpacing: 1 }}>
                                  NO
                                </button>
                              </div>
                            ) : (
                              <button onClick={e => { e.stopPropagation(); setConfirmingDelete(p.id); }}
                                title="Delete project"
                                style={{ background: "none", border: "none", color: "rgba(255,255,255,0.08)", cursor: "pointer", padding: 2, display: "flex", alignItems: "center", transition: "color 0.2s", flexShrink: 0 }}
                                onMouseEnter={e => e.currentTarget.style.color = "#FF5A5A"}
                                onMouseLeave={e => e.currentTarget.style.color = "rgba(255,255,255,0.08)"}>
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                              </button>
                            )}
                          </div>

                          {/* Progress bar */}
                          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                            <div style={{ flex: 1, height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 2 }}>
                              <div style={{ width: `${pct}%`, height: "100%", background: pct === 100 ? "#7EE8A2" : "#E8C547", borderRadius: 2, transition: "width 0.3s" }} />
                            </div>
                            <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: pct === 100 ? "#7EE8A2" : "#E8C547", fontWeight: 600 }}>{pct}%</span>
                          </div>

                          {/* Meta row: time + stack tags */}
                          <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                            <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)" }}>{formatTimeAgo(p.updatedAt || p.createdAt)}</span>
                            {stackTags.map((t, i) => (
                              <span key={i} style={{ padding: "1px 5px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 3, fontFamily: "JetBrains Mono,monospace", fontSize: 7, color: "rgba(255,255,255,0.2)" }}>{t}</span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Main form card */}
              <Card style={{ padding: "24px 28px", background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, marginBottom: 0 }}>
                {/* Project name */}
                <div style={{ marginBottom: 16 }}>
                  <SectionLabel>PROJECT NAME</SectionLabel>
                  <input value={name} onChange={e => setName(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && canGoStep2 && setStep(2)}
                    placeholder="e.g. StudyBuddy, SplitEasy, FitLog…" disabled={busy}
                    style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.04)", border: `1px solid ${name ? "rgba(232,197,71,0.4)" : "rgba(255,255,255,0.06)"}`, borderRadius: 10, padding: "12px 16px", fontFamily: "Syne,sans-serif", fontSize: 18, fontWeight: 700, color: "#fff", outline: "none", transition: "border-color 0.2s", caretColor: "#E8C547" }}
                  />
                </div>

                {/* Description */}
                <div style={{ marginBottom: 14 }}>
                  <SectionLabel>WHAT ARE YOU BUILDING?</SectionLabel>
                  <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={4} disabled={busy}
                    placeholder="Be specific. What problem does it solve? Who are the users? What's the core feature? The more detail you give, the more precise your blueprint will be."
                    style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.04)", border: `1px solid ${desc ? "rgba(79,196,207,0.35)" : "rgba(255,255,255,0.06)"}`, borderRadius: 10, padding: "12px 16px", fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.85)", outline: "none", resize: "none", lineHeight: 1.7, transition: "border-color 0.2s", caretColor: "#4FC4CF" }}
                  />
                  <div style={{ textAlign: "right", marginTop: 4, fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: desc.length > 60 ? "rgba(79,196,207,0.6)" : "rgba(255,255,255,0.15)" }}>
                    {desc.length} chars {desc.length > 60 ? "✓ good detail" : "· add more context"}
                  </div>
                </div>

                {/* Example chips + Next button — single row */}
                <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 5, flex: 1, minWidth: 0, flexWrap: "wrap" }}>
                    <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)", letterSpacing: 1, flexShrink: 0 }}>TRY:</span>
                    {EXAMPLES.map(ex => (
                      <button key={ex.name} disabled={busy}
                        onClick={() => { setName(ex.name); setDesc(ex.desc); setHoveredExample(null); }}
                        onMouseEnter={() => setHoveredExample(ex.name)}
                        onMouseLeave={() => setHoveredExample(null)}
                        style={{
                          padding: "4px 8px", borderRadius: 5, cursor: "pointer",
                          background: name === ex.name ? "rgba(232,197,71,0.12)" : "rgba(255,255,255,0.03)",
                          border: `1px solid ${name === ex.name ? "rgba(232,197,71,0.35)" : "rgba(255,255,255,0.06)"}`,
                          fontFamily: "Syne,sans-serif", fontSize: 9, fontWeight: 700,
                          color: name === ex.name ? "#E8C547" : "rgba(255,255,255,0.35)",
                          transition: "all 0.2s", whiteSpace: "nowrap",
                        }}>
                        {ex.name}
                      </button>
                    ))}
                  </div>

                  <button onClick={() => setStep(2)} disabled={!canGoStep2}
                    style={{
                      padding: "10px 24px", borderRadius: 8, flexShrink: 0,
                      background: canGoStep2 ? "linear-gradient(135deg,#E8C547,#FF8A65)" : "rgba(255,255,255,0.05)",
                      border: "none", fontFamily: "Syne,sans-serif", fontSize: 11, fontWeight: 700, letterSpacing: 2,
                      color: canGoStep2 ? "#0A0A0F" : "rgba(255,255,255,0.2)",
                      cursor: canGoStep2 ? "pointer" : "not-allowed", transition: "all 0.3s",
                      boxShadow: canGoStep2 ? "0 0 20px rgba(232,197,71,0.2)" : "none",
                    }}>
                    NEXT →
                  </button>

                  {/* Custom themed tooltip */}
                  {hoveredExample && (
                    <div style={{
                      position: "absolute", bottom: "calc(100% + 8px)", left: 0, right: "40%", zIndex: 20,
                      padding: "10px 14px", borderRadius: 8,
                      background: "rgba(15,15,25,0.95)", backdropFilter: "blur(12px)",
                      border: "1px solid rgba(232,197,71,0.2)", boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
                      animation: "fadeUp 0.15s ease both", pointerEvents: "none",
                    }}>
                      <div style={{ fontFamily: "Syne,sans-serif", fontSize: 11, fontWeight: 700, color: "#E8C547", marginBottom: 4 }}>
                        {hoveredExample}
                      </div>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)", lineHeight: 1.6 }}>
                        {EXAMPLES.find(e => e.name === hoveredExample)?.desc}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════
            STEP 2: CONTEXT — Card grid, no scrolling
            ════════════════════════════════════════════════════════════════ */}
        {step === 2 && (
          <>
            <div style={{ animation: "fadeUp 0.4s ease both" }}>

              {/* Top row: 3 cards side by side */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr 0.7fr", gap: 12, marginBottom: 12 }}>
                {/* Experience */}
                <Card>
                  <SectionLabel>EXPERIENCE</SectionLabel>
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    {SKILL_LEVELS.map(sl => (
                      <Pill key={sl.id} selected={skillLevel === sl.id} color="#E8C547" onClick={() => setSkillLevel(sl.id)}
                        style={{ width: "100%", textAlign: "left", display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 14 }}>{sl.icon}</span>
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 600 }}>{sl.name}</div>
                          <div style={{ fontSize: 8, opacity: 0.6, whiteSpace: "normal", marginTop: 1 }}>{sl.tag}</div>
                        </div>
                      </Pill>
                    ))}
                  </div>
                </Card>

                {/* Stage */}
                <Card>
                  <SectionLabel>PROJECT STAGE</SectionLabel>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
                    {PROJECT_STAGES.map(ps => (
                      <Pill key={ps.id} selected={projectStage === ps.id} color="#7EE8A2" onClick={() => setProjectStage(ps.id)}
                        style={{ textAlign: "left", padding: "8px 10px" }}>
                        <div style={{ fontSize: 11, fontWeight: 600 }}>{ps.name}</div>
                        <div style={{ fontSize: 8, opacity: 0.6, whiteSpace: "normal", marginTop: 1 }}>{ps.desc}</div>
                      </Pill>
                    ))}
                  </div>
                </Card>

                {/* Team */}
                <Card>
                  <SectionLabel>TEAM</SectionLabel>
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    {TEAM_SIZES.map(ts => (
                      <Pill key={ts.id} selected={teamSize === ts.id} color="#4FC4CF" onClick={() => setTeamSize(ts.id)}
                        style={{ width: "100%", textAlign: "center" }}>
                        {ts.name}
                      </Pill>
                    ))}
                  </div>
                </Card>
              </div>

              {/* Tech Stack row */}
              <Card style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <SectionLabel>TECH STACK</SectionLabel>
                  <button
                    onClick={() => { setShowStackModal(true); setStackResult(null); setStackError(null); setSwappedAlts({}); }}
                    disabled={!name.trim() || !desc.trim()}
                    style={{
                      padding: "5px 12px", borderRadius: 6, cursor: name.trim() && desc.trim() ? "pointer" : "not-allowed",
                      background: "rgba(126,232,162,0.08)", border: "1px solid rgba(126,232,162,0.25)",
                      fontFamily: "JetBrains Mono,monospace", fontSize: 9, letterSpacing: 1,
                      color: name.trim() && desc.trim() ? "#7EE8A2" : "rgba(126,232,162,0.3)",
                      transition: "all 0.2s", display: "flex", alignItems: "center", gap: 6,
                    }}
                    onMouseEnter={e => { if (name.trim() && desc.trim()) { e.currentTarget.style.background = "rgba(126,232,162,0.15)"; e.currentTarget.style.boxShadow = "0 0 12px rgba(126,232,162,0.15)"; } }}
                    onMouseLeave={e => { e.currentTarget.style.background = "rgba(126,232,162,0.08)"; e.currentTarget.style.boxShadow = "none"; }}
                  >
                    ✦ LET AI PICK FOR ME
                  </button>
                </div>
                <div style={{ display: "flex", gap: 12 }}>
                  {Object.entries(TECH_STACKS).map(([cat, { label, options }]) => (
                    <StackDropdown key={cat} label={label} value={techStack[cat]} options={options}
                      onChange={v => setTechStack(prev => ({ ...prev, [cat]: v }))} />
                  ))}
                </div>
              </Card>

              {/* Editor + AI Tool — two columns */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                <Card>
                  <SectionLabel>CODE EDITOR</SectionLabel>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    {IDES.map(t => (
                      <Pill key={t.id} selected={ide === t.id} color={t.color}
                        onClick={() => {
                          const nv = ide === t.id ? "" : t.id;
                          setIde(nv);
                          if (!nv || !t.builtInAI) { if (aiTool === "none") setAiTool(""); }
                        }}>
                        <BrandIcon id={t.id} size={14} color={ide === t.id ? t.color : "rgba(255,255,255,0.4)"} /> {t.name}
                        {t.builtInAI && <span style={{ marginLeft: 3, fontSize: 7, opacity: 0.7 }}>AI</span>}
                      </Pill>
                    ))}
                  </div>
                </Card>

                <Card>
                  <SectionLabel>{ideHasBuiltInAI ? `AI TOOL · ${selectedIdeObj.name} has built-in AI` : "AI CODING TOOL"}</SectionLabel>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    {AI_TOOLS.filter(t => !ideHasBuiltInAI ? t.id !== "none" : true).map(t => (
                      <Pill key={t.id} selected={aiTool === t.id} color={t.color}
                        onClick={() => setAiTool(aiTool === t.id ? "" : t.id)}>
                        <BrandIcon id={t.id} size={14} color={aiTool === t.id ? t.color : "rgba(255,255,255,0.4)"} /> {t.name}
                      </Pill>
                    ))}
                  </div>
                </Card>
              </div>

              {/* Blueprint AI + Nav — all in one row */}
              <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                <button onClick={() => setStep(1)}
                  style={{ padding: "10px 16px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.3)", cursor: "pointer", letterSpacing: 1, flexShrink: 0 }}>
                  ← BACK
                </button>

                <div style={{ display: "flex", gap: 5, flexShrink: 0 }}>
                  {MODELS.map(m => (
                    <Pill key={m.id} selected={model === m.id} color={m.color} onClick={() => selectModel(m.id)}>
                      <BrandIcon id={m.id} size={14} color={model === m.id ? m.color : "rgba(255,255,255,0.4)"} /> {m.name}
                    </Pill>
                  ))}
                </div>

                <div style={{ flex: 1, minWidth: 180, position: "relative" }}>
                  {import.meta.env[`VITE_${selectedModel?.id?.toUpperCase()}_API_KEY`] ? (
                    <div style={{ padding: "7px 12px", background: `rgba(${rgb(selectedModel?.color || "#4FC4CF")},0.08)`, border: `1px solid rgba(${rgb(selectedModel?.color || "#4FC4CF")},0.2)`, borderRadius: 6, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: selectedModel?.color }}>
                      ✓ Key from env
                    </div>
                  ) : (
                    <>
                      <input value={apiKey} onChange={e => updateApiKey(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && canGoStep3 && setStep(3)}
                        type={showKey ? "text" : "password"} placeholder={`${selectedModel?.name} API key…`} disabled={busy}
                        style={{
                          width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.04)",
                          border: `1px solid ${apiKey ? (keyValidation.severity === "success" ? "rgba(126,232,162,0.3)" : keyValidation.severity === "warning" ? "rgba(255,179,71,0.3)" : "rgba(255,255,255,0.1)") : "rgba(255,255,255,0.06)"}`,
                          borderRadius: 6, padding: "7px 40px 7px 12px", fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.8)", outline: "none", transition: "border-color 0.2s",
                        }}
                      />
                      <button onClick={() => setShowKey(!showKey)}
                        style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)" }}>
                        {showKey ? "HIDE" : "SHOW"}
                      </button>
                    </>
                  )}
                </div>

                {keyValidation.message && (
                  <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: keyValidation.severity === "success" ? "#7EE8A2" : "#FFB347", flexShrink: 0 }}>
                    {keyValidation.severity === "success" ? "✓" : "⚠"}
                  </span>
                )}

                <button onClick={() => setStep(3)} disabled={!canGoStep3}
                  style={{ padding: "10px 24px", background: canGoStep3 ? "linear-gradient(135deg,#E8C547,#FF8A65)" : "rgba(255,255,255,0.05)", border: "none", borderRadius: 8, fontFamily: "Syne,sans-serif", fontSize: 12, fontWeight: 700, color: canGoStep3 ? "#0A0A0F" : "rgba(255,255,255,0.2)", cursor: canGoStep3 ? "pointer" : "not-allowed", transition: "all 0.3s", letterSpacing: 2, flexShrink: 0, boxShadow: canGoStep3 ? "0 0 15px rgba(232,197,71,0.15)" : "none" }}>
                  REVIEW →
                </button>
              </div>
            </div>
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════
            STEP 3: REVIEW — Clean summary + generate
            ════════════════════════════════════════════════════════════════ */}
        {step === 3 && (
          <>
            <div style={{ maxWidth: 720, margin: "0 auto", animation: "fadeUp 0.4s ease both" }}>

              {/* Project header */}
              <div style={{ textAlign: "center", marginBottom: 24 }}>
                <div style={{ fontFamily: "Syne,sans-serif", fontSize: 26, fontWeight: 800, color: "#fff", marginBottom: 6 }}>{name}</div>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.3)", lineHeight: 1.7, maxWidth: 520, margin: "0 auto" }}>
                  {desc.slice(0, 200)}{desc.length > 200 ? "…" : ""}
                </div>
              </div>

              {/* Config summary — 2x2 grid of cards */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10, marginBottom: 14 }}>
                <ReviewCard label="EXPERIENCE" value={SKILL_LEVELS.find(s => s.id === skillLevel)?.name} sub={SKILL_LEVELS.find(s => s.id === skillLevel)?.tag} color="#E8C547" icon={SKILL_LEVELS.find(s => s.id === skillLevel)?.icon} />
                <ReviewCard label="STAGE" value={PROJECT_STAGES.find(s => s.id === projectStage)?.name} sub={PROJECT_STAGES.find(s => s.id === projectStage)?.desc} color="#7EE8A2" />
                <ReviewCard label="TEAM" value={TEAM_SIZES.find(s => s.id === teamSize)?.name} color="#4FC4CF" />
                <ReviewCard label="EDITOR" value={selectedIdeObj?.name || "—"} sub={ideHasBuiltInAI ? "Built-in AI" : null} color={selectedIdeObj?.color || "#9E9E9E"} iconNode={selectedIdeObj ? <BrandIcon id={selectedIdeObj.id} size={16} color={selectedIdeObj.color} /> : null} />
              </div>

              {/* Tech stack + AI row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
                <Card style={{ padding: "12px 16px" }}>
                  <SectionLabel>TECH STACK</SectionLabel>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    {["frontend", "backend", "database", "hosting"].filter(cat => techStack[cat]).map(cat => {
                      const stackId = findStackId(cat, techStack[cat]);
                      return (
                        <span key={cat} style={{ padding: "3px 8px", background: "rgba(232,197,71,0.08)", border: "1px solid rgba(232,197,71,0.18)", borderRadius: 4, fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "#E8C547", display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <BrandIcon id={stackId} size={12} color="#E8C547" />
                          {techStack[cat]}
                        </span>
                      );
                    })}
                    {!techStack.frontend && !techStack.backend && !techStack.database && !techStack.hosting && (
                      <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.15)" }}>Not specified</span>
                    )}
                  </div>
                </Card>

                <Card style={{ padding: "12px 16px" }}>
                  <SectionLabel>AI CONFIGURATION</SectionLabel>
                  <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                    <span style={{ padding: "3px 8px", background: `rgba(${rgb(selectedModel?.color || "#4FC4CF")},0.08)`, border: `1px solid rgba(${rgb(selectedModel?.color || "#4FC4CF")},0.18)`, borderRadius: 4, fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: selectedModel?.color }}>
                      Blueprint: {selectedModel?.name}
                    </span>
                    <span style={{ padding: "3px 8px", background: "rgba(206,147,216,0.08)", border: "1px solid rgba(206,147,216,0.18)", borderRadius: 4, fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "#CE93D8" }}>
                      Coding: {resolvedAiToolName}
                    </span>
                  </div>
                </Card>
              </div>

              {/* Actions */}
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <button onClick={() => setStep(2)}
                  style={{ padding: "13px 20px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.35)", cursor: "pointer", letterSpacing: 2 }}>
                  ← EDIT
                </button>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
                  <button onClick={go} disabled={!canSubmit}
                    style={{ width: "100%", padding: "15px", background: !canSubmit ? "rgba(255,255,255,0.05)" : "linear-gradient(135deg,#E8C547 0%,#FF8A65 100%)", border: "none", borderRadius: 10, fontFamily: "Syne,sans-serif", fontSize: 15, fontWeight: 700, color: !canSubmit ? "rgba(255,255,255,0.2)" : "#0A0A0F", cursor: !canSubmit ? "not-allowed" : "pointer", transition: "all 0.3s", boxShadow: canSubmit ? "0 0 30px rgba(232,197,71,0.25)" : "none", letterSpacing: 2, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                    {busy
                      ? <><span style={{ display: "inline-block", animation: "spin 1s linear infinite", fontSize: 16 }}>◌</span> ANALYZING 11 LAYERS…</>
                      : "GENERATE MY BLUEPRINT →"}
                  </button>
                  {canSubmit && keyValidation.severity === "warning" && (
                    <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#FFB347", textAlign: "center" }}>⚠ API key format may be incorrect</div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          AI STACK RECOMMENDER MODAL
          ═══════════════════════════════════════════════════════════════ */}
      {showStackModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          {/* Backdrop */}
          <div onClick={() => { if (!stackLoading) { setShowStackModal(false); setStackResult(null); } }} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }} />

          {/* Modal */}
          <div style={{
            position: "relative", width: "100%", maxWidth: 600, maxHeight: "85vh", overflowY: "auto",
            background: "rgba(15,15,25,0.98)", border: "1px solid rgba(126,232,162,0.2)",
            borderRadius: 18, padding: "28px 32px", boxShadow: "0 20px 60px rgba(0,0,0,0.6)",
            animation: "fadeUp 0.3s ease both",
          }}>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
              <div>
                <div style={{ fontFamily: "Syne,sans-serif", fontSize: 20, fontWeight: 700, color: "#fff" }}>Stack Recommender</div>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", letterSpacing: 2, marginTop: 3 }}>AI-POWERED TECHNOLOGY SELECTION</div>
              </div>
              <button onClick={() => { if (!stackLoading) { setShowStackModal(false); setStackResult(null); } }}
                style={{ background: "none", border: "none", color: "rgba(255,255,255,0.3)", cursor: "pointer", fontSize: 18, padding: "4px 8px" }}>
                ✕
              </button>
            </div>

            {/* Project context preview */}
            <div style={{ padding: "10px 14px", background: "rgba(232,197,71,0.06)", border: "1px solid rgba(232,197,71,0.12)", borderRadius: 10, marginBottom: 16, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)", lineHeight: 1.6 }}>
              <span style={{ color: "#E8C547", marginRight: 8, fontSize: 8, letterSpacing: 2 }}>PROJECT</span>
              <span style={{ color: "#fff", fontWeight: 600 }}>{name}</span> — {desc.slice(0, 120)}{desc.length > 120 ? "…" : ""}
            </div>

            {/* Platform selector */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginBottom: 8 }}>SELECT PLATFORM</div>
              <div style={{ display: "flex", gap: 8 }}>
                {PLATFORMS.map(p => (
                  <button key={p.id}
                    onClick={() => { if (p.available) setStackPlatform(p.id); }}
                    style={{
                      flex: 1, padding: "12px 14px", borderRadius: 10, cursor: p.available ? "pointer" : "not-allowed",
                      background: stackPlatform === p.id && p.available ? "rgba(126,232,162,0.1)" : "rgba(255,255,255,0.03)",
                      border: `1px solid ${stackPlatform === p.id && p.available ? "rgba(126,232,162,0.3)" : "rgba(255,255,255,0.06)"}`,
                      textAlign: "center", transition: "all 0.2s",
                      opacity: p.available ? 1 : 0.35,
                    }}
                  >
                    <div style={{ marginBottom: 4 }}><BrandIcon id={p.id} size={24} color={stackPlatform === p.id && p.available ? "#7EE8A2" : "rgba(255,255,255,0.5)"} /></div>
                    <div style={{ fontFamily: "Syne,sans-serif", fontSize: 12, fontWeight: 700, color: stackPlatform === p.id && p.available ? "#7EE8A2" : "rgba(255,255,255,0.5)" }}>{p.name}</div>
                    {!p.available && <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 7, color: "rgba(255,255,255,0.2)", letterSpacing: 1, marginTop: 2 }}>COMING SOON</div>}
                  </button>
                ))}
              </div>
            </div>

            {/* Results or loading or initial state */}
            {!stackResult && !stackLoading && !stackError && (
              <button onClick={recommendStack}
                style={{
                  width: "100%", padding: "14px", borderRadius: 10,
                  background: "linear-gradient(135deg,#7EE8A2,#4FC4CF)",
                  border: "none", fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, letterSpacing: 2,
                  color: "#0A0A0F", cursor: "pointer", transition: "all 0.3s",
                  boxShadow: "0 0 20px rgba(126,232,162,0.2)",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                }}>
                ✦ ANALYZE & RECOMMEND STACK
              </button>
            )}

            {stackLoading && (
              <div style={{ textAlign: "center", padding: "30px 0" }}>
                <div style={{ fontSize: 32, marginBottom: 12, animation: "spin 2s linear infinite", display: "inline-block" }}>✦</div>
                <div style={{ fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: "#7EE8A2", marginBottom: 6 }}>Analyzing your project...</div>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)" }}>Researching the best technologies for {name}</div>
              </div>
            )}

            {stackError && (
              <div>
                <div style={{ padding: "12px 16px", background: "rgba(255,50,50,0.08)", border: "1px solid rgba(255,80,80,0.2)", borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "#FF8888", marginBottom: 12 }}>{stackError}</div>
                <button onClick={recommendStack}
                  style={{ width: "100%", padding: "12px", borderRadius: 8, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)", cursor: "pointer", letterSpacing: 2 }}>
                  TRY AGAIN
                </button>
              </div>
            )}

            {stackResult && (
              <div style={{ animation: "fadeUp 0.3s ease both" }}>
                {/* Recommendation cards with alternatives */}
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
                  {["frontend", "backend", "database", "hosting"].map(cat => {
                    const rec = stackResult.recommendations?.[cat];
                    const alt = stackResult.alternatives?.[cat];
                    if (!rec) return null;
                    const isSwapped = !!swappedAlts[cat];
                    const active = isSwapped && alt ? alt : rec;
                    const other = isSwapped && alt ? rec : alt;
                    const catColors = { frontend: "#E8C547", backend: "#4FC4CF", database: "#B39DDB", hosting: "#7EE8A2" };
                    const color = catColors[cat];
                    return (
                      <div key={cat} style={{
                        borderRadius: 12, overflow: "hidden",
                        border: `1px solid rgba(${rgb(color)},0.18)`,
                      }}>
                        {/* Active pick */}
                        <div style={{ padding: "14px 18px", background: `rgba(${rgb(color)},0.05)` }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                            <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 2 }}>
                              {cat.toUpperCase()} {isSwapped ? "· ALTERNATIVE" : "· RECOMMENDED"}
                            </span>
                            <span style={{ fontFamily: "Syne,sans-serif", fontSize: 15, fontWeight: 700, color, display: "inline-flex", alignItems: "center", gap: 6 }}>
                              <BrandIcon id={findStackId(cat, active.pick)} size={18} color={color} />
                              {active.pick}
                            </span>
                          </div>
                          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.5)", lineHeight: 1.7 }}>{active.why}</div>
                        </div>

                        {/* Alternative option */}
                        {other && (
                          <div style={{ padding: "10px 18px", background: "rgba(255,255,255,0.015)", borderTop: `1px solid rgba(${rgb(color)},0.1)`, display: "flex", alignItems: "flex-start", gap: 12 }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                                <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 7, color: "rgba(255,179,71,0.6)", letterSpacing: 2 }}>{isSwapped ? "ORIGINAL" : "ALTERNATIVE"}</span>
                                <span style={{ fontFamily: "Syne,sans-serif", fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.5)", display: "inline-flex", alignItems: "center", gap: 5 }}>
                                  <BrandIcon id={findStackId(cat, other.pick)} size={14} color="rgba(255,255,255,0.4)" />
                                  {other.pick}
                                </span>
                              </div>
                              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.3)", lineHeight: 1.6 }}>{other.why}</div>
                            </div>
                            <button
                              onClick={() => setSwappedAlts(prev => ({ ...prev, [cat]: !prev[cat] }))}
                              style={{
                                padding: "5px 10px", borderRadius: 6, cursor: "pointer", flexShrink: 0, marginTop: 2,
                                background: `rgba(${rgb(color)},0.08)`, border: `1px solid rgba(${rgb(color)},0.2)`,
                                fontFamily: "JetBrains Mono,monospace", fontSize: 8, color, letterSpacing: 1,
                                transition: "all 0.2s",
                              }}
                              onMouseEnter={e => { e.currentTarget.style.background = `rgba(${rgb(color)},0.15)`; }}
                              onMouseLeave={e => { e.currentTarget.style.background = `rgba(${rgb(color)},0.08)`; }}
                            >
                              SWAP ↕
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Stack synergy — swaps between primary and alt synergy */}
                {(() => {
                  const swapCount = Object.values(swappedAlts).filter(Boolean).length;
                  const totalCats = 4;
                  const synergy = swapCount === 0
                    ? stackResult.stackSynergy
                    : swapCount === totalCats
                      ? (stackResult.altSynergy || stackResult.stackSynergy)
                      : (swapCount >= totalCats / 2
                          ? (stackResult.altSynergy || stackResult.stackSynergy)
                          : stackResult.stackSynergy);
                  const isPartialSwap = swapCount > 0 && swapCount < totalCats;
                  if (!synergy) return null;
                  return (
                    <div style={{ padding: "10px 14px", background: "rgba(126,232,162,0.06)", border: "1px solid rgba(126,232,162,0.15)", borderRadius: 10, marginBottom: 16, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)", lineHeight: 1.6 }}>
                      <span style={{ color: "#7EE8A2", marginRight: 8, fontSize: 8, letterSpacing: 2 }}>SYNERGY</span>
                      {synergy}
                      {isPartialSwap && (
                        <div style={{ marginTop: 6, fontSize: 9, color: "rgba(255,179,71,0.5)", fontStyle: "italic" }}>
                          Note: You've customized {swapCount} of {totalCats} categories — synergy is based on the {swapCount >= totalCats / 2 ? "alternative" : "recommended"} stack.
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Action buttons */}
                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={applyStackRecommendations}
                    style={{
                      flex: 1, padding: "14px", borderRadius: 10,
                      background: "linear-gradient(135deg,#7EE8A2,#4FC4CF)",
                      border: "none", fontFamily: "Syne,sans-serif", fontSize: 12, fontWeight: 700, letterSpacing: 2,
                      color: "#0A0A0F", cursor: "pointer", transition: "all 0.3s",
                      boxShadow: "0 0 15px rgba(126,232,162,0.2)",
                    }}>
                    USE AI RECOMMENDATIONS
                  </button>
                  <button onClick={() => { setShowStackModal(false); setStackResult(null); }}
                    style={{
                      padding: "14px 20px", borderRadius: 10,
                      background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                      fontFamily: "JetBrains Mono,monospace", fontSize: 10, letterSpacing: 2,
                      color: "rgba(255,255,255,0.4)", cursor: "pointer", transition: "all 0.2s",
                    }}>
                    CHOOSE MY OWN
                  </button>
                </div>

                {/* Hint about editing */}
                <div style={{ textAlign: "center", marginTop: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.15)", lineHeight: 1.6 }}>
                  You can always change individual selections after applying
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Review Card for Step 3 ─────────────────────────────────────

function ReviewCard({ label, value, sub, color, icon, iconNode }) {
  return (
    <Card style={{ textAlign: "center", padding: "14px 12px" }}>
      {iconNode ? <div style={{ marginBottom: 4, display: "flex", justifyContent: "center" }}>{iconNode}</div> : icon ? <div style={{ fontSize: 18, marginBottom: 4 }}>{icon}</div> : null}
      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 7, color: "rgba(255,255,255,0.18)", letterSpacing: 2, marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: color || "#fff" }}>{value}</div>
      {sub && <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", marginTop: 3 }}>{sub}</div>}
    </Card>
  );
}
