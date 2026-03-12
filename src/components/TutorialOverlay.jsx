import { useState, useEffect, useCallback, useRef } from "react";
import { LAYERS, PHASES } from "../constants";
import { rgb, markTutorialSeen } from "../utils";

const TUTORIAL_STEPS = [
  {
    id: "welcome",
    title: "Welcome to AEOS",
    body: "Your AI-generated engineering blueprint is ready. This walkthrough will show you how to use every part of the dashboard to level up your engineering game.",
    target: null,
    icon: "Æ",
    color: "#E8C547",
  },
  {
    id: "topbar-stats",
    title: "Your Project Vitals",
    body: "These numbers show your project's maturity score, overall health, and task completion. They update in real-time as you work through each layer.",
    target: "[data-tour='stats']",
    icon: "◎",
    color: "#E8C547",
    placement: "below",
  },
  {
    id: "mode-toggle",
    title: "Guided vs Full Mode",
    body: "GUIDED mode walks you through layers one at a time — perfect for beginners. FULL mode shows the sidebar with all layers at once. Switch anytime.",
    target: "[data-tour='mode-toggle']",
    icon: "⇄",
    color: "#7EE8A2",
    placement: "below",
  },
  {
    id: "actions",
    title: "Quick Actions",
    body: "MAP shows a bird's eye view of all layers. SHARE creates a link to your blueprint. EXPORT downloads it as Markdown. TOUR replays this walkthrough.",
    target: "[data-tour='actions']",
    icon: "↗",
    color: "#4FC4CF",
    placement: "below",
  },
  {
    id: "sidebar",
    title: "Layer Navigation",
    body: "The sidebar lists all 11 layers grouped by phase — Plan, Build, and Ship. The colored dots show health. Click any layer to jump to it. The NEXT UP section suggests what to work on.",
    target: "[data-tour='sidebar']",
    icon: "◈",
    color: "#B39DDB",
    placement: "right",
    fallbackToGuided: "[data-tour='guided-trail']",
    fallbackBody: "The progress trail shows your path through all layers. Click any layer dot to jump to it. The colored dots show completion status.",
    fallbackTitle: "Your Layer Path",
  },
  {
    id: "main-content",
    title: "Layer Workspace",
    body: "This is where the action happens. Each layer shows questions to answer, prompts to copy into your AI tool, red flags to watch for, and a prioritized checklist of tasks.",
    target: "[data-tour='main-content']",
    icon: "⚙",
    color: "#FF8A65",
    placement: "left",
    fallbackToGuided: "[data-tour='main-content']",
  },
  {
    id: "view-switcher",
    title: "Switch Views",
    body: "LAYERS is the main workspace. MAP gives you a bird's eye view. COMPARE lets you see two layers side-by-side. ERRORS opens the Error Lab for debugging.",
    target: "[data-tour='view-switcher']",
    icon: "⊞",
    color: "#CE93D8",
    placement: "right",
    fallbackToGuided: "[data-tour='guided-nav']",
    fallbackBody: "Use PREV/NEXT to move between layers, or click ERROR LAB to paste and analyze error messages.",
    fallbackTitle: "Navigate Layers",
  },
  {
    id: "layers-overview",
    title: "The 11 Engineering Layers",
    body: "Your blueprint covers the full engineering lifecycle across 3 phases. Work through them in order, or jump to what matters most.",
    target: null,
    icon: "◈",
    color: "#4FC4CF",
    layers: true,
  },
  {
    id: "health-explained",
    title: "How Health Works",
    body: "Each layer's health = tasks done (40%) + questions answered (30%) + layer deepened (15%) + notes written (15%). Aim for 75%+ to go green. Answer all questions to unlock DEEPEN for personalized guidance.",
    target: null,
    icon: "♥",
    color: "#7EE8A2",
  },
  {
    id: "done",
    title: "You're Ready",
    body: "Start with the first recommended layer, answer its questions, work the checklist, then move on. Build like an engineer — one layer at a time.",
    target: null,
    icon: "✦",
    color: "#E8C547",
  },
];

