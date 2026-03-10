import { useState, useEffect } from "react";

const LAYERS = [
  { id: "intent", num: "01", name: "Intent", full: "Intent Layer", icon: "◎", color: "#E8C547", desc: "Why are we building this?", tag: "PROBLEM → PURPOSE → NORTH STAR" },
  { id: "architecture", num: "02", name: "Architecture", full: "Architecture Layer", icon: "⬡", color: "#4FC4CF", desc: "How will the system hold?", tag: "STRUCTURE → SCALE → STABILITY" },
  { id: "build", num: "03", name: "Build", full: "Build Layer", icon: "◈", color: "#7EE8A2", desc: "What gets shipped and when?", tag: "SPRINT → SHIP → ITERATE" },
  { id: "data", num: "04", name: "Data", full: "Data Layer", icon: "⬭", color: "#B39DDB", desc: "What flows through it?", tag: "CAPTURE → CLEAN → CAPITALIZE" },
  { id: "security", num: "05", name: "Security", full: "Security Layer", icon: "⬔", color: "#F48FB1", desc: "What could go wrong?", tag: "PROTECT → DETECT → RESPOND" },
  { id: "scale", num: "06", name: "Scale", full: "Scale Layer", icon: "◬", color: "#FF8A65", desc: "Will it survive success?", tag: "OBSERVE → OPTIMIZE → OPERATE" },
];

const MODELS = [
  { id: "gemini", name: "Gemini", full: "Google Gemini", icon: "✦", color: "#4285F4", accent: "#34A853" },
  { id: "openai", name: "OpenAI", full: "OpenAI GPT", icon: "◈", color: "#10A37F", accent: "#1A7F64" },
  { id: "claude", name: "Claude", full: "Anthropic Claude", icon: "◎", color: "#D4A574", accent: "#C4956A" },
];

const SYSTEM_PROMPT = `You are AEOS — an elite AI engineering advisor embedded in the Builder's Control Center. Your job is to help developers build thoughtfully with AI instead of blindly vibe-coding.

When given a project name and description, analyze it deeply and produce structured, hyper-specific guidance across 6 engineering layers. Every piece of advice must be tied directly to THIS project — no generic boilerplate.

Layers:
1. Intent — problem clarity, user definition, success metrics, assumptions
2. Architecture — system design, data flow, technology choices, failure modes
3. Build — shipping strategy, definition-of-done, CI/CD, sprint structure
4. Data — schema design, PII, migrations, validation, audit trails
5. Security — threat model, auth, secrets management, incident response
6. Scale — observability, performance, cost modeling, on-call runbooks

Respond ONLY with valid JSON. No markdown, no backticks, no explanation outside the JSON.

Format:
{
  "projectSummary": "2-sentence sharp summary of what this project is really doing and its core challenge",
  "coreRisk": "The single biggest risk you see in this project right now — one punchy sentence",
  "layers": {
    "intent": {
      "questions": ["5 sharp questions the developer MUST answer before writing a single line of code — specific to this project"],
      "prompts": ["3 ready-to-use AI prompt templates with [PLACEHOLDERS] — tailored to this project type"],
      "redFlags": ["4 specific red flags to watch for — based on this project's domain and complexity"],
      "checklist": ["5 concrete, actionable checklist items — specific to this project"],
      "insight": "1 strategic insight about this specific project that most developers miss"
    },
    "architecture": { "questions": [...5], "prompts": [...3], "redFlags": [...4], "checklist": [...5], "insight": "..." },
    "build":        { "questions": [...5], "prompts": [...3], "redFlags": [...4], "checklist": [...5], "insight": "..." },
    "data":         { "questions": [...5], "prompts": [...3], "redFlags": [...4], "checklist": [...5], "insight": "..." },
    "security":     { "questions": [...5], "prompts": [...3], "redFlags": [...4], "checklist": [...5], "insight": "..." },
    "scale":        { "questions": [...5], "prompts": [...3], "redFlags": [...4], "checklist": [...5], "insight": "..." }
  }
}`;

const STORAGE_KEY = "aeos_session";

function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch { return null; }
}

function saveSession(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* quota exceeded */ }
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

function rgb(hex) {
  return `${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)}`;
}

function CopyButton({ text, color }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }
  return (
    <button onClick={copy} style={{ padding: "4px 10px", background: copied ? `rgba(${rgb(color)},0.2)` : "rgba(255,255,255,0.06)", border: `1px solid ${copied ? color : "rgba(255,255,255,0.1)"}`, borderRadius: 6, fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: copied ? color : "rgba(255,255,255,0.4)", cursor: "pointer", transition: "all 0.2s", letterSpacing: 1, flexShrink: 0 }}>
      {copied ? "COPIED" : "COPY"}
    </button>
  );
}

