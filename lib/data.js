// All portfolio content lives here. Source of truth: public/Kanav-Resume.pdf.

export const profile = {
  name: "Kanav Trivedi",
  first: "Kanav",
  last: "Trivedi",
  location: "Mumbai, India",
  email: "kanavt.15@gmail.com",
  phone: "+918976036164",
  phoneLabel: "+91 89760 36164",
  resume: "/Kanav-Resume.pdf",
  github: "https://github.com/Kanavt15",
  linkedin: "https://www.linkedin.com/in/kanav-trivedi",
};

// `t` is a position on the turbo colormap (0 = far/cold, 1 = near/hot): it sets the
// section's background colour and its place on the colour bar.
// `em` is the title's width in ems at full stretch, so CSS can fit it to the screen.
export const projects = [
  {
    id: "learncrew",
    t: 0.12,
    fg: "light",
    em: 9.61,
    name: "LearnCrew",
    summary: "A learning platform where the course assistant has to show its page number.",
    points: [
      "The assistant answers from lessons and uploaded PDF, Word and PowerPoint files, and links each part of an answer to its source page or slide.",
      "Course editor, server-graded quizzes, verifiable certificates, and live quizzes for up to 10 players.",
      "Self-hosted in Docker: three API replicas behind HAProxy with health checks.",
    ],
    stack: ["React", "Node.js", "Express", "PostgreSQL", "MongoDB", "Redis", "Elasticsearch", "Docker"],
    live: "https://skillverse-2xc8.onrender.com/",
    screens: [
      { src: "/projects/learncrew-home.webp", alt: "Landing page: “Learn a skill, then teach it”, above a grid of subjects" },
      { src: "/projects/learncrew-course.webp", alt: "A JavaScript Foundations course page with its lessons and enrol panel" },
      { src: "/projects/learncrew-live-games.webp", alt: "Live games: quiz and find-the-bug rounds for up to ten people" },
    ],
  },
  {
    id: "aushadhi",
    t: 0.4,
    fg: "dark",
    em: 7.88,
    name: "Aushadhi",
    summary: "A 3D garden of 30 medicinal plants you can walk through and question.",
    points: [
      "Ask in English, Hindi or Marathi. Every answer comes with its source, drawn from 370 of them.",
      "There’s also an in-browser search that answers without a server.",
      "Names a plant from a photo: a classifier on DINOv2 features, 91% accurate on 759 held-out photos.",
    ],
    stack: ["React", "TypeScript", "Three.js", "FastAPI", "LangGraph", "PostgreSQL", "pgvector"],
    live: "https://kanavt15.github.io/Aushadhi/",
    source: "https://github.com/Kanavt15/Aushadhi",
    screens: [
      { src: "/projects/aushadhi-garden.webp", alt: "The garden at golden hour, with a tulsi shrine in the middle of a lotus pond" },
      { src: "/projects/aushadhi-answer.webp", alt: "An answer about ashwagandha and sleep, with a source under each statement" },
      { src: "/projects/aushadhi-plants.webp", alt: "The plant list, grouped by where each one grows in the garden" },
    ],
  },
  {
    id: "reface",
    t: 0.58,
    fg: "dark",
    em: 6.04,
    name: "ReFace",
    summary: "A desktop app for building a face in 3D from a witness’s description.",
    points: [
      "180 live controls, 51 of them facial sliders, deforming one mesh in real time.",
      "Undo and redo, AI-assisted first drafts, Blender rendering and case storage.",
      "The head on this page is the app’s own mesh.",
    ],
    stack: ["Electron", "Three.js", "Python", "Flask", "SQLite", "Blender"],
    live: "https://reface-website.onrender.com/",
    liveLabel: "Website and downloads",
    source: "https://github.com/Kanavt15/reface-id",
    screens: [
      { src: "/projects/reface-editor.webp", alt: "The ReFace editor with its hairstyle grid beside a finished 3D head" },
      { src: "/projects/reface-assist.webp", alt: "The assist panel turning a typed description into a first draft of a face" },
      { src: "/projects/reface-website.webp", alt: "The ReFace website showing the head from the front, side and as a wireframe" },
    ],
  },
  {
    id: "udyam-saathi",
    t: 0.68,
    fg: "dark",
    em: 11.63,
    name: "Udyam Saathi",
    summary: "Tell it your business idea in any of 6 languages. It tells you what’s missing.",
    points: [
      "Pulls business facts out of text, PDFs and audio, and links each fact to its source.",
      "Asks follow-up questions when details are missing.",
      "Built on the Gemini, Groq and Sarvam APIs.",
    ],
    stack: ["React", "Express", "MongoDB Atlas", "Gemini", "Groq", "Sarvam"],
    live: "https://odyssey-ogza.onrender.com/",
    screens: [
      { src: "/projects/udyam-home.webp", alt: "Landing page: “Your business idea. A place to grow.”" },
      { src: "/projects/udyam-hindi.webp", alt: "The same page in Hindi" },
    ],
  },
  {
    id: "cad-c",
    t: 0.75,
    fg: "dark",
    em: 4.99,
    name: "CAD-C",
    summary: "Three neural networks read the same lung scan and show how sure each one is.",
    points: [
      "Compares a 3D CNN, EfficientNet3D and DenseNet3D on CT nodules. The best reaches 95.7% test accuracy with an F1 of 0.78.",
      "All three run in one Dockerized Flask app on Hugging Face Spaces.",
      "A research tool, not a diagnosis.",
    ],
    stack: ["Python", "PyTorch", "Flask", "Docker", "Hugging Face"],
    live: "https://huggingface.co/spaces/kanavt/CAD-C",
    screens: [
      { src: "/projects/cadc-home.webp", alt: "Landing page: “A closer look. A clearer comparison.”" },
      { src: "/projects/cadc-models.webp", alt: "The three models side by side with their test accuracy and F1 scores" },
      { src: "/projects/cadc-analyze.webp", alt: "The workspace for uploading a scan and comparing predictions" },
    ],
  },
];

