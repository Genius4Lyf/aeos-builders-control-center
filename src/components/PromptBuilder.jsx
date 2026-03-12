import { useState } from "react";
import { LAYERS } from "../constants";
import { rgb } from "../utils";
import { CopyButton } from "./ui";
import { buildPromptBuilderPrompt } from "../prompts";

const COLOR = "#CE93D8";

const PROMPT_TEMPLATES = [
  { label: "Build a feature", text: "Add a feature that lets users " },
  { label: "Fix a bug", text: "There's a bug where " },
  { label: "Set up database", text: "Set up the database schema for " },
  { label: "Add authentication", text: "Implement user authentication with " },
  { label: "Create API endpoint", text: "Create a REST API endpoint that " },
  { label: "Write tests", text: "Write tests for " },
  { label: "Refactor code", text: "Refactor the code in " },
  { label: "Add styling", text: "Style the component to " },
];

export default function PromptBuilder({ projectName, projectDesc, techStack, skillLevel, aiTool, ide, modelId, apiKey, blueprint, answers, onNavigateLayer }) {
  const [rawPrompt, setRawPrompt] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [history, setHistory] = useState(() => {
    try {
      const raw = localStorage.getItem("aeos_prompt_history");
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });
  const [viewMode, setViewMode] = useState("input"); // input | result | history
  const [expandedSection, setExpandedSection] = useState(null);
  const [selectedHistoryId, setSelectedHistoryId] = useState(null);

  // Build blueprint context string from user's answers and layer insights
  function getBlueprintContext() {
    if (!blueprint?.layers) return "";
    const parts = [];
    for (const l of LAYERS) {
      const d = blueprint.layers[l.id];
      if (!d) continue;
      const layerParts = [];
      // Include insight
      if (d.insight) layerParts.push(`Insight: ${d.insight}`);
      // Include user answers for input layers
      if (l.questionMode === "input" && d.questions?.length) {
        d.questions.forEach((q, i) => {
          const aKey = `${l.id}-q${i}`;
          const ans = answers?.[aKey]?.trim();
          if (ans) {
            const qText = typeof q === "object" ? (q.text || q.q || q) : q;
            layerParts.push(`Q: ${qText} → A: ${ans}`);
          }
        });
      }
      if (layerParts.length > 0) {
        parts.push(`[${l.full}]\n${layerParts.join("\n")}`);
      }
    }
    return parts.join("\n\n");
  }

  async function engineerPrompt() {
    if (!rawPrompt.trim() || !apiKey) return;
    setLoading(true);
    setApiError(null);

    const blueprintContext = getBlueprintContext();
    const systemPrompt = buildPromptBuilderPrompt({
      rawPrompt: rawPrompt.trim(),
      projectName,
      projectDesc,
      techStack,
      aiTool: { name: aiTool },
      skillLevel,
      ide: { name: ide },
      blueprintContext,
    });

    const userMsg = rawPrompt.trim();

    try {
      let text = "";

      if (modelId === "gemini") {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: [{ parts: [{ text: userMsg }] }],
            generationConfig: { temperature: 0.6, maxOutputTokens: 4096, responseMimeType: "application/json" }
          })
        });
        const d = await res.json();
        if (d.error) throw new Error(d.error.message);
        text = d.candidates?.[0]?.content?.parts?.[0]?.text || "";

      } else if (modelId === "openai") {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
          body: JSON.stringify({
            model: "gpt-4o", max_tokens: 4096,
            response_format: { type: "json_object" },
            messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userMsg }]
          })
        });
        const d = await res.json();
        if (d.error) throw new Error(d.error.message);
        text = d.choices?.[0]?.message?.content || "";

      } else if (modelId === "claude") {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
          body: JSON.stringify({
            model: "claude-sonnet-4-20250514", max_tokens: 4096,
            system: systemPrompt,
            messages: [{ role: "user", content: userMsg }]
          })
        });
        const d = await res.json();
        if (d.error) throw new Error(d.error.message);
        text = d.content?.find(b => b.type === "text")?.text || "";
      }

      if (!text) throw new Error("No response from AI model");
      const parsed = JSON.parse(text.replace(/```json\s*|```\s*/g, "").trim());
      setResult(parsed);
      setViewMode("result");

      // Save to history (store full result for re-viewing)
      const entry = {
        id: Date.now(),
        original: rawPrompt.trim(),
        engineered: parsed.engineered,
        fullResult: parsed,
        layerTags: parsed.layerTags?.map(lt => lt.layerId).filter(Boolean) || [],
        contextUsed: parsed.contextUsed || [],
        timestamp: new Date().toISOString(),
      };
      const newHistory = [entry, ...history].slice(0, 50);
      setHistory(newHistory);
      try { localStorage.setItem("aeos_prompt_history", JSON.stringify(newHistory)); } catch { /* quota */ }

    } catch (e) {
      setApiError(e.message);
    }
    setLoading(false);
  }

  return (
    <div style={{ animation: "fadeUp 0.4s ease both" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <div style={{ fontFamily: "Syne,sans-serif", fontSize: 20, fontWeight: 700, color: "#fff" }}>Prompt Builder</div>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", letterSpacing: 2, marginTop: 3 }}>WRITE → ENGINEER → LEARN → SHIP</div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {["input", "history"].map(mode => (
            <button key={mode} onClick={() => { setViewMode(mode); if (mode === "input") setResult(null); }}
              style={{
                padding: "6px 12px", borderRadius: 6, cursor: "pointer",
                background: viewMode === mode || (mode === "input" && viewMode === "result") ? `rgba(${rgb(COLOR)},0.12)` : "rgba(255,255,255,0.04)",
                border: `1px solid ${viewMode === mode || (mode === "input" && viewMode === "result") ? `rgba(${rgb(COLOR)},0.3)` : "rgba(255,255,255,0.06)"}`,
                fontFamily: "JetBrains Mono,monospace", fontSize: 10,
                color: viewMode === mode || (mode === "input" && viewMode === "result") ? COLOR : "rgba(255,255,255,0.3)",
              }}>
              {mode === "input" ? "New Prompt" : `History (${history.length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Input View */}
      {(viewMode === "input" || viewMode === "result") && !result && (
        <div>
          <div style={{ marginBottom: 12, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", lineHeight: 1.6 }}>
            Write your prompt as you normally would — AEOS will restructure it like a senior engineer, inject your project context, and explain why each improvement matters.
          </div>

          {/* Quick-start templates */}
          {!rawPrompt && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)", letterSpacing: 2, marginBottom: 8 }}>QUICK START</div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {PROMPT_TEMPLATES.map(t => (
                  <button key={t.label} onClick={() => setRawPrompt(t.text)}
                    style={{
                      padding: "5px 10px", borderRadius: 6, cursor: "pointer",
                      background: "rgba(255,255,255,0.03)", border: `1px solid rgba(${rgb(COLOR)},0.12)`,
                      fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.35)",
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = `rgba(${rgb(COLOR)},0.08)`; e.currentTarget.style.color = COLOR; e.currentTarget.style.borderColor = `rgba(${rgb(COLOR)},0.3)`; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.03)"; e.currentTarget.style.color = "rgba(255,255,255,0.35)"; e.currentTarget.style.borderColor = `rgba(${rgb(COLOR)},0.12)`; }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <textarea
            value={rawPrompt}
            onChange={e => setRawPrompt(e.target.value)}
            placeholder={"Write your rough prompt here...\n\ne.g., \"make me a login page\" or \"add search to the products page\" or \"set up the database schema\""}
            rows={6}
            disabled={loading}
            style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.04)", border: `1px solid ${rawPrompt ? `rgba(${rgb(COLOR)},0.3)` : "rgba(255,255,255,0.08)"}`, borderRadius: 12, padding: "14px 16px", fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.8)", lineHeight: 1.6, outline: "none", resize: "vertical" }}
          />

          {/* Character count + context indicator */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6, padding: "0 4px" }}>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.12)" }}>
              {rawPrompt.length > 0 && `${rawPrompt.length} chars`}
            </div>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: `rgba(${rgb(COLOR)},0.4)` }}>
              {getBlueprintContext() ? "Blueprint context will be injected" : "No blueprint context available yet"}
            </div>
          </div>

          {apiError && <div style={{ marginTop: 10, padding: "10px 14px", background: "rgba(255,50,50,0.1)", border: "1px solid rgba(255,80,80,0.2)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "#FF8888" }}>{apiError}</div>}
          <button onClick={engineerPrompt} disabled={!rawPrompt.trim() || loading}
            style={{
              width: "100%", marginTop: 10, padding: "14px",
              background: !rawPrompt.trim() || loading ? "rgba(255,255,255,0.06)" : `linear-gradient(135deg,${COLOR},#AB47BC)`,
              border: "none", borderRadius: 10,
              fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, letterSpacing: 2,
              color: !rawPrompt.trim() || loading ? "rgba(255,255,255,0.22)" : "#0A0A0F",
              cursor: !rawPrompt.trim() || loading ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
            }}>
            {loading
              ? <><span style={{ display: "inline-block", animation: "spin 1s linear infinite" }}>◌</span> ENGINEERING PROMPT…</>
              : "ENGINEER THIS PROMPT →"}
          </button>
        </div>
      )}

      {/* Result View */}
      {viewMode === "result" && result && (
        <div style={{ animation: "fadeUp 0.3s ease both" }}>
          <button onClick={() => { setResult(null); setViewMode("input"); setRawPrompt(""); }}
            style={{ marginBottom: 16, padding: "6px 14px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)", cursor: "pointer" }}>
            ← Engineer another prompt
          </button>

          {/* Original vs Engineered */}
          <Section title="YOUR ORIGINAL" color="rgba(255,255,255,0.3)" icon="📝">
            <p style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.4)", lineHeight: 1.6, margin: 0, fontStyle: "italic" }}>{rawPrompt}</p>
          </Section>

          <Section title="ENGINEERED PROMPT" color={COLOR} icon="✦">
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
              <CopyButton text={result.engineered} color={COLOR} />
            </div>
            <pre style={{ padding: "14px 16px", background: "rgba(0,0,0,0.3)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.75)", lineHeight: 1.7, whiteSpace: "pre-wrap", margin: 0, overflow: "auto" }}>
              {result.engineered}
            </pre>
          </Section>

          {/* Why Breakdown */}
          {result.sections?.length > 0 && (
            <Section title="WHY IT'S STRUCTURED THIS WAY" color="#E8C547" icon="💡">
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", marginBottom: 10, lineHeight: 1.6 }}>
                Click each section to see why it was added — this is how senior engineers think about prompts.
              </div>
              {result.sections.map((s, i) => {
                const isOpen = expandedSection === i;
                return (
                  <div key={i} style={{ marginBottom: 6 }}>
                    <div
                      onClick={() => setExpandedSection(isOpen ? null : i)}
                      style={{
                        padding: "10px 14px", cursor: "pointer",
                        background: isOpen ? "rgba(232,197,71,0.06)" : "rgba(255,255,255,0.03)",
                        border: `1px solid ${isOpen ? "rgba(232,197,71,0.2)" : "rgba(255,255,255,0.06)"}`,
                        borderRadius: isOpen ? "8px 8px 0 0" : 8,
                        display: "flex", alignItems: "flex-start", gap: 8, transition: "all 0.2s",
                      }}
                    >
                      <span style={{ color: isOpen ? "#E8C547" : "rgba(255,255,255,0.2)", fontSize: 9, fontWeight: "bold", marginTop: 2, transition: "transform 0.2s", transform: isOpen ? "rotate(90deg)" : "none" }}>▶</span>
                      <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.65)", lineHeight: 1.6, flex: 1 }}>"{s.part}"</span>
                    </div>
                    {isOpen && (
                      <div style={{
                        padding: "10px 14px 10px 32px", borderRadius: "0 0 8px 8px",
                        background: "rgba(232,197,71,0.03)", border: "1px solid rgba(232,197,71,0.12)", borderTop: "none",
                        fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.5)", lineHeight: 1.7,
                        animation: "fadeUp 0.15s ease both",
                      }}>
                        {s.why}
                      </div>
                    )}
                  </div>
                );
              })}
            </Section>
          )}

          {/* Context Used */}
          {result.contextUsed?.length > 0 && (
            <Section title="BLUEPRINT CONTEXT INJECTED" color="#4FC4CF" icon="⬡">
              {result.contextUsed.map((ctx, i) => (
                <div key={i} style={{ display: "flex", gap: 8, marginBottom: 6, fontFamily: "JetBrains Mono,monospace", fontSize: 11, lineHeight: 1.6 }}>
                  <span style={{ color: "#4FC4CF", flexShrink: 0 }}>→</span>
                  <span style={{ color: "rgba(255,255,255,0.6)" }}>{ctx}</span>
                </div>
              ))}
            </Section>
          )}

          {/* Tips */}
          {result.tips?.length > 0 && (
            <Section title={`${(aiTool || "AI TOOL").toUpperCase()} TIPS`} color="#FFB347" icon="⚡">
              {result.tips.map((tip, i) => (
                <div key={i} style={{ display: "flex", gap: 8, marginBottom: 6, fontFamily: "JetBrains Mono,monospace", fontSize: 11, lineHeight: 1.6 }}>
                  <span style={{ color: "#FFB347", fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>
                  <span style={{ color: "rgba(255,255,255,0.65)" }}>{tip}</span>
                </div>
              ))}
            </Section>
          )}

          {/* Follow-up */}
          {result.followUp && (
            <div style={{ padding: "12px 16px", background: "rgba(126,232,162,0.06)", border: "1px solid rgba(126,232,162,0.15)", borderRadius: 10, marginBottom: 12, display: "flex", alignItems: "flex-start", gap: 10 }}>
              <div style={{ flex: 1 }}>
                <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "#7EE8A2", letterSpacing: 2, marginRight: 8 }}>FOLLOW-UP PROMPT</span>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.6)", lineHeight: 1.6, marginTop: 4 }}>{result.followUp}</div>
              </div>
              <CopyButton text={result.followUp} color="#7EE8A2" />
            </div>
          )}

          {/* Layer Tags */}
          {result.layerTags?.length > 0 && onNavigateLayer && (
            <Section title="RELATED ENGINEERING LAYERS" color="#4FC4CF" icon="◎">
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", marginBottom: 10, lineHeight: 1.6 }}>
                This prompt touches these layers in your blueprint. Review them for deeper context.
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {result.layerTags.map(lt => {
                  const layer = LAYERS.find(l => l.id === lt.layerId);
                  if (!layer) return null;
                  return (
                    <button
                      key={lt.layerId}
                      onClick={() => onNavigateLayer(lt.layerId)}
                      style={{
                        display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
                        background: `rgba(${rgb(layer.color)},0.06)`, border: `1px solid rgba(${rgb(layer.color)},0.18)`,
                        borderRadius: 10, cursor: "pointer", textAlign: "left", transition: "all 0.2s",
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = `rgba(${rgb(layer.color)},0.12)`; e.currentTarget.style.borderColor = `rgba(${rgb(layer.color)},0.35)`; }}
                      onMouseLeave={e => { e.currentTarget.style.background = `rgba(${rgb(layer.color)},0.06)`; e.currentTarget.style.borderColor = `rgba(${rgb(layer.color)},0.18)`; }}
                    >
                      <div style={{
                        width: 28, height: 28, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center",
                        background: `rgba(${rgb(layer.color)},0.12)`, fontSize: 14, color: layer.color, flexShrink: 0,
                      }}>
                        {layer.icon}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontFamily: "Syne,sans-serif", fontSize: 12, fontWeight: 700, color: layer.color }}>{layer.full}</div>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)", lineHeight: 1.5, marginTop: 2 }}>{lt.reason}</div>
                      </div>
                      <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: layer.color, letterSpacing: 1, flexShrink: 0 }}>GO →</span>
                    </button>
                  );
                })}
              </div>
            </Section>
          )}
        </div>
      )}

      {/* History View */}
      {viewMode === "history" && (
        <div>
          {history.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 20px" }}>
              <div style={{ fontSize: 28, marginBottom: 12, opacity: 0.15 }}>✦</div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.2)", marginBottom: 4 }}>No prompts engineered yet</div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.12)" }}>Write your first prompt to get started</div>
            </div>
          ) : (
            <>
              {/* History header with count + clear */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 2 }}>
                  {history.length} PROMPT{history.length !== 1 ? "S" : ""} ENGINEERED
                </span>
                <button
                  onClick={() => { if (window.confirm("Clear all prompt history?")) { setHistory([]); localStorage.removeItem("aeos_prompt_history"); setSelectedHistoryId(null); } }}
                  style={{ padding: "4px 10px", borderRadius: 5, cursor: "pointer", background: "rgba(255,80,80,0.06)", border: "1px solid rgba(255,80,80,0.15)", fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,80,80,0.5)", letterSpacing: 1, transition: "all 0.2s" }}
                  onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,80,80,0.12)"; e.currentTarget.style.color = "#FF6B6B"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,80,80,0.06)"; e.currentTarget.style.color = "rgba(255,80,80,0.5)"; }}
                >
                  CLEAR ALL
                </button>
              </div>

              {history.map(entry => {
                const isExpanded = selectedHistoryId === entry.id;
                return (
                  <div key={entry.id} style={{ marginBottom: 6, borderRadius: 10, border: `1px solid ${isExpanded ? `rgba(${rgb(COLOR)},0.25)` : "rgba(255,255,255,0.06)"}`, background: isExpanded ? `rgba(${rgb(COLOR)},0.04)` : "rgba(255,255,255,0.03)", transition: "all 0.2s" }}>
                    {/* Entry summary row */}
                    <div
                      onClick={() => setSelectedHistoryId(isExpanded ? null : entry.id)}
                      style={{ padding: "12px 16px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", letterSpacing: 1, marginBottom: 4 }}>ORIGINAL</div>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.5)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: 6 }}>{entry.original?.slice(0, 150)}</div>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", letterSpacing: 1, marginBottom: 4 }}>ENGINEERED</div>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: COLOR, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{entry.engineered?.slice(0, 200)}</div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.15)" }}>
                          {new Date(entry.timestamp).toLocaleDateString()}
                        </div>
                        <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: isExpanded ? COLOR : "rgba(255,255,255,0.15)", letterSpacing: 1, transition: "color 0.2s" }}>
                          {isExpanded ? "COLLAPSE ▲" : "VIEW ▼"}
                        </span>
                      </div>
                    </div>

                    {/* Expanded full result */}
                    {isExpanded && (
                      <div style={{ padding: "0 16px 14px", borderTop: `1px solid rgba(${rgb(COLOR)},0.1)`, animation: "fadeUp 0.2s ease both" }}>
                        {/* Full engineered prompt */}
                        {entry.fullResult?.engineered && (
                          <div style={{ marginTop: 12 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: COLOR, letterSpacing: 2 }}>FULL ENGINEERED PROMPT</span>
                              <CopyButton text={entry.fullResult.engineered} color={COLOR} />
                            </div>
                            <pre style={{ padding: "12px 14px", background: "rgba(0,0,0,0.25)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.65)", lineHeight: 1.7, whiteSpace: "pre-wrap", margin: 0, overflow: "auto", maxHeight: 200 }}>
                              {entry.fullResult.engineered}
                            </pre>
                          </div>
                        )}

                        {/* Follow-up prompt */}
                        {entry.fullResult?.followUp && (
                          <div style={{ marginTop: 10, padding: "10px 14px", background: "rgba(126,232,162,0.05)", border: "1px solid rgba(126,232,162,0.12)", borderRadius: 8, display: "flex", alignItems: "flex-start", gap: 8 }}>
                            <div style={{ flex: 1 }}>
                              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#7EE8A2", letterSpacing: 2 }}>FOLLOW-UP</span>
                              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.5)", lineHeight: 1.5, marginTop: 3 }}>{entry.fullResult.followUp}</div>
                            </div>
                            <CopyButton text={entry.fullResult.followUp} color="#7EE8A2" />
                          </div>
                        )}

                        {/* Context + Layer tags row */}
                        <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap", alignItems: "center" }}>
                          {entry.contextUsed?.length > 0 && (
                            <>
                              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(79,196,207,0.5)", letterSpacing: 1 }}>CONTEXT:</span>
                              {entry.contextUsed.map((c, i) => (
                                <span key={i} style={{ padding: "2px 6px", background: "rgba(79,196,207,0.06)", border: "1px solid rgba(79,196,207,0.12)", borderRadius: 4, fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(79,196,207,0.5)" }}>
                                  {c.length > 40 ? c.slice(0, 40) + "…" : c}
                                </span>
                              ))}
                            </>
                          )}
                          {entry.layerTags?.length > 0 && onNavigateLayer && (
                            entry.layerTags.map(lid => {
                              const layer = LAYERS.find(l => l.id === lid);
                              if (!layer) return null;
                              return (
                                <button key={lid} onClick={e => { e.stopPropagation(); onNavigateLayer(lid); }}
                                  style={{
                                    padding: "3px 8px", borderRadius: 5, cursor: "pointer",
                                    background: `rgba(${rgb(layer.color)},0.08)`, border: `1px solid rgba(${rgb(layer.color)},0.2)`,
                                    fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: layer.color,
                                    display: "flex", alignItems: "center", gap: 4, transition: "all 0.2s",
                                  }}
                                >
                                  <span style={{ fontSize: 10 }}>{layer.icon}</span> {layer.name}
                                </button>
                              );
                            })
                          )}
                        </div>

                        {/* Actions: Re-use prompt + Delete */}
                        <div style={{ display: "flex", gap: 8, marginTop: 12, justifyContent: "flex-end" }}>
                          <button
                            onClick={e => { e.stopPropagation(); setRawPrompt(entry.original || ""); setViewMode("input"); setResult(null); setSelectedHistoryId(null); }}
                            style={{
                              padding: "6px 12px", borderRadius: 6, cursor: "pointer",
                              background: `rgba(${rgb(COLOR)},0.08)`, border: `1px solid rgba(${rgb(COLOR)},0.2)`,
                              fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: COLOR, letterSpacing: 1,
                              transition: "all 0.2s",
                            }}
                            onMouseEnter={e => { e.currentTarget.style.background = `rgba(${rgb(COLOR)},0.15)`; }}
                            onMouseLeave={e => { e.currentTarget.style.background = `rgba(${rgb(COLOR)},0.08)`; }}
                          >
                            RE-USE PROMPT
                          </button>
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              const newHistory = history.filter(h => h.id !== entry.id);
                              setHistory(newHistory);
                              setSelectedHistoryId(null);
                              try { localStorage.setItem("aeos_prompt_history", JSON.stringify(newHistory)); } catch { /* quota */ }
                            }}
                            style={{
                              padding: "6px 12px", borderRadius: 6, cursor: "pointer",
                              background: "rgba(255,80,80,0.06)", border: "1px solid rgba(255,80,80,0.15)",
                              fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,80,80,0.5)", letterSpacing: 1,
                              transition: "all 0.2s",
                            }}
                            onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,80,80,0.12)"; e.currentTarget.style.color = "#FF6B6B"; }}
                            onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,80,80,0.06)"; e.currentTarget.style.color = "rgba(255,80,80,0.5)"; }}
                          >
                            DELETE
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, color, icon, children }) {
  return (
    <div style={{ padding: "16px 18px", marginBottom: 12, background: `rgba(${rgb(color)},0.05)`, border: `1px solid rgba(${rgb(color)},0.15)`, borderRadius: 12 }}>
      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color, letterSpacing: 2, marginBottom: 10 }}>{icon} {title}</div>
      {children}
    </div>
  );
}
