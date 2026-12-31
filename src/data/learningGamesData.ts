export type AgeGroupId = "kids" | "juniors" | "teens" | "adults";

export interface TalkingPrompt {
  id: string;
  scenario: string;
  englishPhrase: string;
  focusTip: string;
  keywords: string[];
  zoyaPromptHindi: string;
  zoyaPraiseHindi: string;
  zoyaRetryHindi: string;
}

export interface TypingDrill {
  id: string;
  title: string;
  category: string;
  text: string;
  focusKeys: string;
  zoyaIntroHindi: string;
  zoyaPraiseHindi: string;
}

export interface AgeGroupConfig {
  id: AgeGroupId;
  label: string;
  ageRange: string;
  stageName: string;
  tagline: string;
  difficultyLabel: string;
  targetWpm: number;
  targetAccuracy: number;
  talkingDescription: string;
  typingDescription: string;
  welcomeHindi: string;
  talkingPrompts: TalkingPrompt[];
  typingDrills: TypingDrill[];
}

export interface LearningGameProgress {
  selectedAgeGroup: AgeGroupId | null;
  bestWpmByAge: Partial<Record<AgeGroupId, number>>;
  bestAccuracyByAge: Partial<Record<AgeGroupId, number>>;
  typingRoundsCompleted: number;
  talkingRoundsCompleted: number;
  talkingScore: number;
  streak: number;
  bestStreak: number;
  lastPlayedAt: string | null;
}

const STORAGE_KEY = "zoya_coach_learning_games_v1";

export const DEFAULT_GAME_PROGRESS: LearningGameProgress = {
  selectedAgeGroup: null,
  bestWpmByAge: {},
  bestAccuracyByAge: {},
  typingRoundsCompleted: 0,
  talkingRoundsCompleted: 0,
  talkingScore: 0,
  streak: 0,
  bestStreak: 0,
  lastPlayedAt: null,
};

export function loadGameProgress(): LearningGameProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GAME_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<LearningGameProgress>;
    return {
      ...DEFAULT_GAME_PROGRESS,
      ...parsed,
      bestWpmByAge: parsed.bestWpmByAge || {},
      bestAccuracyByAge: parsed.bestAccuracyByAge || {},
    };
  } catch {
    return { ...DEFAULT_GAME_PROGRESS };
  }
}

