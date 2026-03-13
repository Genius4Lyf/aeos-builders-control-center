// ─── Engineering Layers ────────────────────────────────────────────
// Organized in 3 phases: PLAN → BUILD → SHIP

export const PHASES = [
  { id: "plan", name: "Plan", tag: "THINK BEFORE YOU BUILD" },
  { id: "build", name: "Build", tag: "BUILD WITH DISCIPLINE" },
  { id: "ship", name: "Ship", tag: "SHIP WITH CONFIDENCE" },
];

export const LAYERS = [
  // PHASE 1: PLAN
  { id: "intent", num: "01", name: "Intent", full: "Intent Layer", icon: "◎", color: "#E8C547", desc: "Why are we building this?", tag: "PROBLEM → PURPOSE → NORTH STAR", phase: "plan", questionMode: "input" },
  { id: "architecture", num: "02", name: "Architecture", full: "Architecture Layer", icon: "⬡", color: "#4FC4CF", desc: "How will the system hold?", tag: "STRUCTURE → SCALE → STABILITY", phase: "plan", questionMode: "input" },
  { id: "data", num: "03", name: "Data", full: "Data Layer", icon: "⬭", color: "#B39DDB", desc: "What flows through it?", tag: "CAPTURE → CLEAN → CAPITALIZE", phase: "plan", questionMode: "input" },
  { id: "documentation", num: "04", name: "Docs", full: "Documentation Layer", icon: "▤", color: "#90CAF9", desc: "Can someone else understand this?", tag: "WRITE → REVIEW → MAINTAIN", phase: "plan", questionMode: "educate" },

  // PHASE 2: BUILD
  { id: "tooling", num: "05", name: "Workspace", full: "Workspace Setup", icon: "⚙", color: "#FFD54F", desc: "Is your dev environment set up like a pro?", tag: "IDE → TOOLS → AUTOMATE", phase: "build", questionMode: "educate" },
  { id: "ai_workflow", num: "06", name: "AI Workflow", full: "AI Workflow Layer", icon: "✦", color: "#CE93D8", desc: "How do you work WITH AI?", tag: "CONFIGURE → PROMPT → VERIFY", phase: "build", questionMode: "educate" },
  { id: "build", num: "07", name: "Build", full: "Build Layer", icon: "◈", color: "#7EE8A2", desc: "What gets shipped and when?", tag: "SPRINT → SHIP → ITERATE", phase: "build", questionMode: "educate" },
  { id: "testing", num: "08", name: "Testing", full: "Testing Layer", icon: "⬔", color: "#80DEEA", desc: "How do you prove it works?", tag: "UNIT → INTEGRATE → E2E", phase: "build", questionMode: "educate" },

  // PHASE 3: SHIP
  { id: "security", num: "09", name: "Security", full: "Security Layer", icon: "⛨", color: "#F48FB1", desc: "What could go wrong?", tag: "PROTECT → DETECT → RESPOND", phase: "ship", questionMode: "educate" },
  { id: "deployment", num: "10", name: "Deploy", full: "Deployment Layer", icon: "▲", color: "#A5D6A7", desc: "How does it reach users?", tag: "CI/CD → STAGE → RELEASE", phase: "ship", questionMode: "educate" },
  { id: "scale", num: "11", name: "Scale", full: "Scale Layer", icon: "◬", color: "#FF8A65", desc: "Will it survive success?", tag: "OBSERVE → OPTIMIZE → OPERATE", phase: "ship", questionMode: "educate" },
];

// ─── Layer Connections ─────────────────────────────────────────────
// Maps each layer to related layers and WHY they're connected

