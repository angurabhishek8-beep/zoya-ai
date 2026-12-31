import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Gamepad2,
  Mic,
  MicOff,
  Keyboard,
  Volume2,
  VolumeX,
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Trophy,
  Flame,
  Sparkles,
  Award,
  Send,
  SlidersHorizontal,
  Target,
  Clock,
  Zap,
} from "lucide-react";
import {
  AGE_GROUPS,
  AgeGroupId,
  LearningGameProgress,
  getAgeGroupById,
  loadGameProgress,
  saveGameProgress,
} from "../data/learningGamesData";

interface LearningGamesModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerName?: string;
  onZoyaSpeak?: (displayMessage: string, spokenMessage?: string) => void;
}

type GameMode = "talking" | "typing";

type KeyMeta = {
  code: string;
  label: string;
  shiftLabel?: string;
  width?: string;
  finger: string;
};

const KEYBOARD_ROWS: KeyMeta[][] = [
  [
    { code: "`", label: "`", shiftLabel: "~", finger: "Left Pinky" },
    { code: "1", label: "1", shiftLabel: "!", finger: "Left Pinky" },
    { code: "2", label: "2", shiftLabel: "@", finger: "Left Ring" },
    { code: "3", label: "3", shiftLabel: "#", finger: "Left Middle" },
    { code: "4", label: "4", shiftLabel: "$", finger: "Left Index" },
    { code: "5", label: "5", shiftLabel: "%", finger: "Left Index" },
    { code: "6", label: "6", shiftLabel: "^", finger: "Right Index" },
    { code: "7", label: "7", shiftLabel: "&", finger: "Right Index" },
    { code: "8", label: "8", shiftLabel: "*", finger: "Right Middle" },
    { code: "9", label: "9", shiftLabel: "(", finger: "Right Ring" },
    { code: "0", label: "0", shiftLabel: ")", finger: "Right Pinky" },
    { code: "-", label: "-", shiftLabel: "_", finger: "Right Pinky" },
    { code: "=", label: "=", shiftLabel: "+", finger: "Right Pinky" },
    { code: "BACKSPACE", label: "Back", width: "w-14", finger: "Right Pinky" },
  ],
  [
    { code: "TAB", label: "Tab", width: "w-12", finger: "Left Pinky" },
    { code: "q", label: "Q", finger: "Left Pinky" },
    { code: "w", label: "W", finger: "Left Ring" },
    { code: "e", label: "E", finger: "Left Middle" },
    { code: "r", label: "R", finger: "Left Index" },
    { code: "t", label: "T", finger: "Left Index" },
    { code: "y", label: "Y", finger: "Right Index" },
    { code: "u", label: "U", finger: "Right Index" },
    { code: "i", label: "I", finger: "Right Middle" },
    { code: "o", label: "O", finger: "Right Ring" },
    { code: "p", label: "P", finger: "Right Pinky" },
    { code: "[", label: "[", shiftLabel: "{", finger: "Right Pinky" },
    { code: "]", label: "]", shiftLabel: "}", finger: "Right Pinky" },
    { code: "\\", label: "\\", shiftLabel: "|", finger: "Right Pinky" },
  ],
  [
    { code: "CAPS", label: "Caps", width: "w-14", finger: "Left Pinky" },
    { code: "a", label: "A", finger: "Left Pinky" },
    { code: "s", label: "S", finger: "Left Ring" },
    { code: "d", label: "D", finger: "Left Middle" },
    { code: "f", label: "F", finger: "Left Index" },
    { code: "g", label: "G", finger: "Left Index" },
    { code: "h", label: "H", finger: "Right Index" },
    { code: "j", label: "J", finger: "Right Index" },
    { code: "k", label: "K", finger: "Right Middle" },
    { code: "l", label: "L", finger: "Right Ring" },
    { code: ";", label: ";", shiftLabel: ":", finger: "Right Pinky" },
    { code: "'", label: "'", shiftLabel: "\"", finger: "Right Pinky" },
    { code: "ENTER", label: "Enter", width: "w-16", finger: "Right Pinky" },
  ],
  [
    { code: "SHIFT_L", label: "Shift", width: "w-[74px]", finger: "Left Pinky" },
    { code: "z", label: "Z", finger: "Left Pinky" },
    { code: "x", label: "X", finger: "Left Ring" },
    { code: "c", label: "C", finger: "Left Middle" },
    { code: "v", label: "V", finger: "Left Index" },
    { code: "b", label: "B", finger: "Left Index" },
    { code: "n", label: "N", finger: "Right Index" },
    { code: "m", label: "M", finger: "Right Index" },
    { code: ",", label: ",", shiftLabel: "<", finger: "Right Middle" },
    { code: ".", label: ".", shiftLabel: ">", finger: "Right Ring" },
    { code: "/", label: "/", shiftLabel: "?", finger: "Right Pinky" },
    { code: "SHIFT_R", label: "Shift", width: "w-[74px]", finger: "Right Pinky" },
  ],
  [
    { code: " ", label: "Space", width: "w-64", finger: "Thumb" },
  ],
];

const SHIFTED_CHAR_MAP: Record<string, string> = {
  "~": "`",
  "!": "1",
  "@": "2",
  "#": "3",
  "$": "4",
  "%": "5",
  "^": "6",
  "&": "7",
  "*": "8",
  "(": "9",
  ")": "0",
  "_": "-",
  "+": "=",
  "{": "[",
  "}": "]",
  "|": "\\",
  ":": ";",
  "\"": "'",
  "<": ",",
  ">": ".",
  "?": "/",
};