function ProgressRing({ pct, color, size = 46 }) {
  const r = (size - 6) / 2, circ = 2 * Math.PI * r, dash = (pct / 100) * circ;
  return (
    <svg width={size} height={size}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={3} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={3}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: "stroke-dasharray 0.6s ease", filter: `drop-shadow(0 0 5px ${color})` }} />
      <text x={size / 2} y={size / 2 + 4} textAnchor="middle" fill={color} fontSize="10" fontFamily="monospace" fontWeight="bold">{pct}%</text>
    </svg>
  );
}

function LayerPanel({ layer, data, checked, onToggle, notes, onNote }) {
  const [tab, setTab] = useState("questions");
  const tabs = [
    { id: "questions", label: "Questions", icon: "?" },
    { id: "prompts", label: "AI Prompts", icon: "✦" },
    { id: "redFlags", label: "Red Flags", icon: "⚠" },
    { id: "checklist", label: "Checklist", icon: "✓" },
    { id: "notes", label: "My Notes", icon: "✎" },
  ];
  const total = data.checklist?.length || 0;
  const done = data.checklist?.filter((_, i) => checked[`${layer.id}-${i}`]).length || 0;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 18, overflow: "hidden", animation: "fadeUp 0.4s ease both" }}>
      {/* Header */}
      <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)", background: `linear-gradient(135deg,rgba(${rgb(layer.color)},0.1) 0%,transparent 100%)`, display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontSize: 28, lineHeight: 1 }}>{layer.icon}</span>
          <div>
            <div style={{ fontFamily: "Syne,sans-serif", fontSize: 19, fontWeight: 700, color: "#fff" }}>{layer.full}</div>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: layer.color, letterSpacing: 2, marginTop: 3 }}>{layer.tag}</div>
          </div>
        </div>
        {data.insight && (
          <div style={{ flex: 1, minWidth: 220, maxWidth: 400, padding: "10px 14px", background: `rgba(${rgb(layer.color)},0.08)`, border: `1px solid rgba(${rgb(layer.color)},0.2)`, borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.65)", lineHeight: 1.6 }}>
            <span style={{ color: layer.color, marginRight: 8 }}>◎ INSIGHT</span>{data.insight}
          </div>
        )}
        <ProgressRing pct={pct} color={layer.color} />
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid rgba(255,255,255,0.05)", overflowX: "auto" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: "0 0 auto", padding: "11px 18px", background: "transparent", border: "none", borderBottom: `2px solid ${tab === t.id ? layer.color : "transparent"}`, color: tab === t.id ? layer.color : "rgba(255,255,255,0.3)", fontFamily: "JetBrains Mono,monospace", fontSize: 11, letterSpacing: 1, cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap" }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ padding: "20px 24px", maxHeight: 440, overflowY: "auto" }}>
        {tab === "questions" && (data.questions || []).map((q, i) => (
          <div key={i} style={{ padding: "13px 16px", marginBottom: 8, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 13, lineHeight: 1.6, color: "rgba(255,255,255,0.82)" }}>
            <span style={{ color: layer.color, marginRight: 10, fontSize: 10, fontWeight: "bold" }}>Q{i + 1}</span>{q}
          </div>
        ))}

        {tab === "prompts" && (data.prompts || []).map((p, i) => (
          <div key={i} style={{ padding: "16px", marginBottom: 12, background: `rgba(${rgb(layer.color)},0.07)`, border: `1px solid rgba(${rgb(layer.color)},0.2)`, borderRadius: 12, fontFamily: "JetBrains Mono,monospace", fontSize: 12, lineHeight: 1.7, color: "rgba(255,255,255,0.75)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <span style={{ fontSize: 9, color: layer.color, letterSpacing: 3 }}>✦ PROMPT TEMPLATE {i + 1}</span>
              <CopyButton text={p} color={layer.color} />
            </div>
            {p}
          </div>
        ))}

        {tab === "redFlags" && (data.redFlags || []).map((rf, i) => (
          <div key={i} style={{ padding: "12px 16px", marginBottom: 8, background: "rgba(255,50,50,0.06)", border: "1px solid rgba(255,80,80,0.15)", borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 13, lineHeight: 1.5, color: "rgba(255,200,200,0.85)", display: "flex", gap: 12, alignItems: "flex-start" }}>
            <span style={{ color: "#FF5A5A", flexShrink: 0, marginTop: 1 }}>⚠</span>{rf}
          </div>
        ))}

        {tab === "checklist" && (data.checklist || []).map((item, i) => {
          const key = `${layer.id}-${i}`, isDone = checked[key];
          return (
            <div key={i} onClick={() => onToggle(key)} style={{ padding: "12px 16px", marginBottom: 8, background: isDone ? `rgba(${rgb(layer.color)},0.1)` : "rgba(255,255,255,0.03)", border: `1px solid ${isDone ? `rgba(${rgb(layer.color)},0.3)` : "rgba(255,255,255,0.06)"}`, borderRadius: 10, cursor: "pointer", display: "flex", gap: 12, alignItems: "center", fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: isDone ? layer.color : "rgba(255,255,255,0.72)", textDecoration: isDone ? "line-through" : "none", transition: "all 0.2s" }}>
              <div style={{ width: 20, height: 20, borderRadius: 6, flexShrink: 0, border: `2px solid ${isDone ? layer.color : "rgba(255,255,255,0.2)"}`, background: isDone ? layer.color : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#0A0A0F", fontWeight: "bold", transition: "all 0.2s" }}>{isDone ? "✓" : ""}</div>
              {item}
            </div>
          );
        })}

        {tab === "notes" && (
          <textarea value={notes[layer.id] || ""} onChange={e => onNote(layer.id, e.target.value)}
            placeholder={`Capture your decisions, blockers, and context for the ${layer.full}...\n\nThis is your engineering journal.`}
            style={{ width: "100%", boxSizing: "border-box", minHeight: 240, background: "rgba(255,255,255,0.04)", border: `1px solid rgba(${rgb(layer.color)},0.2)`, borderRadius: 10, padding: "14px 16px", resize: "vertical", fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: "rgba(255,255,255,0.8)", lineHeight: 1.7, outline: "none" }} />
        )}
      </div>
    </div>
  );
}

function exportMarkdown(name, blueprint, checked, notes) {
  const lines = [`# ${name} — AEOS Engineering Blueprint\n`];
  if (blueprint.projectSummary) lines.push(`> ${blueprint.projectSummary}\n`);
  if (blueprint.coreRisk) lines.push(`**Core Risk:** ${blueprint.coreRisk}\n`);
  for (const layer of LAYERS) {
    const d = blueprint.layers?.[layer.id];
    if (!d) continue;
    lines.push(`\n---\n\n## ${layer.icon} ${layer.full}\n`);
    if (d.insight) lines.push(`> **Insight:** ${d.insight}\n`);
    if (d.questions?.length) {
      lines.push(`### Questions`);
      d.questions.forEach((q, i) => lines.push(`${i + 1}. ${q}`));
      lines.push("");
    }
    if (d.prompts?.length) {
      lines.push(`### AI Prompts`);
      d.prompts.forEach((p, i) => lines.push(`**Prompt ${i + 1}:**\n\`\`\`\n${p}\n\`\`\`\n`));
    }
    if (d.redFlags?.length) {
      lines.push(`### Red Flags`);
      d.redFlags.forEach(rf => lines.push(`- ${rf}`));
      lines.push("");
    }
    if (d.checklist?.length) {
      lines.push(`### Checklist`);
      d.checklist.forEach((item, i) => {
        const done = checked[`${layer.id}-${i}`];
        lines.push(`- [${done ? "x" : " "}] ${item}`);
      });
      lines.push("");
    }
    if (notes[layer.id]) {
      lines.push(`### My Notes\n${notes[layer.id]}\n`);
    }
  }
  return lines.join("\n");
}

function Dashboard({ name, blueprint, onReset, checked, onToggle, notes, onNote }) {
  const [activeLayer, setActiveLayer] = useState("intent");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const layer = LAYERS.find(l => l.id === activeLayer);
  const data = blueprint.layers?.[activeLayer] || {};

  function getPct(lid) {
    const d = blueprint.layers?.[lid]; if (!d?.checklist) return 0;
    return Math.round((d.checklist.filter((_, i) => checked[`${lid}-${i}`]).length / d.checklist.length) * 100);
  }
  const totalT = LAYERS.reduce((s, l) => s + (blueprint.layers?.[l.id]?.checklist?.length || 0), 0);
  const doneT = LAYERS.reduce((s, l) => s + (blueprint.layers?.[l.id]?.checklist?.filter((_, i) => checked[`${l.id}-${i}`]).length || 0), 0);
  const overall = totalT ? Math.round((doneT / totalT) * 100) : 0;

  function handleExport() {
    const md = exportMarkdown(name, blueprint, checked, notes);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase()}-blueprint.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Topbar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 28px", borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(10,10,15,0.92)", backdropFilter: "blur(20px)", position: "sticky", top: 0, zIndex: 100, gap: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {/* Mobile sidebar toggle */}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="sidebar-toggle" style={{ display: "none", width: 36, height: 36, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#fff", fontSize: 18, cursor: "pointer", alignItems: "center", justifyContent: "center" }}>
            {sidebarOpen ? "✕" : "☰"}
          </button>
          <div style={{ width: 36, height: 36, background: "linear-gradient(135deg,#E8C547,#FF8A65)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Syne,sans-serif", fontSize: 17, fontWeight: 800, color: "#0A0A0F" }}>Æ</div>
          <div>
            <div style={{ fontFamily: "Syne,sans-serif", fontSize: 17, fontWeight: 800, color: "#fff", letterSpacing: 1 }}>{name}</div>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", letterSpacing: 3 }}>AEOS BLUEPRINT ACTIVE</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 18, fontWeight: 500, color: "#E8C547" }}>{overall}%</div>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", letterSpacing: 2 }}>{doneT}/{totalT} TASKS</div>
          </div>
          <div style={{ width: 100, height: 4, background: "rgba(255,255,255,0.07)", borderRadius: 2 }}>
            <div style={{ width: `${overall}%`, height: "100%", background: "linear-gradient(90deg,#E8C547,#FF8A65)", borderRadius: 2, transition: "width 0.6s ease", boxShadow: "0 0 10px rgba(232,197,71,0.4)" }} />
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={handleExport} style={{ padding: "8px 16px", background: "rgba(232,197,71,0.08)", border: "1px solid rgba(232,197,71,0.2)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#E8C547", cursor: "pointer", letterSpacing: 2, transition: "all 0.2s" }}
            onMouseEnter={e => { e.target.style.background = "rgba(232,197,71,0.15)"; e.target.style.borderColor = "rgba(232,197,71,0.4)" }}
            onMouseLeave={e => { e.target.style.background = "rgba(232,197,71,0.08)"; e.target.style.borderColor = "rgba(232,197,71,0.2)" }}>
            EXPORT .MD
          </button>
          <button onClick={onReset} style={{ padding: "8px 16px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)", cursor: "pointer", letterSpacing: 2, transition: "all 0.2s" }}
            onMouseEnter={e => { e.target.style.color = "#fff"; e.target.style.borderColor = "rgba(255,255,255,0.2)" }}
            onMouseLeave={e => { e.target.style.color = "rgba(255,255,255,0.4)"; e.target.style.borderColor = "rgba(255,255,255,0.08)" }}>
            NEW PROJECT
          </button>
        </div>
      </div>

      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {/* Sidebar — overlay on mobile when open */}
        {/* Backdrop */}
        {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} style={{ display: "none", position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 199 }} />}
        <div className={`dashboard-sidebar ${sidebarOpen ? "open" : ""}`} style={{ width: 220, flexShrink: 0, borderRight: "1px solid rgba(255,255,255,0.05)", padding: "16px 0", display: "flex", flexDirection: "column", gap: 3, overflowY: "auto", background: "#0A0A0F" }}>
          {blueprint.coreRisk && (
            <div style={{ margin: "0 12px 14px", padding: "10px 12px", background: "rgba(255,80,80,0.07)", border: "1px solid rgba(255,80,80,0.15)", borderRadius: 10 }}>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "#FF5A5A", letterSpacing: 2, marginBottom: 5 }}>⚠ CORE RISK</div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,200,200,0.8)", lineHeight: 1.5 }}>{blueprint.coreRisk}</div>
            </div>
          )}
          {LAYERS.map(l => {
            const pct = getPct(l.id), isA = activeLayer === l.id;
            return (
              <button key={l.id} onClick={() => { setActiveLayer(l.id); setSidebarOpen(false); }} style={{ margin: "0 8px", padding: "12px 14px", background: isA ? `rgba(${rgb(l.color)},0.12)` : "transparent", border: `1px solid ${isA ? `rgba(${rgb(l.color)},0.3)` : "transparent"}`, borderRadius: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 10, transition: "all 0.2s", textAlign: "left", boxShadow: isA ? `0 0 20px rgba(${rgb(l.color)},0.1)` : "none" }}
                onMouseEnter={e => { if (!isA) e.currentTarget.style.background = "rgba(255,255,255,0.04)" }}
                onMouseLeave={e => { if (!isA) e.currentTarget.style.background = "transparent" }}>
                <span style={{ fontSize: 17, lineHeight: 1, flexShrink: 0 }}>{l.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, color: isA ? l.color : "rgba(255,255,255,0.65)" }}>{l.name}</div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", marginTop: 2 }}>{l.num} · {pct}%</div>
                </div>
                <div style={{ width: 28, height: 3, background: "rgba(255,255,255,0.07)", borderRadius: 2, flexShrink: 0 }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: l.color, borderRadius: 2, transition: "width 0.4s ease" }} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Main */}
        <div style={{ flex: 1, padding: "28px 32px", overflowY: "auto" }} className="dashboard-main">
          {blueprint.projectSummary && (
            <div style={{ padding: "13px 18px", marginBottom: 22, background: "rgba(232,197,71,0.06)", border: "1px solid rgba(232,197,71,0.14)", borderRadius: 12, fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.58)", lineHeight: 1.7 }}>
              <span style={{ color: "#E8C547", marginRight: 10, fontSize: 10, letterSpacing: 2 }}>AEOS ANALYSIS</span>{blueprint.projectSummary}
            </div>
          )}
          {layer && <LayerPanel layer={layer} data={data} checked={checked} onToggle={onToggle} notes={notes} onNote={onNote} />}
        </div>
      </div>
    </div>
  );
}

function Onboarding({ onSubmit, error, defaultName, defaultDesc }) {
  const [name, setName] = useState(defaultName);
  const [desc, setDesc] = useState(defaultDesc);
  const [busy, setBusy] = useState(false);
  const [model, setModel] = useState(() => localStorage.getItem("aeos_last_model") || "gemini");
  const [apiKey, setApiKey] = useState(() => {
    const lastModel = localStorage.getItem("aeos_last_model") || "gemini";
    const envKey = import.meta.env[`VITE_${lastModel.toUpperCase()}_API_KEY`];
    return envKey || localStorage.getItem(`aeos_key_${lastModel}`) || "";
  });
  const [showKey, setShowKey] = useState(false);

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

  const examples = [
    { name: "NestPay", desc: "A rent-to-own platform where landlords list properties and tenants make monthly micro-payments toward ownership. Needs escrow, credit scoring, and legal document automation." },
    { name: "DevPulse", desc: "Real-time engineering team analytics SaaS that tracks PR velocity, code review lag, deployment frequency, and early burnout signals from git and Jira data." },
    { name: "MindStack", desc: "An AI second brain for solo founders. You dump voice notes, links, and raw ideas; it organizes, connects, and surfaces what matters before your next meeting." },
  ];

  const selectedModel = MODELS.find(m => m.id === model);
  const canSubmit = name.trim() && desc.trim() && apiKey.trim() && !busy;

  async function go() {
    if (!canSubmit) return;
    setBusy(true);
    await onSubmit(name.trim(), desc.trim(), model, apiKey.trim());
    setBusy(false);
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 24px", position: "relative" }}>
      <div style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", background: "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(232,197,71,0.07) 0%, transparent 70%)" }} />
      <div style={{ width: "100%", maxWidth: 660, position: "relative", zIndex: 1 }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 48, animation: "fadeUp 0.7s ease both" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 16, marginBottom: 18 }}>
            <div style={{ width: 56, height: 56, background: "linear-gradient(135deg,#E8C547,#FF8A65)", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 900, color: "#0A0A0F", fontFamily: "Syne,sans-serif", boxShadow: "0 0 40px rgba(232,197,71,0.35)" }}>Æ</div>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontFamily: "Syne,sans-serif", fontSize: 34, fontWeight: 800, color: "#fff", letterSpacing: 3, lineHeight: 1 }}>AEOS</div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.28)", letterSpacing: 3, marginTop: 4 }}>BUILDER'S CONTROL CENTER</div>
            </div>
          </div>
          <p style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: "rgba(255,255,255,0.38)", lineHeight: 1.8, maxWidth: 500, margin: "0 auto" }}>
            Stop vibe-coding. Describe your project — AEOS generates your complete engineering blueprint across all 6 layers: questions to ask, prompts to use, red flags to dodge, and checklists to ship with confidence.
          </p>
        </div>

        {/* Card */}
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: "36px", animation: "fadeUp 0.7s 0.15s ease both", backdropFilter: "blur(20px)" }}>
          {error && <div style={{ marginBottom: 20, padding: "11px 14px", background: "rgba(255,50,50,0.1)", border: "1px solid rgba(255,80,80,0.2)", borderRadius: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "#FF8888" }}>{error}</div>}

          <div style={{ marginBottom: 22 }}>
            <label style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.32)", letterSpacing: 3, display: "block", marginBottom: 10 }}>PROJECT NAME</label>
            <input value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && go()}
              placeholder="e.g. NestPay, DevPulse, MindStack…" disabled={busy}
              style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.05)", border: `1px solid ${name ? "rgba(232,197,71,0.45)" : "rgba(255,255,255,0.08)"}`, borderRadius: 10, padding: "13px 16px", fontFamily: "Syne,sans-serif", fontSize: 20, fontWeight: 700, color: "#fff", outline: "none", transition: "border-color 0.2s", caretColor: "#E8C547" }}
              onFocus={e => e.target.style.borderColor = "rgba(232,197,71,0.65)"}
              onBlur={e => e.target.style.borderColor = name ? "rgba(232,197,71,0.45)" : "rgba(255,255,255,0.08)"} />
          </div>

          <div style={{ marginBottom: 28 }}>
            <label style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.32)", letterSpacing: 3, display: "block", marginBottom: 10 }}>WHAT ARE YOU BUILDING?</label>
            <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={5} disabled={busy}
              placeholder="Be specific. What problem does it solve? Who are the users? What's the core mechanic? What makes it hard? The more detail, the more precise AEOS gets."
              style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.05)", border: `1px solid ${desc ? "rgba(79,196,207,0.4)" : "rgba(255,255,255,0.08)"}`, borderRadius: 10, padding: "13px 16px", fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: "rgba(255,255,255,0.85)", outline: "none", resize: "vertical", lineHeight: 1.7, transition: "border-color 0.2s", caretColor: "#4FC4CF" }}
              onFocus={e => e.target.style.borderColor = "rgba(79,196,207,0.6)"}
              onBlur={e => e.target.style.borderColor = desc ? "rgba(79,196,207,0.4)" : "rgba(255,255,255,0.08)"} />
            <div style={{ textAlign: "right", marginTop: 5, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: desc.length > 60 ? "rgba(79,196,207,0.6)" : "rgba(255,255,255,0.18)" }}>
              {desc.length} chars {desc.length > 60 ? "✓ good detail" : "· add more context"}
            </div>
          </div>

          {/* Model Selector */}
          <div style={{ marginBottom: 22 }}>
            <label style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.32)", letterSpacing: 3, display: "block", marginBottom: 10 }}>AI MODEL</label>
            <div style={{ display: "flex", gap: 8 }}>
              {MODELS.map(m => (
                <button key={m.id} onClick={() => selectModel(m.id)} disabled={busy}
                  style={{ flex: 1, padding: "12px 10px", background: model === m.id ? `rgba(${rgb(m.color)},0.15)` : "rgba(255,255,255,0.04)", border: `1px solid ${model === m.id ? m.color : "rgba(255,255,255,0.08)"}`, borderRadius: 10, cursor: "pointer", transition: "all 0.25s", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, boxShadow: model === m.id ? `0 0 20px rgba(${rgb(m.color)},0.15)` : "none" }}
                  onMouseEnter={e => { if (model !== m.id) { e.currentTarget.style.borderColor = `rgba(${rgb(m.color)},0.4)`; e.currentTarget.style.background = `rgba(${rgb(m.color)},0.06)` } }}
                  onMouseLeave={e => { if (model !== m.id) { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; e.currentTarget.style.background = "rgba(255,255,255,0.04)" } }}>
                  <span style={{ fontSize: 18, lineHeight: 1, color: model === m.id ? m.color : "rgba(255,255,255,0.4)", transition: "color 0.2s" }}>{m.icon}</span>
                  <span style={{ fontFamily: "Syne,sans-serif", fontSize: 12, fontWeight: 700, color: model === m.id ? "#fff" : "rgba(255,255,255,0.5)", transition: "color 0.2s" }}>{m.name}</span>
                  <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: model === m.id ? m.color : "rgba(255,255,255,0.2)", letterSpacing: 1, transition: "color 0.2s" }}>{m.full}</span>
                </button>
              ))}
            </div>
          </div>

          {/* API Key */}
          <div style={{ marginBottom: 28 }}>
            <label style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.32)", letterSpacing: 3, display: "block", marginBottom: 10 }}>{selectedModel?.full?.toUpperCase()} API KEY</label>
            {import.meta.env[`VITE_${selectedModel?.id?.toUpperCase()}_API_KEY`] ? (
              <div style={{ width: "100%", boxSizing: "border-box", background: `rgba(${rgb(selectedModel?.color || "#4FC4CF")},0.1)`, border: `1px solid rgba(${rgb(selectedModel?.color || "#4FC4CF")},0.3)`, borderRadius: 10, padding: "14px 16px", fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: selectedModel?.color || "#4FC4CF", display: "flex", alignItems: "center", gap: 10 }}>
                ✓ API Key loaded securely from environment
              </div>
            ) : (
              <>
                <div style={{ position: "relative" }}>
                  <input value={apiKey} onChange={e => updateApiKey(e.target.value)} onKeyDown={e => e.key === "Enter" && go()}
                    type={showKey ? "text" : "password"} placeholder={`Paste your ${selectedModel?.name} API key…`} disabled={busy}
                    style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.05)", border: `1px solid ${apiKey ? `rgba(${rgb(selectedModel?.color || "#fff")},0.4)` : "rgba(255,255,255,0.08)"}`, borderRadius: 10, padding: "13px 50px 13px 16px", fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: "rgba(255,255,255,0.85)", outline: "none", transition: "border-color 0.2s", caretColor: selectedModel?.color || "#E8C547" }}
                    onFocus={e => e.target.style.borderColor = `rgba(${rgb(selectedModel?.color || "#fff")},0.6)`}
                    onBlur={e => e.target.style.borderColor = apiKey ? `rgba(${rgb(selectedModel?.color || "#fff")},0.4)` : "rgba(255,255,255,0.08)"} />
                  <button onClick={() => setShowKey(!showKey)}
                    style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", padding: 4, cursor: "pointer", fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.3)", transition: "color 0.2s" }}
                    onMouseEnter={e => e.target.style.color = "rgba(255,255,255,0.7)"}
                    onMouseLeave={e => e.target.style.color = "rgba(255,255,255,0.3)"}>
                    {showKey ? "HIDE" : "SHOW"}
                  </button>
                </div>
                <div style={{ marginTop: 6, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.18)" }}>Stored locally in your browser · never sent to any server except {selectedModel?.name}</div>
              </>
            )}
          </div>

          <button onClick={go} disabled={!canSubmit}
            style={{ width: "100%", padding: "16px", background: !canSubmit ? "rgba(255,255,255,0.06)" : "linear-gradient(135deg,#E8C547 0%,#FF8A65 100%)", border: "none", borderRadius: 12, fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: !canSubmit ? "rgba(255,255,255,0.22)" : "#0A0A0F", cursor: !canSubmit ? "not-allowed" : "pointer", transition: "all 0.3s", boxShadow: canSubmit ? "0 0 30px rgba(232,197,71,0.25)" : "none", letterSpacing: 2, display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
            {busy
              ? <><span style={{ display: "inline-block", animation: "spin 1s linear infinite", fontSize: 16 }}>◌</span> AEOS IS ANALYZING YOUR PROJECT…</>
              : "GENERATE MY BLUEPRINT →"}
          </button>
        </div>

        {/* Examples */}
        <div style={{ marginTop: 24, textAlign: "center", animation: "fadeUp 0.7s 0.3s ease both" }}>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.18)", letterSpacing: 3, marginBottom: 12 }}>TRY AN EXAMPLE</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            {examples.map(ex => (
              <button key={ex.name} onClick={() => { setName(ex.name); setDesc(ex.desc); }} disabled={busy}
                style={{ padding: "8px 16px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.42)", cursor: "pointer", transition: "all 0.2s" }}
                onMouseEnter={e => { e.target.style.borderColor = "rgba(232,197,71,0.3)"; e.target.style.color = "rgba(255,255,255,0.75)" }}
                onMouseLeave={e => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; e.target.style.color = "rgba(255,255,255,0.42)" }}>
                {ex.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [stage, setStage] = useState(() => {
    const s = loadSession();
    return s?.blueprint ? "dashboard" : "onboard";
  });
  const [project, setProject] = useState(() => {
    const s = loadSession();
    return s?.project || { name: "", desc: "" };
  });
  const [blueprint, setBlueprint] = useState(() => loadSession()?.blueprint || null);
  const [error, setError] = useState(null);
  const [checked, setChecked] = useState(() => loadSession()?.checked || {});
  const [notes, setNotes] = useState(() => loadSession()?.notes || {});

  // Persist session whenever blueprint/checked/notes change
  useEffect(() => {
    if (blueprint) {
      saveSession({ project, blueprint, checked, notes });
    }
  }, [project, blueprint, checked, notes]);

  async function handleSubmit(name, desc, modelId, apiKey) {
    setProject({ name, desc }); setError(null); setStage("loading");
    const userMsg = `Project Name: ${name}\n\nProject Description: ${desc}\n\nGenerate the full AEOS blueprint. Respond ONLY with valid JSON — no markdown, no backticks, no explanation.`;
    try {
      let text = "";

      if (modelId === "gemini") {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ parts: [{ text: userMsg }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 8192, responseMimeType: "application/json" }
          })
        });
        const d = await res.json();
        if (d.error) throw new Error(d.error.message || "Gemini API error");
        text = d.candidates?.[0]?.content?.parts?.[0]?.text || "";

      } else if (modelId === "openai") {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: "gpt-4o", max_tokens: 8192,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: userMsg }
            ]
          })
        });
        const d = await res.json();
        if (d.error) throw new Error(d.error.message || "OpenAI API error");
        text = d.choices?.[0]?.message?.content || "";

      } else if (modelId === "claude") {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
            "anthropic-dangerous-direct-browser-access": "true"
          },
          body: JSON.stringify({
            model: "claude-sonnet-4-20250514", max_tokens: 8192,
            system: SYSTEM_PROMPT,
            messages: [{ role: "user", content: userMsg }]
          })
        });
        const d = await res.json();
        if (d.error) throw new Error(d.error.message || "Claude API error");
        text = d.content?.find(b => b.type === "text")?.text || "";
      }

      if (!text) throw new Error("No response received from the AI model. Please try again.");
      const cleaned = text.replace(/```json\s*|```\s*/g, "").trim();
      const parsed = JSON.parse(cleaned);
      if (!parsed.layers) throw new Error("Invalid blueprint format — missing layers. Please try again.");
      setBlueprint(parsed); setChecked({}); setNotes({}); setStage("dashboard");
    } catch (e) {
      console.error(e);
      setError(`Blueprint generation failed: ${e.message || "Please check your API key and try again."}`);
      setStage("onboard");
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0A0A0F", color: "#E8E8F0" }}>
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes blink{50%{opacity:0}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.35}}
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:2px}
        @media(max-width:768px){
          .sidebar-toggle{display:flex!important}
          .dashboard-sidebar{position:fixed!important;left:-260px;top:0;bottom:0;z-index:200;transition:left 0.3s ease;width:260px!important;border-right:1px solid rgba(255,255,255,0.08)!important;padding-top:70px!important}
          .dashboard-sidebar.open{left:0!important}
          .sidebar-backdrop{display:block!important}
          .dashboard-main{padding:20px 16px!important}
        }
      `}</style>

      {/* Global grid */}
      <div style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", backgroundImage: "linear-gradient(rgba(255,255,255,0.018) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.018) 1px,transparent 1px)", backgroundSize: "60px 60px" }} />

      <div style={{ position: "relative", zIndex: 1 }}>
        {stage === "onboard" && <Onboarding onSubmit={handleSubmit} error={error} defaultName={project.name} defaultDesc={project.desc} />}

        {stage === "loading" && (
          <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 32 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ width: 80, height: 80, margin: "0 auto 28px", background: "linear-gradient(135deg,#E8C547,#FF8A65)", borderRadius: 22, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 900, color: "#0A0A0F", fontFamily: "Syne,sans-serif", animation: "pulse 2s ease infinite", boxShadow: "0 0 60px rgba(232,197,71,0.4)" }}>Æ</div>
              <div style={{ fontFamily: "Syne,sans-serif", fontSize: 24, fontWeight: 800, color: "#fff", marginBottom: 14 }}>Analyzing <span style={{ color: "#E8C547" }}>{project.name}</span></div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: "rgba(255,255,255,0.35)", lineHeight: 1.9 }}>AEOS is reading your project across all 6 layers…<br />Generating your personalized engineering blueprint.</div>
            </div>
            <div style={{ display: "flex", gap: 18, flexWrap: "wrap", justifyContent: "center" }}>
              {LAYERS.map((l, i) => (
                <div key={l.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: l.color, animation: `pulse 1.5s ${i * 0.22}s ease infinite`, boxShadow: `0 0 10px ${l.color}` }} />
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>{l.name}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {stage === "dashboard" && blueprint && (
          <Dashboard
            name={project.name} blueprint={blueprint}
            onReset={() => { setStage("onboard"); setBlueprint(null); setChecked({}); setNotes({}); setError(null); clearSession(); }}
            checked={checked} onToggle={k => setChecked(p => ({ ...p, [k]: !p[k] }))}
            notes={notes} onNote={(lid, v) => setNotes(p => ({ ...p, [lid]: v }))}
          />
        )}
      </div>
    </div>
  );
}