export const LAYER_CONNECTIONS = {
  intent: [
    { target: "architecture", reason: "Your intent decisions shape your system design" },
    { target: "data", reason: "User goals define what data you need to capture" },
    { target: "testing", reason: "Success metrics from intent become your acceptance tests" },
  ],
  architecture: [
    { target: "data", reason: "System structure determines how data flows and is stored" },
    { target: "security", reason: "Architectural choices create or prevent security vulnerabilities" },
    { target: "scale", reason: "Architecture decisions are the #1 factor in scalability" },
    { target: "deployment", reason: "System design dictates your deployment strategy" },
  ],
  data: [
    { target: "security", reason: "Data types determine encryption, PII handling, and compliance needs" },
    { target: "testing", reason: "Data schemas need validation tests and edge case coverage" },
    { target: "architecture", reason: "Data volume and access patterns affect architecture choices" },
  ],
  documentation: [
    { target: "ai_workflow", reason: "Good docs make AI tools generate better code for your project" },
    { target: "build", reason: "Documentation standards affect code review and shipping velocity" },
  ],
  tooling: [
    { target: "ai_workflow", reason: "Your dev environment setup affects how AI tools integrate" },
    { target: "build", reason: "Linting and formatting rules feed into your CI pipeline" },
    { target: "testing", reason: "Test tooling setup determines what kinds of tests you can run" },
  ],
  ai_workflow: [
    { target: "tooling", reason: "AI tool config depends on your project's tooling setup" },
    { target: "testing", reason: "AI-generated code needs extra testing scrutiny" },
    { target: "security", reason: "AI tools can introduce security blind spots — review what they generate" },
  ],
  build: [
    { target: "testing", reason: "Your definition-of-done should include test requirements" },
    { target: "deployment", reason: "Sprint cadence and CI feed directly into deploy pipelines" },
    { target: "documentation", reason: "Shipping process should include doc updates" },
  ],
  testing: [
    { target: "security", reason: "Security tests are a critical subset of your test strategy" },
    { target: "deployment", reason: "Test gates determine what gets deployed" },
    { target: "build", reason: "Test coverage requirements shape your build process" },
  ],
  security: [
    { target: "data", reason: "Security controls must match your data sensitivity levels" },
    { target: "deployment", reason: "Security scanning should be part of your deploy pipeline" },
    { target: "architecture", reason: "Security findings may require architectural changes" },
  ],
  deployment: [
    { target: "scale", reason: "Deployment infrastructure becomes your scaling foundation" },
    { target: "testing", reason: "Deployment needs smoke tests and rollback verification" },
    { target: "security", reason: "Deploy pipelines need secrets management and access controls" },
  ],
  scale: [
    { target: "architecture", reason: "Scaling limits often trace back to architectural decisions" },
    { target: "data", reason: "Data growth patterns drive scaling requirements" },
    { target: "deployment", reason: "Scaling strategy affects infrastructure and deploy configuration" },
  ],
};

// ─── AI Models (for blueprint generation) ──────────────────────────

export const MODELS = [
  { id: "gemini", name: "Gemini", full: "Google Gemini", icon: "✦", color: "#4285F4", accent: "#34A853" },
  { id: "openai", name: "OpenAI", full: "OpenAI GPT", icon: "◈", color: "#10A37F", accent: "#1A7F64" },
  { id: "claude", name: "Claude", full: "Anthropic Claude", icon: "◎", color: "#D4A574", accent: "#C4956A" },
];

// ─── IDEs / Code Editors ─────────────────────────────────────────

export const IDES = [
  { id: "vscode", name: "VS Code", icon: "⊞", color: "#007ACC", desc: "Microsoft's free code editor" },
  { id: "cursor", name: "Cursor", icon: "⊡", color: "#7C3AED", desc: "AI-first editor (fork of VS Code)", builtInAI: true },
  { id: "windsurf", name: "Windsurf", icon: "◇", color: "#06B6D4", desc: "Codeium's AI IDE", builtInAI: true },
  { id: "antigravity", name: "Antigravity", icon: "✦", color: "#4285F4", desc: "Gemini-powered AI IDE", builtInAI: true },
  { id: "webstorm", name: "WebStorm", icon: "◈", color: "#07C3F2", desc: "JetBrains IDE for web dev" },
  { id: "zed", name: "Zed", icon: "△", color: "#14B8A6", desc: "Fast, collaborative editor" },
  { id: "neovim", name: "Neovim", icon: "▤", color: "#57A143", desc: "Terminal-based power editor" },
  { id: "other_ide", name: "Other", icon: "○", color: "#9E9E9E", desc: "Another code editor" },
];

