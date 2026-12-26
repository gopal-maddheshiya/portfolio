import dsaTrackerImage from "@/assets/dsa-tracker.webp";
import tradingCompanyImage from "@/assets/trading-company.webp";
import chatImage from "@/assets/node-chat.webp";
import jobsImage from "@/assets/job-card.webp";
import weatherImage from "@/assets/weather.webp";
import defaultProfilePhoto from "@/assets/gopal-cutout.webp";

export interface PersonalInfo {
  name: string;
  role: string;
  subtitle: string;
  location: string;
  email: string;
  phone: string;
  whatsapp: string;
  github: string;
  githubUsername: string;
  leetcode: string;
  leetcodeUsername: string;
  linkedin: string;
  twitter?: string | undefined;
  medium?: string | undefined;
  substack?: string | undefined;
  reddit?: string | undefined;
  facebook?: string | undefined;
  instagram?: string | undefined;
  resume: string;
  siteUrl: string;
  ogImage: string;
  siteDescription: string;
  profilePhoto?: string | undefined;
  monogram?: string | undefined;
  universityShort?: string | undefined;
  footerTagline?: string | undefined;
  googleSiteVerification?: string | undefined;
}

export const PERSONAL_INFO: PersonalInfo = {
  name: "Gopal Maddheshiya",
  role: "B.Tech CSE Student | Java & Full-Stack Developer",
  subtitle: "Java & Full-Stack Developer · DSA & API Integration",
  location: "Maharajganj, Uttar Pradesh, India",
  email: "gopalmaddheshiya138@gmail.com",
  phone: "+91 6388354988",
  whatsapp: "916388354988",
  github: "https://github.com/gopal-maddheshiya",
  githubUsername: "gopal-maddheshiya",
  leetcode: "https://leetcode.com/u/gopal-maddheshiya/",
  leetcodeUsername: "gopal-maddheshiya",
  linkedin: "https://www.linkedin.com/in/gopal-maddheshiya",
  twitter: "https://x.com/itsGopalM",
  medium: "https://medium.com/@gopal-maddheshiya",
  substack: "https://substack.com/@gopalmaddheshiya",
  reddit: "https://www.reddit.com/user/gopal_96/",
  facebook: "https://www.facebook.com/gopalmaddheshiya63/",
  instagram: "https://www.instagram.com/gopalmaddheshiya63/",
  resume: "/gopal-cv.pdf",
  siteUrl: "https://gopal-maddheshiya.vercel.app",
  ogImage: "https://gopal-maddheshiya.vercel.app/og-image.jpg",
  siteDescription:
    "Computer Science student focused on Java, Data Structures & Algorithms and full-stack web development with React, Node.js and MongoDB.",
  profilePhoto: defaultProfilePhoto,
  monogram: "GM",
  universityShort: "SRMU · CSE '28",
  footerTagline: "Built with code and continuous learning.",
  googleSiteVerification: "DBbEkYQxgYrKiM28vTT1ra7egl9PV9s57syIfXm-0ts",
};

export interface HeroData {
  greetingBadge: string;
  headlinePrefix: string;
  typewriterRoles: string[];
  floatingBadge1: string;
  floatingBadge2: string;
  availabilityStatus: string;
  ctaPrimary?: string | undefined;
  ctaSecondary?: string | undefined;
}

export const HERO_DATA: HeroData = {
  greetingBadge: "Hi, I'm Gopal Maddheshiya",
  headlinePrefix: "Building software as a",
  typewriterRoles: [
    "Java & DSA Developer",
    "Full-Stack Web Engineer",
    "MERN Stack Specialist",
    "B.Tech CSE Student",
  ],
  floatingBadge1: "Java • DSA",
  floatingBadge2: "Full-Stack Developer",
  availabilityStatus: "Open to Work",
  ctaPrimary: "View my work",
  ctaSecondary: "View Resume",
};

export interface AboutData {
  eyebrow: string;
  title: string;
  description: string;
  storyTitle: string;
  storyParagraphs: string[];
  availabilityBadge?: string | undefined;
  principles: Array<{ title: string; description: string; icon: string }>;
  snapshot: {
    degree: string;
    cgpa: string;
    dsaPractice: string;
    stack: string;
    batch: string;
    university: string;
  };
  coursework: string[];
}

