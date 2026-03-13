import { useState } from "react";
import { LAYERS } from "../constants";
import { rgb } from "../utils";
import { CopyButton } from "./ui";
import MermaidDiagram from "./MermaidDiagram";

const DIAGRAM_META = {
  systemArchitecture: { icon: "⬡", color: "#4FC4CF", label: "System Architecture", desc: "How your system components connect", layers: ["architecture", "data"] },
  userFlow: { icon: "◎", color: "#E8C547", label: "User Flow", desc: "How users move through your app", layers: ["intent"] },
  erd: { icon: "⬭", color: "#B39DDB", label: "Data Model", desc: "Your database entities and relationships", layers: ["data"] },
  componentTree: { icon: "◈", color: "#7EE8A2", label: "Component Tree", desc: "Your frontend component hierarchy", layers: ["architecture"] },
  apiFlow: { icon: "⚙", color: "#CE93D8", label: "API Flow", desc: "Key API request/response sequences", layers: ["architecture", "security"] },
};

export default function DiagramsView({ blueprint, skillLevel, onNavigateLayer }) {
  const diagrams = blueprint?.diagrams;
  const [activeDiagram, setActiveDiagram] = useState(null);

  if (!diagrams) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 400, gap: 16, opacity: 0.5 }}>
        <div style={{ fontSize: 40 }}>⬡</div>
        <div style={{ fontFamily: "Syne,sans-serif", fontSize: 18, fontWeight: 700, color: "#fff" }}>No Diagrams Yet</div>
        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.3)", textAlign: "center", maxWidth: 360, lineHeight: 1.7 }}>
          Diagrams are generated automatically with your blueprint. Start a new project to see architecture diagrams, user flows, and data models.
        </div>
      </div>
    );
  }

  // Collect available diagrams
  const available = Object.entries(DIAGRAM_META).filter(([key]) => diagrams[key]?.mermaid);

  // Filter by skill level
  const visible = available.filter(([key]) => {
    if (skillLevel === "guided") return key === "systemArchitecture" || key === "userFlow";
    if (skillLevel === "standard") return key !== "apiFlow";
    return true; // advanced sees all
  });

  if (visible.length === 0) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 400, gap: 16, opacity: 0.5 }}>
        <div style={{ fontSize: 40 }}>⬡</div>
        <div style={{ fontFamily: "Syne,sans-serif", fontSize: 18, fontWeight: 700, color: "#fff" }}>Diagrams Unavailable</div>
        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.3)", textAlign: "center", maxWidth: 360, lineHeight: 1.7 }}>
          The AI wasn't able to generate diagrams for this project. Try regenerating the blueprint.
        </div>
      </div>
    );
  }

  const expanded = activeDiagram && diagrams[activeDiagram]?.mermaid;

  return (
    <div style={{ animation: "fadeUp 0.3s ease both" }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(79,196,207,0.12)", border: "1px solid rgba(79,196,207,0.25)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>⬡</div>
          <div>
            <div style={{ fontFamily: "Syne,sans-serif", fontSize: 22, fontWeight: 800, color: "#fff" }}>Architecture Diagrams</div>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", letterSpacing: 2, marginTop: 2 }}>
              {visible.length} DIAGRAMS · AUTO-GENERATED FROM YOUR BLUEPRINT
            </div>
          </div>
        </div>
        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "rgba(255,255,255,0.35)", lineHeight: 1.7 }}>
          {skillLevel === "guided"
            ? "These diagrams show how your app is structured. Click any diagram to expand it."
            : "Visual representations of your system architecture, generated from your blueprint data. Click to expand and copy Mermaid source."
          }
        </div>
      </div>

      {/* Expanded diagram */}
      {expanded && (
        <div style={{
          marginBottom: 20, borderRadius: 14, overflow: "hidden",
          border: `1px solid rgba(${rgb(DIAGRAM_META[activeDiagram]?.color || "#4FC4CF")},0.2)`,
          background: "rgba(255,255,255,0.01)",
        }}>
          <div style={{
            padding: "14px 18px",
            background: `rgba(${rgb(DIAGRAM_META[activeDiagram]?.color || "#4FC4CF")},0.04)`,
            borderBottom: `1px solid rgba(${rgb(DIAGRAM_META[activeDiagram]?.color || "#4FC4CF")},0.1)`,
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 18, color: DIAGRAM_META[activeDiagram]?.color }}>{DIAGRAM_META[activeDiagram]?.icon}</span>
              <div>
                <div style={{ fontFamily: "Syne,sans-serif", fontSize: 16, fontWeight: 700, color: "#fff" }}>{DIAGRAM_META[activeDiagram]?.label}</div>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.25)", marginTop: 2 }}>{diagrams[activeDiagram]?.description}</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <CopyButton text={diagrams[activeDiagram].mermaid} color={DIAGRAM_META[activeDiagram]?.color || "#4FC4CF"} />
              <button onClick={() => setActiveDiagram(null)} style={{
                padding: "4px 10px", borderRadius: 6, cursor: "pointer",
                background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
                fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.4)",
              }}>
                CLOSE
              </button>
            </div>
          </div>
          <div style={{ padding: 20, background: "rgba(0,0,0,0.2)", minHeight: 200 }}>
            <MermaidDiagram code={diagrams[activeDiagram].mermaid} />
          </div>
          {/* Related layers */}
          {DIAGRAM_META[activeDiagram]?.layers?.length > 0 && (
            <div style={{
              padding: "10px 18px", borderTop: `1px solid rgba(${rgb(DIAGRAM_META[activeDiagram]?.color || "#4FC4CF")},0.06)`,
              display: "flex", alignItems: "center", gap: 8,
            }}>
              <span style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.15)", letterSpacing: 2 }}>SOURCED FROM</span>
              {DIAGRAM_META[activeDiagram].layers.map(lid => {
                const l = LAYERS.find(x => x.id === lid);
                return l ? (
                  <button key={lid} onClick={() => onNavigateLayer?.(lid)} style={{
                    padding: "2px 8px", borderRadius: 4, cursor: "pointer",
                    background: `rgba(${rgb(l.color)},0.08)`, border: `1px solid rgba(${rgb(l.color)},0.2)`,
                    fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: l.color,
                    display: "inline-flex", alignItems: "center", gap: 4,
                  }}>
                    <span style={{ fontSize: 10 }}>{l.icon}</span> {l.name}
                  </button>
                ) : null;
              })}
            </div>
          )}
        </div>
      )}

      {/* Diagram grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {visible.map(([key, meta]) => {
          const diag = diagrams[key];
          const isActive = activeDiagram === key;
          return (
            <button key={key} onClick={() => setActiveDiagram(isActive ? null : key)}
              style={{
                padding: 0, borderRadius: 14, cursor: "pointer", overflow: "hidden", textAlign: "left",
                background: isActive ? `rgba(${rgb(meta.color)},0.06)` : "rgba(255,255,255,0.02)",
                border: `1px solid ${isActive ? `rgba(${rgb(meta.color)},0.25)` : "rgba(255,255,255,0.06)"}`,
                transition: "all 0.2s",
              }}
            >
              {/* Preview */}
              <div style={{ padding: 12, background: "rgba(0,0,0,0.15)", maxHeight: 160, overflow: "hidden", position: "relative" }}>
                <MermaidDiagram code={diag.mermaid} style={{ transform: "scale(0.6)", transformOrigin: "top left", pointerEvents: "none" }} />
                <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 40, background: "linear-gradient(transparent, rgba(10,10,15,0.95))" }} />
              </div>
              {/* Info */}
              <div style={{ padding: "12px 16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 14, color: meta.color }}>{meta.icon}</span>
                  <span style={{ fontFamily: "Syne,sans-serif", fontSize: 13, fontWeight: 700, color: isActive ? meta.color : "#fff" }}>{meta.label}</span>
                </div>
                <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.3)", lineHeight: 1.5 }}>
                  {diag.description || meta.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
