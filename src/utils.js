import { STORAGE_KEY, PROJECTS_KEY, PHASES, LAYER_CONNECTIONS } from "./constants";
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent, compressToUTF16, decompressFromUTF16 } from "lz-string";

// ─── Timestamp Helper ─────────────────────────────────────────────
export function now() { return Date.now(); }

// ─── Color Helpers ─────────────────────────────────────────────────

export function rgb(hex) {
  return `${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)}`;
}

// ─── Session Persistence ───────────────────────────────────────────

export function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch { return null; }
}

export function saveSession(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* quota */ }
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

// ─── Multi-Project Storage ─────────────────────────────────────────

export function loadProjects() {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    // Try compressed format first (starts with non-JSON char)
    if (raw[0] !== "[") {
      const json = decompressFromUTF16(raw);
      return json ? JSON.parse(json) : [];
    }
    // Backwards-compatible: parse uncompressed JSON
    return JSON.parse(raw);
  } catch { return []; }
}

export function saveProject(project) {
  const projects = loadProjects();
  const idx = projects.findIndex(p => p.id === project.id);
  if (idx >= 0) {
    projects[idx] = project;
  } else {
    projects.unshift(project);
  }
  // Keep max 20 projects
  if (projects.length > 20) projects.pop();
  try {
    const compressed = compressToUTF16(JSON.stringify(projects));
    localStorage.setItem(PROJECTS_KEY, compressed);
  } catch { /* quota */ }
}

export function deleteProject(id) {
  const projects = loadProjects().filter(p => p.id !== id);
  try {
    const compressed = compressToUTF16(JSON.stringify(projects));
    localStorage.setItem(PROJECTS_KEY, compressed);
  } catch { /* quota */ }
}

export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ─── Markdown Export ───────────────────────────────────────────────

