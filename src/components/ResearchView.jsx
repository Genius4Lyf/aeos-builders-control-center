import { useState } from "react";
import { LAYERS } from "../constants";
import { rgb } from "../utils";

const CATEGORY_META = {
  domain: { icon: "◎", color: "#E8C547", label: "DOMAIN RESEARCH" },
  competitive: { icon: "⬡", color: "#4FC4CF", label: "COMPETITIVE LANDSCAPE" },
  technical: { icon: "⚙", color: "#CE93D8", label: "LIBRARIES & APIs" },
  challenges: { icon: "⛨", color: "#F48FB1", label: "CHALLENGES & PITFALLS" },
  quickWins: { icon: "◈", color: "#7EE8A2", label: "QUICK WINS" },
};

const RELEVANCE_COLORS = {
  high: { bg: "rgba(255,50,50,0.08)", border: "rgba(255,80,80,0.2)", text: "#FF5A5A" },
  medium: { bg: "rgba(255,180,50,0.08)", border: "rgba(255,180,50,0.2)", text: "#FFB347" },
  low: { bg: "rgba(100,180,255,0.06)", border: "rgba(100,180,255,0.15)", text: "#64B5F6" },
};

function RelevanceBadge({ level }) {
  const c = RELEVANCE_COLORS[level] || RELEVANCE_COLORS.medium;
  return (
    <span style={{ padding: "2px 7px", borderRadius: 4, fontSize: 8, letterSpacing: 1, fontFamily: "JetBrains Mono,monospace", fontWeight: 600, background: c.bg, color: c.text, border: `1px solid ${c.border}` }}>
      {level?.toUpperCase()}
    </span>
  );
}

function LayerTag({ layerId, onClick }) {
  const l = LAYERS.find(x => x.id === layerId);
  if (!l) return null;
  return (
    <button onClick={() => onClick?.(layerId)} style={{
      padding: "2px 8px", borderRadius: 4, cursor: onClick ? "pointer" : "default",
      background: `rgba(${rgb(l.color)},0.08)`, border: `1px solid rgba(${rgb(l.color)},0.2)`,
      fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: l.color,
      display: "inline-flex", alignItems: "center", gap: 4, transition: "all 0.15s",
    }}>
      <span style={{ fontSize: 10 }}>{l.icon}</span> {l.name}
    </button>
  );
}

