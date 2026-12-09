export interface FdpDay {
  day: number;
  date: string;
  shortDate: string;
  theme: string;
  shortTheme: string;
  speaker: {
    name: string;
    credentials: string;
    role: string;
    organization: string;
    shortOrg: string;
    location: string;
    contact?: string;
  };
  topics: string[];
  demonstration: string;
  outcome: string;
  artifactImage: string;
  artifactLabel: string;
  assignmentPrompt: string;
  resources: { title: string; type: string; url: string }[];
}

export const FDP_INFO = {
  title: "Beyond Generative AI",
  subtitle: "Exploring Agentic AI, Intelligent Systems and Emerging Technologies",
  department: "Department of Computer Science and Engineering (AI & ML)",
  institution: "Nagarjuna College of Engineering and Technology",
  shortInstitution: "NCET, Bengaluru",
  dates: "14–18 December 2026",
  startIso: "2026-12-14T18:00:00+05:30",
  time: "6:00 PM – 8:00 PM IST",
  duration: "5 Days · 10 Hours",
  mode: "Online (Microsoft Teams)",
  attendanceThreshold: 80,
  minDaysForCert: 4,
  fee: "Free Registration",
  contacts: [
    { name: "Prof. Vijayakala", role: "FDP Coordinator" },
    { name: "Prof. Nithyakalyani", role: "Co-coordinator" },
  ],
  committee: [
    { role: "Patron", name: "Dr. Thippeswamy G, Principal" },
    { role: "Chairperson", name: "Dr. Rashmi P Karchi" },
    { role: "FDP Coordinator", name: "Prof. Vijayakala" },
    { role: "Co-coordinator", name: "Prof. Nithyakalyani" },
    { role: "Technical Support", name: "Mr. Naveen" },
    { role: "Registration & Communication", name: "Prof. Shivalila" },
    { role: "Documentation & Feedback", name: "Prof. Vijayakala / Prof. Nithyakalyani" },
  ],
  sessionFormat: [
    { label: "Welcome, context & learning objectives", minutes: 10 },
    { label: "Conceptual & technical explanation", minutes: 35 },
    { label: "Live demonstration / guided walkthrough", minutes: 40 },
    { label: "Case study or participant activity", minutes: 20 },
    { label: "Q&A, feedback & closing", minutes: 15 },
  ],
};

