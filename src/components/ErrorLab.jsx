import { useState } from "react";
import { LAYERS } from "../constants";
import { rgb } from "../utils";
import { CopyButton } from "./ui";
import { buildErrorPrompt } from "../prompts";

const COLOR = "#FF8A65";

export default function ErrorLab({ projectName, techStack, skillLevel, modelId, apiKey, onNavigateLayer }) {
  const [errorInput, setErrorInput] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [history, setHistory] = useState(() => {
    try {
      const raw = localStorage.getItem("aeos_error_history");
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });
  const [viewMode, setViewMode] = useState("input"); // input | result | history

  async function analyzeError() {
    if (!errorInput.trim() || !apiKey) return;
    setLoading(true);
    setApiError(null);

    const systemPrompt = buildErrorPrompt({ error: errorInput.trim(), projectName, techStack, skillLevel });
    const userMsg = errorInput.trim();

    try {
      let text = "";

      if (modelId === "gemini") {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: [{ parts: [{ text: userMsg }] }],
            generationConfig: { temperature: 0.5, maxOutputTokens: 4096, responseMimeType: "application/json" }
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
      setAnalysis(parsed);
      setViewMode("result");

      // Save to history
      const entry = { id: Date.now(), error: errorInput.trim().slice(0, 200), concept: parsed.concept?.name, relatedLayers: parsed.relatedLayers?.map(rl => rl.layerId).filter(Boolean) || [], timestamp: new Date().toISOString() };
      const newHistory = [entry, ...history].slice(0, 50);
      setHistory(newHistory);
      try { localStorage.setItem("aeos_error_history", JSON.stringify(newHistory)); } catch { /* quota */ }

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
          <div style={{ fontFamily: "Syne,sans-serif", fontSize: 20, fontWeight: 700, color: "#fff" }}>Error Lab</div>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)", letterSpacing: 2, marginTop: 3 }}>PASTE AN ERROR → LEARN → FIX → GROW</div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {["input", "history"].map(mode => (
            <button key={mode} onClick={() => { setViewMode(mode); if (mode === "input") setAnalysis(null); }}
              style={{
                padding: "6px 12px", borderRadius: 6, cursor: "pointer",
                background: viewMode === mode || (mode === "input" && viewMode === "result") ? `rgba(${rgb(COLOR)},0.12)` : "rgba(255,255,255,0.04)",
                border: `1px solid ${viewMode === mode || (mode === "input" && viewMode === "result") ? `rgba(${rgb(COLOR)},0.3)` : "rgba(255,255,255,0.06)"}`,
                fontFamily: "JetBrains Mono,monospace", fontSize: 10,
                color: viewMode === mode || (mode === "input" && viewMode === "result") ? COLOR : "rgba(255,255,255,0.3)",
              }}>
              {mode === "input" ? "New Error" : `History (${history.length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Input / Result View */}
      {(viewMode === "input" || viewMode === "result") && !analysis && (
        <div>
          <textarea
            value={errorInput}
            onChange={e => setErrorInput(e.target.value)}
            placeholder="Paste your error message, stack trace, or console output here...&#10;&#10;The more context you paste, the better AEOS can help you understand what went wrong."
            rows={8}
            disabled={loading}
            style={{ width: "100%", boxSizing: "border-box", background: "rgba(255,255,255,0.04)", border: `1px solid ${errorInput ? `rgba(${rgb(COLOR)},0.3)` : "rgba(255,255,255,0.08)"}`, borderRadius: 12, padding: "14px 16px", fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.8)", lineHeight: 1.6, outline: "none", resize: "vertical" }}
          />
          {apiError && <div style={{ marginTop: 10, padding: "10px 14px", background: "rgba(255,50,50,0.1)", border: "1px solid rgba(255,80,80,0.2)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "#FF8888" }}>{apiError}</div>}
          <button onClick={analyzeError} disabled={!errorInput.trim() || loading}
            style={{
              width: "100%", marginTop: 14, padding: "14px",
              background: !errorInput.trim() || loading ? "rgba(255,255,255,0.06)" : `linear-gradient(135deg,${COLOR},#FF6E40)`,
              border: "none", borderRadius: 10,
              fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, letterSpacing: 2,
              color: !errorInput.trim() || loading ? "rgba(255,255,255,0.22)" : "#0A0A0F",
              cursor: !errorInput.trim() || loading ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
            }}>
            {loading
              ? <><span style={{ display: "inline-block", animation: "spin 1s linear infinite" }}>◌</span> ANALYZING ERROR…</>
              : "EXPLAIN THIS ERROR →"}
          </button>
        </div>
      )}

      {/* Analysis Result */}
      {viewMode === "result" && analysis && (
        <div style={{ animation: "fadeUp 0.3s ease both" }}>
          <button onClick={() => { setAnalysis(null); setViewMode("input"); setErrorInput(""); }}
            style={{ marginBottom: 16, padding: "6px 14px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)", cursor: "pointer" }}>
            ← Analyze another error
          </button>

          {/* What Happened */}
          <Section title="WHAT HAPPENED" color="#FF8A65" icon="💥">
            <p style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: "rgba(255,255,255,0.8)", lineHeight: 1.7, margin: 0 }}>{analysis.whatHappened}</p>
          </Section>

          {/* Why */}
          <Section title="WHY IT HAPPENED" color="#FFB347" icon="🔍">
            <p style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: "rgba(255,255,255,0.75)", lineHeight: 1.7, margin: 0 }}>{analysis.whyItHappened}</p>
          </Section>

          {/* Concept */}
          {analysis.concept && (
            <Section title={`CONCEPT: ${analysis.concept.name?.toUpperCase()}`} color="#CE93D8" icon="📚">
              <p style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.7)", lineHeight: 1.7, margin: 0 }}>{analysis.concept.explanation}</p>
              {analysis.concept.learnMoreUrl && (
                <a href={analysis.concept.learnMoreUrl} target="_blank" rel="noopener noreferrer"
                  style={{ display: "inline-block", marginTop: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#CE93D8" }}>
                  → Learn more
                </a>
              )}
            </Section>
          )}

          {/* Fix Steps */}
          {analysis.fixSteps?.length > 0 && (
            <Section title="FIX IT YOURSELF" color="#7EE8A2" icon="🛠">
              {analysis.fixSteps.map((step, i) => (
                <div key={i} style={{ display: "flex", gap: 12, marginBottom: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 12, lineHeight: 1.6 }}>
                  <span style={{ color: "#7EE8A2", fontWeight: 700, flexShrink: 0 }}>{i + 1}.</span>
                  <span style={{ color: "rgba(255,255,255,0.75)" }}>{step}</span>
                </div>
              ))}
            </Section>
          )}

          {/* AI Prompt */}
          {analysis.aiPrompt && (
            <Section title="OR PASTE THIS TO YOUR AI AGENT" color="#4FC4CF" icon="✦">
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
                <CopyButton text={analysis.aiPrompt} color="#4FC4CF" />
              </div>
              <pre style={{ padding: "12px 16px", background: "rgba(0,0,0,0.3)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.65)", lineHeight: 1.7, whiteSpace: "pre-wrap", margin: 0, overflow: "auto" }}>
                {analysis.aiPrompt}
              </pre>
            </Section>
          )}

          {/* Prevention */}
          {analysis.preventionTip && (
            <div style={{ padding: "12px 16px", background: "rgba(232,197,71,0.06)", border: "1px solid rgba(232,197,71,0.15)", borderRadius: 10, marginBottom: 12, fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.65)", lineHeight: 1.6 }}>
              <span style={{ color: "#E8C547", marginRight: 8, fontSize: 10, letterSpacing: 2 }}>PREVENTION</span>{analysis.preventionTip}
            </div>
          )}

          {/* Related Layers */}
          {analysis.relatedLayers?.length > 0 && onNavigateLayer && (
            <Section title="RELATED ENGINEERING LAYERS" color="#4FC4CF" icon="⬡">
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.35)", marginBottom: 12, lineHeight: 1.6 }}>
                This error connects to these layers in your blueprint. Review them to prevent similar issues.
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {analysis.relatedLayers.map(rl => {
                  const layer = LAYERS.find(l => l.id === rl.layerId);
                  if (!layer) return null;
                  return (
                    <button
                      key={rl.layerId}
                      onClick={() => onNavigateLayer(rl.layerId)}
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
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)", lineHeight: 1.5, marginTop: 2 }}>{rl.reason}</div>
                      </div>
                      <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: layer.color, letterSpacing: 1, flexShrink: 0 }}>GO →</span>
                    </button>
                  );
                })}
              </div>
            </Section>
          )}

          {/* Related Patterns */}
          {analysis.relatedPatterns?.length > 0 && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 2, alignSelf: "center" }}>RELATED:</span>
              {analysis.relatedPatterns.map((p, i) => (
                <span key={i} style={{ padding: "4px 10px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 6, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.35)" }}>{p}</span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* History View */}
      {viewMode === "history" && (
        <div>
          {history.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 20px", fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.2)" }}>
              No errors analyzed yet. Paste your first error above.
            </div>
          ) : (
            history.map(entry => (
              <div key={entry.id} style={{ padding: "12px 16px", marginBottom: 6, background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.6)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{entry.error}</div>
                    {entry.concept && (
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#CE93D8", marginTop: 4 }}>Concept: {entry.concept}</div>
                    )}
                  </div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.15)", flexShrink: 0 }}>
                    {new Date(entry.timestamp).toLocaleDateString()}
                  </div>
                </div>
                {entry.relatedLayers?.length > 0 && onNavigateLayer && (
                  <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                    {entry.relatedLayers.map(lid => {
                      const layer = LAYERS.find(l => l.id === lid);
                      if (!layer) return null;
                      return (
                        <button key={lid} onClick={() => onNavigateLayer(lid)}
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
                    })}
                  </div>
                )}
              </div>
            ))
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