export const ABOUT_DATA: AboutData = {
  eyebrow: "About Me",
  title: "Passionate about problem solving & engineering web apps.",
  description:
    "A computer science student combining algorithmic rigor in Java with practical full-stack product development.",
  storyTitle: "A developer who learns by building, solving, and iterating.",
  storyParagraphs: [
    "I'm a Computer Science Engineering student at Shri Ramswaroop Memorial University, actively preparing for software engineering roles. My daily work revolves around two pillars: solving algorithmic problems in Java and engineering end-to-end web applications.",
    "On the algorithmic side, I practice problem-solving daily on LeetCode with deliberate focus on time and space complexity. On the development side, I turn ideas into responsive React interfaces backed by Express REST APIs and MongoDB databases.",
  ],
  availabilityBadge: "Open to Internships",
  principles: [
    {
      title: "Java & DSA",
      description: "Algorithmic thinking & Big-O complexity analysis.",
      icon: "code",
    },
    {
      title: "Full-Stack Dev",
      description: "End-to-end web apps with React, Node.js, Express & MongoDB.",
      icon: "cpu",
    },
    {
      title: "Clean Code",
      description: "Modular architecture & structured git commits.",
      icon: "zap",
    },
  ],
  snapshot: {
    degree: "B.Tech CSE",
    cgpa: "CGPA 7.63",
    dsaPractice: "Java · LeetCode",
    stack: "Full-Stack (MERN)",
    batch: "2028 Batch",
    university: "Shri Ramswaroop Memorial University (SRMU)",
  },
  coursework: [
    "Data Structures & Algorithms",
    "Design & Analysis of Algorithms",
    "Object-Oriented Programming (Java)",
    "Database Management Systems",
    "Operating Systems",
    "Software Engineering",
    "Cloud Computing (AWS)",
    "Web Development",
  ],
};

export interface ResumeCTAData {
  eyebrow: string;
  title: string;
  description: string;
  tags: string[];
  buttonText: string;
  updatedLabel?: string | undefined;
}

export const RESUME_CTA_DATA: ResumeCTAData = {
  eyebrow: "Resume / Curriculum Vitae",
  title: "Interested in my profile for an internship or role?",
  description:
    "My single-page resume covers my academic coursework at SRMU, core competencies in Java & DSA, full-stack project portfolio, and coding profile achievements.",
  tags: ["Single-Page PDF", "Java & Full-Stack Focus"],
  buttonText: "Download Resume",
  updatedLabel: "Updated 2026 · 1-Page PDF",
};

export interface AiConfig {
  enabled: boolean;
  welcomeMessage: string;
  starterQuestions: string[];
}

export const DEFAULT_AI_CONFIG: AiConfig = {
  enabled: true,
  welcomeMessage:
    "Hello! I'm **Ask Gopal**, Gopal Maddheshiya's portfolio assistant.\n\nFeel free to ask me anything about his projects, skills, DSA problem solving, or background!",
  starterQuestions: [
    "What projects has Gopal built?",
    "Tell me about his DSA skills",
    "Download Resume",
  ],
};

export interface ContactData {
  eyebrow: string;
  title: string;
  description: string;
  availabilityNote: string;
  availabilityTitle?: string | undefined;
  availabilitySubtitle?: string | undefined;
  directHeading?: string | undefined;
}

export const CONTACT_DATA: ContactData = {
  eyebrow: "Contact",
  title: "Let's connect & build something impactful.",
  description:
    "Have an internship opportunity, a project to collaborate on, or just want to discuss algorithms and full-stack development? Reach out via form or WhatsApp!",
  availabilityNote: "Open to Winter 2026 / Summer 2027 SWE & Full-Stack Internships",
  availabilityTitle: "Open for Internship & Full-Time Roles",
  availabilitySubtitle:
    "B.Tech CSE at SRMU · Verified DSA & Full-Stack track record · Typical response within 24 hours.",
  directHeading: "Direct contact",
};

export interface HighlightItem {
  label: string;
  detail: string;
  section: string;
  icon: string;
}

export const HIGHLIGHTS: HighlightItem[] = [
  { label: "B.Tech CSE", detail: "2024–2028 · CGPA 7.63", section: "about", icon: "grad" },
  { label: "Java & DSA", detail: "Active LeetCode Practice", section: "dsa", icon: "code" },
  { label: "Full-Stack Dev", detail: "React · Node · Mongo", section: "projects", icon: "db" },
  {
    label: "Verified Credentials",
    detail: "SRMU & Web Certificates",
    section: "certifications",
    icon: "award",
  },
  {
    label: "Opportunities",
    detail: "Open to SWE Roles",
    section: "contact",
    icon: "briefcase",
  },
];

export const FOCUS_AREAS: string[] = [
  "Java & Data Structures",
  "REST API Development",
  "MongoDB & Databases",
  "Object-Oriented Design",
  "Full-Stack Web Dev",
];

export interface SkillGroup {
  title: string;
  skills: string[];
  primary: boolean;
}

export const SKILL_GROUPS: SkillGroup[] = [
  {
    title: "Programming & DSA",
    skills: ["Java", "Data Structures", "Algorithms", "OOP Concepts", "Time & Space Complexity"],
    primary: true,
  },
  {
    title: "Frontend Development",
    skills: ["React.js", "TypeScript", "JavaScript (ES6+)", "Tailwind CSS v4", "HTML5 & CSS3"],
    primary: true,
  },
  {
    title: "Backend & APIs",
    skills: ["Node.js", "Express.js", "RESTful APIs", "JWT Authentication", "Postman API Testing"],
    primary: true,
  },
  {
    title: "Databases & Cloud",
    skills: ["MongoDB Atlas", "Mongoose ODM", "Supabase", "PostgreSQL", "MySQL"],
    primary: false,
  },
  {
    title: "Developer Tools",
    skills: ["Git", "GitHub", "VS Code", "IntelliJ IDEA", "Vercel", "Render", "LeetCode"],
    primary: false,
  },
  {
    title: "CS Fundamentals",
    skills: [
      "Object-Oriented Design (OOP)",
      "Database Management (DBMS)",
      "Operating Systems",
      "Computer Networks",
    ],
    primary: false,
  },
];