// Aligned with the final confirmed speaker schedule (Days 1–5)
export const FDP_DAYS: FdpDay[] = [
  {
    day: 1,
    date: "14 Dec 2026",
    shortDate: "MON 14 DEC",
    theme: "The New Era of Artificial Intelligence",
    shortTheme: "New Era of AI",
    speaker: {
      name: "Dr. Kumaran U.",
      credentials: "M.Tech., Ph.D",
      role: "Assistant Professor (Sl. Gd.), Dept. of CSE, School of Computing",
      organization: "Amrita Vishwa Vidyapeetham",
      shortOrg: "Amrita Bengaluru",
      location: "Bengaluru",
    },
    topics: [
      "Evolution from ML & Deep Learning to Generative AI",
      "Foundation models, Transformers & LLM architecture",
      "Embeddings at a high level & Multimodal AI",
      "Small Language Models (SLMs) for education & engineering",
    ],
    demonstration:
      "Live comparison of text, vision, and multimodal reasoning across modern AI platforms.",
    outcome:
      "Explain the modern AI landscape and distinguish major model families and engineering use cases.",
    artifactImage: "/assets/hero-bonsai.jpg",
    artifactLabel: "Foundation Bloom",
    assignmentPrompt:
      "Day 1 Reflection: Identify one course or lab you teach where a multimodal or small language model could elevate student comprehension, and note one boundary you would set.",
    resources: [
      { title: "Attention Is All You Need (Paper)", type: "Paper", url: "https://arxiv.org/abs/1706.03762" },
      { title: "3Blue1Brown — Visual Intro to Transformers", type: "Guide", url: "https://www.3blue1brown.com/topics/neural-networks" },
    ],
  },
  {
    day: 2,
    date: "15 Dec 2026",
    shortDate: "TUE 15 DEC",
    theme: "AI for Research, Innovation & Academic Excellence",
    shortTheme: "AI for Research",
    speaker: {
      name: "Dr. T. Vijaya Kumar",
      credentials: "M.Tech., Ph.D",
      role: "Professor & Dean (Skill Development & Collaborations), CSE (Data Science)",
      organization: "Bangalore Institute of Technology",
      shortOrg: "BIT Bengaluru",
      location: "Bengaluru",
      contact: "tvijaykumar@bit-bangalore.edu.in",
    },
    topics: [
      "AI-assisted literature discovery, screening & synthesis",
      "Research-gap identification & problem formulation",
      "Methodology planning, coding & data-analysis assistance",
      "Reference management, research integrity, disclosure & verification",
    ],
    demonstration:
      "End-to-end research workflow using Consensus, NotebookLM, Elicit, Zotero, and Google Colab.",
    outcome:
      "Draft a reproducible AI-assisted literature and research workflow with strict human verification.",
    artifactImage: "/assets/hero-astrolabe.jpg",
    artifactLabel: "Research Astrolabe",
    assignmentPrompt:
      "Day 2 Practical: Pick one active research topic, run a 3-paper synthesis using NotebookLM/Consensus/Elicit, and paste your verified research gap + citation link.",
    resources: [
      { title: "NotebookLM — Source-Grounded Research", type: "Tool", url: "https://notebooklm.google.com/" },
      { title: "Zotero Reference Manager", type: "Tool", url: "https://www.zotero.org/" },
      { title: "Consensus Academic Search", type: "Tool", url: "https://consensus.app/" },
    ],
  },
  {
    day: 3,
    date: "16 Dec 2026",
    shortDate: "WED 16 DEC",
    theme: "RAG and LLM Applications",
    shortTheme: "RAG & LLMs",
    speaker: {
      name: "Mr. Achuthananda M P",
      credentials: "M.Tech (IIT Kharagpur)",
      role: "Senior Solutions Engineer",
      organization: "Akamai Technologies",
      shortOrg: "Akamai",
      location: "Bengaluru",
    },
    topics: [
      "LLM limitations, context windows & hallucinations",
      "RAG architecture: ingestion, chunking & semantic embeddings",
      "Vector databases, hybrid retrieval & citation grounding",
      "Evaluation basics & institutional/domain-specific use cases",
    ],
    demonstration:
      "Walk-through of a document-grounded Q&A assistant over a sample syllabus, policy handbook, or paper collection.",
    outcome:
      "Design a complete RAG pipeline and outline a knowledge-grounded academic assistant.",
    artifactImage: "/assets/bento-gauge.jpg",
    artifactLabel: "Retrieval Calibration",
    assignmentPrompt:
      "Day 3 Practical: Outline a mini RAG use case for your department (data sources, chunk strategy, sample user query, and how you would verify faithfulness).",
    resources: [
      { title: "RAG Survey — Retrieval-Augmented Generation for LLMs", type: "Paper", url: "https://arxiv.org/abs/2312.10997" },
      { title: "Chunking & Retrieval Best Practices", type: "Guide", url: "https://www.pinecone.io/learn/chunking-strategies/" },
    ],
  },
  {
    day: 4,
    date: "17 Dec 2026",
    shortDate: "THU 17 DEC",
    theme: "Agentic AI and Multi-Agent Systems",
    shortTheme: "Agentic AI",
    speaker: {
      name: "Mr. Paneendra Mankale",
      credentials: "Industry Leader",
      role: "Director",
      organization: "Oracle",
      shortOrg: "Oracle",
      location: "Bengaluru",
    },
    topics: [
      "Generative AI vs. Autonomous Agentic AI",
      "Agent architecture: goals, planning, reasoning & memory",
      "Tool/function calling & multi-step orchestration",
      "Multi-agent frameworks: LangGraph, CrewAI & AutoGen",
    ],
    demonstration:
      "Live bounded research-assistant workflow splitting source discovery, summarisation, and synthesis across agents.",
    outcome:
      "Architect a safe, bounded agentic workflow and identify high-value academic & engineering applications.",
    artifactImage: "/assets/hero-crane.jpg",
    artifactLabel: "Autonomous Swarm",
    assignmentPrompt:
      "Day 4 Practical: Map a 3-agent workflow for a student project or academic task (list each agent's role, tools, and the human-in-the-loop stop condition).",
    resources: [
      { title: "LangGraph — Stateful Multi-Agent Workflows", type: "Docs", url: "https://langchain-ai.github.io/langgraph/" },
      { title: "Building Effective Agents (Anthropic Guide)", type: "Guide", url: "https://www.anthropic.com/research/building-effective-agents" },
    ],
  },
  {
    day: 5,
    date: "18 Dec 2026",
    shortDate: "FRI 18 DEC",
    theme: "Responsible AI, Explainability & Future Directions",
    shortTheme: "Responsible AI",
    speaker: {
      name: "Mr. Rajesh Katta",
      credentials: "Data & AI Leader",
      role: "Managing Director",
      organization: "Accenture",
      shortOrg: "Accenture",
      location: "Bengaluru",
    },
    topics: [
      "Explainable AI (XAI), interpretability, SHAP & LIME",
      "Bias, fairness, privacy & prompt-injection security",
      "Model/LLM evaluation, governance & trustworthy deployment",
      "Future horizons: Physical AI, embodied agents & robotics",
    ],
    demonstration:
      "Illustrative model explanation using SHAP/LIME followed by an interactive audit of risks and safeguards.",
    outcome:
      "Identify AI risks, apply explainability lenses, and establish responsible deployment checklists.",
    artifactImage: "/assets/bento-compass.jpg",
    artifactLabel: "Alignment Compass",
    assignmentPrompt:
      "Day 5 Capstone: Draft a 5-point Responsible AI & Integrity checklist you would give students before allowing AI tools in final-year projects.",
    resources: [
      { title: "SHAP — Unified Approach to Interpreting Predictions", type: "Docs", url: "https://shap.readthedocs.io/" },
      { title: "NIST AI Risk Management Framework", type: "Framework", url: "https://www.nist.gov/itl/ai-risk-management-framework" },
    ],
  },
];

