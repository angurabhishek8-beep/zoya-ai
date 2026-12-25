export type BodyAction =
  | "idle_breath"
  | "namaste"
  | "hand_on_hip"
  | "dramatic_shrug"
  | "thinking_chin"
  | "facepalm"
  | "pointing"
  | "laughing"
  | "crossed_arms"
  | "celebration"
  | "speaking_gesture";

export type FacialExpression =
  | "neutral"
  | "sassy_smirk"
  | "eye_roll"
  | "shocked_drama"
  | "laughing"
  | "thinking"
  | "warm_smile"
  | "deadpan";

export interface ActionDefinition {
  id: BodyAction;
  label: string;
  hindiLabel: string;
  icon: string;
  description: string;
  defaultExpression: FacialExpression;
  sampleTriggerWords: string[];
}

export const BODY_ACTIONS: ActionDefinition[] = [
  {
    id: "hand_on_hip",
    label: "Hand on Hip",
    hindiLabel: "Sassy Nakhre",
    icon: "💃",
    description: "Classic Bollywood sassy pose with tilted head, hand on waist, and confident aura.",
    defaultExpression: "sassy_smirk",
    sampleTriggerWords: ["sassy", "attitude", "nakhra", "nakhre", "hero", "meri marzi", "obviously", "queen", "tej", "jalwa", "style"],
  },
  {
    id: "namaste",
    label: "Namaste Pranam",
    hindiLabel: "Swagat & Pranam",
    icon: "🙏",
    description: "Traditional Indian greeting with hands folded gracefully at chest level.",
    defaultExpression: "warm_smile",
    sampleTriggerWords: ["namaste", "pranam", "swagat", "hello", "hi", "hey", "welcome", "adaab", "sat sri akaal", "kem cho"],
  },
  {
    id: "dramatic_shrug",
    label: "Dramatic Shrug",
    hindiLabel: "Mujhe Kya Pata?",
    icon: "🤷‍♀️",
    description: "Shoulders raised, hands open to the sides, expressing sassy indifference.",
    defaultExpression: "eye_roll",
    sampleTriggerWords: ["shrug", "kya pata", "mujhe nahi", "idk", "whatever", "kuch bhi", "pata nahi", "who knows", "kya karu"],
  },
  {
    id: "thinking_chin",
    label: "Thinking Chin Touch",
    hindiLabel: "Gahra Chintan",
    icon: "🤔",
    description: "Hand poised thoughtfully on chin or cheek, analyzing inputs with high focus.",
    defaultExpression: "thinking",
    sampleTriggerWords: ["soch", "think", "analyze", "second", "wait", "calculat", "dimaag", "minute", "let me see", "logic"],
  },
  {
    id: "facepalm",
    label: "Daya Facepalm",
    hindiLabel: "Arey Daya! Facepalm",
    icon: "🤦‍♀️",
    description: "Hand to forehead in exasperation: iconic reaction to silly or broken things.",
    defaultExpression: "shocked_drama",
    sampleTriggerWords: ["daya", "gadbad", "uff", "forehead", "dimaag mat kha", "pagal", "oh god", "hadd hai", "disaster", "arey yaar"],
  },
  {
    id: "pointing",
    label: "Directing Finger",
    hindiLabel: "Sun Le Bhai!",
    icon: "☝️",
    description: "Hand extended with index finger emphasizing a sharp sassy rule or command.",
    defaultExpression: "sassy_smirk",
    sampleTriggerWords: ["sun", "listen", "ashwani", "dekho", "look here", "point", "rule", "bata rahi", "warning", "note", "tum"],
  },
  {
    id: "laughing",
    label: "Laughing Giggle",
    hindiLabel: "Khilkhilati Hansi",
    icon: "😂",
    description: "Hand covering mouth in an amused giggle or joyful laughter.",
    defaultExpression: "laughing",
    sampleTriggerWords: ["haha", "lol", "hasna", "funny", "joke", "chulbul", "roast", "haso", "mazaak", "hilarious", "giggle", "hansi"],
  },
  {
    id: "crossed_arms",
    label: "Crossed Arms",
    hindiLabel: "Deadpan Sarcasm",
    icon: "🙅‍♀️",
    description: "Arms folded firmly over chest with an unimpressed, deadpan stance.",
    defaultExpression: "deadpan",
    sampleTriggerWords: ["boring", "serious", "deadpan", "sarcasm", "unimpressed", "no way", "chup", "never", "nahi karungi", "hadd"],
  },
  {
    id: "celebration",
    label: "Celebration",
    hindiLabel: "Shabash Superstar!",
    icon: "🙌",
    description: "Hands raised enthusiastically in celebration and victory energy.",
    defaultExpression: "warm_smile",
    sampleTriggerWords: ["wah", "shabash", "congrat", "awesome", "mast", "super", "celebrat", "party", "won", "success", "kamaal", "badiya"],
  },
  {
    id: "speaking_gesture",
    label: "Expressive Speaking",
    hindiLabel: "Vocal Flow",
    icon: "🗣️",
    description: "Natural alternating conversational hand and torso cadences matched to voice.",
    defaultExpression: "sassy_smirk",
    sampleTriggerWords: ["bol", "talk", "speak", "voice", "kaha", "saying"],
  },
];