export type Project = {
  title: string;
  year: string;
  category?: string | undefined;
  role?: string | undefined;
  summary: string;
  problem?: string | undefined;
  architecture?: string | undefined;
  challenges?: string | undefined;
  impact?: string[] | undefined;
  technologies: string[];
  features: string[];
  image?: string | undefined;
  githubUrl: string;
  liveUrl?: string | undefined;
  featured?: boolean | undefined;
};

export const PROJECTS: Project[] = [
  {
    title: "DSA & Interview Prep Tracker",
    year: "2026",
    category: "Full-Stack MERN",
    role: "Sole Full-Stack Developer",
    summary:
      "An analytics-driven DSA practice cockpit that separates Problems from individual Attempts, surfaces topic-level weaknesses, and builds an explainable Leitner-inspired revision queue from real practice history.",
    problem:
      "Solving a coding problem once rarely builds long-term interview retention. Most trackers overwrite a problem's status (Solved / Unsolved) with no memory of how many attempts it took, where you struggled, or when to revise next—pushing developers toward messy spreadsheets with zero feedback loop.",
    architecture:
      "Built around a decoupled Problem vs. Attempt data model across three MongoDB collections (User, Problem, Attempt). A Problem stores canonical metadata (title, platform—LeetCode, GFG, HackerRank, CodeChef, or other—topics, and difficulty), while every practice session creates a new Attempt with confidence status (solved, revisit_needed, or struggled), duration, and notes.\n\nThe backend (Node.js + Express + Mongoose) owns all analytics aggregations and revision scoring so clients never download unbounded attempt histories. Queries are scoped strictly to the authenticated Bearer JWT userId and accelerated with indexed lookups, including a compound index on { userId: 1, attemptedAt: 1 }.\n\nThe React 18 + Vite frontend pairs React Router 6 protected routes, a centralized Axios client, Recharts 3 dashboards, route-level code-splitting, and defensive security hardening (salted bcrypt hashing, nosniff/DENY/strict-origin headers, 100kb JSON body limit, and rate limiting). Both layers are backed by automated test suites (19 client test scripts and 12 server test files).",
    challenges:
      "Designing a revision queue that stays transparent and predictable across growing attempt histories without stalling the dashboard.\n\nInstead of opaque client-side sorting, the server computes a deterministic Leitner-inspired priority score from the latest attempt: priorityScore = (daysSinceLastAttempt / intervalForStatus) + struggleWeight, using 14 days (+0) for solved, 5 days (+1) for revisit_needed, and 2 days (+2) for struggled. Each queued problem explains why it surfaced, keeping dashboard payloads light and scores identical across devices.",
    impact: [
      "Deterministic Leitner-inspired spaced-repetition queue with transparent priority explanations",
      "Server-owned analytics: KPIs, difficulty donut, 12-week velocity chart, topic weakness ranking, and 12-week (84-day) intensity heatmap",
      "Verified with 19 client test scripts and 12 server test suites covering auth, APIs, revision logic, and security",
      "Preserves complete multi-attempt history across LeetCode, GFG, HackerRank, and CodeChef",
    ],
    technologies: [
      "React 18",
      "Vite",
      "Node.js",
      "Express.js",
      "MongoDB Atlas",
      "Mongoose",
      "JWT Auth",
      "Recharts 3",
      "Axios",
      "Tailwind CSS",
    ],
    features: [
      "Separate Problem & Attempt entities preserving full session history",
      "JWT authentication with salted bcrypt password hashing",
      "Multi-platform problem CRUD (LeetCode, GFG, HackerRank, CodeChef, Other)",
      "Explainable Leitner-inspired spaced-repetition revision queue",
      "12-week (84-day) calendar activity heatmap & 12-week solve velocity chart",
      "Algorithmic topic weakness ranking by struggle ratio",
      "Difficulty breakdown donut & real-time KPI counters",
      "Multi-criteria search & filter (difficulty, topic, status, free text)",
      "Built-in code editor & canvas share card generator",
      "Rate limiting, 100kb body cap & strict security headers",
    ],
    image: dsaTrackerImage,
    githubUrl: "https://github.com/gopal-maddheshiya/dsa-tracker",
    liveUrl: "https://dsa-tracker-gopal.vercel.app",
    featured: true,
  },
  {
    title: "Arun Gopal Traders — E-Commerce",
    year: "2026",
    category: "Full-Stack & Cloud",
    role: "Lead Full-Stack & Database Architect",
    summary:
      "A production bilingual (Hindi & English) online grocery platform and store management system for Arun Gopal Traders in Maharajganj, combining SSR storefront performance, multi-channel ordering, Gemini AI assistance, live order sync, and owner billing tools.",
    problem:
      "Local neighbourhood retail stores often rely on handwritten slips and scattered phone calls to track groceries, prices, stock, and repeat orders. Customers needed a simple bilingual storefront supporting fast local ordering—including WhatsApp lists and direct calls—while the store owner needed a unified dashboard to manage stock, orders, coupons, and bills.",
    architecture:
      "Built with React 19, TanStack Start (Vite + Nitro SSR), TanStack Router, TanStack Query, and Tailwind CSS v4 over a Supabase PostgreSQL backend. Dedicated routes power the full shopping lifecycle: /shop, /product/$slug, /cart, /checkout, /wishlist, /track, /account, /contact, and /admin.\n\nModular server/client libraries connect real operational workflows: bilingual localization (i18n.tsx & i18n-data.ts), server-side Gemini AI helpers (gemini.ts, gemini-admin.ts, server-ai-api.ts), payment gateway integration (server-payment-api.ts), Telegram order alerts (server-telegram-api.ts), realtime sync channels (realtime-sync.ts), voice search (voice.ts), automated billing (billing.ts), and dynamic XML sitemaps (server-sitemap.ts).\n\nData mutations stay protected via Supabase PostgreSQL policies while TanStack Query keeps storefront and admin views snappy with cached queries and live broadcasts.",
    challenges:
      "Keeping customer checkout, inventory counts, bilingual labels, and owner order alerts synchronized across online orders and local multi-channel requests without exposing sensitive API keys to the browser.\n\nResolved by isolating payment, AI, image-search, and Telegram integrations into server-side API modules, driving UI sync through Supabase Realtime channels, and offering fallback ordering via WhatsApp lists and direct calling for customers who prefer familiar channels.",
    impact: [
      "Full Hindi & English storefront tailored for Ramnagar, Maharajganj shoppers (30-min local delivery, free above ₹499)",
      "Multi-channel ordering: online checkout, WhatsApp list ordering, and direct phone ordering in one platform",
      "Server-side Gemini AI, payment gateway API, and instant Telegram order notifications for the store owner",
      "All-in-one /admin panel covering inventory, orders, customer directory, coupons, billing, and business hours",
    ],
    technologies: [
      "React 19",
      "TanStack Start",
      "TanStack Router",
      "TanStack Query",
      "TypeScript",
      "Supabase",
      "PostgreSQL",
      "Tailwind CSS v4",
      "Gemini AI",
      "Recharts",
      "Zod",
    ],
    features: [
      "Bilingual Hindi & English localization across storefront",
      "Full shopping routes (/shop, /product/$slug, /cart, /checkout, /wishlist, /track)",
      "Online checkout, WhatsApp list ordering & direct call ordering",
      "Supabase PostgreSQL backend with realtime sync channels",
      "Server-side Gemini AI search & admin intelligence helpers",
      "Payment gateway API & Telegram instant order alerts",
      "Automated billing/invoice generation & customer reviews",
      "Voice search support & dynamic XML sitemap generation",
      "Owner /admin console (inventory, orders, customers, coupons, hours)",
    ],
    image: tradingCompanyImage,
    githubUrl: "https://github.com/gopal-maddheshiya/online-shopping-store",
    liveUrl: "https://arun-gopal-traders.vercel.app/",
    featured: true,
  },
  {
    title: "KisanSarthi AI — Krishi Suraksha Platform",
    year: "2026",
    category: "AI & Full-Stack",
    role: "Full-Stack & AI Workflow Engineer (SIH 2026)",
    summary:
      "An agricultural decision-support platform built for Smart India Hackathon (SIH) 2026 combining multimodal crop disease screening, hourly Open-Meteo microclimate GDD risk alerts, certified KVK expert validation, Leaflet surveillance heatmaps, and 13 Indian languages.",
    problem:
      "Smallholder farmers frequently lose crops because fungal and pest outbreaks are identified too late, regional weather risk goes unnoticed, and verified agronomy advice is hard to access in native languages. The platform bridges raw leaf images, live local weather telemetry, and certified agricultural scientist review inside a single mobile-first workflow.",
    architecture:
      "Frontend uses React 18.3, TypeScript, Vite, Tailwind CSS, and Leaflet + OpenStreetMap, backed by Supabase (PostgreSQL with RLS, Auth, Storage Buckets, Edge Functions, and Realtime) plus a serverless AI chat proxy (api/chat.ts) and Google Gemini Vision AI.\n\nEight core PostgreSQL tables model the complete agricultural lifecycle: profiles, farms, farm_crops, observations, diagnoses, expert_evals, risk_alerts, and weather_obs. Four-tier role-based access control separates farmer, expert, officer, and admin workflows—allowing KVK scientists to review AI diagnoses and issue ICAR Integrated Pest Management (IPM) prescriptions with immutable timestamped audit logs.\n\nHourly Open-Meteo telemetry (zero API key dependency) feeds Growing Degree Days (GDD) and fungal risk scoring alongside pan-India geospatial mapping spanning 28+ states and 750+ districts.",
    challenges:
      "Turning raw multimodal leaf predictions, noisy hourly weather data, and technical ICAR guidelines into calm, trustworthy guidance usable in rural mobile contexts across 13 Indian languages.\n\nSolved with confidence-bounded AI screening (1%–99%), dual-path validation linking AI suggestions to certified KVK scientist reviews, pure-language i18n across 13 Indian scripts without mixed Hindi/English leaks, and multi-option auth (10-digit mobile + password, Google OAuth, and recovery reset).",
    impact: [
      "Selected & pitched at Smart India Hackathon (SIH) 2026",
      "13 pure Indian languages supported (Hindi, Marathi, Bengali, Tamil, Telugu, Gujarati, Punjabi, Kannada, Malayalam, Odia, Assamese, Urdu, English)",
      "4-tier RBAC connecting farmers directly with KVK scientists, officers, and admins with audit trails",
      "Pan-India disease surveillance heatmap hierarchy spanning 28+ states and 750+ districts",
    ],
    technologies: [
      "React 18",
      "TypeScript",
      "Google Gemini Vision AI",
      "Supabase",
      "PostgreSQL",
      "Leaflet",
      "Open-Meteo API",
      "Tailwind CSS",
    ],
    features: [
      "Camera capture & multimodal AI crop diagnosis (1%–99% confidence bounds)",
      "Pathogen catalog (Cotton, Tomato, Rice, Soybean, Wheat, Grapes, Sugarcane)",
      "Hourly Open-Meteo microclimate sync, GDD & fungal risk engine",
      "Automated early-warning alerts for humidity & pest risk spikes",
      "Certified KVK expert validation with ICAR IPM prescriptions & audit trail",
      "4-tier RBAC (farmer, expert, officer, admin)",
      "Leaflet + OSM farm map, one-tap GPS & district surveillance heatmaps",
      "13 Indian languages with consistent pure-language localization",
      "Mobile + password auth, Google OAuth & self-service recovery flow",
    ],
    image:
      "https://rnchpivzlmjlvctjqitr.supabase.co/storage/v1/object/public/portfolio-media/projects/1789322060068-KisanSarthiImage.png",
    githubUrl: "https://github.com/gopal-maddheshiya/krishi-suraksha-sih2026",
    liveUrl: "https://krishi-suraksha-sih2026.vercel.app",
    featured: true,
  },
  {
    title: "Node.js & MongoDB Message REST API",
    year: "2025",
    category: "Backend & APIs",
    role: "Backend Engineer",
    summary:
      "A server-rendered Express 5 + MongoDB + Mongoose messaging app implementing complete RESTful CRUD routes with EJS views, method-override for PUT/DELETE forms, ObjectId validation, schema constraints, and Render cloud deployment.",
    problem:
      "HTML forms only support GET and POST natively, making full RESTful update and delete lifecycles tricky when building server-rendered web apps. This project was built to master clean MVC backend fundamentals—routing, Mongoose schema validation, error handling, database seeding, and cloud deployment.",
    architecture:
      "Structured on Express 5.1, Mongoose 8.19, EJS templates, dotenv, and method-override (_method) inside a clean MVC layout (index.js, models/chat.js, views/, public/, init.js seed script, and render.yaml).\n\nThe Mongoose chatSchema enforces required trimmed sender (from) and receiver (to) names, required trimmed message text capped at maxLength: 500, and automatic create_at timestamps. Seven routes drive the full lifecycle: GET / (redirects to /chats), GET /chats (newest-first sort), GET /chats/new, POST /chats, GET /chats/:id/edit, PUT /chats/:id (with runValidators: true), and DELETE /chats/:id.",
    challenges:
      "Preventing malformed IDs, blank updates, and silent database failures from crashing Express routes in production.\n\nHandled with explicit mongoose.Types.ObjectId.isValid(id) checks returning 400 on invalid IDs and 404 on missing records, server-side whitespace trimming and empty-message rejection, runtime Mongoose connection error listeners, and dedicated 404 plus global 500 error-handling middleware.",
    impact: [
      "Complete 7-route persistent CRUD messaging app deployed live on Render via render.yaml",
      "Strict input & schema validation (ObjectId checks, trimmed fields, 500-char limit, runValidators: true)",
      "Clean MVC separation with reproducible sample seeding via npm run seed (init.js)",
    ],
    technologies: [
      "Node.js",
      "Express 5",
      "MongoDB",
      "Mongoose 8",
      "EJS",
      "method-override",
      "dotenv",
      "CSS3",
    ],
    features: [
      "Full 7-route RESTful CRUD lifecycle (/chats, /new, /:id/edit, PUT, DELETE)",
      "EJS server-rendered templates & static asset hosting",
      "method-override (_method) enabling PUT & DELETE from HTML forms",
      "Mongoose schema validation (required, trim, maxLength: 500, timestamps)",
      "ObjectId format validation returning clean 400 & 404 responses",
      "Database seed script (init.js / npm run seed)",
      "Global 404 & 500 error-handling middleware + Render config (render.yaml)",
    ],
    image: chatImage,
    githubUrl: "https://github.com/gopal-maddheshiya/node-chat-api",
    liveUrl: "https://node-chat-api-luk6.onrender.com/chats",
    featured: true,
  },
  {
    title: "Weather Forecast Web App",
    year: "2025",
    category: "Frontend",
    role: "Frontend Developer",
    summary:
      "A lightweight, zero-dependency vanilla JavaScript weather client powered by OpenWeatherMap REST APIs, delivering real-time metric weather by city search, a quick preset-location lookup (Lucknow), and 3-day noon forecast cards.",
    problem:
      "Built as a focused API-integration exercise to consume real external JSON endpoints cleanly in vanilla JavaScript—handling async/await fetches, HTTP error states, dynamic DOM card creation, and multi-day forecast filtering without reaching for a framework.",
    architecture:
      "Single-page static app (index.html, css/style.css, js/app.js) deployed on GitHub Pages with zero build step. The app queries two OpenWeatherMap 2.5 endpoints using metric units (°C): /weather for current city conditions and /forecast for multi-day predictions.\n\nTo keep the 3-day outlook readable, processForecastData() filters OpenWeatherMap's 3-hour interval feed strictly to 12:00:00 entries, limits output to the next 3 days, and dynamically renders date, icon, temperature, and description cards. A 'My Location' shortcut button queries preset Lucknow coordinates (26.85°N, 80.95°E) to demonstrate coordinate-based lookups alongside manual city search.",
    challenges:
      "Turning a noisy 3-hour forecast feed (40 intervals) into a clean 3-day summary while handling invalid city names and network errors gracefully.\n\nResolved by filtering on consistent noon timestamps (dt_txt includes '12:00:00'), checking response.ok before parsing JSON, clearing stale forecast containers before re-rendering, and surfacing clear error alerts when a city or forecast request fails. (Note: the 'My Location' button uses simulated Lucknow coordinates rather than the browser Geolocation prompt.)",
    impact: [
      "Zero-dependency static deployment running fast on GitHub Pages",
      "Cleanly distills OpenWeatherMap's 3-hour interval feed into 3 focused daily noon cards",
      "Demonstrates both city-query (?q=) and coordinate-query (?lat=&lon=) REST patterns",
    ],
    technologies: ["JavaScript (ES6+)", "HTML5", "CSS3", "OpenWeatherMap API", "GitHub Pages"],
    features: [
      "Real-time city weather search via OpenWeatherMap /weather API",
      "Coordinate-based 'My Location' demo lookup (preset Lucknow coordinates)",
      "3-day midday forecast cards filtered from 3-hour interval API data",
      "Dynamic weather icons & weather-state background updates",
      "Async/await fetch pipeline with HTTP status & error handling",
      "Zero-build static hosting on GitHub Pages",
    ],
    image: weatherImage,
    githubUrl: "https://github.com/gopal-maddheshiya/weather-app",
    liveUrl: "https://gopal-maddheshiya.github.io/weather-app/",
    featured: false,
  },
  {
    title: "Job Listing Cards — React",
    year: "2026",
    category: "Frontend",
    role: "Frontend Developer",
    summary:
      "A focused React 19 + Vite UI composition project transforming 10 structured company job objects into uniform, reusable card components powered by explicit props and Lucide React icons.",
    problem:
      "Early React learners often copy-paste repetitive markup for repeated UI elements like job boards. This project demonstrates how extracting a single reusable component and driving it from a clean data array keeps layout consistent and effortless to extend.",
    architecture:
      "Built on React 19, Vite, Lucide React, and modular CSS (src/App.jsx, src/components/Cards.jsx, App.css, index.css). App.jsx holds a structured jobOpenings array of 10 company listings (including Google, Apple, Meta, Amazon, and Netflix) and renders each entry via .map().\n\nEvery listing passes 8 explicit props into the stateless Cards component: logo, company, datePosted, post, tag1, tag2, pay, and location—rendering a crisp top brand bar with a Bookmark Save button, role & tag center block, and bottom compensation/location action row.",
    challenges:
      "Keeping card heights, action rows, and tag alignment visually uniform even as company names, role titles, and pay labels vary in length.\n\nSolved through a clean 3-zone flex structure (top / centre / bottom) inside Cards.jsx backed by consistent CSS spacing tokens and explicit prop contracts, deployed live on Render.",
    impact: [
      "Replaces duplicated card HTML with a single reusable Cards.jsx component rendering 10 job listings",
      "Built on modern React 19 + Vite toolchain with clean Lucide React iconography",
      "Live static deployment on Render showcasing structured props-driven UI patterns",
    ],
    technologies: ["React 19", "Vite", "JavaScript", "Lucide React", "CSS3"],
    features: [
      "Reusable stateless Cards.jsx component with 8 explicit props",
      "Dynamic .map() rendering across 10 structured company job listings",
      "Consistent 3-zone card layout (brand header, role & tags, pay & apply)",
      "Lucide React Bookmark icon integration on Save controls",
      "Modern React 19 + Vite build & ESLint setup deployed on Render",
    ],
    image: jobsImage,
    githubUrl: "https://github.com/gopal-maddheshiya/react-learning/tree/main/04-cards-project",
    liveUrl: "https://react-learning-gyof.onrender.com/",
    featured: false,
  },
];