const PAD = 8; // spotlight padding around target element

export default function TutorialOverlay({ onClose }) {
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState(null); // target element bounding rect
  const [animKey, setAnimKey] = useState(0);
  const cardRef = useRef(null);

  const current = TUTORIAL_STEPS[step];
  const total = TUTORIAL_STEPS.length;
  const isFirst = step === 0;
  const isLast = step === total - 1;

  // Measure target element position
  useEffect(() => {
    function measure() {
      let selector = current.target;
      let el = selector ? document.querySelector(selector) : null;

      // Fallback for guided mode (sidebar doesn't exist)
      if (!el && current.fallbackToGuided) {
        selector = current.fallbackToGuided;
        el = document.querySelector(selector);
      }

      if (el) {
        const r = el.getBoundingClientRect();
        setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      } else {
        setRect(null);
      }
    }

    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step, current.target, current.fallbackToGuided]);

  const next = useCallback(() => {
    if (isLast) {
      markTutorialSeen();
      onClose();
    } else {
      setStep(s => s + 1);
      setAnimKey(k => k + 1);
    }
  }, [isLast, onClose]);

  const prev = useCallback(() => {
    if (!isFirst) {
      setStep(s => s - 1);
      setAnimKey(k => k + 1);
    }
  }, [isFirst]);

  const skip = useCallback(() => {
    markTutorialSeen();
    onClose();
  }, [onClose]);

  // Keyboard navigation
  useEffect(() => {
    function handleKey(e) {
      if (e.key === "ArrowRight" || e.key === "Enter") next();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "Escape") skip();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [next, prev, skip]);

  // Determine whether we hit the fallback
  const usedFallback = current.target && !document.querySelector(current.target) && current.fallbackToGuided;
  const displayTitle = usedFallback && current.fallbackTitle ? current.fallbackTitle : current.title;
  const displayBody = usedFallback && current.fallbackBody ? current.fallbackBody : current.body;
  const placement = current.placement || "center";

  // Estimate card height so we can clamp within viewport
  const estimatedCardHeight = current.layers ? 420 : 280;

  // Calculate card position relative to spotlight
  function getCardStyle() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (!rect) {
      // Centered card (no target) — clamp so it doesn't overflow viewport
      return {
        position: "fixed",
        top: Math.max(16, Math.min((vh - estimatedCardHeight) / 2, vh - estimatedCardHeight - 16)),
        left: "50%",
        transform: "translateX(-50%)",
      };
    }

    const cardWidth = 360;
    const cardMargin = 16;

    // For very wide or tall targets that leave no room beside them,
    // overlay the card centered on screen instead
    const roomRight = vw - (rect.left + rect.width + PAD);
    const roomLeft = rect.left - PAD;
    const roomBelow = vh - (rect.top + rect.height + PAD);
    const roomAbove = rect.top - PAD;
    const fitsRight = roomRight >= cardWidth + cardMargin * 2;
    const fitsLeft = roomLeft >= cardWidth + cardMargin * 2;
    const fitsBelow = roomBelow >= estimatedCardHeight + cardMargin * 2;
    const fitsAbove = roomAbove >= estimatedCardHeight + cardMargin * 2;

    let top, left;

    if (placement === "below" || placement === "above") {
      if (fitsBelow) {
        top = rect.top + rect.height + PAD + cardMargin;
      } else if (fitsAbove) {
        top = rect.top - PAD - cardMargin - estimatedCardHeight;
      } else {
        // No room above or below — center vertically on screen
        top = (vh - estimatedCardHeight) / 2;
      }
      left = Math.max(16, Math.min(rect.left, vw - cardWidth - 16));
    } else if (placement === "right") {
      if (fitsRight) {
        left = rect.left + rect.width + PAD + cardMargin;
      } else if (fitsLeft) {
        left = rect.left - PAD - cardMargin - cardWidth;
      } else {
        // Target too wide — center card horizontally over it
        left = Math.max(16, (vw - cardWidth) / 2);
      }
      top = rect.top + (rect.height - estimatedCardHeight) / 2;
    } else if (placement === "left") {
      if (fitsLeft) {
        left = rect.left - PAD - cardMargin - cardWidth;
      } else if (fitsRight) {
        left = rect.left + rect.width + PAD + cardMargin;
      } else {
        left = Math.max(16, (vw - cardWidth) / 2);
      }
      top = rect.top + (rect.height - estimatedCardHeight) / 2;
    }

    // Always clamp within viewport
    top = Math.max(16, Math.min(top, vh - estimatedCardHeight - 16));
    left = Math.max(16, Math.min(left, vw - cardWidth - 16));

    return { position: "fixed", top, left };
  }

  // Build the spotlight overlay using box-shadow trick:
  // A transparent div positioned over the target, with a huge box-shadow covering everything else
  const spotlightStyle = rect ? {
    position: "fixed",
    top: rect.top - PAD,
    left: rect.left - PAD,
    width: rect.width + PAD * 2,
    height: rect.height + PAD * 2,
    borderRadius: 12,
    boxShadow: "0 0 0 9999px rgba(5,5,10,0.82)",
    zIndex: 2000,
    pointerEvents: "none",
    transition: "all 0.35s cubic-bezier(0.4,0,0.2,1)",
    border: `2px solid rgba(${rgb(current.color)},0.4)`,
  } : null;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1999 }}>
      {/* Full-screen dim when no target, or clickable backdrop */}
      {!rect && (
        <div
          onClick={skip}
          style={{
            position: "absolute", inset: 0,
            background: "rgba(5,5,10,0.85)",
            backdropFilter: "blur(6px)",
          }}
        />
      )}

      {/* Spotlight cutout */}
      {spotlightStyle && <div style={spotlightStyle} />}

      {/* Clickable overlay areas around spotlight */}
      {rect && (
        <div onClick={skip} style={{
          position: "fixed", inset: 0, zIndex: 2000,
          cursor: "pointer",
          // transparent — the box-shadow on the spotlight div provides the visual dim
          background: "transparent",
        }} />
      )}

      {/* Tooltip Card */}
      <div
        ref={cardRef}
        key={animKey}
        style={{
          ...getCardStyle(),
          width: rect ? 360 : "92%",
          maxWidth: rect ? 360 : 480,
          maxHeight: "calc(100vh - 32px)",
          overflowY: "auto",
          zIndex: 2001,
          background: "#111118",
          border: `1px solid rgba(${rgb(current.color)},0.35)`,
          borderRadius: 16,
          padding: "24px 22px 20px",
          boxShadow: `0 8px 40px rgba(0,0,0,0.7), 0 0 30px rgba(${rgb(current.color)},0.1)`,
          animation: "fadeUp 0.25s ease both",
        }}
      >
        {/* Step dots */}
        <div style={{
          display: "flex", gap: 3, marginBottom: 16, justifyContent: "center",
        }}>
          {TUTORIAL_STEPS.map((_, i) => (
            <div key={i} style={{
              width: i === step ? 18 : 6, height: 4, borderRadius: 2,
              background: i === step ? current.color : i < step ? `rgba(${rgb(current.color)},0.4)` : "rgba(255,255,255,0.08)",
              transition: "all 0.3s ease",
            }} />
          ))}
        </div>

        {/* Icon + counter */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: `rgba(${rgb(current.color)},0.12)`,
            border: `1px solid rgba(${rgb(current.color)},0.25)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, color: current.color,
            boxShadow: `0 0 16px rgba(${rgb(current.color)},0.15)`,
          }}>
            {current.icon}
          </div>
          <div style={{
            fontFamily: "JetBrains Mono,monospace", fontSize: 9,
            color: "rgba(255,255,255,0.2)", letterSpacing: 2,
          }}>
            {step + 1} / {total}
          </div>
        </div>

        {/* Title */}
        <div style={{
          fontFamily: "Syne,sans-serif", fontSize: 18, fontWeight: 800,
          color: "#fff", marginBottom: 8, lineHeight: 1.3,
        }}>
          {displayTitle}
        </div>

        {/* Body */}
        <div style={{
          fontFamily: "JetBrains Mono,monospace", fontSize: 11,
          color: "rgba(255,255,255,0.55)", lineHeight: 1.8,
          marginBottom: current.layers ? 12 : 20,
        }}>
          {displayBody}
        </div>

        {/* Mini layer map for the layers overview step */}
        {current.layers && (
          <div style={{ marginBottom: 16 }}>
            {PHASES.map(phase => (
              <div key={phase.id} style={{ marginBottom: 6 }}>
                <div style={{
                  fontFamily: "JetBrains Mono,monospace", fontSize: 8,
                  color: "rgba(255,255,255,0.2)", letterSpacing: 3, marginBottom: 3,
                }}>
                  {phase.name.toUpperCase()}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
                  {LAYERS.filter(l => l.phase === phase.id).map(l => (
                    <div key={l.id} style={{
                      padding: "3px 7px", borderRadius: 5,
                      background: `rgba(${rgb(l.color)},0.08)`,
                      border: `1px solid rgba(${rgb(l.color)},0.2)`,
                      fontFamily: "JetBrains Mono,monospace", fontSize: 8,
                      color: l.color, display: "flex", alignItems: "center", gap: 3,
                    }}>
                      <span style={{ fontSize: 9 }}>{l.icon}</span>
                      {l.name}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Navigation */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          {!isLast ? (
            <button
              onClick={skip}
              style={{
                padding: "6px 10px", background: "transparent",
                border: "none", borderRadius: 6, cursor: "pointer",
                fontFamily: "JetBrains Mono,monospace", fontSize: 9,
                color: "rgba(255,255,255,0.2)", letterSpacing: 1,
              }}
              onMouseEnter={e => { e.currentTarget.style.color = "rgba(255,255,255,0.4)"; }}
              onMouseLeave={e => { e.currentTarget.style.color = "rgba(255,255,255,0.2)"; }}
            >
              SKIP
            </button>
          ) : <div />}

          <div style={{ display: "flex", gap: 6 }}>
            {!isFirst && (
              <button
                onClick={prev}
                style={{
                  padding: "8px 14px", borderRadius: 8, cursor: "pointer",
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  fontFamily: "JetBrains Mono,monospace", fontSize: 9,
                  color: "rgba(255,255,255,0.4)", letterSpacing: 2,
                }}
              >
                BACK
              </button>
            )}
            <button
              onClick={next}
              style={{
                padding: "8px 20px", borderRadius: 8, cursor: "pointer",
                background: `linear-gradient(135deg,${current.color},rgba(${rgb(current.color)},0.7))`,
                border: "none",
                fontFamily: "JetBrains Mono,monospace", fontSize: 9, fontWeight: 700,
                color: "#0A0A0F", letterSpacing: 2,
                boxShadow: `0 0 16px rgba(${rgb(current.color)},0.25)`,
              }}
            >
              {isLast ? "START BUILDING" : "NEXT"}
            </button>
          </div>
        </div>

        {/* Keyboard hint */}
        <div style={{
          marginTop: 10, textAlign: "center",
          fontFamily: "JetBrains Mono,monospace", fontSize: 7,
          color: "rgba(255,255,255,0.1)", letterSpacing: 1,
        }}>
          ← → NAVIGATE &nbsp; ESC SKIP &nbsp; ENTER NEXT
        </div>
      </div>
    </div>
  );
}