export const HERO_ARTIFACTS = [
  {
    id: "bonsai",
    day: 1,
    name: "Foundation Bloom",
    subtitle: "Day 01 · Generative & Multimodal AI",
    image: "/assets/hero-bonsai.jpg",
    metric1Label: "Programme Span",
    metric1Value: "14–18 Dec",
    metric1Sub: "6:00 – 8:00 PM IST",
    metric2Label: "Attendance Rule",
    metric2Value: "80%",
    metric2Sub: "Min 4 of 5 Sessions",
  },
  {
    id: "astrolabe",
    day: 2,
    name: "Research Astrolabe",
    subtitle: "Day 02 · AI for Research & Integrity",
    image: "/assets/hero-astrolabe.jpg",
    metric1Label: "Speaker",
    metric1Value: "BIT Dean",
    metric1Sub: "Dr. T. Vijaya Kumar",
    metric2Label: "Live Stack",
    metric2Value: "5 Tools",
    metric2Sub: "Consensus · Zotero · Colab",
  },
  {
    id: "crane",
    day: 4,
    name: "Autonomous Origami",
    subtitle: "Day 04 · Agentic & Multi-Agent AI",
    image: "/assets/hero-crane.jpg",
    metric1Label: "Speaker",
    metric1Value: "Oracle",
    metric1Sub: "Paneendra Mankale",
    metric2Label: "Frameworks",
    metric2Value: "3 Cores",
    metric2Sub: "LangGraph · CrewAI · AutoGen",
  },
];
