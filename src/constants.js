// ─── Engineering Layers ────────────────────────────────────────────
// Organized in 3 phases: PLAN → BUILD → SHIP

export const PHASES = [
  { id: "plan", name: "Plan", tag: "THINK BEFORE YOU BUILD" },
  { id: "build", name: "Build", tag: "BUILD WITH DISCIPLINE" },
  { id: "ship", name: "Ship", tag: "SHIP WITH CONFIDENCE" },
];

export const LAYERS = [
  // PHASE 1: PLAN
  { id: "intent", num: "01", name: "Intent", full: "Intent Layer", icon: "◎", color: "#E8C547", desc: "Why are we building this?", tag: "PROBLEM → PURPOSE → NORTH STAR", phase: "plan" },
  { id: "architecture", num: "02", name: "Architecture", full: "Architecture Layer", icon: "⬡", color: "#4FC4CF", desc: "How will the system hold?", tag: "STRUCTURE → SCALE → STABILITY", phase: "plan" },
  { id: "data", num: "03", name: "Data", full: "Data Layer", icon: "⬭", color: "#B39DDB", desc: "What flows through it?", tag: "CAPTURE → CLEAN → CAPITALIZE", phase: "plan" },
  { id: "documentation", num: "04", name: "Docs", full: "Documentation Layer", icon: "▤", color: "#90CAF9", desc: "Can someone else understand this?", tag: "WRITE → REVIEW → MAINTAIN", phase: "plan" },

  // PHASE 2: BUILD
  { id: "tooling", num: "05", name: "Tooling", full: "Tooling Layer", icon: "⚙", color: "#FFD54F", desc: "Is your workshop set up?", tag: "LINT → FORMAT → AUTOMATE", phase: "build" },
  { id: "ai_workflow", num: "06", name: "AI Workflow", full: "AI Workflow Layer", icon: "✦", color: "#CE93D8", desc: "How do you work WITH AI?", tag: "CONFIGURE → PROMPT → VERIFY", phase: "build" },
  { id: "build", num: "07", name: "Build", full: "Build Layer", icon: "◈", color: "#7EE8A2", desc: "What gets shipped and when?", tag: "SPRINT → SHIP → ITERATE", phase: "build" },
  { id: "testing", num: "08", name: "Testing", full: "Testing Layer", icon: "⬔", color: "#80DEEA", desc: "How do you prove it works?", tag: "UNIT → INTEGRATE → E2E", phase: "build" },

  // PHASE 3: SHIP
  { id: "security", num: "09", name: "Security", full: "Security Layer", icon: "⛨", color: "#F48FB1", desc: "What could go wrong?", tag: "PROTECT → DETECT → RESPOND", phase: "ship" },
  { id: "deployment", num: "10", name: "Deploy", full: "Deployment Layer", icon: "▲", color: "#A5D6A7", desc: "How does it reach users?", tag: "CI/CD → STAGE → RELEASE", phase: "ship" },
  { id: "scale", num: "11", name: "Scale", full: "Scale Layer", icon: "◬", color: "#FF8A65", desc: "Will it survive success?", tag: "OBSERVE → OPTIMIZE → OPERATE", phase: "ship" },
];

// ─── AI Models (for blueprint generation) ──────────────────────────

export const MODELS = [
  { id: "gemini", name: "Gemini", full: "Google Gemini", icon: "✦", color: "#4285F4", accent: "#34A853" },
  { id: "openai", name: "OpenAI", full: "OpenAI GPT", icon: "◈", color: "#10A37F", accent: "#1A7F64" },
  { id: "claude", name: "Claude", full: "Anthropic Claude", icon: "◎", color: "#D4A574", accent: "#C4956A" },
];

// ─── AI Coding Tools (what the user builds with) ──────────────────

export const AI_TOOLS = [
  { id: "claude_code", name: "Claude Code", icon: "◎", color: "#D4A574", desc: "Terminal-based AI pair programmer" },
  { id: "antigravity", name: "Antigravity", icon: "✦", color: "#4285F4", desc: "Gemini-powered AI coding agent" },
  { id: "cursor", name: "Cursor", icon: "⊡", color: "#7C3AED", desc: "AI-first code editor" },
  { id: "windsurf", name: "Windsurf", icon: "◇", color: "#06B6D4", desc: "Codeium's AI IDE" },
  { id: "codex", name: "Codex", icon: "◈", color: "#10A37F", desc: "OpenAI's async coding agent" },
  { id: "copilot", name: "Copilot", icon: "⬡", color: "#6E7681", desc: "GitHub AI code assistant" },
  { id: "aider", name: "Aider", icon: "△", color: "#14B8A6", desc: "Terminal AI pair programming" },
  { id: "other", name: "Other", icon: "○", color: "#9E9E9E", desc: "Another AI coding tool" },
];