function getKeyHintForChar(ch: string | undefined): {
  baseCode: string;
  needsShift: boolean;
  label: string;
  finger: string;
} | null {
  if (!ch) return null;
  if (ch === " ") {
    return { baseCode: " ", needsShift: false, label: "Spacebar", finger: "Either Thumb" };
  }
  const shiftedBase = SHIFTED_CHAR_MAP[ch];
  const isUpper = ch >= "A" && ch <= "Z";
  const baseCode = shiftedBase || ch.toLowerCase();
  const needsShift = Boolean(shiftedBase) || isUpper;

  let finger = "Index Finger";
  for (const row of KEYBOARD_ROWS) {
    const match = row.find((k) => k.code === baseCode);
    if (match) {
      finger = match.finger;
      break;
    }
  }
  return {
    baseCode,
    needsShift,
    label: needsShift ? `Shift + ${ch}` : ch.toUpperCase(),
    finger,
  };
}

function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function evaluateTalkingAttempt(targetPhrase: string, attemptText: string) {
  const targetWords = normalizeWords(targetPhrase);
  const spokenSet = new Set(normalizeWords(attemptText));
  const wordChecks = targetPhrase
    .split(/\s+/)
    .filter(Boolean)
    .map((displayWord) => {
      const clean = displayWord.toLowerCase().replace(/[^a-z0-9]/g, "");
      const matched = clean.length === 0 ? true : spokenSet.has(clean);
      return { displayWord, matched };
    });

  const matchedCount = targetWords.filter((w) => spokenSet.has(w)).length;
  const accuracy = targetWords.length > 0 ? Math.round((matchedCount / targetWords.length) * 100) : 0;
  const passed = accuracy >= 70;
  return { wordChecks, matchedCount, totalCount: targetWords.length, accuracy, passed };
}

function playSynthTone(kind: "tick" | "error" | "success" | "start", enabled: boolean) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (kind === "tick") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (kind === "error") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(190, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (kind === "start") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.12);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    } else {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      osc.frequency.setValueAtTime(783.99, now + 0.18);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now);
      osc.stop(now + 0.44);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 500);
  } catch {
    // Ignore audio context restrictions
  }
}

