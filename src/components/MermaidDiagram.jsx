import { useEffect, useRef, useState } from "react";

let mermaidInstance = null;
let initPromise = null;

function ensureMermaid() {
  if (initPromise) return initPromise;
  initPromise = import("mermaid").then(mod => {
    mermaidInstance = mod.default;
    mermaidInstance.initialize({
      startOnLoad: false,
      theme: "dark",
      themeVariables: {
        primaryColor: "#1a1a2e",
        primaryTextColor: "#E8E8F0",
        primaryBorderColor: "#E8C547",
        lineColor: "#4FC4CF",
        secondaryColor: "#111118",
        tertiaryColor: "#0A0A0F",
        textColor: "#E8E8F0",
        mainBkg: "#111118",
        nodeBorder: "#4FC4CF",
        clusterBkg: "rgba(255,255,255,0.03)",
        clusterBorder: "rgba(255,255,255,0.1)",
        titleColor: "#E8C547",
        edgeLabelBackground: "#111118",
        nodeTextColor: "#E8E8F0",
      },
      flowchart: { curve: "basis", padding: 12 },
      er: { fontSize: 12 },
      sequence: { actorFontFamily: "JetBrains Mono,monospace", messageFontFamily: "JetBrains Mono,monospace" },
      fontFamily: "JetBrains Mono,monospace",
    });
  });
  return initPromise;
}

let renderCounter = 0;

export default function MermaidDiagram({ code, style }) {
  const containerRef = useRef(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!code || !containerRef.current) return;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        await ensureMermaid();
        if (cancelled) return;
        const id = `mermaid-${++renderCounter}`;
        const { svg } = await mermaidInstance.render(id, code.trim());
        if (cancelled) return;
        containerRef.current.innerHTML = svg;

        // Style the rendered SVG to fit
        const svgEl = containerRef.current.querySelector("svg");
        if (svgEl) {
          svgEl.style.maxWidth = "100%";
          svgEl.style.height = "auto";
          svgEl.style.borderRadius = "8px";
        }
      } catch (e) {
        if (!cancelled) setError(e.message || "Failed to render diagram");
      }
      if (!cancelled) setLoading(false);
    })();

    return () => { cancelled = true; };
  }, [code]);

  if (!code) return null;

  return (
    <div style={{ position: "relative", ...style }}>
      {loading && (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
          fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.2)",
        }}>
          Rendering diagram…
        </div>
      )}
      {error && (
        <div style={{
          padding: 14, borderRadius: 10,
          background: "rgba(255,50,50,0.06)", border: "1px solid rgba(255,80,80,0.15)",
        }}>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "#FF5A5A", letterSpacing: 1, marginBottom: 8 }}>DIAGRAM RENDER ERROR</div>
          <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.4)", lineHeight: 1.6, marginBottom: 10 }}>{error}</div>
          <details style={{ cursor: "pointer" }}>
            <summary style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 9, color: "rgba(255,255,255,0.2)" }}>Raw Mermaid code</summary>
            <pre style={{
              marginTop: 8, padding: 12, borderRadius: 8, background: "rgba(0,0,0,0.3)",
              fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "rgba(255,255,255,0.35)",
              whiteSpace: "pre-wrap", wordBreak: "break-word", lineHeight: 1.6, overflow: "auto", maxHeight: 200,
            }}>{code}</pre>
          </details>
        </div>
      )}
      <div ref={containerRef} style={{ display: loading || error ? "none" : "block" }} />
    </div>
  );
}
