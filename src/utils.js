import { STORAGE_KEY, PROJECTS_KEY } from "./constants";
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";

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
    return raw ? JSON.parse(raw) : [];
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
  try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects)); } catch { /* quota */ }
}

export function deleteProject(id) {
  const projects = loadProjects().filter(p => p.id !== id);
  try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects)); } catch { /* quota */ }
}

export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ─── Markdown Export ───────────────────────────────────────────────

export function exportMarkdown(name, blueprint, checked, notes, answers, layers) {
  const lines = [`# ${name} — AEOS Engineering Blueprint\n`];
  if (blueprint.projectSummary) lines.push(`> ${blueprint.projectSummary}\n`);
  if (blueprint.coreRisk) lines.push(`**Core Risk:** ${blueprint.coreRisk}\n`);
  for (const layer of layers) {
    const d = blueprint.layers?.[layer.id];
    if (!d) continue;
    lines.push(`\n---\n\n## ${layer.icon} ${layer.full}\n`);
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
      d.redFlags.forEach(rf => lines.push(`- ${rf}`));
      lines.push("");
    }
    if (d.checklist?.length) {
      lines.push(`### Checklist`);
      d.checklist.forEach((item, i) => {
        const c = typeof item === "object" ? item : { text: item, priority: "important" };
        const done = checked[`${layer.id}-${i}`];
        lines.push(`- [${done ? "x" : " "}] ${c.text || c}${c.priority ? ` (${c.priority})` : ""}`);
      });
      lines.push("");
    }
    if (notes[layer.id]) {
      lines.push(`### My Notes\n${notes[layer.id]}\n`);
    }
  }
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