// ─── AI Coding Tools (standalone tools that work WITH your editor) ─

export const AI_TOOLS = [
  { id: "claude_code", name: "Claude Code", icon: "◎", color: "#D4A574", desc: "Terminal-based AI pair programmer" },
  { id: "copilot", name: "Copilot", icon: "⬡", color: "#6E7681", desc: "GitHub AI code assistant" },
  { id: "codex", name: "Codex", icon: "◈", color: "#10A37F", desc: "OpenAI's async coding agent" },
  { id: "aider", name: "Aider", icon: "△", color: "#14B8A6", desc: "Terminal AI pair programming" },
  { id: "none", name: "None", icon: "○", color: "#9E9E9E", desc: "Just using my editor's built-in AI" },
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
      { id: "nuxtjs", name: "Nuxt.js" },
      { id: "svelte", name: "Svelte" },
      { id: "angular", name: "Angular" },
      { id: "remix", name: "Remix" },
      { id: "astro", name: "Astro" },
      { id: "solidjs", name: "Solid.js" },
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
      { id: "node_hono", name: "Node + Hono" },
      { id: "python_django", name: "Python + Django" },
      { id: "python_fastapi", name: "Python + FastAPI" },
      { id: "python_flask", name: "Python + Flask" },
      { id: "go", name: "Go" },
      { id: "rails", name: "Ruby on Rails" },
      { id: "java_spring", name: "Java + Spring" },
      { id: "php_laravel", name: "PHP + Laravel" },
      { id: "rust_axum", name: "Rust + Axum" },
      { id: "deno", name: "Deno" },
      { id: "none_be", name: "None / Serverless" },
    ],
  },
  database: {
    label: "Database",
    options: [
      { id: "postgres", name: "PostgreSQL" },
      { id: "mysql", name: "MySQL" },
      { id: "mongodb", name: "MongoDB" },
      { id: "redis", name: "Redis" },
      { id: "supabase", name: "Supabase" },
      { id: "firebase", name: "Firebase" },
      { id: "sqlite", name: "SQLite" },
      { id: "dynamodb", name: "DynamoDB" },
      { id: "planetscale", name: "PlanetScale" },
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
      { id: "flyio", name: "Fly.io" },
      { id: "cloudflare", name: "Cloudflare" },
      { id: "none_host", name: "Not decided" },
    ],
  },
};

// ─── Platforms (for AI Stack Recommender) ─────────────────────────

export const PLATFORMS = [
  { id: "web", name: "Web", icon: "🌐", available: true },
  { id: "android", name: "Android", icon: "📱", available: false },
  { id: "ios", name: "iOS", icon: "🍎", available: false },
];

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
  { name: "StudyBuddy", desc: "A study planner app where students add their courses, set exam dates, and get a daily study schedule. Tracks what you've reviewed, sends reminders, and shows progress per subject." },
  { name: "SplitEasy", desc: "A bill-splitting app for friend groups. Take a photo of a receipt, it reads the items, lets everyone pick what they ordered, and calculates who owes what including tip and tax." },
{ name: "DevBoard", desc: "A developer portfolio website with a project showcase, blog section with markdown support, a contact form, and a live GitHub activity feed. Dark theme with smooth animations." },
  { name: "LinkVault", desc: "A bookmark manager web app where users save, tag, and organize links into collections. Has search, auto-fetches page titles and favicons, and supports shared public collections." },
  { name: "ShiftSync", desc: "A team shift scheduling web app for small businesses. Managers create weekly schedules, employees set availability and request swaps, with calendar view and email notifications." },
];

// ─── Storage Keys ──────────────────────────────────────────────────

export const STORAGE_KEY = "aeos_session";
export const PROJECTS_KEY = "aeos_projects";