export default function ResearchView({ blueprint, skillLevel, onNavigateLayer }) {
  const research = blueprint?.research;
  const [filter, setFilter] = useState("all"); // all | high | by category

  if (!research) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 400, gap: 16, opacity: 0.5 }}>
        <div style={{ fontSize: 40 }}>◎</div>
        <div style={{ fontFamily: "Syne,sans-serif", fontSize: 18, fontWeight: 700, color: "#fff" }}>No Research Yet</div>
        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.3)", textAlign: "center", maxWidth: 360, lineHeight: 1.7 }}>
          Research is generated automatically when you create a blueprint. Start a new project to see deep research insights.
        </div>
      </div>
    );
  }

  // Count total insights
  const totalInsights =
    (research.domain?.insights?.length || 0) +
    (research.competitive?.entries?.length || 0) +
    (research.technical?.resources?.length || 0) +
    (research.challenges?.items?.length || 0) +
    (research.quickWins?.items?.length || 0);

  const highPriority =
    (research.domain?.insights?.filter(i => i.relevance === "high").length || 0) +
    (research.competitive?.entries?.filter(i => i.relevance === "high").length || 0) +
    (research.challenges?.items?.filter(i => i.severity === "critical").length || 0);

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(20,184,166,0.12)", border: "1px solid rgba(20,184,166,0.25)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>◎</div>
          <div>
            <div style={{ fontFamily: "Syne,sans-serif", fontSize: 22, fontWeight: 800, color: "#fff" }}>
              {research.researchTitle || "Deep Research"}
            </div>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", letterSpacing: 2, marginTop: 2 }}>
              {totalInsights} INSIGHTS · {highPriority} HIGH PRIORITY
              {research.generatedAt && <> · {new Date(research.generatedAt).toLocaleDateString()}</>}
            </div>
          </div>
        </div>
        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.35)", lineHeight: 1.7 }}>
          {skillLevel === "guided"
            ? "Your AI research engineer analyzed your project and found these insights. Focus on the HIGH priority items first."
            : "Pre-build research pass — domain patterns, competitive analysis, tooling recommendations, and risk assessment."
          }
        </div>
      </div>

      {/* Filter bar */}
      <div style={{ display: "flex", gap: 6, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { id: "all", label: "ALL", count: totalInsights },
          { id: "high", label: "HIGH PRIORITY", count: highPriority },
          ...Object.keys(CATEGORY_META).map(k => ({
            id: k,
            label: CATEGORY_META[k].label,
            count: k === "domain" ? research.domain?.insights?.length || 0
              : k === "competitive" ? research.competitive?.entries?.length || 0
              : k === "technical" ? research.technical?.resources?.length || 0
              : k === "challenges" ? research.challenges?.items?.length || 0
              : research.quickWins?.items?.length || 0,
          })),
        ].map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)}
            style={{
              padding: "5px 10px", borderRadius: 6, cursor: "pointer",
              background: filter === f.id ? "rgba(20,184,166,0.1)" : "rgba(255,255,255,0.03)",
              border: `1px solid ${filter === f.id ? "rgba(20,184,166,0.3)" : "rgba(255,255,255,0.06)"}`,
              fontFamily: "JetBrains Mono,monospace", fontSize: 8, letterSpacing: 1,
              color: filter === f.id ? "#14B8A6" : "rgba(255,255,255,0.3)",
              transition: "all 0.2s",
            }}>
            {f.label} <span style={{ opacity: 0.5 }}>({f.count})</span>
          </button>
        ))}
      </div>

      {/* Category sections */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

        {/* Domain Research */}
        {(filter === "all" || filter === "high" || filter === "domain") && research.domain?.insights?.length > 0 && (
          <CategorySection
            meta={CATEGORY_META.domain}
            title={research.domain.title}
            defaultOpen={filter !== "all" || true}
          >
            {research.domain.insights
              .filter(i => filter !== "high" || i.relevance === "high")
              .map((insight, idx) => (
                <div key={idx} style={{
                  padding: "14px 16px", borderRadius: 10,
                  background: insight.relevance === "high" ? "rgba(232,197,71,0.04)" : "rgba(255,255,255,0.02)",
                  border: `1px solid ${insight.relevance === "high" ? "rgba(232,197,71,0.12)" : "rgba(255,255,255,0.05)"}`,
                  marginBottom: 8,
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <RelevanceBadge level={insight.relevance} />
                    <span style={{ fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, color: "#fff" }}>{insight.topic}</span>
                  </div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.55)", lineHeight: 1.8, marginBottom: 10 }}>
                    {insight.summary}
                  </div>
                  {insight.actionItems?.length > 0 && (
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginBottom: 6 }}>ACTION ITEMS</div>
                      {insight.actionItems.map((a, ai) => (
                        <div key={ai} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 4 }}>
                          <span style={{ color: "#E8C547", fontSize: 10, marginTop: 2, flexShrink: 0 }}>→</span>
                          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.45)", lineHeight: 1.6 }}>{a}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {insight.relatedLayers?.length > 0 && (
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {insight.relatedLayers.map(lid => <LayerTag key={lid} layerId={lid} onClick={onNavigateLayer} />)}
                    </div>
                  )}
                </div>
              ))}
          </CategorySection>
        )}

        {/* Competitive Landscape */}
        {(filter === "all" || filter === "high" || filter === "competitive") && research.competitive?.entries?.length > 0 && (
          <CategorySection
            meta={CATEGORY_META.competitive}
            title={research.competitive.title}
          >
            {research.competitive.entries
              .filter(e => filter !== "high" || e.relevance === "high")
              .map((entry, idx) => (
                <div key={idx} style={{
                  padding: "14px 16px", borderRadius: 10,
                  background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)",
                  marginBottom: 8,
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    {entry.relevance && <RelevanceBadge level={entry.relevance} />}
                    <span style={{ fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, color: "#fff" }}>{entry.name}</span>
                  </div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.45)", lineHeight: 1.7, marginBottom: 6 }}>
                    {entry.pattern}
                  </div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#4FC4CF", lineHeight: 1.6 }}>
                    <span style={{ fontSize: 8, letterSpacing: 2, color: "rgba(79,196,207,0.5)", marginRight: 6 }}>TAKEAWAY</span>
                    {entry.takeaway}
                  </div>
                </div>
              ))}
          </CategorySection>
        )}

        {/* Technical Resources */}
        {(filter === "all" || filter === "technical") && research.technical?.resources?.length > 0 && (
          <CategorySection
            meta={CATEGORY_META.technical}
            title={research.technical.title}
          >
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {research.technical.resources.map((res, idx) => (
                <div key={idx} style={{
                  padding: "14px 16px", borderRadius: 10,
                  background: "rgba(206,147,216,0.03)", border: "1px solid rgba(206,147,216,0.1)",
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                    <span style={{ fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, color: "#fff" }}>{res.name}</span>
                    <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(206,147,216,0.6)", letterSpacing: 1, flexShrink: 0, marginLeft: 8 }}>{res.category?.toUpperCase()}</span>
                  </div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.45)", lineHeight: 1.7, marginBottom: 8 }}>
                    {res.why}
                  </div>
                  {res.alternatives?.length > 0 && (
                    <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", marginBottom: 6 }}>
                      Alt: {res.alternatives.join(", ")}
                    </div>
                  )}
                  {res.relatedLayers?.length > 0 && (
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                      {res.relatedLayers.map(lid => <LayerTag key={lid} layerId={lid} onClick={onNavigateLayer} />)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CategorySection>
        )}

        {/* Challenges */}
        {(filter === "all" || filter === "high" || filter === "challenges") && research.challenges?.items?.length > 0 && (
          <CategorySection
            meta={CATEGORY_META.challenges}
            title={research.challenges.title}
          >
            {research.challenges.items
              .filter(i => filter !== "high" || i.severity === "critical")
              .map((item, idx) => {
                const sevColors = { critical: "#FF5A5A", warning: "#FFB347", info: "#64B5F6" };
                const sevColor = sevColors[item.severity] || sevColors.info;
                return (
                  <div key={idx} style={{
                    padding: "14px 16px", borderRadius: 10,
                    background: item.severity === "critical" ? "rgba(255,50,50,0.04)" : "rgba(255,255,255,0.02)",
                    border: `1px solid ${item.severity === "critical" ? "rgba(255,80,80,0.15)" : "rgba(255,255,255,0.05)"}`,
                    marginBottom: 8, borderLeft: `3px solid ${sevColor}`,
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <span style={{ padding: "2px 7px", borderRadius: 4, fontSize: 8, letterSpacing: 1, fontFamily: "JetBrains Mono,monospace", fontWeight: 600, background: `rgba(${rgb(sevColor)},0.1)`, color: sevColor, border: `1px solid rgba(${rgb(sevColor)},0.2)` }}>
                        {item.severity?.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.55)", lineHeight: 1.8, marginBottom: 8 }}>
                      {item.challenge}
                    </div>
                    <div style={{ padding: "8px 12px", borderRadius: 8, background: "rgba(126,232,162,0.04)", border: "1px solid rgba(126,232,162,0.1)", marginBottom: 8 }}>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(126,232,162,0.5)", letterSpacing: 2, marginBottom: 4 }}>MITIGATION</div>
                      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.45)", lineHeight: 1.7 }}>
                        {item.mitigation}
                      </div>
                    </div>
                    {item.relatedLayers?.length > 0 && (
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                        {item.relatedLayers.map(lid => <LayerTag key={lid} layerId={lid} onClick={onNavigateLayer} />)}
                      </div>
                    )}
                  </div>
                );
              })}
          </CategorySection>
        )}

        {/* Quick Wins */}
        {(filter === "all" || filter === "quickWins") && research.quickWins?.items?.length > 0 && (
          <CategorySection
            meta={CATEGORY_META.quickWins}
            title={research.quickWins.title}
          >
            {research.quickWins.items.map((item, idx) => (
              <div key={idx} style={{
                padding: "14px 16px", borderRadius: 10,
                background: "rgba(126,232,162,0.03)", border: "1px solid rgba(126,232,162,0.1)",
                marginBottom: 8, display: "flex", gap: 12,
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <span style={{ padding: "2px 7px", borderRadius: 4, fontSize: 8, letterSpacing: 1, fontFamily: "JetBrains Mono,monospace", background: "rgba(126,232,162,0.1)", color: "#7EE8A2", border: "1px solid rgba(126,232,162,0.2)" }}>
                      {item.effort?.toUpperCase()} EFFORT
                    </span>
                    <span style={{ padding: "2px 7px", borderRadius: 4, fontSize: 8, letterSpacing: 1, fontFamily: "JetBrains Mono,monospace", background: "rgba(232,197,71,0.1)", color: "#E8C547", border: "1px solid rgba(232,197,71,0.2)" }}>
                      {item.impact?.toUpperCase()} IMPACT
                    </span>
                  </div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.6)", lineHeight: 1.7, marginBottom: 6 }}>
                    {item.win}
                  </div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.35)", lineHeight: 1.6 }}>
                    {item.explanation}
                  </div>
                </div>
              </div>
            ))}
          </CategorySection>
        )}

      </div>
    </div>
  );
}

function CategorySection({ meta, title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{
      borderRadius: 14, overflow: "hidden",
      border: `1px solid rgba(${rgb(meta.color)},0.12)`,
      background: "rgba(255,255,255,0.01)",
    }}>
      <button onClick={() => setOpen(!open)} style={{
        width: "100%", padding: "14px 18px", cursor: "pointer",
        background: `rgba(${rgb(meta.color)},0.04)`,
        border: "none", borderBottom: open ? `1px solid rgba(${rgb(meta.color)},0.08)` : "none",
        display: "flex", alignItems: "center", gap: 10, transition: "all 0.2s",
      }}>
        <span style={{ fontSize: 16, color: meta.color }}>{meta.icon}</span>
        <div style={{ flex: 1, textAlign: "left" }}>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 2 }}>{meta.label}</div>
          <div style={{ fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 700, color: "#fff", marginTop: 2 }}>{title}</div>
        </div>
        <span style={{ fontSize: 10, color: "rgba(255,255,255,0.2)", transform: open ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.2s" }}>▼</span>
      </button>
      {open && (
        <div style={{ padding: 12 }}>
          {children}
        </div>
      )}
    </div>
  );
}