interface DsaDifficultyItem {
  label: string;
  count: number;
  percent: number;
  color: string;
  bg: string;
  border: string;
  bar: string;
}

export interface DsaTopicItem {
  topic: string;
  count: number;
}

export interface DsaInfo {
  problemsSolved: string;
  totalSolvedCount: number;
  language: string;
  repoName: string;
  repoUrl: string;
  difficulty: DsaDifficultyItem[];
  topicBreakdown: DsaTopicItem[];
  topics: string[];
  notes: string[];
}

export const DSA_INFO: DsaInfo = {
  problemsSolved: "66+",
  totalSolvedCount: 66,
  language: "Java",
  repoName: "dsa-with-java",
  repoUrl: "https://github.com/gopal-maddheshiya/dsa-with-java",
  difficulty: [
    {
      label: "Easy",
      count: 30,
      percent: 56,
      color: "text-emerald-500",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
      bar: "bg-emerald-500",
    },
    {
      label: "Medium",
      count: 22,
      percent: 41,
      color: "text-amber-500",
      bg: "bg-amber-500/10",
      border: "border-amber-500/20",
      bar: "bg-amber-500",
    },
    {
      label: "Hard",
      count: 2,
      percent: 4,
      color: "text-rose-500",
      bg: "bg-rose-500/10",
      border: "border-rose-500/20",
      bar: "bg-rose-500",
    },
  ],
  topicBreakdown: [
    { topic: "Arrays & Strings", count: 19 },
    { topic: "Recursion & Backtracking", count: 10 },
    { topic: "Two Pointers & Window", count: 8 },
    { topic: "Binary Trees & BST", count: 8 },
    { topic: "Sorting & Binary Search", count: 6 },
    { topic: "Linked Lists & Stacks", count: 5 },
  ],
  topics: [
    "Arrays",
    "Strings",
    "Recursion",
    "Sorting",
    "Searching",
    "Binary Trees",
    "Two Pointers",
  ],
  notes: [
    "Solutions organized by topic, data structure, and problem pattern",
    "Multiple approaches (Brute Force → Optimal) documented",
    "Time and Space Big-O complexity noted with every Java solution",
  ],
};

