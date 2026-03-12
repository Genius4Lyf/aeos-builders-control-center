import { useState } from "react";
import { LAYERS, LAYER_CONNECTIONS } from "../constants";
import { rgb } from "../utils";

// ─── Sub-components (declared outside render) ─────────────────────

function LayerPicker({ selected, onSelect, otherId, side }) {
  return (
    <div>
      <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginBottom: 10 }}>
        {side === "left" ? "LEFT LAYER" : "RIGHT LAYER"}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {LAYERS.map(l => {
          const isSelected = selected === l.id;
          const isOther = otherId === l.id;
          return (
            <button
              key={l.id}
              onClick={() => !isOther && onSelect(l.id)}
              disabled={isOther}
              style={{
                padding: "6px 10px", borderRadius: 7, cursor: isOther ? "not-allowed" : "pointer",
                background: isSelected ? `rgba(${rgb(l.color)},0.15)` : "rgba(255,255,255,0.03)",
                border: `1px solid ${isSelected ? l.color : isOther ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.07)"}`,
                fontFamily: "JetBrains Mono,monospace", fontSize: 10,
                color: isSelected ? l.color : isOther ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.4)",
                transition: "all 0.2s", display: "flex", alignItems: "center", gap: 5,
                opacity: isOther ? 0.4 : 1,
              }}
            >
              <span style={{ fontSize: 12 }}>{l.icon}</span> {l.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MetricBar({ label, value, max, color }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
        <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.3)" }}>{label}</span>
        <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.4)" }}>{value}/{max}</span>
      </div>
      <div style={{ height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2 }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 2, transition: "width 0.5s ease" }} />
      </div>
    </div>
  );
}