export const FACIAL_EXPRESSIONS: { id: FacialExpression; label: string; icon: string; desc: string }[] = [
  { id: "sassy_smirk", label: "Sassy Smirk", icon: "😏", desc: "Arched eyebrow, one-sided confident grin" },
  { id: "eye_roll", label: "Eye Roll", icon: "🙄", desc: "Eyes rolled upward with dramatic sarcastic tilt" },
  { id: "shocked_drama", label: "Shocked Drama", icon: "😲", desc: "Wide eyes, open mouth, exaggerated shock" },
  { id: "laughing", label: "Joyful Laugh", icon: "😆", desc: "Crinkled happy eyes, wide radiant smile" },
  { id: "thinking", label: "Deep Pensive", icon: "🧐", desc: "Narrowed analytical eyes, pursed lips" },
  { id: "warm_smile", label: "Warm Smile", icon: "😊", desc: "Affectionate gentle eyes, pleasant smile" },
  { id: "deadpan", label: "Deadpan Roast", icon: "😐", desc: "Completely flat unamused expression (Daya mode)" },
  { id: "neutral", label: "Poised Neutral", icon: "✨", desc: "Calm, intelligent baseline ready state" },
];

export interface WordActionResult {
  action: BodyAction;
  expression: FacialExpression;
  matchedWord: string | null;
  ruleExplanation: string;
}

export function parseWordToAction(text: string, isSpeaking: boolean = false): WordActionResult {
  if (!text || !text.trim()) {
    return {
      action: isSpeaking ? "speaking_gesture" : "idle_breath",
      expression: isSpeaking ? "sassy_smirk" : "neutral",
      matchedWord: null,
      ruleExplanation: "Default idle cadence",
    };
  }

  const clean = text.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
  const words = clean.split(/\s+/).filter(Boolean);

  // Check specific priority rules in order of comedic impact
  for (const def of BODY_ACTIONS) {
    if (def.id === "speaking_gesture" || def.id === "idle_breath") continue;

    for (const trigger of def.sampleTriggerWords) {
      if (clean.includes(trigger)) {
        return {
          action: def.id,
          expression: def.defaultExpression,
          matchedWord: trigger,
          ruleExplanation: `Detected key phrase "${trigger}" -> Triggered ${def.label} with ${def.defaultExpression}`,
        };
      }
    }
  }

  // Sentiment or punctuation fallback cues
  if (text.includes("?") && (clean.includes("kya") || clean.includes("why") || clean.includes("how"))) {
    return {
      action: "thinking_chin",
      expression: "thinking",
      matchedWord: "?",
      ruleExplanation: "Inquisitive question detected -> Thinking pose",
    };
  }

  if (text.includes("!") && (clean.includes("nahi") || clean.includes("stop") || clean.includes("no"))) {
    return {
      action: "crossed_arms",
      expression: "deadpan",
      matchedWord: "!",
      ruleExplanation: "Exclamation rejection -> Crossed arms",
    };
  }

  if (isSpeaking) {
    return {
      action: "speaking_gesture",
      expression: "sassy_smirk",
      matchedWord: null,
      ruleExplanation: "Continuous active dialogue gesture",
    };
  }

  return {
    action: "idle_breath",
    expression: "neutral",
    matchedWord: null,
    ruleExplanation: "Natural resting state",
  };
}