export interface CodingProfile {
  name: string;
  url: string;
  username: string;
  description: string;
  icon: "code" | "terminal" | "codechef" | "trophy";
  highlight?: string | undefined;
  hidden?: boolean | undefined;
}

export const CODING_PROFILES: CodingProfile[] = [
  {
    name: "LeetCode",
    url: PERSONAL_INFO.leetcode,
    username: PERSONAL_INFO.leetcodeUsername,
    description: "Java solutions and ongoing problem-solving practice.",
    icon: "code",
    highlight: "Daily Java Practice",
  },
  {
    name: "GeeksforGeeks",
    url: "https://www.geeksforgeeks.org/profile/gopalmaddheshiya",
    username: "gopalmaddheshiya",
    description: "Coding practice and data structures learning.",
    icon: "terminal",
    highlight: "DSA Core",
  },
  {
    name: "CodeChef",
    url: "https://www.codechef.com/users/gopal_code_96",
    username: "gopal_code_96",
    description: "Competitive programming and algorithm practice.",
    icon: "codechef",
    highlight: "Contests",
  },
  {
    name: "HackerRank",
    url: "https://www.hackerrank.com/profile/gopalmaddheshiy1",
    username: "gopalmaddheshiy1",
    description: "Problem solving challenges and skills badges.",
    icon: "trophy",
    highlight: "Verified Badges",
  },
];