function LayerColumn({ layer, data, health, color, getHealthColor, onSelectLayer }) {
  if (!layer || !data) return null;
  const hColor = getHealthColor(health.score);

  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <div style={{
          width: 36, height: 36, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center",
          background: `rgba(${rgb(color)},0.12)`, fontSize: 18, color,
        }}>
          {layer.icon}
        </div>
        <div>
          <div style={{ fontFamily: "Syne,sans-serif", fontSize: 16, fontWeight: 800, color }}>{layer.full}</div>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 2 }}>{layer.tag}</div>
        </div>
      </div>

      {/* Health Score */}
      <div style={{ padding: "12px 14px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 2 }}>HEALTH</span>
          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 20, fontWeight: 700, color: hColor }}>{health.score}%</span>
        </div>
        <MetricBar label="Questions" value={health.answeredQuestions || 0} max={health.totalQuestions || 0} color={color} />
        <MetricBar label="Tasks" value={health.doneChecklist || 0} max={health.totalChecklist || 0} color={color} />
        <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
          {health.deepened && <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#CE93D8", letterSpacing: 1, padding: "2px 6px", background: "rgba(206,147,216,0.1)", borderRadius: 4 }}>DEEPENED</span>}
          {health.hasNotes && <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.3)", letterSpacing: 1, padding: "2px 6px", background: "rgba(255,255,255,0.04)", borderRadius: 4 }}>HAS NOTES</span>}
        </div>
      </div>

      {/* Insight */}
      {data.insight && (
        <div style={{ padding: "10px 14px", background: `rgba(${rgb(color)},0.04)`, border: `1px solid rgba(${rgb(color)},0.1)`, borderRadius: 8, marginBottom: 14 }}>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color, letterSpacing: 2, marginBottom: 6 }}>INSIGHT</div>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.55)", lineHeight: 1.6 }}>{data.insight}</div>
        </div>
      )}

      {/* Questions */}
      {data.questions?.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginBottom: 8 }}>QUESTIONS ({data.questions.length})</div>
          {data.questions.map((q, i) => (
            <div key={i} style={{ padding: "6px 0", fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.45)", lineHeight: 1.5, borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
              {i + 1}. {q}
            </div>
          ))}
        </div>
      )}

      {/* Red Flags */}
      {data.redFlags?.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginBottom: 8 }}>RED FLAGS ({data.redFlags.length})</div>
          {data.redFlags.map((rf, i) => {
            const flag = typeof rf === "object" ? rf : { text: rf, severity: "info" };
            const sevColors = { critical: "#FF5A5A", warning: "#FFB347", info: "#64B5F6" };
            return (
              <div key={i} style={{ padding: "5px 0", display: "flex", alignItems: "center", gap: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.45)", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: sevColors[flag.severity] || sevColors.info, flexShrink: 0 }} />
                {flag.text || rf}
              </div>
            );
          })}
        </div>
      )}

      {/* Tasks summary */}
      {(() => {
        const items = data.buildSteps || data.checklist || [];
        if (!items.length) return null;
        const diffColors = { "copy-paste": "#7EE8A2", "follow-along": "#E8C547", "think-first": "#FF8A65", critical: "#FF5A5A", important: "#FFB347", "nice-to-have": "#64B5F6" };
        return (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginBottom: 8 }}>TASKS ({items.length})</div>
            {items.map((item, i) => {
              const text = data.buildSteps ? item.task : (typeof item === "object" ? item.text : item);
              const tag = data.buildSteps ? item.difficulty : (typeof item === "object" ? item.priority : "important");
              return (
                <div key={i} style={{ padding: "5px 0", display: "flex", alignItems: "center", gap: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                  <span style={{ color: diffColors[tag] || "#9E9E9E", fontSize: 8 }}>●</span>
                  {text}
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* Go to layer */}
      <button
        onClick={() => onSelectLayer(layer.id)}
        style={{
          width: "100%", padding: "10px", borderRadius: 8, cursor: "pointer",
          background: `rgba(${rgb(color)},0.08)`, border: `1px solid rgba(${rgb(color)},0.2)`,
          fontFamily: "JetBrains Mono,monospace", fontSize: 10, color, letterSpacing: 2,
          transition: "all 0.2s",
        }}
      >
        OPEN {layer.name.toUpperCase()} →
      </button>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────

export default function CompareView({ blueprint, getLayerHealth, getHealthColor, onSelectLayer }) {
  const [leftId, setLeftId] = useState(null);
  const [rightId, setRightId] = useState(null);

  const leftLayer = LAYERS.find(l => l.id === leftId);
  const rightLayer = LAYERS.find(l => l.id === rightId);
  const leftData = leftId ? blueprint.layers?.[leftId] : null;
  const rightData = rightId ? blueprint.layers?.[rightId] : null;
  const leftHealth = leftId ? getLayerHealth(leftId) : null;
  const rightHealth = rightId ? getLayerHealth(rightId) : null;

  // Find shared connections
  const leftConns = leftId ? (LAYER_CONNECTIONS[leftId] || []).map(c => c.target) : [];
  const rightConns = rightId ? (LAYER_CONNECTIONS[rightId] || []).map(c => c.target) : [];
  const sharedConns = leftConns.filter(c => rightConns.includes(c));
  const leftFeedsRight = leftId && rightId && leftConns.includes(rightId);
  const rightFeedsLeft = leftId && rightId && rightConns.includes(leftId);

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontFamily: "Syne,sans-serif", fontSize: 22, fontWeight: 800, color: "#fff", marginBottom: 6 }}>
          Compare Layers
        </div>
        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.35)", lineHeight: 1.7 }}>
          Pick two layers to compare side-by-side. Spot gaps, overlaps, and connection points.
        </div>
      </div>

      {/* Pickers */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }} className="compare-pickers">
        <LayerPicker selected={leftId} onSelect={setLeftId} otherId={rightId} side="left" />
        <LayerPicker selected={rightId} onSelect={setRightId} otherId={leftId} side="right" />
      </div>

      {/* Connection Badge */}
      {leftId && rightId && (
        <div style={{ marginBottom: 20, display: "flex", gap: 10, flexWrap: "wrap" }}>
          {leftFeedsRight && (
            <div style={{ padding: "8px 14px", background: `rgba(${rgb(leftLayer.color)},0.06)`, border: `1px solid rgba(${rgb(leftLayer.color)},0.18)`, borderRadius: 8, display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontFamily: "Syne,sans-serif", fontSize: 11, fontWeight: 700, color: leftLayer.color }}>{leftLayer.name}</span>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.3)" }}>→</span>
              <span style={{ fontFamily: "Syne,sans-serif", fontSize: 11, fontWeight: 700, color: rightLayer.color }}>{rightLayer.name}</span>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", marginLeft: 4 }}>
                {LAYER_CONNECTIONS[leftId]?.find(c => c.target === rightId)?.reason}
              </span>
            </div>
          )}
          {rightFeedsLeft && (
            <div style={{ padding: "8px 14px", background: `rgba(${rgb(rightLayer.color)},0.06)`, border: `1px solid rgba(${rgb(rightLayer.color)},0.18)`, borderRadius: 8, display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontFamily: "Syne,sans-serif", fontSize: 11, fontWeight: 700, color: rightLayer.color }}>{rightLayer.name}</span>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.3)" }}>→</span>
              <span style={{ fontFamily: "Syne,sans-serif", fontSize: 11, fontWeight: 700, color: leftLayer.color }}>{leftLayer.name}</span>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", marginLeft: 4 }}>
                {LAYER_CONNECTIONS[rightId]?.find(c => c.target === leftId)?.reason}
              </span>
            </div>
          )}
          {!leftFeedsRight && !rightFeedsLeft && (
            <div style={{ padding: "8px 14px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.25)" }}>
              No direct connection between these layers
            </div>
          )}
          {sharedConns.length > 0 && (
            <div style={{ padding: "8px 14px", background: "rgba(232,197,71,0.05)", border: "1px solid rgba(232,197,71,0.15)", borderRadius: 8, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#E8C547", letterSpacing: 2 }}>SHARED</span>
              {sharedConns.map(cid => {
                const cl = LAYERS.find(l => l.id === cid);
                return cl ? (
                  <span key={cid} style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: cl.color }}>{cl.icon} {cl.name}</span>
                ) : null;
              })}
            </div>
          )}
        </div>
      )}

      {/* Side-by-side comparison */}
      {leftId && rightId && leftData && rightData ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }} className="compare-columns">
          <LayerColumn layer={leftLayer} data={leftData} health={leftHealth} color={leftLayer.color} getHealthColor={getHealthColor} onSelectLayer={onSelectLayer} />
          <LayerColumn layer={rightLayer} data={rightData} health={rightHealth} color={rightLayer.color} getHealthColor={getHealthColor} onSelectLayer={onSelectLayer} />
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "60px 20px" }}>
          <div style={{ fontSize: 32, color: "rgba(255,255,255,0.06)", marginBottom: 16 }}>⬡ ⬡</div>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "rgba(255,255,255,0.2)", lineHeight: 1.7 }}>
            Select two layers above to compare them side-by-side
          </div>
        </div>
      )}
    </div>
  );
}