// ─── Tech Stack Options ────────────────────────────────────────────

export const TECH_STACKS = {
  frontend: {
    label: "Frontend",
    options: [
      { id: "react", name: "React" },
      { id: "nextjs", name: "Next.js" },
      { id: "vue", name: "Vue" },
      { id: "svelte", name: "Svelte" },
      { id: "angular", name: "Angular" },
      { id: "react_native", name: "React Native" },
      { id: "flutter", name: "Flutter" },
      { id: "vanilla", name: "Vanilla JS" },
      { id: "none_fe", name: "None / CLI" },
    ],
  },
  backend: {
    label: "Backend",
    options: [
      { id: "node_express", name: "Node + Express" },
      { id: "python_django", name: "Python + Django" },
      { id: "python_fastapi", name: "Python + FastAPI" },
      { id: "go", name: "Go" },
      { id: "rails", name: "Ruby on Rails" },
      { id: "java_spring", name: "Java + Spring" },
      { id: "none_be", name: "None / Serverless" },
    ],
  },
  database: {
    label: "Database",
    options: [
      { id: "postgres", name: "PostgreSQL" },
      { id: "mysql", name: "MySQL" },
      { id: "mongodb", name: "MongoDB" },
      { id: "supabase", name: "Supabase" },
      { id: "firebase", name: "Firebase" },
      { id: "sqlite", name: "SQLite" },
      { id: "none_db", name: "None yet" },
    ],
  },
  hosting: {
    label: "Hosting",
    options: [
      { id: "vercel", name: "Vercel" },
      { id: "netlify", name: "Netlify" },
      { id: "aws", name: "AWS" },
      { id: "gcp", name: "GCP" },
      { id: "railway", name: "Railway" },
      { id: "render", name: "Render" },
      { id: "digitalocean", name: "DigitalOcean" },
      { id: "none_host", name: "Not decided" },
    ],
  },
};

// ─── Skill Levels ──────────────────────────────────────────────────

export const SKILL_LEVELS = [
  {
    id: "guided",
    name: "Guided",
    tag: "I'm new to professional engineering",
    icon: "🌱",
    desc: "Step-by-step guidance, plain language, explains every concept. Best for vibe coders and beginners.",
  },
  {
    id: "standard",
    name: "Standard",
    tag: "I know the basics, need structure",
    icon: "⚡",
    desc: "All layers visible, practical advice, some concepts explained. Best for junior developers.",
  },
  {
    id: "advanced",
    name: "Advanced",
    tag: "I need project-specific depth",
    icon: "◆",
    desc: "Dense output, assumes engineering knowledge, focuses on edge cases. Best for mid/senior devs.",
  },
];

// ─── Project Stages ────────────────────────────────────────────────

export const PROJECT_STAGES = [
  { id: "idea", name: "Just an idea", desc: "Haven't written code yet" },
  { id: "starting", name: "Starting to build", desc: "Early development" },
  { id: "mvp", name: "MVP exists", desc: "Needs hardening & polish" },
  { id: "scaling", name: "Scaling", desc: "Has users, needs to grow" },
];

// ─── Team Sizes ────────────────────────────────────────────────────

export const TEAM_SIZES = [
  { id: "solo", name: "Just me" },
  { id: "small", name: "2-5 people" },
  { id: "larger", name: "6+ people" },
];

// ─── Example Projects ──────────────────────────────────────────────

export const EXAMPLES = [
  { name: "NestPay", desc: "A rent-to-own platform where landlords list properties and tenants make monthly micro-payments toward ownership. Needs escrow, credit scoring, and legal document automation." },
  { name: "DevPulse", desc: "Real-time engineering team analytics SaaS that tracks PR velocity, code review lag, deployment frequency, and early burnout signals from git and Jira data." },
  { name: "MindStack", desc: "An AI second brain for solo founders. You dump voice notes, links, and raw ideas; it organizes, connects, and surfaces what matters before your next meeting." },
];

// ─── Storage Keys ──────────────────────────────────────────────────

export const STORAGE_KEY = "aeos_session";
export const PROJECTS_KEY = "aeos_projects";