export interface EducationItem {
  title: string;
  org: string;
  period: string;
  detail: string;
}

export const EDUCATION: EducationItem[] = [
  {
    title: "B.Tech, Computer Science Engineering",
    org: "Shri Ramswaroop Memorial University",
    period: "2024 – 2028",
    detail: "CGPA 7.63",
  },
  { title: "Class XII", org: "Modern Academy", period: "2024", detail: "" },
  { title: "Class X", org: "Modern Academy", period: "2021", detail: "" },
];

export type Certification = {
  title: string;
  org: string;
  period: string;
  category?: string | undefined;
  featured?: boolean | undefined;
  detail: string;
  skills: string[];
  certificateUrl?: string | undefined;
};

export const CERTIFICATIONS: Certification[] = [
  {
    title: "Find The Language",
    org: "Shri Ramswaroop Memorial University",
    period: "Feb 2026",
    category: "Contest Win",
    featured: true,
    detail: "Critical thinking, problem-solving, and algorithmic programming contest.",
    skills: ["Problem Solving", "Logic", "Java"],
    certificateUrl: "/certificates/find-the-language.pdf",
  },
  {
    title: "HTML Course Completion",
    org: "Prashant Jain",
    period: "Nov 2024",
    category: "Coursework",
    detail: "Semantic HTML5, DOM architecture, web accessibility, and page layout structuring.",
    skills: ["HTML5", "Semantic Web", "DOM"],
    certificateUrl: "/certificates/html-certificate.pdf",
  },
  {
    title: "CSS Course Completion",
    org: "Prashant Jain",
    period: "Nov 2024",
    category: "Coursework",
    detail: "Modern CSS layout models, Flexbox, CSS Grid, responsive design, and transitions.",
    skills: ["CSS3", "Flexbox", "CSS Grid", "Responsive Design"],
    certificateUrl: "/certificates/css-certificate.pdf",
  },
];