export const experience = [
  {
    id: "experience",
    t: 0.8,
    fg: "dark",
    company: "Claidroid Technologies",
    role: "Machine learning intern",
    place: "Thane, remote",
    date: "Dec 2024 to Jan 2025",
    text: [
      "Trained convolutional neural networks in Python and TensorFlow to 85% accuracy on CIFAR-100.",
      "Improved on the baseline models through preprocessing, data augmentation and hyperparameter tuning.",
    ],
    certificate: "https://drive.google.com/file/d/19svzikYrhm7LAtoSWc8pGHb-thSd0TKO/view",
  },
  {
    id: "central-railway",
    t: 0.845,
    fg: "light",
    company: "Central Railway",
    role: "Technical intern",
    place: "Mumbai, on site",
    date: "Jul to Aug 2024",
    text: [
      "Studied the electric trains that carry Mumbai: how they run, what’s inside them, and how they’re maintained and kept safe.",
    ],
    certificate: "https://drive.google.com/file/d/15vS0K5TbyTs_-r05y2DK2hzfGt8E81Wq/view",
  },
];

// `icon` is a file in public/skill-icons. Skills without one are written out in points instead.
export const skillGroups = [
  {
    name: "Languages",
    items: [
      { name: "Python", icon: "python" },
      { name: "TypeScript", icon: "typescript" },
      { name: "JavaScript", icon: "javascript" },
      { name: "SQL" },
      { name: "C", icon: "c" },
      { name: "C++", icon: "cplusplus" },
    ],
  },
  {
    name: "AI and ML",
    items: [
      { name: "PyTorch", icon: "pytorch" },
      { name: "TensorFlow", icon: "tensorflow" },
      { name: "Deep learning", short: "DL" },
      { name: "CNNs", short: "CNN" },
      { name: "Computer vision", short: "CV" },
      { name: "LLMs", short: "LLM" },
      { name: "RAG" },
      { name: "LangGraph", short: "Lang Graph" },
      { name: "Model evaluation", short: "F1" },
    ],
  },
  {
    name: "Backend",
    items: [
      { name: "Node.js", icon: "nodejs" },
      { name: "Express.js", icon: "express" },
      { name: "FastAPI", icon: "fastapi" },
      { name: "Flask", icon: "flask" },
      { name: "Hono" },
      { name: "REST APIs", short: "REST" },
      { name: "Socket.IO", icon: "socketio" },
      { name: "JWT" },
    ],
  },
  {
    name: "Frontend and 3D",
    items: [
      { name: "React", icon: "react" },
      { name: "Three.js", icon: "threejs" },
      { name: "Zustand" },
      { name: "Electron", icon: "electron" },
    ],
  },
  {
    name: "Databases",
    items: [
      { name: "PostgreSQL", icon: "postgresql" },
      { name: "pgvector", short: "pg vector" },
      { name: "MySQL", icon: "mysql" },
      { name: "MongoDB", icon: "mongodb" },
      { name: "Redis", icon: "redis" },
      { name: "Elasticsearch", icon: "elasticsearch" },
      { name: "SQLite", icon: "sqlite" },
      { name: "Cloudflare D1", short: "D1" },
      { name: "Drizzle ORM", short: "Drizzle" },
    ],
  },
  {
    name: "Cloud and tools",
    items: [
      { name: "Git", icon: "git" },
      { name: "GitHub Actions", icon: "githubactions" },
      { name: "Docker", icon: "docker" },
      { name: "HAProxy", short: "HA Proxy" },
      { name: "Cloudflare Workers", icon: "cloudflareworkers" },
      { name: "MongoDB Atlas", icon: "mongodb" },
      { name: "AWS", icon: "amazonwebservices" },
    ],
  },
  {
    name: "Foundations",
    items: [
      { name: "Data structures and algorithms", short: "DSA" },
      { name: "Object-oriented programming", short: "OOP" },
      { name: "Database systems", short: "DBMS" },
      { name: "Operating systems", short: "OS" },
      { name: "Computer networks", short: "TCP IP" },
    ],
  },
];

