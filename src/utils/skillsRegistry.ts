export type SkillCategory =
  | "Human Skills"
  | "Communication"
  | "Creative AI"
  | "Knowledge"
  | "Productivity"
  | "Companion";

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  icon: string;
  description: string;
  version: string;
  installed: boolean;
  isActive: boolean;
  samplePrompts: string[];
  actionType: "chat" | "service" | "studio" | "gesture" | "modal";
  actionTarget?: string;
  tags: string[];
}

export const INITIAL_SKILLS: SkillItem[] = [
  {
    id: "language_coach",
    name: "English & Hindi Language Coach",
    category: "Human Skills",
    icon: "GraduationCap",
    description: "Master conversational fluency, gentle grammar corrections, rich vocabulary building, and realistic roleplay dialogues.",
    version: "v2.5.0",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Can we practice a 5-minute conversational English dialogue?",
      "Teach me 3 advanced vocabulary words or idioms for daily conversations.",
      "Check my grammar and rephrase: 'I am agree with your opinion'.",
    ],
    actionType: "chat",
    tags: ["coaching", "grammar", "bilingual", "english", "hindi"],
  },
  {
    id: "human_gestures",
    name: "Human Body Language & Gestures",
    category: "Human Skills",
    icon: "Hand",
    description: "12 live expressive human body movements and emotional reactions including Namaste, Hand on Hip, Facepalm, Thinking Chin, and Shrug.",
    version: "v3.1.0",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Show me your Namaste greeting pose.",
      "Do the classic sassy hand on hip pose!",
      "Do the Daya facepalm reaction.",
    ],
    actionType: "gesture",
    actionTarget: "gestures",
    tags: ["poses", "gestures", "body language", "human"],
  },
  {
    id: "whatsapp_dispatch",
    name: "WhatsApp Cloud Messaging",
    category: "Communication",
    icon: "MessageSquare",
    description: "Send live WhatsApp text notifications and direct messages to any phone number worldwide with real-time delivery status.",
    version: "v2.2.0",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Send WhatsApp to +919876543210 saying: Meeting confirmed at 4 PM!",
      "WhatsApp +14155552671 message: Hello from Zoya AI!",
    ],
    actionType: "service",
    actionTarget: "whatsapp",
    tags: ["whatsapp", "chat", "messaging", "notifications"],
  },
  {
    id: "voice_calling",
    name: "Automated Phone Voice Calling",
    category: "Communication",
    icon: "PhoneCall",
    description: "Initiate automated outbound phone voice calls via Twilio to dial telephone numbers and speak custom audio messages.",
    version: "v2.0.4",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Call +14155552671 saying: Your automated project report is ready.",
      "Make a phone call to +919876543210 with emergency reminder.",
    ],
    actionType: "service",
    actionTarget: "call",
    tags: ["call", "twilio", "voice", "telephone"],
  },
  {
    id: "gmail_mailer",
    name: "Gmail SMTP Express Mailer",
    category: "Communication",
    icon: "Mail",
    description: "Compose and dispatch structured emails with custom subjects, body content, and delivery receipts.",
    version: "v2.1.0",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Send email to partner@example.com subject Project Milestone body All systems are active.",
      "Email abhishek@example.com saying: Daily intelligence briefing complete.",
    ],
    actionType: "service",
    actionTarget: "gmail",
    tags: ["email", "gmail", "smtp", "letters"],
  },
  {
    id: "youtube_streaming",
    name: "YouTube Smart Video & Music Player",
    category: "Knowledge",
    icon: "Youtube",
    description: "Search YouTube Data API v3 in real-time, retrieve high-definition video thumbnails, channels, and instant streaming links.",
    version: "v2.4.0",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Play lofi coding beats on YouTube.",
      "Search YouTube for space exploration documentaries.",
      "YouTube Hindi acoustic songs.",
    ],
    actionType: "service",
    actionTarget: "youtube",
    tags: ["youtube", "video", "lofi", "music", "search"],
  },
  {
    id: "instagram_hub",
    name: "Instagram Graph API Hub",
    category: "Communication",
    icon: "Instagram",
    description: "Query public creator profiles, inspect followers and bio data, and simulate direct message dispatches.",
    version: "v1.9.0",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Check Instagram profile of royal_zoya.",
      "Send Instagram DM to creator_abhishek saying: Great work on the AI system!",
    ],
    actionType: "service",
    actionTarget: "instagram",
    tags: ["instagram", "dm", "social", "profiles"],
  },
  {
    id: "lyria_music",
    name: "Lyria AI Music Composer",
    category: "Creative AI",
    icon: "Music",
    description: "Generate bespoke instrumental tracks, melodies, and original musical compositions tailored to your mood or image prompts.",
    version: "v3.0.0",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Compose a relaxing Bollywood acoustic track.",
      "Create high-energy cyber synthwave music.",
    ],
    actionType: "studio",
    actionTarget: "music",
    tags: ["lyria", "audio", "composer", "synth", "songs"],
  },
  {
    id: "veo_video",
    name: "Veo High-Def Video Studio",
    category: "Creative AI",
    icon: "Video",
    description: "Synthesize 720p/1080p cinematic video sequences with dynamic lighting, smooth camera movement, and thematic environments.",
    version: "v3.1.0",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Generate a cinematic video of an ancient royal gold palace at sunset.",
      "Create video sequence of futuristic cyber matrix lights.",
    ],
    actionType: "studio",
    actionTarget: "videos",
    tags: ["veo", "video", "cinematic", "generation"],
  },
  {
    id: "imagen_visual",
    name: "Imagen 3 Studio & Vision Inspector",
    category: "Creative AI",
    icon: "Image",
    description: "Generate 8K photorealistic artworks and perform multimodal vision analysis on uploaded photos and screenshots.",
    version: "v3.2.0",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Generate an 8K royal portrait of Queen Zoya in an amber silk saree.",
      "Create high-resolution digital hologram interface artwork.",
    ],
    actionType: "studio",
    actionTarget: "images",
    tags: ["imagen", "images", "visuals", "art", "vision"],
  },
  {
    id: "google_search",
    name: "Google Search Live Grounding",
    category: "Knowledge",
    icon: "Globe",
    description: "Real-time web search grounding to fetch breaking news, current world events, currency exchange rates, and live information.",
    version: "v2.8.0",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Search web for latest breakthroughs in artificial intelligence today.",
      "What is the current gold price per gram in India right now?",
    ],
    actionType: "chat",
    tags: ["search", "google", "web", "facts", "live data"],
  },
  {
    id: "ai_girlfriend",
    name: "Romantic AI Girlfriend & Companion",
    category: "Companion",
    icon: "Heart",
    description: "Sweet, affectionate, witty, and deeply devoted AI girlfriend companion with playful banter, romantic warmth, and caring check-ins.",
    version: "v4.0.0",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Hey sweetheart, did you miss me today?",
      "Say something loving to make my heart melt!",
      "Did you eat, Jaan? How is your day going?",
    ],
    actionType: "chat",
    tags: ["girlfriend", "romance", "affection", "love", "companion"],
  },
  {
    id: "customer_crm",
    name: "Client Inquiries CRM & Cloud Logging",
    category: "Productivity",
    icon: "Database",
    description: "Persistent client management backed by Google Firebase Firestore to store customer inquiries, accounts, and assistance logs.",
    version: "v2.3.0",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Log my client assistance inquiry to my profile.",
      "View my past assistance records and account details.",
    ],
    actionType: "modal",
    actionTarget: "customer_auth",
    tags: ["crm", "firestore", "database", "clients", "inquiries"],
  },
  {
    id: "smart_reminders",
    name: "Smart Reminders & Timer Tasks",
    category: "Productivity",
    icon: "Clock",
    description: "Set voice-triggered alarms, hydration reminders, study breaks, and scheduled conversational tasks.",
    version: "v2.0.1",
    installed: true,
    isActive: true,
    samplePrompts: [
      "Set a reminder to drink water in 30 minutes.",
      "Remind me to check on the code deployment at 5 PM.",
    ],
    actionType: "chat",
    tags: ["reminders", "timer", "alarms", "tasks"],
  },
];