export interface AcademicMediaItem {
  id: string;
  title: string;
  caption: string; // What this relates to / description
  seoAlt?: string | undefined; // Optional custom alt text / Google Image label
  type: "image" | "video";
  url: string;
  thumbnailUrl?: string | undefined;
  category?: string | undefined; // e.g. "Hackathon", "College Event", "Lab Project", "Workshop", "Campus"
  date?: string | undefined; // e.g. "2025" or "Oct 2025"
  featured?: boolean | undefined;
}

export const ACADEMIC_GALLERY: AcademicMediaItem[] = [
  {
    id: "19ffae9b-efeb-4a71-a9c6-41e26ff3796f",
    url: "https://rnchpivzlmjlvctjqitr.supabase.co/storage/v1/object/public/portfolio-media/gallery/1789319737441-IMG_20260907_124651536.jpg",
    date: "2026",
    type: "image",
    title: "Smart India Hackathon (SIH) 2026 — KisanSarthi",
    caption:
      "Participated in Smart India Hackathon (SIH) 2026 with project 'KisanSarthi', focused on solving core agricultural and farmer workflow challenges. Contributed to problem statement research, technical architecture, and pitch presentation.",
    category: "Smart India Hackathon",
    thumbnailUrl: "",
    featured: true,
  },
  {
    id: "14d5d31c-4e82-4d26-bc19-47dd41a9524b",
    url: "https://rnchpivzlmjlvctjqitr.supabase.co/storage/v1/object/public/portfolio-media/gallery/1789435597469-17047.png",
    date: "2026",
    type: "image",
    title: "Project Pitch & Technical Walkthrough — KisanSarthi",
    caption:
      "Delivering a technical walkthrough and pitch for project 'KisanSarthi', explaining the problem of agricultural inefficiencies and outlining our multi-pronged solution strategy involving AI and modern stack.",
    category: "Smart India Hackathon",
    thumbnailUrl: "",
  },
  {
    id: "64a9960f-982c-4868-b072-e059a82ff2a5",
    url: "https://rnchpivzlmjlvctjqitr.supabase.co/storage/v1/object/public/portfolio-media/gallery/1789535278423-17048.jpg",
    date: "2026",
    type: "image",
    title: "Find The Language Competition",
    caption:
      "Competed in 'Find The Language' at SRMU's annual tech fest VIVEKA 5.0. Advanced through rapid syntax identification rounds under strict time constraints into the final programming problem-solving stage, earning a book prize during the felicitation ceremony.",
    category: "Coding Competition",
    thumbnailUrl: "",
  },
];

