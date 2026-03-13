import { useState } from "react";
import { rgb } from "../utils";
import { BrandIcon } from "./icons";

// ─── Copy Button ───────────────────────────────────────────────────

export function CopyButton({ text, color }) {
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

// ─── Progress Ring ─────────────────────────────────────────────────

export function ProgressRing({ pct, color, size = 46 }) {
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

// ─── Pill Selector ─────────────────────────────────────────────────
// Reusable multi-select pill component

export function PillSelector({ options, selected, onToggle, color = "#E8C547", multi = false, disabled = false }) {
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {options.map(opt => {
        const isActive = multi ? selected?.includes(opt.id) : selected === opt.id;
        return (
          <button
            key={opt.id}
            onClick={() => !disabled && onToggle(opt.id)}
            disabled={disabled}
            style={{
              padding: "8px 14px", borderRadius: 8, cursor: disabled ? "not-allowed" : "pointer",
              background: isActive ? `rgba(${rgb(opt.color || color)},0.15)` : "rgba(255,255,255,0.04)",
              border: `1px solid ${isActive ? (opt.color || color) : "rgba(255,255,255,0.08)"}`,
              fontFamily: "JetBrains Mono,monospace", fontSize: 11,
              color: isActive ? "#fff" : "rgba(255,255,255,0.5)",
              transition: "all 0.2s", display: "flex", alignItems: "center", gap: 8,
            }}
          >
            <BrandIcon id={opt.id} size={16} color={isActive ? (opt.color || color) : "rgba(255,255,255,0.3)"} />
            <span>{opt.name}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Section Label ─────────────────────────────────────────────────

export function Label({ children }) {
  return (
    <label style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.32)", letterSpacing: 3, display: "block", marginBottom: 10 }}>
      {children}
    </label>
  );
}

// ─── Expandable "Why?" Section ─────────────────────────────────────

export function WhyToggle({ text, color = "#E8C547" }) {
  const [open, setOpen] = useState(false);
  if (!text) return null;
  return (
    <div style={{ marginTop: 6 }}>
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
        style={{
          background: "none", border: "none", padding: 0, cursor: "pointer",
          fontFamily: "JetBrains Mono,monospace", fontSize: 10,
          color: open ? color : "rgba(255,255,255,0.25)",
          transition: "color 0.2s",
        }}
      >
        {open ? "▾ why this matters" : "▸ why?"}
      </button>
      {open && (
        <div style={{
          marginTop: 6, padding: "8px 12px", borderRadius: 8,
          background: `rgba(${rgb(color)},0.06)`, border: `1px solid rgba(${rgb(color)},0.15)`,
          fontFamily: "JetBrains Mono,monospace", fontSize: 11,
          color: "rgba(255,255,255,0.55)", lineHeight: 1.6,
          animation: "fadeUp 0.2s ease both",
        }}>
          {text}
        </div>
      )}
    </div>
  );
}

// ─── Prompt Bridge Button ──────────────────────────────────────────
// Turns a Q&A pair into a ready-to-paste prompt for the user's AI tool

export function PromptBridgeButton({ question, answer, layerName, projectName, aiToolName, color }) {
  const [copied, setCopied] = useState(false);

  function buildPrompt() {
    return `I'm working on "${projectName}" and thinking through the ${layerName}. I'm using ${aiToolName || "an AI coding tool"} to build this.

I was asked: "${question}"

My answer: "${answer}"

Based on this context, help me take the next concrete step. Give me:
1. Specific implementation guidance based on my answer
2. Code or configuration I should write now
3. Potential issues to watch for given my decision
4. A follow-up question I should think about next

Be specific to my project and my answer — no generic advice.`;
  }

  function copy() {
    navigator.clipboard.writeText(buildPrompt()).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <button onClick={copy} title="Copy as AI prompt" style={{
      padding: "3px 8px", background: copied ? `rgba(${rgb(color)},0.2)` : "rgba(255,255,255,0.04)",
      border: `1px solid ${copied ? color : "rgba(255,255,255,0.08)"}`,
      borderRadius: 5, fontFamily: "JetBrains Mono,monospace", fontSize: 8,
      color: copied ? color : "rgba(255,255,255,0.3)", cursor: "pointer",
      transition: "all 0.2s", letterSpacing: 1, flexShrink: 0, whiteSpace: "nowrap",
    }}>
      {copied ? "✓ COPIED" : "✦ ASK AI"}
    </button>
  );
}

// ─── Checklist Bridge Button ──────────────────────────────────────
// Turns a checklist task into a ready-to-paste prompt for the user's AI tool

export function ChecklistBridgeButton({ task, why, layerName, projectName, aiToolName, color }) {
  const [copied, setCopied] = useState(false);

  function buildPrompt() {
    const whyContext = why ? `\n\nWhy this matters: "${why}"` : "";
    return `I'm working on "${projectName}" and completing the ${layerName} checklist. I'm using ${aiToolName || "an AI coding tool"} to build this.

Task: "${task}"${whyContext}

Help me complete this task. Give me:
1. Step-by-step instructions specific to my project
2. The exact code, config, or commands I need to run
3. How to verify it's done correctly
4. Common mistakes to avoid for this specific task

Be concrete — give me copy-pasteable output, not theory.`;
  }

  function copy(e) {
    e.stopPropagation();
    navigator.clipboard.writeText(buildPrompt()).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <button onClick={copy} title="Copy as AI prompt" style={{
      padding: "3px 8px", background: copied ? `rgba(${rgb(color)},0.2)` : "rgba(255,255,255,0.04)",
      border: `1px solid ${copied ? color : "rgba(255,255,255,0.08)"}`,
      borderRadius: 5, fontFamily: "JetBrains Mono,monospace", fontSize: 8,
      color: copied ? color : "rgba(255,255,255,0.3)", cursor: "pointer",
      transition: "all 0.2s", letterSpacing: 1, flexShrink: 0, whiteSpace: "nowrap",
    }}>
      {copied ? "✓ COPIED" : "✦ ASK AI"}
    </button>
  );
}

// ─── Severity Badge ────────────────────────────────────────────────

export function SeverityBadge({ severity }) {
  const colors = {
    critical: { bg: "rgba(255,50,50,0.15)", text: "#FF5A5A", border: "rgba(255,80,80,0.3)" },
    warning: { bg: "rgba(255,180,50,0.12)", text: "#FFB347", border: "rgba(255,180,50,0.25)" },
    info: { bg: "rgba(100,180,255,0.1)", text: "#64B5F6", border: "rgba(100,180,255,0.2)" },
  };
  const c = colors[severity] || colors.info;
  return (
    <span style={{
      padding: "2px 8px", borderRadius: 4, fontSize: 9, letterSpacing: 1,
      fontFamily: "JetBrains Mono,monospace", fontWeight: 600,
      background: c.bg, color: c.text, border: `1px solid ${c.border}`,
    }}>
      {severity?.toUpperCase()}
    </span>
  );
}

// ─── Priority Badge ────────────────────────────────────────────────

export function PriorityBadge({ priority }) {
  const colors = {
    critical: "#FF5A5A",
    important: "#FFB347",
    "nice-to-have": "#64B5F6",
  };
  const color2 = colors[priority] || "#9E9E9E";
  return (
    <span style={{
      fontSize: 9, fontFamily: "JetBrains Mono,monospace",
      color: color2, opacity: 0.7, letterSpacing: 1,
    }}>
      {priority === "critical" ? "●" : priority === "important" ? "◐" : "○"}
    </span>
  );
}
