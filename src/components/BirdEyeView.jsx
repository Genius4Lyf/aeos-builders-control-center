import { useState } from "react";
import { LAYERS, PHASES, LAYER_CONNECTIONS } from "../constants";
import { rgb } from "../utils";

export default function BirdEyeView({ blueprint, getLayerHealth, getHealthColor, onSelectLayer }) {
  const [hoveredLayer, setHoveredLayer] = useState(null);

  // Get connections for hovered layer (both outgoing and incoming)
  const hoveredConnections = hoveredLayer ? {
    outgoing: (LAYER_CONNECTIONS[hoveredLayer] || []).map(c => c.target),
    incoming: Object.entries(LAYER_CONNECTIONS)
      .filter(([, conns]) => conns.some(c => c.target === hoveredLayer))
      .map(([src]) => src),
  } : null;

  function isConnected(lid) {
    if (!hoveredConnections) return false;
    return hoveredConnections.outgoing.includes(lid) || hoveredConnections.incoming.includes(lid);
  }

  function getConnectionDirection(lid) {
    if (!hoveredConnections) return null;
    if (hoveredConnections.outgoing.includes(lid)) return "outgoing";
    if (hoveredConnections.incoming.includes(lid)) return "incoming";
    return null;
  }

  // Overall stats
  const overallHealth = Math.round(LAYERS.reduce((s, l) => s + getLayerHealth(l.id).score, 0) / LAYERS.length);
  const totalAnswered = LAYERS.reduce((s, l) => s + (getLayerHealth(l.id).answeredQuestions || 0), 0);
  const totalQuestions = LAYERS.reduce((s, l) => s + (getLayerHealth(l.id).totalQuestions || 0), 0);
  const totalDone = LAYERS.reduce((s, l) => s + (getLayerHealth(l.id).doneChecklist || 0), 0);
  const totalChecklist = LAYERS.reduce((s, l) => s + (getLayerHealth(l.id).totalChecklist || 0), 0);
  const deepenedCount = LAYERS.filter(l => blueprint.layers?.[l.id]?._deepened).length;

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <div className="birdseye-header" style={{ fontFamily: "Syne,sans-serif", fontSize: 22, fontWeight: 800, color: "#fff", marginBottom: 6 }}>
          Bird's Eye View
        </div>
        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.35)", lineHeight: 1.7 }}>
          Your full engineering blueprint at a glance. Hover to see connections, click to dive in.
        </div>
      </div>

      {/* Stats Bar */}
      <div className="birdseye-stats" style={{ display: "flex", gap: 16, marginBottom: 28, flexWrap: "wrap" }}>
        {[
          { label: "HEALTH", value: `${overallHealth}%`, color: getHealthColor(overallHealth) },
          { label: "QUESTIONS", value: `${totalAnswered}/${totalQuestions}`, color: totalAnswered === totalQuestions && totalQuestions > 0 ? "#7EE8A2" : "#E8C547" },
          { label: "TASKS", value: `${totalDone}/${totalChecklist}`, color: totalDone === totalChecklist && totalChecklist > 0 ? "#7EE8A2" : "#E8C547" },
          { label: "DEEPENED", value: `${deepenedCount}/11`, color: deepenedCount > 0 ? "#CE93D8" : "rgba(255,255,255,0.2)" },
        ].map(stat => (
          <div key={stat.label} style={{ padding: "12px 18px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10, minWidth: 100 }}>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 18, fontWeight: 600, color: stat.color }}>{stat.value}</div>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginTop: 2 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Phase Columns */}
      <div className="birdseye-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20 }}>
        {PHASES.map(phase => {
          const phaseLayers = LAYERS.filter(l => l.phase === phase.id);
          const phaseHealth = Math.round(phaseLayers.reduce((s, l) => s + getLayerHealth(l.id).score, 0) / phaseLayers.length);

          return (
            <div key={phase.id}>
              {/* Phase Header */}
              <div style={{ marginBottom: 12, padding: "10px 14px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <div style={{ fontFamily: "Syne,sans-serif", fontSize: 14, fontWeight: 800, color: "#fff", letterSpacing: 1 }}>{phase.name}</div>
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 12, fontWeight: 600, color: getHealthColor(phaseHealth) }}>{phaseHealth}%</div>
                </div>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 2 }}>{phase.tag}</div>
                {/* Phase health bar */}
                <div style={{ marginTop: 8, height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 2 }}>
                  <div style={{ width: `${phaseHealth}%`, height: "100%", background: getHealthColor(phaseHealth), borderRadius: 2, transition: "width 0.6s ease" }} />
                </div>
              </div>

              {/* Layer Cards */}
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {phaseLayers.map(l => {
                  const health = getLayerHealth(l.id);
                  const isHovered = hoveredLayer === l.id;
                  const connected = isConnected(l.id);
                  const direction = getConnectionDirection(l.id);
                  const isDimmed = hoveredLayer && !isHovered && !connected;
                  const hColor = getHealthColor(health.score);

                  return (
                    <button
                      key={l.id}
                      className="birdseye-card"
                      onClick={() => onSelectLayer(l.id)}
                      onMouseEnter={() => setHoveredLayer(l.id)}
                      onMouseLeave={() => setHoveredLayer(null)}
                      style={{
                        padding: "14px 16px", borderRadius: 12, cursor: "pointer", textAlign: "left",
                        background: isHovered
                          ? `rgba(${rgb(l.color)},0.12)`
                          : connected
                            ? `rgba(${rgb(l.color)},0.06)`
                            : "rgba(255,255,255,0.02)",
                        border: `1px solid ${
                          isHovered ? l.color
                          : connected ? `rgba(${rgb(l.color)},0.3)`
                          : "rgba(255,255,255,0.06)"
                        }`,
                        opacity: isDimmed ? 0.3 : 1,
                        transition: "all 0.25s ease",
                        boxShadow: isHovered ? `0 0 20px rgba(${rgb(l.color)},0.15)` : "none",
                      }}
                    >
                      {/* Top row: icon, name, health */}
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
                          background: `rgba(${rgb(l.color)},${isHovered ? 0.2 : 0.08})`,
                          fontSize: 16, color: l.color, flexShrink: 0,
                          transition: "background 0.2s",
                        }}>
                          {l.icon}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, color: isHovered ? l.color : "#fff", transition: "color 0.2s" }}>
                            {l.name}
                          </div>
                          <div className="birdseye-card-tag" style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: 1 }}>
                            {l.num} {l.tag}
                          </div>
                        </div>
                        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 14, fontWeight: 600, color: hColor, flexShrink: 0 }}>
                          {health.score}
                        </div>
                      </div>

                      {/* Health bar */}
                      <div style={{ height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 2, marginBottom: 8 }}>
                        <div style={{ width: `${health.score}%`, height: "100%", background: l.color, borderRadius: 2, transition: "width 0.5s ease" }} />
                      </div>

                      {/* Signal row */}
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        {health.totalQuestions > 0 && (
                          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: health.answeredQuestions === health.totalQuestions ? l.color : "rgba(255,255,255,0.25)" }}>
                            ? {health.answeredQuestions}/{health.totalQuestions}
                          </span>
                        )}
                        {health.totalChecklist > 0 && (
                          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: health.doneChecklist === health.totalChecklist ? l.color : "rgba(255,255,255,0.25)" }}>
                            ✓ {health.doneChecklist}/{health.totalChecklist}
                          </span>
                        )}
                        {health.deepened && (
                          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#CE93D8", letterSpacing: 1 }}>DEEP</span>
                        )}
                        {health.hasNotes && (
                          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)" }}>✎</span>
                        )}

                        {/* Connection direction indicator */}
                        {connected && direction && (
                          <span style={{ marginLeft: "auto", fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: l.color, letterSpacing: 1 }}>
                            {direction === "outgoing" ? "← FEEDS FROM" : "FEEDS INTO →"}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Connection Detail Panel */}
      {hoveredLayer && (
        <div style={{
          marginTop: 24, padding: "16px 20px", borderRadius: 12,
          background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.08)",
          animation: "fadeUp 0.2s ease both",
        }}>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: 2, marginBottom: 10 }}>
            CONNECTIONS FROM {LAYERS.find(l => l.id === hoveredLayer)?.name.toUpperCase()}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {(LAYER_CONNECTIONS[hoveredLayer] || []).map(conn => {
              const target = LAYERS.find(l => l.id === conn.target);
              if (!target) return null;
              return (
                <div key={conn.target} className="birdseye-conn-row" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 6, height: 6, borderRadius: "50%", background: target.color, flexShrink: 0 }} />
                  <span style={{ fontFamily: "Syne,sans-serif", fontSize: 11, fontWeight: 700, color: target.color, minWidth: 80 }}>{target.name}</span>
                  <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.35)", lineHeight: 1.5 }}>{conn.reason}</span>
                </div>
              );
            })}
            {(LAYER_CONNECTIONS[hoveredLayer] || []).length === 0 && (
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.2)" }}>No outgoing connections</div>
            )}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="birdseye-legend" style={{ marginTop: 24, padding: "12px 16px", background: "rgba(255,255,255,0.02)", borderRadius: 10, display: "flex", gap: 20, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)", letterSpacing: 2 }}>HEALTH</div>
        {[
          { color: "#7EE8A2", label: "75%+" },
          { color: "#E8C547", label: "40-74%" },
          { color: "#FFB347", label: "1-39%" },
          { color: "rgba(255,255,255,0.1)", label: "0%" },
        ].map(item => (
          <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: item.color }} />
            <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.3)" }}>{item.label}</span>
          </div>
        ))}
        <div style={{ marginLeft: 12, fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)", letterSpacing: 2 }}>SIGNALS</div>
        {[
          { icon: "?", label: "Questions" },
          { icon: "✓", label: "Tasks" },
          { icon: "✎", label: "Notes" },
        ].map(item => (
          <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.3)" }}>{item.icon}</span>
            <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)" }}>{item.label}</span>
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "#CE93D8", letterSpacing: 1 }}>DEEP</span>
          <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)" }}>Deepened</span>
        </div>
      </div>
    </div>
  );
}