export function exportMarkdown(name, blueprint, checked, notes, answers, layers, getLayerHealth) {
  const lines = [`# ${name} — AEOS Engineering Blueprint\n`];
  if (blueprint.projectSummary) lines.push(`> ${blueprint.projectSummary}\n`);
  if (blueprint.coreRisk) lines.push(`**Core Risk:** ${blueprint.coreRisk}\n`);

  // Overall health summary
  if (getLayerHealth) {
    const overallHealth = Math.round(layers.reduce((s, l) => s + getLayerHealth(l.id).score, 0) / layers.length);
    lines.push(`## Project Health: ${overallHealth}%\n`);
    if (blueprint.maturityScore != null) lines.push(`**Maturity Score:** ${blueprint.maturityScore}/100\n`);

    // Phase summary table
    lines.push(`| Phase | Health | Layers |`);
    lines.push(`|-------|--------|--------|`);
    for (const phase of PHASES) {
      const phaseLayers = layers.filter(l => l.phase === phase.id);
      const phaseHealth = Math.round(phaseLayers.reduce((s, l) => s + getLayerHealth(l.id).score, 0) / phaseLayers.length);
      const layerNames = phaseLayers.map(l => {
        const h = getLayerHealth(l.id);
        const badges = [];
        if (blueprint.layers?.[l.id]?._deepened) badges.push("D");
        if (h.score >= 75) badges.push("✓");
        return `${l.name}${badges.length ? ` [${badges.join("")}]` : ""}`;
      }).join(", ");
      lines.push(`| **${phase.name}** | ${phaseHealth}% | ${layerNames} |`);
    }
    lines.push("");
  }

  // Per-layer sections
  for (const layer of layers) {
    const d = blueprint.layers?.[layer.id];
    if (!d) continue;
    const health = getLayerHealth ? getLayerHealth(layer.id) : null;

    // Layer header with health
    let header = `## ${layer.icon} ${layer.full}`;
    if (health) header += ` — ${health.score}%`;
    lines.push(`\n---\n\n${header}\n`);

    // Status badges
    if (health) {
      const badges = [];
      if (d._deepened) badges.push("DEEPENED");
      if (health.hasNotes) badges.push("HAS NOTES");
      if (health.answeredQuestions === health.totalQuestions && health.totalQuestions > 0) badges.push("ALL QUESTIONS ANSWERED");
      if (health.doneChecklist === health.totalChecklist && health.totalChecklist > 0) badges.push("ALL TASKS DONE");
      if (badges.length) lines.push(`> Status: ${badges.join(" | ")}\n`);
    }

    if (d.insight) lines.push(`> **Insight:** ${d.insight}\n`);

    if (d.questions?.length) {
      lines.push(`### Questions`);
      d.questions.forEach((q, i) => {
        lines.push(`${i + 1}. ${q}`);
        const ans = answers?.[`${layer.id}-q${i}`];
        if (ans?.trim()) lines.push(`   > **Answer:** ${ans.trim()}`);
      });
      lines.push("");
    }
    if (d.prompts?.length) {
      lines.push(`### AI Prompts`);
      d.prompts.forEach((p, i) => lines.push(`**Prompt ${i + 1}:**\n\`\`\`\n${p}\n\`\`\`\n`));
    }
    if (d.redFlags?.length) {
      lines.push(`### Red Flags`);
      d.redFlags.forEach(rf => {
        const flag = typeof rf === "object" ? rf : { text: rf, severity: "info" };
        const sevLabel = flag.severity === "critical" ? "🔴" : flag.severity === "warning" ? "🟡" : "🔵";
        lines.push(`- ${sevLabel} ${flag.text || rf}`);
      });
      lines.push("");
    }
    const taskItems = d.buildSteps || d.checklist || [];
    if (taskItems.length) {
      lines.push(`### Tasks`);
      taskItems.forEach((item, i) => {
        const done = checked[`${layer.id}-${i}`];
        if (d.buildSteps) {
          lines.push(`- [${done ? "x" : " "}] ${item.task}${item.difficulty ? ` _(${item.difficulty})_` : ""}`);
          if (item.why) lines.push(`  > ${item.why}`);
        } else {
          const c = typeof item === "object" ? item : { text: item, priority: "important" };
          lines.push(`- [${done ? "x" : " "}] ${c.text || c}${c.priority ? ` _(${c.priority})_` : ""}`);
          if (c.why) lines.push(`  > ${c.why}`);
        }
      });
      lines.push("");
    }
    if (notes[layer.id]) {
      lines.push(`### My Notes\n${notes[layer.id]}\n`);
    }

    // Connections
    const conns = LAYER_CONNECTIONS[layer.id];
    if (conns?.length) {
      lines.push(`### Connections`);
      conns.forEach(c => {
        const target = layers.find(l => l.id === c.target);
        if (target) lines.push(`- → **${target.name}**: ${c.reason}`);
      });
      lines.push("");
    }
  }

  // Footer
  lines.push(`\n---\n\n*Generated by [AEOS](https://github.com) — AI Engineering Operating System*\n`);

  return lines.join("\n");
}

// ─── Blueprint Sharing ────────────────────────────────────────────

export function encodeBlueprint(data) {
  const payload = JSON.stringify({
    v: 1,
    n: data.name,
    d: data.desc,
    b: data.blueprint,
    c: data.config,
  });
  return compressToEncodedURIComponent(payload);
}

export function decodeBlueprint(encoded) {
  try {
    const json = decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    const data = JSON.parse(json);
    if (data.v !== 1 || !data.b?.layers) return null;
    return { name: data.n, desc: data.d, blueprint: data.b, config: data.c };
  } catch { return null; }
}

export function getShareUrl(data) {
  const encoded = encodeBlueprint(data);
  return `${window.location.origin}${window.location.pathname}#share=${encoded}`;
}

export function readShareFromUrl() {
  const hash = window.location.hash;
  if (!hash.startsWith("#share=")) return null;
  const encoded = hash.slice(7);
  return decodeBlueprint(encoded);
}

export function clearShareFromUrl() {
  if (window.location.hash.startsWith("#share=")) {
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }
}

export function downloadFile(content, filename, type = "text/markdown") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Tutorial ───────────────────────────────────────────────────────

const TUTORIAL_KEY = "aeos-tutorial-seen";

export function shouldShowTutorial() {
  return !localStorage.getItem(TUTORIAL_KEY);
}

export function resetTutorial() {
  localStorage.removeItem(TUTORIAL_KEY);
}

export function markTutorialSeen() {
  localStorage.setItem(TUTORIAL_KEY, "1");
}