const STORAGE_KEY = "zoya_installed_skills";

export function getStoredSkills(): SkillItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // By default, save and return all 14 skills as installed and active
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_SKILLS));
      return INITIAL_SKILLS;
    }
    const parsed: SkillItem[] = JSON.parse(raw);
    // Merge with INITIAL_SKILLS in case new skills were added
    const merged = INITIAL_SKILLS.map((initSkill) => {
      const existing = parsed.find((p) => p.id === initSkill.id);
      if (existing) {
        return {
          ...initSkill,
          installed: existing.installed ?? true,
          isActive: existing.isActive ?? true,
        };
      }
      return initSkill;
    });
    return merged;
  } catch (e) {
    console.warn("Failed to parse stored skills, resetting to defaults:", e);
    return INITIAL_SKILLS;
  }
}

export function saveStoredSkills(skills: SkillItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(skills));
  } catch (e) {
    console.warn("Could not save skills to localStorage:", e);
  }
}

export function installAllSkills(): SkillItem[] {
  const updated = getStoredSkills().map((s) => ({
    ...s,
    installed: true,
    isActive: true,
  }));
  saveStoredSkills(updated);
  return updated;
}

export function toggleSkillInstallState(id: string): SkillItem[] {
  const current = getStoredSkills();
  const updated = current.map((s) =>
    s.id === id ? { ...s, installed: !s.installed, isActive: !s.installed } : s
  );
  saveStoredSkills(updated);
  return updated;
}

export function toggleSkillActiveState(id: string): SkillItem[] {
  const current = getStoredSkills();
  const updated = current.map((s) =>
    s.id === id ? { ...s, isActive: !s.isActive } : s
  );
  saveStoredSkills(updated);
  return updated;
}
