import { useState, useEffect } from "react";
import { LAYERS } from "./constants";
import { loadSession, saveSession, clearSession, loadProjects, saveProject, deleteProject, generateId, readShareFromUrl, clearShareFromUrl, now } from "./utils";
import { buildDeepenPrompt, buildResearchPrompt, buildAddFeaturePrompt, buildMetadataPrompt, buildPlanPhasePrompt, buildBuildPhasePrompt, buildShipPhasePrompt } from "./prompts";
import Onboarding from "./components/Onboarding";
import Dashboard from "./components/Dashboard";

export default function App() {
  const [stage, setStage] = useState(() => {
    const s = loadSession();
    return s?.blueprint ? "dashboard" : "onboard";
  });
  const [projectId, setProjectId] = useState(() => loadSession()?.projectId || null);
  const [project, setProject] = useState(() => {
    const s = loadSession();
    return s?.project || { name: "", desc: "" };
  });
  const [blueprint, setBlueprint] = useState(() => loadSession()?.blueprint || null);
  const [config, setConfig] = useState(() => loadSession()?.config || null);
  const [modelId, setModelId] = useState(() => loadSession()?.modelId || "gemini");
  const [apiKey, setApiKey] = useState(() => {
    const s = loadSession();
    if (s?.modelId) {
      const envKey = import.meta.env[`VITE_${s.modelId.toUpperCase()}_API_KEY`];
      return envKey || localStorage.getItem(`aeos_key_${s.modelId}`) || "";
    }
    return "";
  });
  const [error, setError] = useState(null);
  const [checked, setChecked] = useState(() => loadSession()?.checked || {});
  const [notes, setNotes] = useState(() => loadSession()?.notes || {});
  const [answers, setAnswers] = useState(() => loadSession()?.answers || {});
  const [disciplineMode, setDisciplineMode] = useState(() => loadSession()?.disciplineMode || false);
  const [addingFeature, setAddingFeature] = useState(false);
  const [refreshingSteps, setRefreshingSteps] = useState(false);
  const [_ProjectsVer, setProjectsVer] = useState(0);

  // Detect shared blueprint from URL on mount — intentional one-time state init
  useEffect(() => {
    const shared = readShareFromUrl();
    if (shared) {
      const newId = generateId();
      setProjectId(newId); // eslint-disable-line react-hooks/set-state-in-effect
      setProject({ name: shared.name, desc: shared.desc });
      setBlueprint(shared.blueprint);
      setConfig(shared.config);
      setChecked({});
      setNotes({});
      setAnswers({});
      setError(null);
      setStage("dashboard");
      clearShareFromUrl();
      // Save imported blueprint as a project
      saveProject({
        id: newId, name: shared.name, desc: shared.desc,
        blueprint: shared.blueprint, config: shared.config,
        modelId: "gemini", checked: {}, notes: {}, answers: {},
        createdAt: now(), updatedAt: now(),
      });
    }
  }, []);

  // Persist session
  useEffect(() => {
    if (blueprint) {
      saveSession({ projectId, project, blueprint, config, modelId, checked, notes, answers, disciplineMode });
    }
  }, [projectId, project, blueprint, config, modelId, checked, notes, answers, disciplineMode]);

  async function handleSubmit(name, desc, selectedModelId, key, cfg) {
    setProject({ name, desc });
    setConfig(cfg);
    setModelId(selectedModelId);
    setApiKey(key);
    setError(null);
    setStage("loading");

    const promptOpts = {
      skillLevel: cfg.skillLevel,
      techStack: cfg.techStack,
      aiTool: { name: cfg.aiToolName },
      projectStage: cfg.projectStage,
      teamSize: cfg.teamSize,
      ide: { name: cfg.ideName },
    };

    const userMsg = `Project Name: ${name}\n\nProject Description: ${desc}\n\nRespond ONLY with valid JSON — no markdown, no backticks, no explanation.`;

    // Build research prompt
    const researchPrompt = buildResearchPrompt({
      projectName: name, projectDesc: desc,
      skillLevel: cfg.skillLevel, techStack: cfg.techStack, projectStage: cfg.projectStage,
    });
    const researchUserMsg = `Research the project "${name}": ${desc}\n\nProvide deep research insights. Respond ONLY with valid JSON.`;

    try {
      // Fire 5 parallel calls: metadata + 3 phases + research
      const metadataCall = callAI(buildMetadataPrompt(promptOpts), userMsg, selectedModelId, key)
        .catch(err => { throw new Error(`Metadata: ${err.message}`); });

      const planCall = callAI(buildPlanPhasePrompt(promptOpts), userMsg, selectedModelId, key)
        .catch(err => { throw new Error(`Plan phase: ${err.message}`); });

      const buildCall = callAI(buildBuildPhasePrompt(promptOpts), userMsg, selectedModelId, key)
        .catch(err => { throw new Error(`Build phase: ${err.message}`); });

      const shipCall = callAI(buildShipPhasePrompt(promptOpts), userMsg, selectedModelId, key)
        .catch(err => { throw new Error(`Ship phase: ${err.message}`); });

      const researchCall = callAI(researchPrompt, researchUserMsg, selectedModelId, key)
        .catch(err => { console.warn("Research failed (non-blocking):", err.message); return null; });

      const [metadata, planLayers, buildLayers, shipLayers, research] = await Promise.all([
        metadataCall, planCall, buildCall, shipCall, researchCall,
      ]);

      // Merge all phases into a single blueprint
      const parsed = {
        projectSummary: metadata.projectSummary,
        coreRisk: metadata.coreRisk,
        maturityScore: metadata.maturityScore,
        recommendedPath: metadata.recommendedPath,
        diagrams: metadata.diagrams,
        layers: {
          ...planLayers,
          ...buildLayers,
          ...shipLayers,
        },
      };

      if (!parsed.layers.intent && !parsed.layers.architecture) {
        throw new Error("Invalid blueprint — missing core layers. Please try again.");
      }

      // Attach research if successful
      if (research) {
        parsed.research = { ...research, generatedAt: now() };
      }

      const newId = generateId();
      setProjectId(newId);
      setBlueprint(parsed);
      setChecked({});
      setNotes({});
      setAnswers({});
      setStage("dashboard");

      // Auto-save to project list
      saveProject({
        id: newId,
        name: name.trim(),
        desc: desc.trim(),
        blueprint: parsed,
        config: cfg,
        modelId: selectedModelId,
        checked: {},
        notes: {},
        answers: {},
        createdAt: now(),
        updatedAt: now(),
      });
    } catch (e) {
      console.error(e);
      setError(`Blueprint generation failed: ${e.message || "Please check your API key and try again."}`);
      setStage("onboard");
    }
  }

  // Auto-save project progress when state changes
  useEffect(() => {
    if (blueprint && projectId) {
      saveProject({
        id: projectId,
        name: project.name,
        desc: project.desc,
        blueprint,
        config,
        modelId,
        checked,
        notes,
        answers,
        disciplineMode,
        updatedAt: now(),
      });
    }
  }, [checked, notes, answers, disciplineMode]);

  function handleLoadProject(p) {
    setProjectId(p.id);
    setProject({ name: p.name, desc: p.desc });
    setBlueprint(p.blueprint);
    setConfig(p.config);
    setModelId(p.modelId || "gemini");
    setChecked(p.checked || {});
    setNotes(p.notes || {});
    setAnswers(p.answers || {});
    setDisciplineMode(p.disciplineMode || false);
    const envKey = import.meta.env[`VITE_${(p.modelId || "gemini").toUpperCase()}_API_KEY`];
    setApiKey(envKey || localStorage.getItem(`aeos_key_${p.modelId || "gemini"}`) || "");
    setError(null);
    setStage("dashboard");
  }

  function handleDeleteProject(id) {
    deleteProject(id);
    setProjectsVer(v => v + 1);
    // If we deleted the active project, stay on onboarding
    if (id === projectId) {
      setProjectId(null);
      setBlueprint(null);
      clearSession();
    }
  }

  async function callAI(systemPrompt, userMsg, mid, key) {
    let text = "";
    if (mid === "gemini") {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ parts: [{ text: userMsg }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 8192, responseMimeType: "application/json" }
        })
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error.message || "Gemini API error");
      text = d.candidates?.[0]?.content?.parts?.[0]?.text || "";
    } else if (mid === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}` },
        body: JSON.stringify({
          model: "gpt-4o", max_tokens: 8192,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMsg }
          ]
        })
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error.message || "OpenAI API error");
      text = d.choices?.[0]?.message?.content || "";
    } else if (mid === "claude") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514", max_tokens: 8192,
          system: systemPrompt,
          messages: [{ role: "user", content: userMsg }]
        })
      });
      const d = await res.json();
      if (d.error) throw new Error(d.error.message || "Claude API error");
      text = d.content?.find(b => b.type === "text")?.text || "";
    }
    if (!text) throw new Error("No response received from the AI model.");
    const cleaned = text.replace(/```json\s*|```\s*/g, "").trim();
    return JSON.parse(cleaned);
  }

  async function handleDeepenLayer(layerId) {
    const layer = LAYERS.find(l => l.id === layerId);
    if (!layer || !blueprint?.layers?.[layerId]) return;

    const prompt = buildDeepenPrompt({
      layerId,
      layerName: layer.full,
      projectName: project.name,
      projectDesc: project.desc,
      originalData: blueprint.layers[layerId],
      userAnswers: answers,
      skillLevel: config?.skillLevel,
      techStack: config?.techStack,
      aiTool: { name: config?.aiToolName },
    });

    const userMsg = `Deepen the ${layer.full} for project "${project.name}". Use the developer's answers to generate hyper-specific, second-pass guidance. Respond ONLY with valid JSON.`;

    const parsed = await callAI(prompt, userMsg, modelId, apiKey);

    // Merge deepened layer into blueprint, preserving original snapshot
    setBlueprint(prev => {
      const currentLayer = prev.layers[layerId];
      // Save original only on first deepen — don't overwrite with already-deepened data
      const original = currentLayer._original || {
        questions: currentLayer.questions,
        prompts: currentLayer.prompts,
        redFlags: currentLayer.redFlags,
        checklist: currentLayer.checklist,
        insight: currentLayer.insight,
        toolConfig: currentLayer.toolConfig,
        starterConfigs: currentLayer.starterConfigs,
        blindspots: currentLayer.blindspots,
      };
      return {
        ...prev,
        layers: {
          ...prev.layers,
          [layerId]: { ...currentLayer, ...parsed, _deepened: true, _original: original },
        },
      };
    });
  }

  async function handleRefreshSteps() {
    if (!blueprint || !apiKey) return;
    setRefreshingSteps(true);
    try {
      // Deepen all input layers in parallel to refresh buildSteps with user answers
      const inputLayerIds = ["intent", "architecture", "data"];
      const calls = inputLayerIds
        .filter(lid => {
          const d = blueprint.layers?.[lid];
          // Only refresh layers that have answered questions and haven't been deepened
          if (!d?.questions?.length || d._deepened) return false;
          return d.questions.some((_, i) => answers[`${lid}-q${i}`]?.trim());
        })
        .map(lid => {
          const layer = LAYERS.find(l => l.id === lid);
          const prompt = buildDeepenPrompt({
            layerId: lid,
            layerName: layer.full,
            projectName: project.name,
            projectDesc: project.desc,
            originalData: blueprint.layers[lid],
            userAnswers: answers,
            skillLevel: config?.skillLevel,
            techStack: config?.techStack,
            aiTool: { name: config?.aiToolName },
          });
          const userMsg = `Deepen the ${layer.full} for project "${project.name}". Use the developer's answers to generate hyper-specific, second-pass guidance. Respond ONLY with valid JSON.`;
          return callAI(prompt, userMsg, modelId, apiKey)
            .then(parsed => ({ lid, parsed }))
            .catch(err => { console.warn(`Refresh ${lid} failed:`, err.message); return null; });
        });

      const results = await Promise.all(calls);
      setBlueprint(prev => {
        const updated = { ...prev, layers: { ...prev.layers } };
        for (const r of results) {
          if (!r) continue;
          const currentLayer = prev.layers[r.lid];
          const original = currentLayer._original || {
            questions: currentLayer.questions, prompts: currentLayer.prompts,
            redFlags: currentLayer.redFlags, checklist: currentLayer.checklist,
            insight: currentLayer.insight, toolConfig: currentLayer.toolConfig,
            starterConfigs: currentLayer.starterConfigs, blindspots: currentLayer.blindspots,
          };
          updated.layers[r.lid] = { ...currentLayer, ...r.parsed, _deepened: true, _original: original };
        }
        updated._stepsRefreshedAt = now();
        return updated;
      });
    } catch (e) {
      console.error("Refresh steps failed:", e);
    } finally {
      setRefreshingSteps(false);
    }
  }

  async function handleAddFeature(featureDesc, codeContext) {
    if (!blueprint || !apiKey) return;
    setAddingFeature(true);
    try {
      const prompt = buildAddFeaturePrompt({
        featureDesc,
        projectName: project.name,
        projectDesc: project.desc,
        techStack: config?.techStack,
        aiTool: config?.aiToolName,
        skillLevel: config?.skillLevel,
        existingLayers: blueprint.layers,
        existingFeatures: blueprint.features,
        codeContext,
      });
      const userMsg = `Add this feature to the project "${project.name}": ${featureDesc}${codeContext ? `\n\nCurrent project code context:\n${codeContext}` : ""}\n\nGenerate build steps and updated diagrams. Respond ONLY with valid JSON.`;
      const result = await callAI(prompt, userMsg, modelId, apiKey);

      setBlueprint(prev => {
        const prevFeatures = prev.features || [];
        const newFeature = {
          name: result.name,
          description: result.description,
          steps: result.steps,
          affectedLayers: result.affectedLayers,
          changelog: result.changelog,
          addedAt: now(),
        };
        // Update diagrams if provided
        const updatedDiagrams = result.diagramUpdates
          ? { ...prev.diagrams }
          : prev.diagrams;
        if (result.diagramUpdates) {
          for (const [key, val] of Object.entries(result.diagramUpdates)) {
            if (val?.mermaid) {
              updatedDiagrams[key] = val;
            }
          }
        }
        return {
          ...prev,
          features: [...prevFeatures, newFeature],
          diagrams: updatedDiagrams,
        };
      });
    } catch (e) {
      console.error("Add feature failed:", e);
      setError(`Feature generation failed: ${e.message}`);
    } finally {
      setAddingFeature(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0A0A0F", color: "#E8E8F0" }}>
      <style>{`
        *{box-sizing:border-box;margin:0;padding:0;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes blink{50%{opacity:0}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.35}}
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:2px}
        @media(max-width:768px){
          .sidebar-toggle{display:flex!important}
          .dashboard-sidebar{position:fixed!important;left:-270px;top:0;bottom:0;z-index:200;transition:left 0.3s ease;width:270px!important;border-right:1px solid rgba(255,255,255,0.08)!important;padding-top:64px!important}
          .dashboard-sidebar.open{left:0!important}
          .sidebar-backdrop{display:block!important}
          .dashboard-main{padding:16px!important}
          .topbar-inner{flex-direction:column!important;gap:10px!important;align-items:stretch!important}
          .topbar-stats{justify-content:space-between!important}
          .topbar-actions{justify-content:flex-end!important}
          .birdseye-grid{grid-template-columns:1fr!important;gap:16px!important}
          .birdseye-stats{gap:8px!important}
          .birdseye-stats>div{flex:1!important;min-width:0!important;padding:10px 12px!important}
          .birdseye-stats>div>div:first-child{font-size:14px!important}
          .birdseye-legend{gap:10px!important}
          .birdseye-conn-row{flex-direction:column!important;gap:4px!important}
          .birdseye-conn-row>span:last-child{padding-left:16px!important}
          .guided-trail{padding:12px 16px 8px!important}
          .compare-pickers{grid-template-columns:1fr!important}
          .compare-columns{grid-template-columns:1fr!important}
        }
        @media(max-width:480px){
          .birdseye-header{font-size:18px!important}
          .birdseye-card{padding:10px 12px!important}
          .birdseye-card-tag{display:none!important}
          .topbar-stats .topbar-progress-bar{display:none!important}
        }
      `}</style>

      {/* Global grid */}
      <div style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", backgroundImage: "linear-gradient(rgba(255,255,255,0.018) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.018) 1px,transparent 1px)", backgroundSize: "60px 60px" }} />

      <div style={{ position: "relative", zIndex: 1 }}>
        {stage === "onboard" && (
          <Onboarding
            onSubmit={handleSubmit}
            error={error}
            defaultName={project.name}
            defaultDesc={project.desc}
            defaultConfig={config}
            projects={loadProjects()}
            onLoadProject={handleLoadProject}
            onDeleteProject={handleDeleteProject}
          />
        )}

        {stage === "loading" && (
          <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 32 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ width: 80, height: 80, margin: "0 auto 28px", background: "linear-gradient(135deg,#E8C547,#FF8A65)", borderRadius: 22, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40, fontWeight: 900, color: "#0A0A0F", fontFamily: "Syne,sans-serif", animation: "pulse 2s ease infinite", boxShadow: "0 0 60px rgba(232,197,71,0.4)" }}>Æ</div>
              <div style={{ fontFamily: "Syne,sans-serif", fontSize: 24, fontWeight: 800, color: "#fff", marginBottom: 14 }}>Analyzing <span style={{ color: "#E8C547" }}>{project.name}</span></div>
              <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 13, color: "rgba(255,255,255,0.35)", lineHeight: 1.9 }}>
                AEOS is reading your project across all 11 layers…<br />Running 5 parallel AI calls: metadata, plan, build, ship + research.
              </div>
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", maxWidth: 500 }}>
              {LAYERS.map((l, i) => (
                <div key={l.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: l.color, animation: `pulse 1.5s ${i * 0.13}s ease infinite`, boxShadow: `0 0 8px ${l.color}` }} />
                  <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 8, color: "rgba(255,255,255,0.18)", letterSpacing: 1 }}>{l.name}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {stage === "dashboard" && blueprint && (
          <Dashboard
            name={project.name}
            blueprint={blueprint}
            config={config}
            modelId={modelId}
            apiKey={apiKey}
            onReset={() => { setStage("onboard"); setProjectId(null); setBlueprint(null); setChecked({}); setNotes({}); setAnswers({}); setError(null); clearSession(); }}
            checked={checked}
            onToggle={k => setChecked(p => ({ ...p, [k]: !p[k] }))}
            notes={notes}
            onNote={(lid, v) => setNotes(p => ({ ...p, [lid]: v }))}
            answers={answers}
            onAnswer={(key, v) => setAnswers(p => ({ ...p, [key]: v }))}
            onDeepenLayer={handleDeepenLayer}
            disciplineMode={disciplineMode}
            onToggleDiscipline={() => setDisciplineMode(d => !d)}
            onAddFeature={handleAddFeature}
            addingFeature={addingFeature}
            onRefreshSteps={handleRefreshSteps}
            refreshingSteps={refreshingSteps}
          />
        )}
      </div>
    </div>
  );
}