export default function LearningGamesModal({
  isOpen,
  onClose,
  customerName,
  onZoyaSpeak,
}: LearningGamesModalProps) {
  const [progress, setProgress] = useState<LearningGameProgress>(() => loadGameProgress());
  const [showAgePicker, setShowAgePicker] = useState<boolean>(() => !progress.selectedAgeGroup);
  const [activeMode, setActiveMode] = useState<GameMode>("talking");
  const [soundFxEnabled, setSoundFxEnabled] = useState<boolean>(true);
  const [voiceCoachEnabled, setVoiceCoachEnabled] = useState<boolean>(true);

  // Talking game state
  const [talkingIndex, setTalkingIndex] = useState<number>(0);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [micNotice, setMicNotice] = useState<string | null>(null);
  const [spokenTranscript, setSpokenTranscript] = useState<string>("");
  const [manualResponse, setManualResponse] = useState<string>("");
  const [talkingResult, setTalkingResult] = useState<{
    wordChecks: { displayWord: string; matched: boolean }[];
    matchedCount: number;
    totalCount: number;
    accuracy: number;
    passed: boolean;
    pointsEarned: number;
  } | null>(null);
  const recognitionRef = useRef<any>(null);

  // Typing game state
  const [typingIndex, setTypingIndex] = useState<number>(0);
  const [typedText, setTypedText] = useState<string>("");
  const [typingStartTime, setTypingStartTime] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [totalKeystrokes, setTotalKeystrokes] = useState<number>(0);
  const [totalErrors, setTotalErrors] = useState<number>(0);
  const [isTypingFocused, setIsTypingFocused] = useState<boolean>(false);
  const [lastPressedKey, setLastPressedKey] = useState<string | null>(null);
  const [typingCompleted, setTypingCompleted] = useState<{
    wpm: number;
    accuracy: number;
    seconds: number;
    errors: number;
    isNewBest: boolean;
    targetMet: boolean;
  } | null>(null);
  const typingInputRef = useRef<HTMLInputElement | null>(null);
  const keyPulseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedAgeConfig = useMemo(
    () => getAgeGroupById(progress.selectedAgeGroup || "juniors"),
    [progress.selectedAgeGroup]
  );

  const currentTalkingPrompt =
    selectedAgeConfig.talkingPrompts[talkingIndex % selectedAgeConfig.talkingPrompts.length];
  const currentTypingDrill =
    selectedAgeConfig.typingDrills[typingIndex % selectedAgeConfig.typingDrills.length];

  const speakCoach = useCallback(
    (englishDisplay: string, hindiSpeech: string) => {
      if (!voiceCoachEnabled || !onZoyaSpeak) return;
      onZoyaSpeak(englishDisplay, hindiSpeech);
    },
    [voiceCoachEnabled, onZoyaSpeak]
  );

  // Sync speech recognition availability on mount
  useEffect(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSpeechSupported(Boolean(SpeechRec));
  }, []);

  // Refresh saved progress when modal opens
  useEffect(() => {
    if (isOpen) {
      const fresh = loadGameProgress();
      setProgress(fresh);
      if (!fresh.selectedAgeGroup) {
        setShowAgePicker(true);
      }
    } else {
      stopListening();
    }
  }, [isOpen]);

  // Cleanup recognition on unmount (detach handlers first so stale onend never scores or speaks after close)
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        const rec = recognitionRef.current;
        recognitionRef.current = null;
        rec.onstart = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        try {
          rec.stop();
        } catch {
          // ignore
        }
      }
      if (keyPulseTimeoutRef.current) {
        clearTimeout(keyPulseTimeoutRef.current);
      }
    };
  }, []);

  // Live timer for desktop typing game
  useEffect(() => {
    if (!typingStartTime || typingCompleted) return;
    const id = setInterval(() => {
      setElapsedMs(Date.now() - typingStartTime);
    }, 100);
    return () => clearInterval(id);
  }, [typingStartTime, typingCompleted]);

  // Focus hidden keyboard input when switching to Desktop Typing
  useEffect(() => {
    if (isOpen && !showAgePicker && activeMode === "typing" && !typingCompleted) {
      const t = setTimeout(() => typingInputRef.current?.focus(), 120);
      return () => clearTimeout(t);
    }
  }, [isOpen, showAgePicker, activeMode, typingIndex, typingCompleted]);

  const updateAndSaveProgress = useCallback(
    (updater: (prev: LearningGameProgress) => LearningGameProgress) => {
      setProgress((prev) => {
        const next = { ...updater(prev), lastPlayedAt: new Date().toISOString() };
        saveGameProgress(next);
        return next;
      });
    },
    []
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      rec.onstart = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, []);

  const resetTypingDrill = useCallback((focus = true) => {
    setTypedText("");
    setTypingStartTime(null);
    setElapsedMs(0);
    setTotalKeystrokes(0);
    setTotalErrors(0);
    setTypingCompleted(null);
    if (focus) {
      setTimeout(() => typingInputRef.current?.focus(), 40);
    }
  }, []);

  const handleSelectAgeGroup = (ageId: AgeGroupId) => {
    stopListening();
    const cfg = getAgeGroupById(ageId);
    updateAndSaveProgress((prev) => ({
      ...prev,
      selectedAgeGroup: ageId,
    }));
    setTalkingIndex(0);
    setTypingIndex(0);
    setSpokenTranscript("");
    setManualResponse("");
    setTalkingResult(null);
    setMicNotice(null);
    resetTypingDrill(false);
    setShowAgePicker(false);
    playSynthTone("start", soundFxEnabled);
    speakCoach(
      `${cfg.label} (${cfg.ageRange}) Coach Games ready! Target: ${cfg.targetWpm} WPM and ${cfg.targetAccuracy}% accuracy.`,
      cfg.welcomeHindi
    );
  };

  const handleSwitchMode = (mode: GameMode) => {
    stopListening();
    setActiveMode(mode);
    setMicNotice(null);
    if (mode === "typing") {
      resetTypingDrill(true);
    }
  };

  // --- Talking Skills Game ---
  const finalizeTalkingAttempt = useCallback(
    (attemptText: string) => {
      const trimmed = attemptText.trim();
      if (!trimmed) return;

      const evalRes = evaluateTalkingAttempt(currentTalkingPrompt.englishPhrase, trimmed);
      const pointsEarned = evalRes.passed ? Math.max(10, Math.round(evalRes.accuracy * 0.25)) : 0;

      setTalkingResult({ ...evalRes, pointsEarned });

      if (evalRes.passed) {
        playSynthTone("success", soundFxEnabled);
        updateAndSaveProgress((prev) => {
          const nextStreak = prev.streak + 1;
          return {
            ...prev,
            talkingRoundsCompleted: prev.talkingRoundsCompleted + 1,
            talkingScore: prev.talkingScore + pointsEarned,
            streak: nextStreak,
            bestStreak: Math.max(prev.bestStreak, nextStreak),
          };
        });
        speakCoach(
          `Great speaking! ${evalRes.accuracy}% match on "${currentTalkingPrompt.scenario}" (+${pointsEarned} pts).`,
          currentTalkingPrompt.zoyaPraiseHindi
        );
      } else {
        playSynthTone("error", soundFxEnabled);
        updateAndSaveProgress((prev) => ({
          ...prev,
          streak: 0,
        }));
        speakCoach(
          `You matched ${evalRes.matchedCount} of ${evalRes.totalCount} words (${evalRes.accuracy}%). Try once more!`,
          currentTalkingPrompt.zoyaRetryHindi
        );
      }
    },
    [currentTalkingPrompt, soundFxEnabled, speakCoach, updateAndSaveProgress]
  );

  const handleStartListening = () => {
    setMicNotice(null);
    setTalkingResult(null);
    setSpokenTranscript("");

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      setMicNotice("Voice recognition is not supported in this browser. Type the phrase below to practice.");
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = "en-US";
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      let latestTranscript = "";

      recognition.onstart = () => {
        setIsListening(true);
        playSynthTone("start", soundFxEnabled);
      };

      recognition.onresult = (event: any) => {
        let combined = "";
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript + " ";
        }
        latestTranscript = combined.trim();
        setSpokenTranscript(latestTranscript);
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        recognitionRef.current = null;
        const err = event?.error || "unknown";
        if (err === "not-allowed" || err === "service-not-allowed") {
          setMicNotice("Microphone permission was blocked. Allow mic access or type the phrase below.");
        } else if (err === "no-speech") {
          setMicNotice("No speech detected. Speak clearly closer to your mic or use the text box.");
        } else {
          setMicNotice("Could not capture audio right now. You can retry or type the phrase below.");
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        if (latestTranscript.trim()) {
          finalizeTalkingAttempt(latestTranscript);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setMicNotice("Unable to start the microphone. Type the phrase below to continue practicing.");
    }
  };

  const handleManualTalkingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualResponse.trim()) return;
    setSpokenTranscript(manualResponse.trim());
    finalizeTalkingAttempt(manualResponse.trim());
  };

  const handleNextTalkingPrompt = () => {
    stopListening();
    setTalkingIndex((prev) => (prev + 1) % selectedAgeConfig.talkingPrompts.length);
    setSpokenTranscript("");
    setManualResponse("");
    setTalkingResult(null);
    setMicNotice(null);
  };

  // --- Desktop Typing Game ---
  const targetText = currentTypingDrill.text;
  const currentCharIndex = typedText.length;
  const nextExpectedChar = targetText[currentCharIndex];
  const nextKeyHint = useMemo(() => getKeyHintForChar(nextExpectedChar), [nextExpectedChar]);

  const liveWpm = useMemo(() => {
    if (!typingStartTime || elapsedMs < 350) return 0;
    const correctChars = typedText.split("").filter((ch, i) => ch === targetText[i]).length;
    const minutes = elapsedMs / 60000;
    return Math.round(correctChars / 5 / minutes);
  }, [typingStartTime, elapsedMs, typedText, targetText]);

  const liveAccuracy = useMemo(() => {
    if (totalKeystrokes === 0) return 100;
    return Math.max(0, Math.round(((totalKeystrokes - totalErrors) / totalKeystrokes) * 100));
  }, [totalKeystrokes, totalErrors]);

  const typingProgressPct = Math.round((typedText.length / targetText.length) * 100);
  const bestWpmForAge = progress.bestWpmByAge[selectedAgeConfig.id] || 0;

  const pulseKeyVisual = (keyVal: string) => {
    setLastPressedKey(keyVal.toLowerCase());
    if (keyPulseTimeoutRef.current) clearTimeout(keyPulseTimeoutRef.current);
    keyPulseTimeoutRef.current = setTimeout(() => setLastPressedKey(null), 130);
  };

  const handleTypingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (typingCompleted) return;
    const rawValue = e.target.value;

    // Prevent typing beyond target length
    const nextVal = rawValue.slice(0, targetText.length);
    const now = Date.now();
    const startRef = typingStartTime || now;

    if (!typingStartTime && nextVal.length > 0) {
      setTypingStartTime(now);
    }

    let nextTotalKeys = totalKeystrokes;
    let nextErrors = totalErrors;

    if (nextVal.length > typedText.length) {
      const addedChar = nextVal[nextVal.length - 1];
      const expectedChar = targetText[nextVal.length - 1];
      nextTotalKeys += 1;
      pulseKeyVisual(addedChar);

      if (addedChar === expectedChar) {
        playSynthTone("tick", soundFxEnabled);
      } else {
        nextErrors += 1;
        playSynthTone("error", soundFxEnabled);
      }
      setTotalKeystrokes(nextTotalKeys);
      setTotalErrors(nextErrors);
    } else if (nextVal.length < typedText.length) {
      pulseKeyVisual("BACKSPACE");
    }

    setTypedText(nextVal);

    if (nextVal.length === targetText.length) {
      const finalMs = Math.max(500, now - startRef);
      setElapsedMs(finalMs);
      const correctChars = nextVal.split("").filter((ch, i) => ch === targetText[i]).length;
      const finalWpm = Math.max(1, Math.round(correctChars / 5 / (finalMs / 60000)));
      const finalAccuracy =
        nextTotalKeys > 0
          ? Math.max(0, Math.round(((nextTotalKeys - nextErrors) / nextTotalKeys) * 100))
          : 100;
      const isNewBest = finalWpm > (progress.bestWpmByAge[selectedAgeConfig.id] || 0);
      const targetMet =
        finalWpm >= selectedAgeConfig.targetWpm &&
        finalAccuracy >= selectedAgeConfig.targetAccuracy;

      setTypingCompleted({
        wpm: finalWpm,
        accuracy: finalAccuracy,
        seconds: Number((finalMs / 1000).toFixed(1)),
        errors: nextErrors,
        isNewBest,
        targetMet,
      });

      playSynthTone("success", soundFxEnabled);

      updateAndSaveProgress((prev) => {
        const ageId = selectedAgeConfig.id;
        const nextBestWpm = Math.max(prev.bestWpmByAge[ageId] || 0, finalWpm);
        const nextBestAcc = Math.max(prev.bestAccuracyByAge[ageId] || 0, finalAccuracy);
        const nextStreak = targetMet ? prev.streak + 1 : prev.streak;
        return {
          ...prev,
          typingRoundsCompleted: prev.typingRoundsCompleted + 1,
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          bestWpmByAge: { ...prev.bestWpmByAge, [ageId]: nextBestWpm },
          bestAccuracyByAge: { ...prev.bestAccuracyByAge, [ageId]: nextBestAcc },
        };
      });

      speakCoach(
        `Finished "${currentTypingDrill.title}" at ${finalWpm} WPM with ${finalAccuracy}% accuracy!${isNewBest ? " New personal best!" : ""}`,
        currentTypingDrill.zoyaPraiseHindi
      );
    }
  };

  const handleTypingKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      resetTypingDrill(true);
      return;
    }
    if (typingCompleted && e.key === "Enter") {
      e.preventDefault();
      handleNextTypingDrill();
      return;
    }
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
    }
  };

  const handleNextTypingDrill = () => {
    setTypingIndex((prev) => (prev + 1) % selectedAgeConfig.typingDrills.length);
    resetTypingDrill(true);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[115] flex items-center justify-center bg-black/80 backdrop-blur-md p-2 sm:p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            stopListening();
            onClose();
          }
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-5xl max-h-[94vh] flex flex-col rounded-2xl bg-[#0e0c16] border border-amber-400/25 shadow-[0_24px_80px_rgba(0,0,0,0.85)] text-slate-100 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-amber-400/15 bg-[#14111f]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                <Gamepad2 size={20} className="text-amber-300" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-semibold text-amber-100 tracking-tight truncate">
                  Coach Learning Games
                </h2>
                <p className="text-xs text-slate-400 truncate">
                  {showAgePicker
                    ? "Choose your age group · Talking Skills & Desktop Typing"
                    : `${selectedAgeConfig.label} · ${selectedAgeConfig.ageRange} · Target ${selectedAgeConfig.targetWpm} WPM · ${selectedAgeConfig.targetAccuracy}% Acc`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setVoiceCoachEnabled((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-colors cursor-pointer ${
                  voiceCoachEnabled
                    ? "bg-amber-500/15 border-amber-400/35 text-amber-200"
                    : "bg-white/5 border-white/10 text-slate-400 hover:text-slate-200"
                }`}
                title="Toggle Zoya's spoken Hindi coaching voice"
              >
                {voiceCoachEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                <span className="hidden sm:inline">{voiceCoachEnabled ? "Voice Coach On" : "Voice Coach Off"}</span>
              </button>

              <button
                type="button"
                onClick={() => setSoundFxEnabled((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer hidden sm:flex items-center gap-1.5 ${
                  soundFxEnabled
                    ? "bg-white/10 border-white/20 text-slate-200"
                    : "bg-white/5 border-white/10 text-slate-500"
                }`}
                title="Toggle keyboard and game sound effects"
              >
                <Zap size={13} />
                <span>{soundFxEnabled ? "SFX On" : "SFX Off"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopListening();
                  onClose();
                }}
                className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
                aria-label="Close Learning Games"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
            {showAgePicker ? (
              /* AGE SELECTION VIEW */
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-300/90">
                      Step 1 · Select Your Age Group
                    </p>
                    <h3 className="text-xl sm:text-2xl font-semibold text-white mt-1">
                      {customerName ? `Pick your learning track, ${customerName.split(" ")[0]}` : "Pick your learning track"}
                    </h3>
                    <p className="text-sm text-slate-400 mt-1">
                      Talking prompts, desktop typing passages, and speed goals adapt automatically to the age you select.
                    </p>
                  </div>
                  <div className="text-xs text-slate-400 font-mono tabular-nums shrink-0">
                    Streak: <span className="text-amber-300 font-semibold">{progress.streak}</span> · Score:{" "}
                    <span className="text-amber-300 font-semibold">{progress.talkingScore}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {AGE_GROUPS.map((group) => {
                    const isSelected = progress.selectedAgeGroup === group.id;
                    const ageBestWpm = progress.bestWpmByAge[group.id] || 0;
                    const ageBestAcc = progress.bestAccuracyByAge[group.id] || 0;
                    return (
                      <button
                        key={group.id}
                        type="button"
                        onClick={() => handleSelectAgeGroup(group.id)}
                        className={`text-left p-5 rounded-xl border transition-all cursor-pointer flex flex-col gap-3 ${
                          isSelected
                            ? "bg-[#1a1628] border-amber-400/60"
                            : "bg-[#14111f] border-white/10 hover:border-amber-400/40 hover:bg-[#191526]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-lg font-semibold text-white">{group.label}</span>
                              <span className="text-xs font-mono tabular-nums text-amber-300">
                                {group.ageRange}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {group.stageName} · {group.difficultyLabel}
                            </p>
                          </div>
                          <ArrowRight size={17} className="text-amber-300/80 shrink-0 mt-1" />
                        </div>

                        <p className="text-sm text-slate-300 leading-relaxed">{group.tagline}</p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 border-t border-white/10 text-xs text-slate-400 font-mono tabular-nums">
                          <span>Target {group.targetWpm} WPM</span>
                          <span>·</span>
                          <span>{group.targetAccuracy}% Accuracy</span>
                          {ageBestWpm > 0 && (
                            <>
                              <span>·</span>
                              <span className="text-emerald-300">Best {ageBestWpm} WPM ({ageBestAcc}%)</span>
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between flex-wrap gap-3 pt-2 text-xs text-slate-400">
                  <span>All text is displayed in English while Zoya coaches aloud in Hindi.</span>
                  <span className="font-mono tabular-nums">
                    Completed: {progress.talkingRoundsCompleted} Talking · {progress.typingRoundsCompleted} Typing
                  </span>
                </div>
              </div>
            ) : (
              /* ACTIVE GAME VIEW */
              <div className="space-y-5">
                {/* Mode & Age Controls Bar */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  {/* Game Mode Segmented Control */}
                  <div className="inline-flex p-1 rounded-xl bg-[#161322] border border-white/10 self-start">
                    <button
                      type="button"
                      onClick={() => handleSwitchMode("talking")}
                      className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                        activeMode === "talking"
                          ? "bg-amber-400 text-slate-950 font-semibold"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      <Mic size={15} />
                      <span>Talking Skills</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchMode("typing")}
                      className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                        activeMode === "typing"
                          ? "bg-amber-400 text-slate-950 font-semibold"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      <Keyboard size={15} />
                      <span>Desktop Typing</span>
                    </button>
                  </div>

                  {/* Quick Age Switcher */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {AGE_GROUPS.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => handleSelectAgeGroup(g.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          g.id === selectedAgeConfig.id
                            ? "bg-amber-500/20 border-amber-400/50 text-amber-200"
                            : "bg-white/5 border-white/10 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {g.ageRange}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        stopListening();
                        setShowAgePicker(true);
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 flex items-center gap-1 cursor-pointer"
                      title="View all age track details"
                    >
                      <SlidersHorizontal size={12} />
                      <span>Tracks</span>
                    </button>
                  </div>
                </div>

                {activeMode === "talking" ? (
                  /* TALKING SKILLS GAME */
                  <div className="space-y-4">
                    {/* Stats Bar */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 rounded-xl bg-[#14111f] border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">Talking Score</p>
                        <p className="text-xl font-mono tabular-nums font-semibold text-amber-300 mt-0.5 flex items-center gap-1.5">
                          <Trophy size={16} className="text-amber-400" />
                          {progress.talkingScore}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#14111f] border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">Current Streak</p>
                        <p className="text-xl font-mono tabular-nums font-semibold text-white mt-0.5 flex items-center gap-1.5">
                          <Flame size={16} className="text-orange-400" />
                          {progress.streak}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#14111f] border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">Prompt</p>
                        <p className="text-xl font-mono tabular-nums font-semibold text-white mt-0.5">
                          {(talkingIndex % selectedAgeConfig.talkingPrompts.length) + 1} /{" "}
                          {selectedAgeConfig.talkingPrompts.length}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#14111f] border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">Rounds Done</p>
                        <p className="text-xl font-mono tabular-nums font-semibold text-emerald-300 mt-0.5">
                          {progress.talkingRoundsCompleted}
                        </p>
                      </div>
                    </div>

                    {/* Prompt Stage */}
                    <div className="rounded-2xl bg-[#14111f] border border-amber-400/20 p-5 sm:p-7 space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-slate-400 flex items-center gap-2">
                          <span className="text-amber-300 font-semibold uppercase tracking-wider">
                            {currentTalkingPrompt.scenario}
                          </span>
                          <span>·</span>
                          <span>{selectedAgeConfig.label} ({selectedAgeConfig.ageRange})</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            speakCoach(
                              `Coaching Tip: ${currentTalkingPrompt.focusTip}`,
                              currentTalkingPrompt.zoyaPromptHindi
                            )
                          }
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Volume2 size={14} />
                          <span>Hear Coach Guide</span>
                        </button>
                      </div>

                      <div className="py-2">
                        <p className="text-2xl sm:text-3xl font-medium text-white leading-snug tracking-tight">
                          “{currentTalkingPrompt.englishPhrase}”
                        </p>
                        <p className="text-sm text-slate-400 mt-3 flex items-start gap-2">
                          <Sparkles size={15} className="text-amber-300 shrink-0 mt-0.5" />
                          <span>Tip: {currentTalkingPrompt.focusTip}</span>
                        </p>
                      </div>

                      {/* Speaking Action Controls */}
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {isListening ? (
                          <button
                            type="button"
                            onClick={stopListening}
                            className="px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <MicOff size={17} />
                            <span>Stop Listening</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleStartListening}
                            className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <Mic size={17} />
                            <span>Start Speaking</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={handleNextTalkingPrompt}
                          className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 font-medium text-sm flex items-center gap-2 cursor-pointer transition-colors"
                        >
                          <span>Next Prompt</span>
                          <ArrowRight size={16} />
                        </button>

                        {isListening && (
                          <span className="text-xs font-medium text-amber-300">
                            Listening... speak the English sentence clearly.
                          </span>
                        )}
                      </div>

                      {micNotice && (
                        <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-400/25 text-xs text-amber-200">
                          <AlertCircle size={15} className="shrink-0 mt-0.5" />
                          <span>{micNotice}</span>
                        </div>
                      )}

                      {/* Live Transcript / Result Feedback */}
                      {spokenTranscript && (
                        <div className="p-4 rounded-xl bg-[#0e0c16] border border-white/10 space-y-3">
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                            <span className="uppercase tracking-wider font-semibold">Your Captured Phrase</span>
                            {talkingResult && (
                              <span
                                className={`font-mono tabular-nums font-semibold flex items-center gap-1 ${
                                  talkingResult.passed ? "text-emerald-300" : "text-amber-300"
                                }`}
                              >
                                {talkingResult.passed ? (
                                  <CheckCircle2 size={14} />
                                ) : (
                                  <AlertCircle size={14} />
                                )}
                                {talkingResult.accuracy}% Match ·{" "}
                                {talkingResult.passed ? `PASSED (+${talkingResult.pointsEarned} pts)` : "TRY AGAIN"}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-200">“{spokenTranscript}”</p>

                          {talkingResult && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {talkingResult.wordChecks.map((w, idx) => (
                                <span
                                  key={`${w.displayWord}-${idx}`}
                                  className={`px-2 py-1 rounded-md text-xs border inline-flex items-center gap-1 ${
                                    w.matched
                                      ? "bg-emerald-500/10 border-emerald-400/35 text-emerald-200"
                                      : "bg-rose-500/10 border-rose-400/35 text-rose-200 underline decoration-dotted"
                                  }`}
                                >
                                  {w.matched ? (
                                    <CheckCircle2 size={11} className="text-emerald-300" />
                                  ) : (
                                    <AlertCircle size={11} className="text-rose-300" />
                                  )}
                                  {w.displayWord}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Type-to-Answer Fallback */}
                      <form onSubmit={handleManualTalkingSubmit} className="pt-2 border-t border-white/10 space-y-2">
                        <label className="text-xs text-slate-400 block">
                          {speechSupported
                            ? "No microphone handy? Type the sentence to check your answer:"
                            : "Type the sentence below to practice and check your answer:"}
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={manualResponse}
                            onChange={(e) => setManualResponse(e.target.value)}
                            placeholder="Type the target phrase here..."
                            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#0e0c16] border border-white/15 focus:border-amber-400/60 focus:outline-none text-sm text-white placeholder:text-slate-500"
                          />
                          <button
                            type="submit"
                            disabled={!manualResponse.trim()}
                            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-40 border border-white/15 text-sm font-medium text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Send size={14} />
                            <span>Check</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                ) : (
                  /* PC / DESKTOP TYPING GAME */
                  <div className="space-y-4">
                    {/* Live Stats HUD */}
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                      <div className="p-3 rounded-xl bg-[#14111f] border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">WPM</p>
                        <p className="text-xl font-mono tabular-nums font-semibold text-amber-300 mt-0.5">
                          {typingCompleted ? typingCompleted.wpm : liveWpm}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#14111f] border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">Accuracy</p>
                        <p className="text-xl font-mono tabular-nums font-semibold text-emerald-300 mt-0.5">
                          {typingCompleted ? typingCompleted.accuracy : liveAccuracy}%
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#14111f] border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">Time</p>
                        <p className="text-xl font-mono tabular-nums font-semibold text-white mt-0.5 flex items-center gap-1">
                          <Clock size={14} className="text-slate-400 hidden sm:inline" />
                          {typingCompleted ? typingCompleted.seconds.toFixed(1) : (elapsedMs / 1000).toFixed(1)}s
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#14111f] border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">Errors</p>
                        <p className="text-xl font-mono tabular-nums font-semibold text-rose-300 mt-0.5">
                          {typingCompleted ? typingCompleted.errors : totalErrors}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#14111f] border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">Target</p>
                        <p className="text-xl font-mono tabular-nums font-semibold text-slate-200 mt-0.5 flex items-center gap-1">
                          <Target size={14} className="text-amber-300 hidden sm:inline" />
                          {selectedAgeConfig.targetWpm}
                        </p>
                      </div>
                      <div className="p-3 rounded-xl bg-[#14111f] border border-white/10">
                        <p className="text-[11px] uppercase tracking-wider text-slate-400">Best WPM</p>
                        <p className="text-xl font-mono tabular-nums font-semibold text-amber-200 mt-0.5">
                          {bestWpmForAge}
                        </p>
                      </div>
                    </div>

                    {/* Typing Drill Stage */}
                    <div
                      onClick={() => typingInputRef.current?.focus()}
                      className={`rounded-2xl bg-[#14111f] border p-5 sm:p-6 space-y-4 transition-colors cursor-text ${
                        isTypingFocused && !typingCompleted ? "border-amber-400/50" : "border-white/10"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs text-amber-300 font-semibold uppercase tracking-wider">
                            {currentTypingDrill.category} · Drill{" "}
                            {(typingIndex % selectedAgeConfig.typingDrills.length) + 1} /{" "}
                            {selectedAgeConfig.typingDrills.length}
                          </p>
                          <h3 className="text-base sm:text-lg font-semibold text-white mt-0.5">
                            {currentTypingDrill.title}
                          </h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              speakCoach(
                                `Focus Keys: ${currentTypingDrill.focusKeys}`,
                                currentTypingDrill.zoyaIntroHindi
                              );
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 flex items-center gap-1.5 cursor-pointer"
                          >
                            <Volume2 size={13} />
                            <span>Hear Coach</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              resetTypingDrill(true);
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 flex items-center gap-1.5 cursor-pointer"
                          >
                            <RotateCcw size={13} />
                            <span>Restart</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleNextTypingDrill();
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>Skip</span>
                            <ArrowRight size={13} />
                          </button>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-all duration-150"
                          style={{ width: `${typingProgressPct}%` }}
                        />
                      </div>

                      {/* Hidden Desktop Keyboard Capture Input */}
                      <input
                        ref={typingInputRef}
                        type="text"
                        value={typedText}
                        onChange={handleTypingChange}
                        onKeyDown={handleTypingKeyDown}
                        onFocus={() => setIsTypingFocused(true)}
                        onBlur={() => setIsTypingFocused(false)}
                        onPaste={(e) => e.preventDefault()}
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        aria-label="Desktop typing input"
                        className="sr-only"
                      />

                      {/* Character-by-Character Passage */}
                      <div className="p-4 sm:p-5 rounded-xl bg-[#0e0c16] border border-white/10 font-mono text-lg sm:text-2xl leading-relaxed tracking-wide select-none break-words">
                        {targetText.split("").map((ch, i) => {
                          const typedChar = typedText[i];
                          const isCurrent = i === currentCharIndex && !typingCompleted;
                          let cls = "text-slate-500";
                          if (typedChar !== undefined) {
                            cls =
                              typedChar === ch
                                ? "text-emerald-300"
                                : "text-rose-300 bg-rose-500/20 underline decoration-2 decoration-rose-400 rounded-sm";
                          } else if (isCurrent) {
                            cls = "bg-amber-400/25 text-amber-100 border-b-2 border-amber-400 rounded-sm";
                          }
                          return (
                            <span key={i} className={cls}>
                              {ch === " " && typedChar !== undefined && typedChar !== " " ? "·" : ch}
                            </span>
                          );
                        })}
                      </div>

                      {/* Status & Next Key Hint */}
                      {!typingCompleted ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                          <div className="flex items-center gap-2">
                            {isTypingFocused ? (
                              <span className="text-emerald-300 font-medium">
                                Keyboard Ready · Type using your PC/desktop keyboard
                              </span>
                            ) : (
                              <span className="text-amber-300 font-medium">
                                Click anywhere inside this box to start typing
                              </span>
                            )}
                            <span className="hidden sm:inline">·</span>
                            <span className="hidden sm:inline">Esc to restart</span>
                          </div>
                          {nextKeyHint && (
                            <div className="font-mono tabular-nums text-slate-200">
                              Next:{" "}
                              <span className="px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/40 text-amber-200 font-semibold">
                                {nextKeyHint.label}
                              </span>{" "}
                              <span className="text-slate-400">({nextKeyHint.finger})</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Completion Summary */
                        <div className="p-4 sm:p-5 rounded-xl bg-[#0e0c16] border border-amber-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                                  typingCompleted.targetMet ? "text-emerald-300" : "text-amber-200"
                                }`}
                              >
                                {typingCompleted.targetMet ? (
                                  <CheckCircle2 size={16} />
                                ) : (
                                  <AlertCircle size={16} />
                                )}
                                {typingCompleted.targetMet
                                  ? "Age Target Met"
                                  : "Round Complete · Keep Practicing"}
                              </span>
                              {typingCompleted.isNewBest && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                                  <Award size={14} /> New Personal Best
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-300 font-mono tabular-nums">
                              {typingCompleted.wpm} WPM (goal {selectedAgeConfig.targetWpm}) ·{" "}
                              {typingCompleted.accuracy}% Accuracy (goal {selectedAgeConfig.targetAccuracy}%) ·{" "}
                              {typingCompleted.seconds.toFixed(1)}s · {typingCompleted.errors} errors
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                resetTypingDrill(true);
                              }}
                              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-medium text-white flex items-center gap-1.5 cursor-pointer"
                            >
                              <RotateCcw size={14} />
                              <span>Play Again</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleNextTypingDrill();
                              }}
                              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm flex items-center gap-1.5 cursor-pointer"
                            >
                              <span>Next Drill</span>
                              <ArrowRight size={15} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Desktop On-Screen QWERTY Keyboard Guide */}
                    <div className="hidden md:block rounded-2xl bg-[#14111f] border border-white/10 p-4 space-y-2 select-none">
                      <div className="flex items-center justify-between text-xs text-slate-400 px-1 mb-1">
                        <span>Desktop Keyboard Guide · Focus Keys: {currentTypingDrill.focusKeys}</span>
                        <span className="font-mono">Progress: {typingProgressPct}%</span>
                      </div>
                      <div className="flex flex-col items-center gap-1.5">
                        {KEYBOARD_ROWS.map((row, rIdx) => (
                          <div key={rIdx} className="flex items-center justify-center gap-1.5">
                            {row.map((keyObj) => {
                              const isShiftKey =
                                keyObj.code === "SHIFT_L" || keyObj.code === "SHIFT_R";
                              const isTarget =
                                !typingCompleted &&
                                nextKeyHint &&
                                (keyObj.code === nextKeyHint.baseCode ||
                                  (isShiftKey && nextKeyHint.needsShift));
                              const isPressed =
                                lastPressedKey !== null &&
                                (lastPressedKey === keyObj.code ||
                                  (lastPressedKey === "backspace" && keyObj.code === "BACKSPACE"));

                              return (
                                <div
                                  key={keyObj.code}
                                  className={`${
                                    keyObj.width || "w-9"
                                  } h-9 rounded-lg border flex flex-col items-center justify-center text-[11px] font-mono transition-all duration-100 ${
                                    isPressed
                                      ? "bg-emerald-400 text-slate-950 border-emerald-300 scale-95 font-bold"
                                      : isTarget
                                      ? "bg-amber-400 text-slate-950 border-amber-300 font-bold shadow-[0_0_12px_rgba(251,191,36,0.35)]"
                                      : "bg-[#0e0c16] border-white/10 text-slate-300"
                                  }`}
                                >
                                  {keyObj.shiftLabel && (
                                    <span className="text-[8px] leading-none opacity-65">
                                      {keyObj.shiftLabel}
                                    </span>
                                  )}
                                  <span className="leading-none">{keyObj.label}</span>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
