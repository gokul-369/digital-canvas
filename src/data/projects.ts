import vigilensImg from "../assets/projects/vigilens.png";
import ociImg from "../assets/projects/oci.png";
import portfolioImg from "../assets/projects/portfolio.png";
import aiGatewayImg from "../assets/projects/ai-gateway.png";
import flowForgeImg from "../assets/projects/flow-forge.jpg";

export interface ProjectItem {
  id: string;
  title: string;
  tagline: string;
  category: string;
  domainUrl: string;
  liveUrl: string;
  githubUrl?: string;
  status?: "live" | "in-progress";
  isPrivate: boolean;
  repoAccessNote: string;
  description: string;
  architectureHighlights: {
    title: string;
    description: string;
  }[];
  stack: string[];
  metrics: {
    label: string;
    value: string;
  }[];
  accentColor: string;
  accentRgb: string;
  previewImage: string;
  badge: string;
}

export const projectsList: ProjectItem[] = [
  {
    id: "vigilens",
    title: "VigiLens",
    tagline: "Autonomous Endpoint Tracking & Observability Platform",
    category: "Full-Stack Observability",
    domainUrl: "vigilens.gokul.ink",
    liveUrl: "https://vigilens.gokul.ink",
    isPrivate: true,
    repoAccessNote: "Proprietary internal architecture. Database & API contracts detailed below.",
    previewImage: vigilensImg,
    description:
      "A full-stack endpoint tracking and observability platform designed to monitor API availability, payload health, and response latency in real-time. Engineered with a secure multi-tier architecture where the database is completely walled off from the open internet.",
    architectureHighlights: [
      {
        title: "Isolated Database Ingress",
        description: "PostgreSQL database instance is completely air-gapped from the public internet via strict firewall ingress rules; only the Next.js application container has access.",
      },
      {
        title: "Full-Stack Next.js Engine",
        description: "Server-side rendered telemetry views, low-latency API routes, and real-time endpoint status dashboards.",
      },
      {
        title: "Automated Dokploy Deployment",
        description: "Continuous deployment pipeline running inside an isolated Docker network on Oracle Cloud Infrastructure.",
      },
      {
        title: "Installable Progressive Web App (PWA)",
        description: "Ships with standalone display mode, registered Service Worker (/sw.js) asset caching, and adaptive maskable icons for iOS, Android, and desktop.",
      },
    ],
    stack: ["Next.js", "PostgreSQL", "PWA", "Dokploy", "Oracle Cloud (OCI)", "Cloudflare", "TypeScript", "TailwindCSS", "Docker"],
    metrics: [
      { label: "Deployment", value: "Dokploy CI/CD" },
      { label: "Database", value: "Isolated PostgreSQL" },
      { label: "Hosting", value: "Oracle Cloud VPS" },
      { label: "Edge & SSL", value: "Cloudflare Proxy" },
      { label: "Mobile / Desktop", value: "Installable PWA" },
      { label: "Codebase Access", value: "Closed Source / Private" },
    ],
    accentColor: "#38bdf8", // Sky Cyan
    accentRgb: "56, 189, 248",
    badge: "01 · FULL STACK ENGINE",
  },
  {
    id: "oci-vps",
    title: "Oracle Cloud Infrastructure (OCI)",
    tagline: "24/7 Hardened Production Cloud Node & Dokploy Cluster",
    category: "Cloud Infrastructure & DevOps",
    domainUrl: "oci.gokul.ink",
    liveUrl: "https://oci.gokul.ink",
    isPrivate: true,
    repoAccessNote: "Production server infrastructure configs & ingress rules managed privately.",
    previewImage: ociImg,
    description:
      "A dedicated, always-on Oracle Cloud VM configured from the ground up for maximum security, multi-tenant container orchestration, and continuous operation. Governed by hardened ingress/egress rules with automated maintenance and self-sustaining cleanup routines.",
    architectureHighlights: [
      {
        title: "Hardened Security Architecture",
        description: "Custom OCI Virtual Cloud Network (VCN) with strict stateful security lists, Cloudflare edge DNS/SSL proxy masking the origin IP, and restricted SSH access.",
      },
      {
        title: "Centralized Dokploy Control Panel",
        description: "Multi-project container orchestration hub managing deployments, reverse proxy routing, and automatic SSL certificate generation.",
      },
      {
        title: "Self-Sustaining Maintenance",
        description: "Automated cron-based Docker image pruning, log rotation, resource monitoring, and swap optimization ensuring 24/7 uptime without manual intervention.",
      },
    ],
    stack: ["Oracle Cloud (OCI)", "Cloudflare", "Ubuntu Linux", "Dokploy", "Docker Compose", "Nginx", "UFW / iptables", "Bash"],
    metrics: [
      { label: "Uptime", value: "24/7 Continuous" },
      { label: "Firewall", value: "Strict Ingress/Egress" },
      { label: "Edge & DNS", value: "Cloudflare Proxy / WAF" },
      { label: "Orchestration", value: "Dokploy Cluster" },
      { label: "Codebase Access", value: "Closed Source / Private" },
    ],
    accentColor: "#a855f7", // Violet Nebula
    accentRgb: "168, 85, 247",
    badge: "02 · CLOUD INFRASTRUCTURE",
  },
  {
    id: "digital-canvas",
    title: "Digital Canvas",
    tagline: "Interactive 3D Portfolio & Creative Engineering System",
    category: "Creative Engineering & 3D WebGL",
    domainUrl: "gokul.ink",
    liveUrl: "https://gokul.ink",
    githubUrl: "https://github.com/gokul-369/digital-canvas",
    isPrivate: false,
    repoAccessNote: "Open source on GitHub under MIT license.",
    previewImage: portfolioImg,
    description:
      "A bespoke, high-performance digital portfolio engineered at the intersection of creative interaction and systems engineering. Features custom Three.js WebGL viewports, an interactive 3D reading codex, procedural cosmic dust simulations, and zero-jank Lenis/GSAP scroll choreography.",
    architectureHighlights: [
      {
        title: "Procedural Three.js Shaders",
        description: "Custom vertex/fragment displacement shaders for tactile image transitions, realistic starfields, and physics-based 3D card tilt.",
      },
      {
        title: "Zero-Jank Motion Architecture",
        description: "Decoupled Lenis smooth scrolling synced with GSAP ScrollTrigger and React 19 concurrent features.",
      },
      {
        title: "Adaptive Ambient Environment",
        description: "Dynamically reactive light/dark cosmic particle engines running at 60fps with automatic hardware throttling.",
      },
    ],
    stack: ["React 19", "TypeScript", "Three.js", "TailwindCSS", "GSAP", "Lenis", "Vite"],
    metrics: [
      { label: "Rendering", value: "Three.js / WebGL" },
      { label: "Motion", value: "GSAP + Lenis" },
      { label: "Hosting", value: "Vercel Global Edge" },
      { label: "Codebase Access", value: "Public Open Source" },
    ],
    accentColor: "#22c55e", // Emerald
    accentRgb: "34, 197, 94",
    badge: "03 · OPEN SOURCE SYSTEM",
  },
  {
    id: "ai-gateway",
    title: "AI Gateway",
    tagline: "Multi-Provider LLM Control Plane & Dynamic Context Router",
    category: "AI Infrastructure & Orchestration",
    domainUrl: "ai.gokul.ink",
    liveUrl: "https://ai.gokul.ink",
    isPrivate: true,
    repoAccessNote: "Private repository deployed on OCI via Dokploy.",
    previewImage: aiGatewayImg,
    description:
      "A shared AI gateway and login-protected admin control plane powering multiple apps (gokul.ink & VigiLens) from a single endpoint. Supports live switching between Gemini, Ollama, and OpenAI-compatible providers with automatic failover, encrypted SQLite persistence, and dynamic per-app context routing.",
    architectureHighlights: [
      {
        title: "Live Provider Switching & Auto-Fallback",
        description: "Switch primary AI providers on the fly with configurable fallback chains, health probing, model discovery, and a zero-token Mock Mode.",
      },
      {
        title: "Config-Driven Multi-App Routing",
        description: "Routes POST /api/chat per app slug with SQLite/Drizzle system prompts, dynamic caller context, and authenticated internal endpoint tool calls.",
      },
      {
        title: "Hardened Dokploy Deployment",
        description: "Standalone Next.js container with AES-256-GCM encrypted API keys, CORS origin allowlisting, and per-IP sliding-window rate limiting.",
      },
    ],
    stack: ["Next.js", "TypeScript", "Drizzle ORM", "SQLite", "Gemini API", "Ollama", "Docker", "Dokploy"],
    metrics: [
      { label: "Providers", value: "Gemini + Ollama + OpenAI" },
      { label: "Persistence", value: "SQLite / Drizzle ORM" },
      { label: "Security", value: "AES-256-GCM + CORS" },
      { label: "Hosting", value: "Oracle Cloud (Dokploy)" },
      { label: "Codebase Access", value: "Closed Source / Private" },
    ],
    accentColor: "#6366f1", // Indigo
    accentRgb: "99, 102, 241",
    badge: "04 · AI INFRASTRUCTURE",
  },
  {
    id: "flow-forge",
    title: "FlowForge",
    tagline: "AI Agent Crafter & Visual DAG Workflow Studio",
    category: "AI Workflow & Agent Studio",
    domainUrl: "flowforge · building",
    liveUrl: "",
    status: "in-progress",
    isPrivate: true,
    repoAccessNote: "Currently under active development. Live deployment coming soon.",
    previewImage: flowForgeImg,
    description:
      "An interactive visual studio for crafting tool-augmented AI agents and orchestrating multi-agent DAG workflows. Combines a React Flow node canvas, real-time SSE execution streaming, a template marketplace, and AI Gateway integration into one developer workspace.",
    architectureHighlights: [
      {
        title: "Visual DAG Workflow Engine",
        description: "Node-based React Flow canvas with graph validation, conditional routing, and a real-time server-side DAG runner streaming execution events over SSE.",
      },
      {
        title: "Agent Studio & Tool Runtime",
        description: "Build custom tool-augmented agents backed by the shared AI Gateway, including automated GitHub code review tools and encrypted connector credentials.",
      },
      {
        title: "Marketplace & Redux Toolkit Caching",
        description: "Paginated workflow template marketplace with infinite scrolling, smart Redux Toolkit cache invalidation, and OAuth SSO profile syncing.",
      },
    ],
    stack: ["Next.js", "React 19", "TypeScript", "TailwindCSS", "Redux Toolkit", "Prisma", "PostgreSQL", "Zod"],
    metrics: [
      { label: "Status", value: "Active Development" },
      { label: "Canvas Engine", value: "React Flow (DAG)" },
      { label: "Streaming", value: "Live SSE Events" },
      { label: "Database", value: "PostgreSQL / Prisma" },
      { label: "Codebase Access", value: "Closed Source / Private" },
    ],
    accentColor: "#f59e0b", // Amber (In Progress)
    accentRgb: "245, 158, 11",
    badge: "05 · CURRENTLY BUILDING",
  },
];