export function saveGameProgress(progress: LearningGameProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

export const AGE_GROUPS: AgeGroupConfig[] = [
  {
    id: "kids",
    label: "Kids",
    ageRange: "5–8 Years",
    stageName: "Starter Explorer",
    tagline: "Short polite phrases, clear sounds, and simple home-row words.",
    difficultyLabel: "Beginner",
    targetWpm: 12,
    targetAccuracy: 88,
    talkingDescription: "Practice greetings, polite magic words, and short happy sentences.",
    typingDescription: "Learn desktop keys with short words and friendly sentences.",
    welcomeHindi:
      "वाह! किड्स ज़ोन में स्वागत है! हम मज़े से बोलना और कंप्यूटर कीबोर्ड पर टाइप करना सीखेंगे।",
    talkingPrompts: [
      {
        id: "kids-t1",
        scenario: "Morning Greeting",
        englishPhrase: "Good morning! How are you today?",
        focusTip: "Smile and speak slowly so every word sounds bright and clear.",
        keywords: ["good", "morning", "how", "are", "you", "today"],
        zoyaPromptHindi:
          "अब मेरे साथ धीरे और मुस्कुराते हुए बोलो: गुड मॉर्निंग! हाउ आर यू टुडे?",
        zoyaPraiseHindi:
          "शाबाश! तुम्हारी आवाज़ बहुत प्यारी और साफ़ थी। ऐसे ही आगे बढ़ते रहो!",
        zoyaRetryHindi:
          "बहुत अच्छी कोशिश! एक बार फिर धीरे-धीरे हर शब्द साफ़ बोल कर देखो।",
      },
      {
        id: "kids-t2",
        scenario: "Self Introduction",
        englishPhrase: "Hello! My name is ready to learn new things.",
        focusTip: "Keep your voice steady and pause lightly after Hello.",
        keywords: ["hello", "my", "name", "ready", "learn", "new"],
        zoyaPromptHindi:
          "चलो अपना परिचय आत्मविश्वास से देते हैं। हैलो के बाद हल्का रुको और पूरा वाक्य बोलो।",
        zoyaPraiseHindi:
          "वाह! तुमने तो बिल्कुल हीरो की तरह साफ़ बोला। मुझे तुम पर गर्व है!",
        zoyaRetryHindi:
          "कोई बात नहीं दोस्त! गहरी सांस लो और फिर से कोशिश करो, तुम कर सकते हो।",
      },
      {
        id: "kids-t3",
        scenario: "Polite Words",
        englishPhrase: "Please help me and thank you very much.",
        focusTip: "Say Please and Thank You clearly with a friendly tone.",
        keywords: ["please", "help", "me", "thank", "you", "very", "much"],
        zoyaPromptHindi:
          "अच्छे बच्चे हमेशा प्लीज़ और थैंक यू बोलते हैं। प्यार से यह वाक्य बोलो!",
        zoyaPraiseHindi:
          "कितना प्यारा और विनम्र अंदाज़ था! शाबाश, पूरे अंक मिले!",
        zoyaRetryHindi:
          "बहुत बढ़िया प्रयास! प्लीज़ और थैंक यू को थोड़ा साफ़ बोल कर दोहराओ।",
      },
      {
        id: "kids-t4",
        scenario: "Favorite Color",
        englishPhrase: "I like the bright blue sky and warm sun.",
        focusTip: "Pronounce the ending sounds of bright and warm carefully.",
        keywords: ["like", "bright", "blue", "sky", "warm", "sun"],
        zoyaPromptHindi:
          "नीले आसमान और सुनहरे सूरज के बारे में मज़े से यह लाइन बोलो।",
        zoyaPraiseHindi:
          "अरे वाह! तुमने सारे शब्द एकदम सही और साफ़ उच्चारण के साथ बोले!",
        zoyaRetryHindi:
          "लगभग सही था! ब्राइट और वॉर्म शब्दों को थोड़ा धीरे बोल कर फिर प्रयास करो।",
      },
      {
        id: "kids-t5",
        scenario: "Sharing Kindness",
        englishPhrase: "Do you want to play a fun game with me?",
        focusTip: "Raise your voice slightly at the end because it is a question.",
        keywords: ["want", "play", "fun", "game", "with", "me"],
        zoyaPromptHindi:
          "यह एक सवाल है, इसलिए अंत में थोड़ा उत्साह के साथ पूछना। शुरू करो!",
        zoyaPraiseHindi:
          "कमाल कर दिया! तुम्हारा सवाल पूछने का तरीका एकदम असली और दोस्ताना था!",
        zoyaRetryHindi:
          "अच्छी कोशिश! सवाल पूछते समय थोड़ा मुस्कुराओ और फिर से बोलो।",
      },
      {
        id: "kids-t6",
        scenario: "Classroom Manners",
        englishPhrase: "May I drink some water, please?",
        focusTip: "Keep the sentence smooth and finish softly on please.",
        keywords: ["may", "drink", "some", "water", "please"],
        zoyaPromptHindi:
          "क्लास में पानी मांगने का सही तरीका सीखते हैं। विनम्र आवाज़ में बोलो!",
        zoyaPraiseHindi:
          "एकदम परफेक्ट! तुम्हारी टीचर भी यह सुनकर बहुत खुश होंगी।",
        zoyaRetryHindi:
          "चलो एक बार और! मे आई ड्रिंक सम वॉटर प्लीज़, आराम से बोलो।",
      },
    ],
    typingDrills: [
      {
        id: "kids-d1",
        title: "Home Row Magic",
        category: "Starter Keys",
        text: "dad had a sad lad as a pal",
        focusKeys: "A · S · D · F · J · K · L",
        zoyaIntroHindi:
          "कंप्यूटर कीबोर्ड की बीच वाली लाइन पर उंगलियां रखो। धीरे और सही दबाओ।",
        zoyaPraiseHindi:
          "वाह! तुमने होम रो कीज़ पर कमाल की टाइपिंग की। शाबाश!",
      },
      {
        id: "kids-d2",
        title: "Sunny Morning",
        category: "Simple Words",
        text: "the big red cat sat on a warm mat",
        focusKeys: "Spacebar · Index Fingers",
        zoyaIntroHindi:
          "हर शब्द के बाद अंगूठे से स्पेसबार दबाना मत भूलना। चलो शुरू करते हैं!",
        zoyaPraiseHindi:
          "बहुत बढ़िया! तुम हर शब्द के बाद सही स्पेस दे रहे हो। शानदार!",
      },
      {
        id: "kids-d3",
        title: "Playful Park",
        category: "Short Sentence",
        text: "I see a cute dog run in the green park.",
        focusKeys: "Shift · Period (.)",
        zoyaIntroHindi:
          "बड़े अक्षर आई के लिए शिफ्ट दबाओ और अंत में डॉट लगाना याद रखना।",
        zoyaPraiseHindi:
          "शाबाश दोस्त! तुमने कैपिटल लेटर और फुल स्टॉप दोनों एकदम सही टाइप किए!",
      },
      {
        id: "kids-d4",
        title: "Happy Apples",
        category: "Counting Fun",
        text: "Five sweet apples sit in my lunch box today.",
        focusKeys: "Top & Middle Rows",
        zoyaIntroHindi:
          "आज हम थोड़ा लंबा वाक्य टाइप करेंगे। जल्दी नहीं, सही टाइप करने पर ध्यान दो।",
        zoyaPraiseHindi:
          "लाजवाब! तुम्हारी स्पीड और सटीकता दोनों बेहतर हो रही हैं!",
      },
      {
        id: "kids-d5",
        title: "Little Star",
        category: "Bedtime Words",
        text: "Blue birds fly high under the bright white clouds.",
        focusKeys: "Full Alphabet Flow",
        zoyaIntroHindi:
          "अब आसमान में उड़ते पक्षियों वाला वाक्य आराम से पूरा करो।",
        zoyaPraiseHindi:
          "अद्भुत! तुमने पूरा वाक्य बिना रुके शानदार तरीके से टाइप कर दिया!",
      },
      {
        id: "kids-d6",
        title: "Kind Friend",
        category: "Everyday Habit",
        text: "My best friend helps me read good books every day.",
        focusKeys: "Steady Rhythm",
        zoyaIntroHindi:
          "एक जैसी रफ़्तार बनाए रखो और कीबोर्ड के हर अक्षर को प्यार से दबाओ।",
        zoyaPraiseHindi:
          "सुपरस्टार! तुम अब बहुत अच्छी डेस्कटॉप टाइपिंग सीख चुके हो!",
      },
    ],
  },
  {
    id: "juniors",
    label: "Juniors",
    ageRange: "9–12 Years",
    stageName: "Junior Speaker",
    tagline: "Confident school conversations and balanced desktop sentence typing.",
    difficultyLabel: "Intermediate",
    targetWpm: 24,
    targetAccuracy: 92,
    talkingDescription: "Build confidence for school stories, teamwork, and clear explanations.",
    typingDescription: "Practice punctuation, capital letters, and smooth sentence rhythm.",
    welcomeHindi:
      "जूनियर्स ज़ोन में स्वागत है! अब हम स्मार्ट तरीके से बोलना और तेज़ टाइपिंग सीखेंगे।",
    talkingPrompts: [
      {
        id: "jun-t1",
        scenario: "School Project",
        englishPhrase: "Our team built a science model to show clean energy.",
        focusTip: "Stress key words like team, science model, and clean energy.",
        keywords: ["team", "built", "science", "model", "clean", "energy"],
        zoyaPromptHindi:
          "सोचो तुम क्लास में अपना प्रोजेक्ट दिखा रहे हो। आत्मविश्वास के साथ यह वाक्य बोलो।",
        zoyaPraiseHindi:
          "बहुत बढ़िया प्रेज़ेंटेशन! तुम्हारी आवाज़ में असली आत्मविश्वास था।",
        zoyaRetryHindi:
          "अच्छा प्रयास! टीम और साइंस मॉडल शब्दों पर थोड़ा साफ़ ज़ोर देकर फिर बोलो।",
      },
      {
        id: "jun-t2",
        scenario: "Weekend Story",
        englishPhrase: "Last Sunday, my family visited the park and shared lunch.",
        focusTip: "Pause briefly after the comma for natural storytelling rhythm.",
        keywords: ["sunday", "family", "visited", "park", "shared", "lunch"],
        zoyaPromptHindi:
          "कॉमा के बाद थोड़ा रुककर कहानी सुनाने वाले अंदाज़ में यह लाइन बोलो।",
        zoyaPraiseHindi:
          "शानदार स्टोरीटेलिंग! तुम्हारा ठहराव और उच्चारण बिल्कुल सही था।",
        zoyaRetryHindi:
          "बढ़िया कोशिश! धीरे पढ़ो और लास्ट संडे के बाद छोटा सा पॉज़ लो।",
      },
      {
        id: "jun-t3",
        scenario: "Asking For Help",
        englishPhrase: "Could you explain this math step one more time, please?",
        focusTip: "Keep your tone curious and polite from start to finish.",
        keywords: ["explain", "math", "step", "more", "time", "please"],
        zoyaPromptHindi:
          "जब कोई सवाल समझ न आए तो ऐसे स्मार्ट और विनम्र तरीके से पूछना चाहिए। बोलकर दिखाओ!",
        zoyaPraiseHindi:
          "एकदम सही! स्पष्ट और विनम्र आवाज़ सुनकर बहुत अच्छा लगा।",
        zoyaRetryHindi:
          "कोई बात नहीं, एक बार फिर विनम्र लहजे में धीरे से दोहराओ।",
      },
      {
        id: "jun-t4",
        scenario: "Healthy Habit",
        englishPhrase: "Reading for twenty minutes every evening improves my vocabulary.",
        focusTip: "Break vocabulary gently into clear syllables: vo-cab-u-lar-y.",
        keywords: ["reading", "twenty", "minutes", "evening", "improves", "vocabulary"],
        zoyaPromptHindi:
          "वोकैबुलरी शब्द को साफ़-साफ़ तोड़कर बोलने की कोशिश करो। शुरू करो!",
        zoyaPraiseHindi:
          "वाह! तुमने मुश्किल शब्द वोकैबुलरी भी बिल्कुल साफ़ उच्चारण से बोला!",
        zoyaRetryHindi:
          "अच्छी कोशिश! वोकैबुलरी को आराम से बोलकर फिर से ट्राई करो।",
      },
      {
        id: "jun-t5",
        scenario: "Team Encouragement",
        englishPhrase: "Great effort everyone! Let us try again together.",
        focusTip: "Bring energy into Great effort and keep the ending warm.",
        keywords: ["great", "effort", "everyone", "try", "again", "together"],
        zoyaPromptHindi:
          "एक सच्चे टीम कैप्टन की तरह जोश और सकारात्मक ऊर्जा के साथ यह लाइन बोलो।",
        zoyaPraiseHindi:
          "क्या शानदार लीडरशिप आवाज़ है! सुनकर सच में जोश आ गया!",
        zoyaRetryHindi:
          "थोड़ा और उत्साह जोड़ो और एक बार फिर जोश के साथ बोलो!",
      },
      {
        id: "jun-t6",
        scenario: "Library Request",
        englishPhrase: "I am looking for an adventure book about space travel.",
        focusTip: "Link words smoothly without rushing through adventure.",
        keywords: ["looking", "adventure", "book", "about", "space", "travel"],
        zoyaPromptHindi:
          "लाइब्रेरियन से अपनी पसंदीदा किताब मांगने का अभ्यास करो। साफ़ आवाज़ में बोलो!",
        zoyaPraiseHindi:
          "परफेक्ट! एडवेंचर और स्पेस ट्रैवल दोनों बहुत साफ़ सुनाई दिए।",
        zoyaRetryHindi:
          "बहुत करीब थे! एक बार और आराम से पूरा वाक्य बोलकर दिखाओ।",
      },
    ],
    typingDrills: [
      {
        id: "jun-d1",
        title: "Space Explorer",
        category: "Science Story",
        text: "Astronauts float gently inside the space station while orbiting Earth every ninety minutes.",
        focusKeys: "All Letter Rows · Shift",
        zoyaIntroHindi:
          "स्पेस स्टेशन के बारे में यह मज़ेदार वाक्य आराम से और सटीकता से टाइप करो।",
        zoyaPraiseHindi:
          "जबरदस्त! तुमने साइंस पैराग्राफ बहुत बढ़िया रफ़्तार से पूरा किया!",
      },
      {
        id: "jun-d2",
        title: "Computer Craft",
        category: "Tech Basics",
        text: "Good posture and both hands on the keyboard help you type faster without looking down.",
        focusKeys: "Touch Typing Rhythm",
        zoyaIntroHindi:
          "सीधे बैठो और स्क्रीन पर देखकर टाइप करने की कोशिश करो। नीचे कम देखना!",
        zoyaPraiseHindi:
          "शाबाश! तुम्हारी उंगलियां अब कीबोर्ड पर बहुत आराम से चल रही हैं।",
      },
      {
        id: "jun-d3",
        title: "Punctuation Quest",
        category: "Grammar & Marks",
        text: "Pack your notebook, pencil, water bottle, and curiosity before starting class!",
        focusKeys: "Comma (,) · Exclamation (!)",
        zoyaIntroHindi:
          "इस ड्रिल में कॉमा और अंत में एक्सक्लेमेशन मार्क पर ख़ास ध्यान देना।",
        zoyaPraiseHindi:
          "कमाल! कॉमा और एक्सक्लेमेशन मार्क एकदम सटीक जगह पर लगाए तुमने!",
      },
      {
        id: "jun-d4",
        title: "Ocean Wonder",
        category: "Nature Fact",
        text: "Blue whales are the largest animals on our planet, yet they eat tiny ocean creatures.",
        focusKeys: "Longer Flow",
        zoyaIntroHindi:
          "एक स्थिर लय में टाइप करो, ग़लती हो जाए तो बैकस्पेस से तुरंत ठीक कर लेना।",
        zoyaPraiseHindi:
          "वाह! तुमने बहुत शांत और साफ़ तरीके से पूरा वाक्य टाइप कर लिया!",
      },
      {
        id: "jun-d5",
        title: "Morning Routine",
        category: "Everyday Life",
        text: "Waking up early, eating breakfast, and planning your tasks make school days easier.",
        focusKeys: "Left & Right Balance",
        zoyaIntroHindi:
          "दोनों हाथों का बराबर इस्तेमाल करो और कॉमा के बाद स्पेस जरूर देना।",
        zoyaPraiseHindi:
          "बेहतरीन! तुम्हारी एक्यूरेसी और स्पीड देखकर सच में मज़ा आ गया!",
      },
      {
        id: "jun-d6",
        title: "Number Hop",
        category: "Numbers & Letters",
        text: "Our class solved 12 puzzles and read 25 short stories during the summer challenge.",
        focusKeys: "Number Row (1, 2, 5)",
        zoyaIntroHindi:
          "अब ऊपर वाली नंबर लाइन के साथ अक्षरों को मिलाकर टाइप करने का अभ्यास करो।",
        zoyaPraiseHindi:
          "सुपर! नंबर और अक्षर दोनों को मिलाकर इतनी साफ़ टाइपिंग शानदार थी!",
      },
    ],
  },
  {
    id: "teens",
    label: "Teens",
    ageRange: "13–17 Years",
    stageName: "Teen Communicator",
    tagline: "Sharp debates, presentations, idioms, and fast multi-clause PC typing.",
    difficultyLabel: "Advanced",
    targetWpm: 40,
    targetAccuracy: 95,
    talkingDescription: "Master persuasive opinions, interviews, and expressive articulation.",
    typingDescription: "Boost speed on idioms, analytical sentences, and punctuation.",
    welcomeHindi:
      "टीन्स ज़ोन में स्वागत है! अब हम तेज़ कम्युनिकेशन और हाई-स्पीड डेस्कटॉप टाइपिंग पर काम करेंगे।",
    talkingPrompts: [
      {
        id: "teen-t1",
        scenario: "Debate Opener",
        englishPhrase: "I respect that viewpoint, however the data suggests a stronger alternative.",
        focusTip: "Deliver however with calm authority and steady pacing.",
        keywords: ["respect", "viewpoint", "however", "data", "suggests", "stronger", "alternative"],
        zoyaPromptHindi:
          "डिबेट में दूसरों की बात का सम्मान करते हुए अपनी राय मज़बूती से रखो। शुरू करो!",
        zoyaPraiseHindi:
          "क्या धारदार और संतुलित अंदाज़ था! असली डिबेट चैंपियन जैसा बोले तुम।",
        zoyaRetryHindi:
          "अच्छी कोशिश! हाउएवर के बाद छोटा पॉज़ लेकर एक बार फिर बोलो।",
      },
      {
        id: "teen-t2",
        scenario: "Scholarship Interview",
        englishPhrase: "My curiosity for technology drives me to solve practical community challenges.",
        focusTip: "Keep your tone authentic, warm, and clearly articulated.",
        keywords: ["curiosity", "technology", "drives", "solve", "practical", "community", "challenges"],
        zoyaPromptHindi:
          "मान लो तुम स्कॉलरशिप इंटरव्यू दे रहे हो। आत्मविश्वास और साफ़ उच्चारण के साथ बोलो।",
        zoyaPraiseHindi:
          "वाह! यह जवाब सुनकर कोई भी इंटरव्यू पैनल प्रभावित हो जाएगा।",
        zoyaRetryHindi:
          "बढ़िया प्रयास! कम्युनिटी चैलेंजेज़ को थोड़ा साफ़ और शांत लय में दोहराओ।",
      },
      {
        id: "teen-t3",
        scenario: "Presentation Hook",
        englishPhrase: "Imagine a world where every student learns at their own natural pace.",
        focusTip: "Start Imagine slightly louder to immediately grab attention.",
        keywords: ["imagine", "world", "every", "student", "learns", "natural", "pace"],
        zoyaPromptHindi:
          "मंच पर दर्शकों का ध्यान खींचने के लिए पहली लाइन में ऊर्जा लाओ। बोलकर दिखाओ!",
        zoyaPraiseHindi:
          "कमाल की ओपनिंग थी! तुम्हारा प्रेज़ेंटेशन कॉन्फिडेंस शानदार है।",
        zoyaRetryHindi:
          "अच्छा प्रयास था! इमैजिन शब्द को थोड़ा प्रभावशाली तरीके से बोलकर फिर ट्राई करो।",
      },
      {
        id: "teen-t4",
        scenario: "Time Management",
        englishPhrase: "Breaking complex goals into focused daily milestones prevents last minute stress.",
        focusTip: "Maintain an even cadence through complex goals and focused daily milestones.",
        keywords: ["breaking", "complex", "goals", "focused", "daily", "milestones", "prevents", "stress"],
        zoyaPromptHindi:
          "फोकस्ड डेली माइलस्टोन्स को साफ़-साफ़ उच्चारण करते हुए यह वाक्य बोलो।",
        zoyaPraiseHindi:
          "सटीक और प्रभावशाली! तुम्हारी फ्लूएंसी काफ़ी निखर चुकी है।",
        zoyaRetryHindi:
          "थोड़ा धीमा और साफ़ बोलने की कोशिश करो, खासकर माइल्स्टोन्स शब्द पर।",
      },
      {
        id: "teen-t5",
        scenario: "Constructive Feedback",
        englishPhrase: "The design looks impressive; tightening the spacing will improve readability.",
        focusTip: "Use a supportive tone so feedback sounds helpful rather than critical.",
        keywords: ["design", "looks", "impressive", "tightening", "spacing", "improve", "readability"],
        zoyaPromptHindi:
          "फीडबैक हमेशा मददगार लगना चाहिए। शांत और सकारात्मक आवाज़ में यह लाइन बोलो।",
        zoyaPraiseHindi:
          "बेहतरीन! तुमने बहुत प्रोफेशनल और सकारात्मक अंदाज़ में फीडबैक दिया।",
        zoyaRetryHindi:
          "अच्छी कोशिश! रीडेबिलिटी शब्द को साफ़ उच्चारण के साथ एक बार फिर बोलो।",
      },
      {
        id: "teen-t6",
        scenario: "Digital Responsibility",
        englishPhrase: "Critical thinking helps us verify online facts before sharing them with others.",
        focusTip: "Group phrases naturally: Critical thinking | helps us verify | before sharing.",
        keywords: ["critical", "thinking", "verify", "online", "facts", "before", "sharing"],
        zoyaPromptHindi:
          "तीन हिस्सों में हल्के पॉज़ के साथ बोलकर देखो, आवाज़ और साफ़ लगेगी।",
        zoyaPraiseHindi:
          "बिल्कुल क्लियर और समझदार आवाज़! शानदार प्रदर्शन!",
        zoyaRetryHindi:
          "बढ़िया कोशिश! शब्दों के बीच थोड़ा सांस लेने की जगह रखकर फिर से बोलो।",
      },
    ],
    typingDrills: [
      {
        id: "teen-d1",
        title: "Deep Focus",
        category: "Productivity",
        text: "Consistent practice beats talent when talent refuses to practice every single day; small daily gains compound fast.",
        focusKeys: "Semicolon (;) · Sustained Speed",
        zoyaIntroHindi:
          "तेज़ स्पीड के साथ सटीकता बनाए रखो और सेमीकोलन का सही इस्तेमाल करो।",
        zoyaPraiseHindi:
          "कमाल की रफ़्तार और सटीकता! तुम्हारी डेस्कटॉप टाइपिंग वाकई तेज़ है।",
      },
      {
        id: "teen-d2",
        title: "Digital Craft",
        category: "Coding Mindset",
        text: "Clean code reads like clear prose: name variables well, test edge cases early, and keep logic simple.",
        focusKeys: "Colon (:) · Commas",
        zoyaIntroHindi:
          "कोलन और कॉमा पर उंगलियों की पकड़ मज़बूत करने के लिए यह बेहतरीन ड्रिल है।",
        zoyaPraiseHindi:
          "जबरदस्त! तुमने पंचुएशन के बिना रुके शानदार लय में टाइप किया!",
      },
      {
        id: "teen-d3",
        title: "Exam Strategy",
        category: "Study Skills",
        text: "Active recall and spaced repetition strengthen memory far better than passively highlighting notes for hours.",
        focusKeys: "Long Multi-Syllable Words",
        zoyaIntroHindi:
          "लंबे शब्दों को घबराकर नहीं, एक आरामदायक रिदम में टाइप करो। चलो शुरू करते हैं!",
        zoyaPraiseHindi:
          "शानदार! इतने मुश्किल शब्दों को इतनी आसानी से टाइप करना बेहतरीन है!",
      },
      {
        id: "teen-d4",
        title: "Creative Thinking",
        category: "Innovation",
        text: "Great inventors ask better questions first, experiment boldly, learn from mistakes, and iterate quickly.",
        focusKeys: "Fast Cadence",
        zoyaIntroHindi:
          "अब बिना देखे स्क्रीन पर नज़र रखकर स्मूथ फ्लो के साथ टाइपिंग करो।",
        zoyaPraiseHindi:
          "वाह! तुमने एकदम प्रो लेवल की टाइपिंग रिदम दिखाई है।",
      },
      {
        id: "teen-d5",
        title: "Modern Statistics",
        category: "Numbers & Symbols",
        text: "In 2026, nearly 78% of students reported that short 15-minute review sessions improved their confidence.",
        focusKeys: "Numbers · % · Hyphen (-)",
        zoyaIntroHindi:
          "नंबर, प्रतिशत और हाइफ़न वाले इस वाक्य को सटीकता से पूरा करो।",
        zoyaPraiseHindi:
          "बहुत बढ़िया! सिंबल और नंबर वाली ड्रिल में भी तुम्हारी पकड़ शानदार है!",
      },
      {
        id: "teen-d6",
        title: "Clear Storytelling",
        category: "Communication",
        text: "Strong writers cut unnecessary words so every remaining sentence carries vivid meaning, rhythm, and clarity.",
        focusKeys: "Accuracy Under Speed",
        zoyaIntroHindi:
          "कोशिश करो कि एक्यूरेसी पचानवे प्रतिशत से ऊपर रहे। शुरू करो!",
        zoyaPraiseHindi:
          "अद्भुत! साफ-सुथरी और तेज़ टाइपिंग, ऐसे ही अभ्यास जारी रखो!",
      },
    ],
  },
  {
    id: "adults",
    label: "Adults",
    ageRange: "18+ Years",
    stageName: "Fluent Pro",
    tagline: "Executive speaking, client diplomacy, and high-speed professional PC typing.",
    difficultyLabel: "Pro",
    targetWpm: 55,
    targetAccuracy: 97,
    talkingDescription: "Refine executive presence, negotiation, and crisp workplace communication.",
    typingDescription: "Sharpen accuracy and speed on business, technical, and analytical prose.",
    welcomeHindi:
      "प्रोफेशनल एडल्ट ज़ोन में स्वागत है! यहां हम प्रभावशाली बोलने की कला और तेज़ प्रोफेशनल टाइपिंग निखारेंगे।",
    talkingPrompts: [
      {
        id: "adu-t1",
        scenario: "Executive Summary",
        englishPhrase: "Our priority this quarter is improving customer retention while reducing turnaround time.",
        focusTip: "Speak with calm, measured authority and finish each clause decisively.",
        keywords: ["priority", "quarter", "improving", "customer", "retention", "reducing", "turnaround", "time"],
        zoyaPromptHindi:
          "एक मीटिंग में लीडरशिप टीम को ब्रीफ करने के अंदाज़ में शांत और स्पष्ट आवाज़ में बोलो।",
        zoyaPraiseHindi:
          "अत्यंत प्रभावशाली! तुम्हारी आवाज़ में असली एग्ज़ीक्यूटिव प्रेज़ेंस है।",
        zoyaRetryHindi:
          "अच्छा प्रयास! कस्टमर रिटेंशन और टर्नअराउंड टाइम को थोड़ा ठहराव देकर बोलो।",
      },
      {
        id: "adu-t2",
        scenario: "Client Diplomacy",
        englishPhrase: "I understand your concern, and I will personally ensure we resolve this by Friday.",
        focusTip: "Lead with genuine empathy before moving smoothly into your commitment.",
        keywords: ["understand", "concern", "personally", "ensure", "resolve", "friday"],
        zoyaPromptHindi:
          "ग्राहक को भरोसा दिलाने के लिए सहानुभूति और पक्के वादे के साथ यह वाक्य बोलो।",
        zoyaPraiseHindi:
          "शानदार डिप्लोमेसी! ऐसी आवाज़ सुनकर कोई भी क्लाइंट तुरंत संतुष्ट हो जाएगा।",
        zoyaRetryHindi:
          "बढ़िया कोशिश! पहले शांत सहानुभूति रखो और अंत में आत्मविश्वास से समय बताओ।",
      },
      {
        id: "adu-t3",
        scenario: "Job Interview",
        englishPhrase: "I thrive in cross-functional teams where clear ownership accelerates measurable outcomes.",
        focusTip: "Avoid rushing cross-functional; land firmly on measurable outcomes.",
        keywords: ["thrive", "functional", "teams", "clear", "ownership", "accelerates", "measurable", "outcomes"],
        zoyaPromptHindi:
          "सीनियर इंटरव्यू के लिए इस वाक्य को सहज और आत्मविश्वासी लय में दोहराओ।",
        zoyaPraiseHindi:
          "बेहतरीन जवाब! उच्चारण, लय और आत्मविश्वास तीनों उच्च स्तर के थे।",
        zoyaRetryHindi:
          "काफी करीब थे! क्रॉस-फंक्शनल और मेज़रेबल आउटकम्स को आराम से बोलकर फिर आज़माओ।",
      },
      {
        id: "adu-t4",
        scenario: "Negotiation",
        englishPhrase: "If we expand the scope slightly, let us align on revised timelines and resources.",
        focusTip: "Keep the delivery collaborative, firm, and completely free of tension.",
        keywords: ["expand", "scope", "align", "revised", "timelines", "resources"],
        zoyaPromptHindi:
          "बातचीत में संतुलन और स्पष्टता ज़रूरी है। सहज और प्रोफेशनल अंदाज़ में बोलो।",
        zoyaPraiseHindi:
          "सटीक और संतुलित नेगोशिएशन! तुम्हारा लहजा बेहद परिपक्व था।",
        zoyaRetryHindi:
          "अच्छी कोशिश! रिवाइज्ड टाइमलाइंस शब्द को थोड़ा स्पष्ट करके दोहराओ।",
      },
      {
        id: "adu-t5",
        scenario: "Team Recognition",
        englishPhrase: "Thank you all for the dedication and precision you brought to this launch.",
        focusTip: "Let warmth show on Thank you all and highlight dedication and precision.",
        keywords: ["thank", "dedication", "precision", "brought", "launch"],
        zoyaPromptHindi:
          "अपनी टीम की मेहनत को सच्चे दिल से सराहते हुए गर्मजोशी के साथ यह लाइन बोलो।",
        zoyaPraiseHindi:
          "कमाल! तुम्हारे शब्दों में सच्ची सराहना और लीडरशिप झलक रही थी।",
        zoyaRetryHindi:
          "थोड़ी और गर्मजोशी के साथ एक बार फिर बोल कर देखो।",
      },
      {
        id: "adu-t6",
        scenario: "Strategic Alignment",
        englishPhrase: "Before we commit capital, let us validate our assumptions with real user feedback.",
        focusTip: "Emphasize validate our assumptions and pause lightly before the second clause.",
        keywords: ["commit", "capital", "validate", "assumptions", "real", "user", "feedback"],
        zoyaPromptHindi:
          "रणनीतिक चर्चा के लिए स्पष्ट और तार्किक अंदाज़ में यह वाक्य बोलो।",
        zoyaPraiseHindi:
          "लाजवाब! हर शब्द सधा हुआ, सटीक और प्रभावशाली था।",
        zoyaRetryHindi:
          "अच्छा प्रयास था! वैलिडेट और अज़म्पशंस को थोड़ा स्पष्ट बोलकर फिर से प्रयास करो।",
      },
    ],
    typingDrills: [
      {
        id: "adu-d1",
        title: "Executive Brief",
        category: "Business Prose",
        text: "Clear written communication saves hours of meetings: lead with the decision, summarize the trade-offs, and assign explicit owners with realistic deadlines.",
        focusKeys: "Colon (:) · Hyphen (-) · Precision",
        zoyaIntroHindi:
          "यह प्रोफेशनल बिजनेस ड्रिल आपकी सटीकता और तेज़ फ्लो दोनों की परीक्षा लेगी। शुरू करो!",
        zoyaPraiseHindi:
          "शानदार प्रदर्शन! आपकी प्रोफेशनल टाइपिंग स्पीड और सटीकता कमाल की है।",
      },
      {
        id: "adu-d2",
        title: "Systems Reliability",
        category: "Engineering",
        text: "Resilient platforms degrade gracefully under load, log actionable diagnostics, and automate recovery so engineers focus on long-term architectural improvements.",
        focusKeys: "Long-Form Cadence",
        zoyaIntroHindi:
          "लंबे तकनीकी शब्दों पर बिना रुके आराम से आगे बढ़ते रहो।",
        zoyaPraiseHindi:
          "जबरदस्त! तकनीकी शब्दावली को इतनी तेज़ी और शुद्धता से टाइप करना बहुत बढ़िया है।",
      },
      {
        id: "adu-d3",
        title: "Financial Snapshot",
        category: "Data & Symbols",
        text: "Q3 revenue rose 18.4% to $2.6M while operating expenses declined by 6.2%, lifting net margin to 24.5% year-over-year.",
        focusKeys: "Numbers · $ · % · Decimals",
        zoyaIntroHindi:
          "डॉलर, प्रतिशत और दशमलव अंकों के साथ यह डेटा ड्रिल सटीकता से पूरी करो।",
        zoyaPraiseHindi:
          "बेहतरीन सटीकता! वित्तीय डेटा और सिंबल्स को आपने बखूबी टाइप किया!",
      },
      {
        id: "adu-d4",
        title: "Client Correspondence",
        category: "Email Craft",
        text: "Thank you for flagging this early. We have verified the root cause, deployed a patch, and confirmed stability across all active customer environments.",
        focusKeys: "Punctuation Flow",
        zoyaIntroHindi:
          "ग्राहक को तेज़ और सटीक ईमेल लिखने जैसा अभ्यास करो। ध्यान सटीकता पर रखो!",
        zoyaPraiseHindi:
          "बिल्कुल क्लासी और सटीक! ऐसे तेज़ हाथ हर प्रोफेशनल के लिए ताकत हैं।",
      },
      {
        id: "adu-d5",
        title: "Analytical Writing",
        category: "Strategy",
        text: "Sustainable growth depends less on sporadic bursts of effort and more on disciplined systems, honest metrics, and rapid feedback loops across teams.",
        focusKeys: "Balanced Both-Hand Rhythm",
        zoyaIntroHindi:
          "पूरी लय बनाए रखें और हर अक्षर के बीच समान अंतराल से टाइप करें।",
        zoyaPraiseHindi:
          "अद्भुत नियंत्रण! तुम्हारी टाइपिंग में तेज़ी और अनुशासन दोनों झलकते हैं।",
      },
      {
        id: "adu-d6",
        title: "Quote & Citation",
        category: "Advanced Symbols",
        text: "As the team lead noted: \"Speed matters only when accuracy holds steady at 97% or higher - precision builds lasting trust.\"",
        focusKeys: "Quotes (\") · Colon · Numbers",
        zoyaIntroHindi:
          "कोटेशन मार्क्स और एडवांस्ड सिंबल्स के साथ यह अंतिम प्रो चैलेंज पूरा करो!",
        zoyaPraiseHindi:
          "वाह! एडवांस्ड सिंबल चैलेंज भी आपने कमाल की दक्षता के साथ जीत लिया!",
      },
    ],
  },
];

export function getAgeGroupById(id: AgeGroupId): AgeGroupConfig {
  return AGE_GROUPS.find((g) => g.id === id) || AGE_GROUPS[1];
}