export const NAV_LINKS = [
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "projects", label: "Projects" },
  { id: "dsa", label: "DSA" },
  { id: "profiles", label: "Profiles" },
  { id: "certifications", label: "Certificates" },
  { id: "gallery", label: "Gallery" },
  { id: "faq", label: "FAQ" },
  { id: "contact", label: "Contact" },
];

export type EditableSectionKey =
  "skills" | "projects" | "dsa" | "profiles" | "certifications" | "gallery" | "faq";

export interface SectionHeaderMeta {
  eyebrow?: string | undefined;
  title?: string | undefined;
  description?: string | undefined;
}

export type SectionHeadersMap = Partial<Record<EditableSectionKey, SectionHeaderMeta>>;

export const DEFAULT_SECTION_HEADERS: Record<
  EditableSectionKey,
  { eyebrow: string; title: string; description: string }
> = {
  skills: {
    eyebrow: "Technical Stack",
    title: "Skills & Tech Stack",
    description: "Core full-stack & Java technologies I build with, organized by layer.",
  },
  projects: {
    eyebrow: "Featured Projects",
    title: "Selected Engineering Work",
    description:
      "Production full-stack builds, AI-driven workflows, and REST APIs — inspect code or open any Case Study.",
  },
  dsa: {
    eyebrow: "DSA & Engineering Activity",
    title: "Live LeetCode & GitHub Consistency",
    description:
      "Real-time problem solving metrics, coding streaks, open-source commits, and 1-year contribution heatmaps synced from LeetCode and GitHub.",
  },
  profiles: {
    eyebrow: "Coding Profiles",
    title: "Platforms & Practice",
    description: "Public problem solving, open-source work, and competitive programming profiles.",
  },
  certifications: {
    eyebrow: "Certifications & Achievements",
    title: "Certificates",
    description:
      "Course completions, technical certifications, and university academic achievements.",
  },
  gallery: {
    eyebrow: "Campus Life & Highlights",
    title: "Academic Moments & Media",
    description:
      "A visual showcase of university milestones, hackathon participations, campus workshops, and technical demonstrations.",
  },
  faq: {
    eyebrow: "Frequently Asked",
    title: "Frequently Asked Questions & Verified Facts",
    description:
      "Clear, structured facts about Gopal Maddheshiya's background, B.Tech CSE at SRMU, Java & Full-Stack skills, SIH hackathon projects, and internship availability for visitors and AI answer engines.",
  },
};