export const awards = [
  {
    title: "Third prize, Tantragyan 2026",
    detail: "National-level project competition",
    url: "https://drive.google.com/file/d/1S4RQ6Z-Ol5Y2W3bbxxkXdr03ep6w0mGG/view",
  },
  {
    title: "Second prize, TECHSPARK",
    detail: "CSI-IT, Fr. C. Rodrigues Institute of Technology",
    url: "https://drive.google.com/file/d/1XT6qzjJOQbJ3V1K_S5JwvREl_QAak5ZV/view",
  },
  {
    title: "AWS Academy Graduate",
    detail: "Cloud Foundations, April 2026",
    url: "https://drive.google.com/file/d/1j35Lc63Fx_GA3q57W0WmB5GOJyFAG_0v/view",
  },
  {
    title: "GenW.AI Explorer, Level 1",
    detail: "Deloitte Hacksplosion, 2026",
    url: "https://drive.google.com/file/d/1HEpwlpOyAt1UCPms9MxyRvoWI_YWWwh4/view",
  },
];

// Every scroll stop, in order. `shape` names what the point cloud becomes there.
const stop = (id, label, t, fg, shape) => ({ id, label, t, fg, shape });
export const stations = [
  stop("home", null, 0.035, "light", "head"),
  stop("about", "About", 0.07, "light", "headAside"),
  ...projects.map((p, i) => stop(p.id, p.name, p.t, p.fg, ["cap", "lotus", "headFront", "letters", "lungs"][i])),
  stop("experience", "Experience", experience[0].t, experience[0].fg, "convnet"),
  stop("central-railway", null, experience[1].t, experience[1].fg, "train"),
  stop("skills", "Skills", 0.885, "light", "logo"),
  stop("awards", "Awards", 0.925, "light", "trophy"),
  stop("contact", "Contact", 0.99, "light", "text"),
];
