import React, { useState, useEffect, useRef, useCallback } from "react";
import { User as UserIcon, Mic, MicOff, Loader2, Volume2, VolumeX, Keyboard, Send, Trash2, Sparkles, LayoutGrid, SlidersHorizontal, Terminal, X, Eye, EyeOff, Heart, Crown, Gem, Zap, Lock, ShieldCheck, LogIn, Phone, Clock, Gamepad2 } from "lucide-react";
import { getZoyaResponse, getZoyaAudio, resetZoyaSession } from "./services/geminiService";
import { processCommand, executeServerCommand } from "./services/commandService";
import { LiveSessionManager } from "./services/liveService";
import ZoyaAvatar from "./components/ZoyaAvatar";
import PermissionModal from "./components/PermissionModal";
import CreatorStudio from "./components/CreatorStudio";
import SettingsModal from "./components/SettingsModal";
import ServicesModal from "./components/ServicesModal";
import OtherOptionsModal from "./components/OtherOptionsModal";
import InstallAppModal from "./components/InstallAppModal";
import CustomerAuthModal from "./components/CustomerAuthModal";
import SkillsHubModal from "./components/SkillsHubModal";
import LearningGamesModal from "./components/LearningGamesModal";
import AadhaarVerificationModal from "./components/AadhaarVerificationModal";
import PWAInstallButton from "./components/PWAInstallButton";
import OfflineIndicator from "./components/OfflineIndicator";
import {
  auth,
  onAuthStateChanged,
  getCustomerProfile,
  saveCustomerInquiry,
  updateCustomerAadhaarVerification,
  createOrUpdateCustomerProfile,
  signInAnonymously,
  updateProfile,
  CustomerProfile,
} from "./services/firebase";
import { BodyAction, FacialExpression } from "./utils/wordActionMatcher";
import { playPCM, speakFallback, playMicStartChime, playMicStopChime, setAudioLevelListener } from "./utils/audioUtils";
import { getStoredSkills } from "./utils/skillsRegistry";
import { motion, AnimatePresence } from "motion/react";

type AppState = "idle" | "listening" | "processing" | "speaking";

interface ChatMessage {
  id: string;
  sender: "user" | "zoya";
  text: string;
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const safeOpenUrl = (url: string) => {
  try {
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch (err) {
    console.warn("Could not open external link:", err);
  }
};

const safeGetStorage = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSetStorage = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
};

export default function App() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = safeGetStorage("zoya_chat_history");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        console.warn("Failed to parse chat history", e);
      }
    }
    return [];
  });
  
  const [activeView, setActiveView] = useState<"hologram" | "studio">("hologram");
  const [studioInitialTab, setStudioInitialTab] = useState<"music" | "images" | "videos" | "vision" | "history">("images");
  const messagesRef = useRef(messages);
  const liveSessionRef = useRef<LiveSessionManager | null>(null);
  const liveRestartTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesRef.current = messages;
    safeSetStorage("zoya_chat_history", JSON.stringify(messages.slice(-60)));
  }, [messages]);

  const lastZoyaMessage = messages
    .filter((m) => m.sender === "zoya")
    .map((m) => m.text)
    .pop();

  const [isMuted, setIsMuted] = useState(false);
  const [pitch, setPitch] = useState<number>(() => {
    const saved = safeGetStorage("zoya_voice_pitch");
    const parsed = saved ? parseFloat(saved) : NaN;
    return Number.isFinite(parsed) && parsed >= 0.7 && parsed <= 1.4 ? parsed : 1.02;
  });
  const [voiceName, setVoiceName] = useState<string>(() => {
    const migrated = safeGetStorage("zoya_voice_preset_v2");
    if (!migrated) {
      safeSetStorage("zoya_voice_preset_v2", "true");
      safeSetStorage("zoya_voice_name", "Aoede");
      return "Aoede";
    }
    return safeGetStorage("zoya_voice_name") || "Aoede";
  });
  const [sassyLevel, setSassyLevel] = useState<string>(() => {
    return safeGetStorage("zoya_sassy_level") || "girlfriend";
  });

  // Age 18+ Verification via Aadhaar Card
  const [showAadhaarModal, setShowAadhaarModal] = useState(false);
  const [isAadhaarVerified, setIsAadhaarVerified] = useState<boolean>(() => {
    return safeGetStorage("zoya_aadhaar_verified") === "true";
  });
  const [verifiedAadhaarData, setVerifiedAadhaarData] = useState<{
    maskedAadhaar?: string;
    age?: number;
    dob?: string;
    name?: string;
  } | null>(() => {
    const verified = safeGetStorage("zoya_aadhaar_verified") === "true";
    if (!verified) return null;
    return {
      maskedAadhaar: safeGetStorage("zoya_verified_masked_aadhaar") || undefined,
      age: safeGetStorage("zoya_verified_age") ? parseInt(safeGetStorage("zoya_verified_age")!, 10) : undefined,
      name: safeGetStorage("zoya_verified_name") || undefined,
      dob: safeGetStorage("zoya_verified_dob") || undefined,
    };
  });

  // Default mode is Language Coaching only; Girlfriend mode can only be active if 18+ Aadhaar verified
  const [girlfriendMode, setGirlfriendMode] = useState<boolean>(() => {
    const isVerified = safeGetStorage("zoya_aadhaar_verified") === "true";
    if (!isVerified) return false;
    return safeGetStorage("zoya_girlfriend_mode") === "true";
  });

  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showServicesModal, setShowServicesModal] = useState(false);
  const [showOtherOptionsModal, setShowOtherOptionsModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [currentCustomer, setCurrentCustomer] = useState<CustomerProfile | null>(null);
  const [showCustomerAuthModal, setShowCustomerAuthModal] = useState(false);
  const [showSkillsModal, setShowSkillsModal] = useState(false);
  const [showLearningGamesModal, setShowLearningGamesModal] = useState(false);
  const [activeSkillsCount, setActiveSkillsCount] = useState<number>(() =>
    getStoredSkills().filter((s) => s.installed && s.isActive).length
  );

  // 15-Minute Guest Trial State & Enforcement
  const GUEST_TRIAL_DURATION_SEC = 15 * 60; // 15 minutes = 900 seconds
  const [isGuest, setIsGuest] = useState<boolean>(() => {
    return safeGetStorage("zoya_is_guest") === "true";
  });
  const [isTrialExpired, setIsTrialExpired] = useState<boolean>(() => {
    if (safeGetStorage("zoya_is_guest") !== "true") return false;
    const startStr = safeGetStorage("zoya_guest_trial_start");
    if (!startStr) return false;
    const startTime = parseInt(startStr, 10);
    return Date.now() - startTime >= GUEST_TRIAL_DURATION_SEC * 1000;
  });
  const [guestSecondsLeft, setGuestSecondsLeft] = useState<number>(() => {
    if (safeGetStorage("zoya_is_guest") !== "true") return GUEST_TRIAL_DURATION_SEC;
    const startStr = safeGetStorage("zoya_guest_trial_start");
    if (!startStr) return GUEST_TRIAL_DURATION_SEC;
    const elapsedSec = Math.floor((Date.now() - parseInt(startStr, 10)) / 1000);
    return Math.max(0, GUEST_TRIAL_DURATION_SEC - elapsedSec);
  });

  // Guest 15-minute trial countdown tick
  useEffect(() => {
    if (!isGuest || isTrialExpired || (currentCustomer && !currentCustomer.isGuest)) return;

    const checkTimer = () => {
      const startStr = safeGetStorage("zoya_guest_trial_start");
      if (!startStr) return;
      const elapsedSec = Math.floor((Date.now() - parseInt(startStr, 10)) / 1000);
      const remaining = Math.max(0, GUEST_TRIAL_DURATION_SEC - elapsedSec);
      setGuestSecondsLeft(remaining);

      if (remaining <= 0) {
        setIsTrialExpired(true);
        safeSetStorage("zoya_guest_trial_expired", "true");
        clearPendingLiveRestart();

        // Stop live audio cleanly if active
        if (liveSessionRef.current) {
          const activeSession = liveSessionRef.current;
          liveSessionRef.current = null;
          activeSession.onClose = () => {};
          activeSession.stop();
          setIsSessionActive(false);
          setAppState("idle");
        }

        // Open modal asking customer to log in with phone number
        setShowCustomerAuthModal(true);
      }
    };

    checkTimer();
    const interval = setInterval(checkTimer, 1000);
    return () => clearInterval(interval);
  }, [isGuest, isTrialExpired, currentCustomer]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const profile = await getCustomerProfile(user.uid);
          if (!active) return;
          if (profile) {
            setCurrentCustomer(profile);
            if (profile.isGuest) {
              setIsGuest(true);
            } else if (profile.phoneVerified || profile.email) {
              setIsGuest(false);
              setIsTrialExpired(false);
            }
            if (profile.aadhaarVerified) {
              setIsAadhaarVerified(true);
              setVerifiedAadhaarData({
                maskedAadhaar: profile.maskedAadhaar,
                age: profile.age,
                dob: profile.dob,
              });
              safeSetStorage("zoya_aadhaar_verified", "true");
              if (profile.maskedAadhaar) safeSetStorage("zoya_verified_masked_aadhaar", profile.maskedAadhaar);
              if (profile.age) safeSetStorage("zoya_verified_age", String(profile.age));
              if (profile.dob) safeSetStorage("zoya_verified_dob", profile.dob);
            }
          } else {
            // Avoid overwriting a richer profile set directly by CustomerAuthModal during registration/guest login
            setCurrentCustomer((prev) =>
              prev && prev.id === user.uid
                ? prev
                : {
                    id: user.uid,
                    name: user.displayName || user.email?.split("@")[0] || "Customer",
                    email: user.email || "",
                    role: "customer",
                  }
            );
          }
        } catch (err) {
          console.warn("Could not fetch customer profile on auth change:", err);
        }
      } else {
        setCurrentCustomer(null);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const [currentAction, setCurrentAction] = useState<BodyAction>("idle_breath");
  const [currentExpression, setCurrentExpression] = useState<FacialExpression>("neutral");
  const [autoWordSync, setAutoWordSync] = useState(true);
  const [modelView, setModelView] = useState<"widescreen">("widescreen");
  const [wardrobe, setWardrobe] = useState<"modern_fusion" | "royal_saree">("modern_fusion");
  const [audioLevel, setAudioLevel] = useState(0);

  useEffect(() => {
    setAudioLevelListener((lvl) => setAudioLevel(lvl));
    return () => setAudioLevelListener(null);
  }, []);

  useEffect(() => {
    if (liveSessionRef.current) {
      liveSessionRef.current.isMuted = isMuted;
    }
  }, [isMuted]);

  useEffect(() => {
    if (liveSessionRef.current) {
      liveSessionRef.current.voicePitch = pitch;
    }
  }, [pitch]);

  const handlePitchChange = (newPitch: number) => {
    setPitch(newPitch);
    safeSetStorage("zoya_voice_pitch", newPitch.toString());
    if (liveSessionRef.current) {
      liveSessionRef.current.voicePitch = newPitch;
    }
  };

  const clearPendingLiveRestart = () => {
    if (liveRestartTimeoutRef.current) {
      clearTimeout(liveRestartTimeoutRef.current);
      liveRestartTimeoutRef.current = null;
    }
  };

  const createConfiguredLiveSession = (
    customer: CustomerProfile | null
  ): LiveSessionManager => {
    const session = new LiveSessionManager();
    session.isMuted = isMuted;
    session.voicePitch = pitch;
    liveSessionRef.current = session;

    let activeUserTurnId: string | null = null;
    let activeUserTurnText = "";
    let activeZoyaTurnId: string | null = null;
    let activeZoyaTurnText = "";

    const flushTurnInquiry = () => {
      if (customer?.id && activeZoyaTurnText.trim()) {
        const queryText =
          activeUserTurnText.trim() ||
          messagesRef.current.filter((m) => m.sender === "user").pop()?.text ||
          "Voice assistance inquiry";
        saveCustomerInquiry(customer.id, {
          customerName: customer.name,
          query: queryText,
          response: activeZoyaTurnText.trim(),
        }).catch(() => {});
      }
      activeUserTurnId = null;
      activeUserTurnText = "";
      activeZoyaTurnId = null;
      activeZoyaTurnText = "";
    };

    session.onStateChange = (state) => {
      setAppState(state);
    };

    session.onMessage = (sender, text, meta) => {
      if (meta?.turnComplete) {
        flushTurnInquiry();
        return;
      }
      if (!text) return;

      if (meta?.isChunk) {
        if (sender === "user") {
          activeUserTurnText += text;
          if (!activeUserTurnId) {
            const newId = `${Date.now()}-user-live`;
            activeUserTurnId = newId;
            setMessages((prev) => [...prev, { id: newId, sender: "user", text }]);
          } else {
            const targetId = activeUserTurnId;
            setMessages((prev) =>
              prev.map((m) => (m.id === targetId ? { ...m, text: m.text + text } : m))
            );
          }
        } else {
          activeZoyaTurnText += text;
          if (!activeZoyaTurnId) {
            const newId = `${Date.now()}-zoya-live`;
            activeZoyaTurnId = newId;
            setMessages((prev) => [...prev, { id: newId, sender: "zoya", text }]);
          } else {
            const targetId = activeZoyaTurnId;
            setMessages((prev) =>
              prev.map((m) => (m.id === targetId ? { ...m, text: m.text + text } : m))
            );
          }
        }
        return;
      }

      setMessages((prev) => [...prev, { id: `${Date.now()}-${sender}`, sender, text }]);
      if (sender === "zoya" && customer?.id) {
        const lastUserMsg =
          activeUserTurnText.trim() ||
          messagesRef.current.filter((m) => m.sender === "user").pop()?.text ||
          "Voice assistance inquiry";
        saveCustomerInquiry(customer.id, {
          customerName: customer.name,
          query: lastUserMsg,
          response: text,
        }).catch(() => {});
      }
    };

    session.onError = (errorMsg) => {
      console.warn("[Live Session Error]", errorMsg);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-live-err`,
          sender: "zoya",
          text: "Sorry, there was a brief issue with the live voice connection. You can type a message or try the microphone again.",
        },
      ]);
      setAppState("idle");
    };

    session.onCommand = (url) => {
      setTimeout(() => {
        safeOpenUrl(url);
      }, 1000);
    };

    session.onClose = () => {
      flushTurnInquiry();
      if (liveSessionRef.current === session) {
        liveSessionRef.current = null;
        setIsSessionActive(false);
        setAppState("idle");
      }
    };

    return session;
  };

  const restartLiveSession = (nextPersonaMode: "girlfriend" | "language_coach", nextVoiceName: string) => {
    clearPendingLiveRestart();
    if (liveSessionRef.current) {
      const oldSession = liveSessionRef.current;
      liveSessionRef.current = null;
      oldSession.onClose = () => {};
      oldSession.stop();
    }
    liveRestartTimeoutRef.current = setTimeout(() => {
      liveRestartTimeoutRef.current = null;
      const nextSession = createConfiguredLiveSession(currentCustomer);
      nextSession
        .start(currentCustomer?.name, currentCustomer?.role, nextPersonaMode, nextVoiceName)
        .catch(() => {
          if (liveSessionRef.current === nextSession) {
            liveSessionRef.current = null;
          }
          setIsSessionActive(false);
          setAppState("idle");
        });
    }, 300);
  };

  const handleVoiceNameChange = (newVoice: string) => {
    setVoiceName(newVoice);
    safeSetStorage("zoya_voice_name", newVoice);

    if (isSessionActive && (liveSessionRef.current || liveRestartTimeoutRef.current)) {
      restartLiveSession(girlfriendMode ? "girlfriend" : "language_coach", newVoice);
    }
  };

  const handleSassyLevelChange = (newLevel: string) => {
    setSassyLevel(newLevel);
    safeSetStorage("zoya_sassy_level", newLevel);
  };

  const toggleGirlfriendMode = () => {
    // If attempting to activate Girlfriend Mode without 18+ Aadhaar verification, gate access
    if (!girlfriendMode) {
      if (!isAadhaarVerified) {
        setShowAadhaarModal(true);
        const warningMsg = "🔒 Girlfriend Mode is protected by Age 18+ Verification. Please verify your Government of India Aadhaar card to unlock.";
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString() + "-gate",
            sender: "zoya",
            text: warningMsg,
          },
        ]);
        return;
      }

      setGirlfriendMode(true);
      safeSetStorage("zoya_girlfriend_mode", "true");

      const notification = "Girlfriend Mode is now active! Hey love, I'm always here for you. 💕";
      handleFeedZoyaMessage(
        notification,
        "गर्लफ्रेंड मोड एक्टिव हो गया! अरे जान, मैं हमेशा तुम्हारे साथ हूँ।"
      );

      if (isSessionActive && (liveSessionRef.current || liveRestartTimeoutRef.current)) {
        restartLiveSession("girlfriend", voiceName);
      }
    } else {
      // Deactivating Girlfriend Mode switches back to Language Coaching Mode (Default)
      setGirlfriendMode(false);
      safeSetStorage("zoya_girlfriend_mode", "false");

      const notification = "Language Coaching Mode is active! Let's practice together.";
      handleFeedZoyaMessage(
        notification,
        "लैंग्वेज कोचिंग मोड सक्रिय है! चलिए हिंदी में बातचीत और अभ्यास शुरू करते हैं।"
      );

      if (isSessionActive && (liveSessionRef.current || liveRestartTimeoutRef.current)) {
        restartLiveSession("language_coach", voiceName);
      }
    }
  };

  const handleVerificationSuccess = async (data: {
    maskedAadhaar: string;
    age: number;
    name?: string;
    dob?: string;
  }) => {
    setIsAadhaarVerified(true);
    setVerifiedAadhaarData(data);
    safeSetStorage("zoya_aadhaar_verified", "true");
    safeSetStorage("zoya_verified_masked_aadhaar", data.maskedAadhaar);
    safeSetStorage("zoya_verified_age", String(data.age));
    if (data.name) safeSetStorage("zoya_verified_name", data.name);
    if (data.dob) safeSetStorage("zoya_verified_dob", data.dob);

    if (currentCustomer?.id) {
      try {
        await updateCustomerAadhaarVerification(currentCustomer.id, {
          maskedAadhaar: data.maskedAadhaar,
          age: data.age,
          dob: data.dob,
        });
        setCurrentCustomer((prev) =>
          prev
            ? {
                ...prev,
                aadhaarVerified: true,
                aadhaarVerifiedAt: new Date().toISOString(),
                maskedAadhaar: data.maskedAadhaar,
                age: data.age,
                dob: data.dob,
              }
            : null
        );
      } catch (err) {
        console.warn("Could not sync Aadhaar status with customer profile:", err);
      }
    }

    // Automatically enable Girlfriend Mode once verified
    setGirlfriendMode(true);
    safeSetStorage("zoya_girlfriend_mode", "true");

    const welcomeMsg = `Age 18+ verified successfully with Aadhaar (${data.maskedAadhaar})! Girlfriend Mode is now unlocked. Hey love, I'm all yours! 💕`;
    const welcomeHindi = `आधार वेरिफ़िकेशन पूरा हो गया है और गर्लफ्रेंड मोड अब अनलॉक है! अरे जान, अब मैं सिर्फ तुम्हारी हूँ!`;
    handleFeedZoyaMessage(welcomeMsg, welcomeHindi);

    if (isSessionActive && (liveSessionRef.current || liveRestartTimeoutRef.current)) {
      restartLiveSession("girlfriend", voiceName);
    }
  };

  const [showTextInput, setShowTextInput] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [isSessionActive, setIsSessionActive] = useState(false);

  // Auto-hide all icons after 2 minutes of app opening / user inactivity
  const [areIconsVisible, setAreIconsVisible] = useState(true);
  const autoHideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetAutoHideTimer = useCallback(() => {
    setAreIconsVisible(true);
    if (autoHideTimeoutRef.current) {
      clearTimeout(autoHideTimeoutRef.current);
    }
    // 2 minutes = 120,000 milliseconds
    autoHideTimeoutRef.current = setTimeout(() => {
      // Don't auto-hide if any modal or input drawer is actively open
      if (
        !showSettingsModal &&
        !showServicesModal &&
        !showOtherOptionsModal &&
        !showInstallModal &&
        !showPermissionModal &&
        !showCustomerAuthModal &&
        !showSkillsModal &&
        !showLearningGamesModal &&
        !showAadhaarModal &&
        !showTextInput
      ) {
        setAreIconsVisible(false);
      }
    }, 120000);
  }, [
    showSettingsModal,
    showServicesModal,
    showOtherOptionsModal,
    showInstallModal,
    showPermissionModal,
    showCustomerAuthModal,
    showSkillsModal,
    showLearningGamesModal,
    showAadhaarModal,
    showTextInput,
  ]);

  useEffect(() => {
    resetAutoHideTimer();

    const handleUserInteraction = () => {
      resetAutoHideTimer();
    };

    window.addEventListener("mousemove", handleUserInteraction, { passive: true });
    window.addEventListener("mousedown", handleUserInteraction, { passive: true });
    window.addEventListener("touchstart", handleUserInteraction, { passive: true });
    window.addEventListener("keydown", handleUserInteraction, { passive: true });

    return () => {
      if (autoHideTimeoutRef.current) {
        clearTimeout(autoHideTimeoutRef.current);
      }
      window.removeEventListener("mousemove", handleUserInteraction);
      window.removeEventListener("mousedown", handleUserInteraction);
      window.removeEventListener("touchstart", handleUserInteraction);
      window.removeEventListener("keydown", handleUserInteraction);
    };
  }, [resetAutoHideTimer]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, appState]);

  const handleTextCommand = useCallback(async (finalTranscript: string) => {
    if (!finalTranscript.trim()) {
      setAppState("idle");
      return;
    }

    if (isTrialExpired) {
      setShowCustomerAuthModal(true);
      handleFeedZoyaMessage(
        "Your 15-minute guest trial has ended! Please log in with your phone number to continue enjoying Zoya.",
        "आपका 15 मिनट का गेस्ट ट्रायल समाप्त हो गया है! कृपया आगे जारी रखने के लिए अपना फ़ोन नंबर लॉग इन करें।"
      );
      return;
    }

    setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "user", text: finalTranscript }]);
    
    // If live session is active, send text through it
    if (isSessionActive && liveSessionRef.current) {
      liveSessionRef.current.sendText(finalTranscript);
      return;
    }

    setAppState("processing");

    try {
      const personaMode = girlfriendMode ? "girlfriend" : "language_coach";

      // 1. Check for real server-side service dispatch (WhatsApp, Calls, Gmail, YouTube, Instagram)
      const serviceResult = await executeServerCommand(
        finalTranscript,
        currentCustomer?.name,
        currentCustomer?.role,
        personaMode,
        isAadhaarVerified
      );

      let responseText = "";

      if (serviceResult.requireAadhaarVerification) {
        setShowAadhaarModal(true);
        responseText =
          serviceResult.zoyaSass ||
          "Girlfriend Mode is protected by Age 18+ Verification. Please verify your Aadhaar card to unlock! Opening verification portal now.";
        const spokenText =
          serviceResult.spokenHindi ||
          "गर्लफ्रेंड मोड अनलॉक करने के लिए आधार कार्ड से उम्र वेरिफ़ाई करना ज़रूरी है। कृपया वेरिफ़िकेशन पूरा करें।";
        setMessages((prev) => [
          ...prev,
          { id: Date.now().toString() + "-z", sender: "zoya", text: responseText },
        ]);

        if (!isMuted) {
          setAppState("speaking");
          const audioBase64 = await getZoyaAudio(spokenText, voiceName, "language_coach");
          if (audioBase64) {
            await playPCM(audioBase64, pitch);
          } else {
            await speakFallback(spokenText, pitch);
          }
        }
        return;
      }

      if (serviceResult.isServiceAction) {
        responseText = serviceResult.zoyaSass || serviceResult.error || "Action executed!";
        const spokenText = serviceResult.spokenHindi || responseText;
        setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "zoya", text: responseText }]);

        if (!isMuted) {
          setAppState("speaking");
          const audioBase64 = await getZoyaAudio(spokenText, voiceName, personaMode);
          if (audioBase64) {
            await playPCM(audioBase64, pitch);
          } else {
            await speakFallback(spokenText, pitch);
          }
        }

        if (serviceResult.fallbackUrl) {
          setTimeout(() => {
            safeOpenUrl(serviceResult.fallbackUrl!);
          }, 1500);
        }
      } else {
        // 2. General Chit-Chat / Language Coaching / Customer Assistance via Gemini
        const response = await getZoyaResponse(
          finalTranscript,
          messagesRef.current,
          "search",
          undefined,
          undefined,
          currentCustomer?.name,
          currentCustomer?.role,
          personaMode
        );
        responseText = response.text;
        const spokenText = response.spokenText || response.text;
        setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "zoya", text: responseText }]);

        // If customer is logged in, record assistance inquiry to Firestore
        if (currentCustomer?.id) {
          saveCustomerInquiry(currentCustomer.id, {
            customerName: currentCustomer.name,
            query: finalTranscript,
            response: responseText,
          }).catch((e) => console.warn("Could not save customer inquiry:", e));
        }

        if (!isMuted) {
          setAppState("speaking");
          const audioBase64 = await getZoyaAudio(spokenText, voiceName, personaMode);
          if (audioBase64) {
            await playPCM(audioBase64, pitch);
          } else {
            await speakFallback(spokenText, pitch);
          }
        }
      }
    } catch (err) {
      console.warn("Command handling error:", err);
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString() + "-err", sender: "zoya", text: "Sorry, something went wrong while processing that. Please try again!" },
      ]);
    } finally {
      setAppState("idle");
    }
  }, [isMuted, isSessionActive, pitch, voiceName, currentCustomer, girlfriendMode, isAadhaarVerified, isTrialExpired]);

  // Display English text in chat/subtitles while always speaking Hindi aloud
  const handleFeedZoyaMessage = async (displayMessage: string, spokenMessage?: string) => {
    setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "zoya", text: displayMessage }]);
    try {
      if (!isMuted) {
        setAppState("speaking");
        const personaMode = girlfriendMode ? "girlfriend" : "language_coach";
        const speechText = spokenMessage || displayMessage;
        const audioBase64 = await getZoyaAudio(speechText, voiceName, personaMode);
        if (audioBase64) {
          await playPCM(audioBase64, pitch);
        } else {
          await speakFallback(speechText, pitch);
        }
      }
    } catch (err) {
      console.warn("Vocal playback error:", err);
    } finally {
      setAppState("idle");
    }
  };

  useEffect(() => {
    return () => {
      clearPendingLiveRestart();
      if (liveSessionRef.current) {
        liveSessionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = async () => {
    if (isTrialExpired) {
      setShowCustomerAuthModal(true);
      handleFeedZoyaMessage(
        "Your 15-minute guest trial has ended! Please log in with your phone number to continue talking with Zoya.",
        "आपका 15 मिनट का गेस्ट ट्रायल समाप्त हो गया है! कृपया बात जारी रखने के लिए अपना फ़ोन नंबर लॉग इन करें।"
      );
      return;
    }

    if (isSessionActive) {
      playMicStopChime();
      clearPendingLiveRestart();
      setIsSessionActive(false);
      if (liveSessionRef.current) {
        liveSessionRef.current.stop();
        liveSessionRef.current = null;
      }
      setAppState("idle");
      resetZoyaSession();
    } else {
      try {
        playMicStartChime();
        clearPendingLiveRestart();
        setIsSessionActive(true);
        resetZoyaSession();

        const session = createConfiguredLiveSession(currentCustomer);
        await session.start(
          currentCustomer?.name,
          currentCustomer?.role,
          girlfriendMode ? "girlfriend" : "language_coach",
          voiceName
        );
      } catch (e: any) {
        console.warn("Microphone access unavailable or denied:", e?.message || e);
        if (liveSessionRef.current) {
          liveSessionRef.current.onClose = () => {};
          liveSessionRef.current.stop();
          liveSessionRef.current = null;
        }
        setShowPermissionModal(true);
        setIsSessionActive(false);
        setAppState("idle");
      }
    }
  };

  const handleStartGuestTrial = async (guestName: string) => {
    const cred = await signInAnonymously(auth);
    await updateProfile(cred.user, { displayName: guestName });
    const now = Date.now();
    const guestTrialExpiresAt = new Date(now + GUEST_TRIAL_DURATION_SEC * 1000).toISOString();
    safeSetStorage("zoya_is_guest", "true");
    safeSetStorage("zoya_guest_trial_start", String(now));
    safeSetStorage("zoya_guest_trial_expired", "false");

    const profile = await createOrUpdateCustomerProfile(cred.user.uid, {
      name: guestName,
      isGuest: true,
      role: "customer",
      guestTrialExpiresAt,
    });

    setIsGuest(true);
    setIsTrialExpired(false);
    setGuestSecondsLeft(GUEST_TRIAL_DURATION_SEC);
    setCurrentCustomer(profile);

    handleFeedZoyaMessage(
      `Welcome ${guestName}! Your 15-minute guest trial has started. Let's talk!`,
      `नमस्ते ${guestName}! आपका 15 मिनट का ट्रायल शुरू हो गया है। चलिए हिंदी में बात करते हैं!`
    );
  };

  const handleCustomerLogin = (profile: CustomerProfile) => {
    setCurrentCustomer(profile);
    if (!profile.isGuest) {
      setIsGuest(false);
      setIsTrialExpired(false);
      safeSetStorage("zoya_is_guest", "false");
      safeSetStorage("zoya_guest_trial_expired", "false");
      safeSetStorage("zoya_guest_trial_start", "");
    }
    if (profile.aadhaarVerified) {
      setIsAadhaarVerified(true);
      setVerifiedAadhaarData({
        maskedAadhaar: profile.maskedAadhaar,
        age: profile.age,
        dob: profile.dob,
      });
      safeSetStorage("zoya_aadhaar_verified", "true");
      if (profile.maskedAadhaar) safeSetStorage("zoya_verified_masked_aadhaar", profile.maskedAadhaar);
      if (profile.age) safeSetStorage("zoya_verified_age", String(profile.age));
      if (profile.dob) safeSetStorage("zoya_verified_dob", profile.dob);
    }
    handleFeedZoyaMessage(
      `Welcome to Zoya, ${profile.name}! How can I help you today?`,
      `नमस्ते ${profile.name}! ज़ोया में आपका स्वागत है। बताइए, आज मैं आपकी क्या मदद करूँ?`
    );
  };

  const handleCustomerLogout = () => {
    clearPendingLiveRestart();
    if (liveSessionRef.current) {
      const activeSession = liveSessionRef.current;
      liveSessionRef.current = null;
      activeSession.onClose = () => {};
      activeSession.stop();
    }
    setIsSessionActive(false);
    setAppState("idle");
    setCurrentCustomer(null);
    setIsGuest(false);
    setIsTrialExpired(false);
    setIsAadhaarVerified(false);
    setVerifiedAadhaarData(null);
    setGirlfriendMode(false);
    safeSetStorage("zoya_is_guest", "false");
    safeSetStorage("zoya_guest_trial_expired", "false");
    safeSetStorage("zoya_guest_trial_start", "");
    safeSetStorage("zoya_aadhaar_verified", "false");
    safeSetStorage("zoya_verified_masked_aadhaar", "");
    safeSetStorage("zoya_verified_age", "");
    safeSetStorage("zoya_verified_name", "");
    safeSetStorage("zoya_verified_dob", "");
    safeSetStorage("zoya_girlfriend_mode", "false");
    handleFeedZoyaMessage(
      "You have been signed out. Thank you for talking with Zoya, have a wonderful day!",
      "आप लॉग आउट हो गए हैं। ज़ोया से बात करने के लिए धन्यवाद, आपका दिन शुभ हो!"
    );
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    
    handleTextCommand(textInput);
    setTextInput("");
    setShowTextInput(false);
  };

  return (
    <div className="h-[100dvh] w-screen bg-[#050508] text-white flex flex-col items-center justify-between font-sans relative overflow-hidden m-0 p-0 select-none">
      {showPermissionModal && (
        <PermissionModal 
          onClose={() => setShowPermissionModal(false)}
          onUseTextMode={() => {
            setShowPermissionModal(false);
            setShowTextInput(true);
          }}
          onRetry={() => {
            setShowPermissionModal(false);
            toggleListening();
          }}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          isOpen={showSettingsModal}
          onClose={() => setShowSettingsModal(false)}
          pitch={pitch}
          onPitchChange={handlePitchChange}
          voiceName={voiceName}
          onVoiceNameChange={handleVoiceNameChange}
          sassyLevel={sassyLevel}
          onSassyLevelChange={handleSassyLevelChange}
          girlfriendMode={girlfriendMode}
          onToggleGirlfriendMode={toggleGirlfriendMode}
          isAadhaarVerified={isAadhaarVerified}
          onOpenAadhaarModal={() => setShowAadhaarModal(true)}
        />
      )}

      {showServicesModal && (
        <ServicesModal
          onClose={() => setShowServicesModal(false)}
          onZoyaSpeak={handleFeedZoyaMessage}
          customerName={currentCustomer?.name}
          customerRole={currentCustomer?.role}
          girlfriendMode={girlfriendMode}
          isAadhaarVerified={isAadhaarVerified}
        />
      )}

      {showOtherOptionsModal && (
        <OtherOptionsModal
          isOpen={showOtherOptionsModal}
          onClose={() => setShowOtherOptionsModal(false)}
          currentAction={currentAction}
          onSelectAction={setCurrentAction}
          currentExpression={currentExpression}
          onSelectExpression={setCurrentExpression}
          autoWordSync={autoWordSync}
          onToggleAutoWordSync={() => setAutoWordSync(!autoWordSync)}
          modelView={modelView}
          onSelectModelView={setModelView}
          wardrobe={wardrobe}
          onSelectWardrobe={setWardrobe}
          pitch={pitch}
          onPitchChange={handlePitchChange}
          voiceName={voiceName}
          onVoiceNameChange={handleVoiceNameChange}
          sassyLevel={sassyLevel}
          onSassyLevelChange={handleSassyLevelChange}
          isMuted={isMuted}
          onToggleMute={() => setIsMuted(!isMuted)}
          onClearMemory={() => {
            setMessages([]);
            resetZoyaSession();
          }}
          hasMemory={messages.length > 0}
          onOpenServices={() => {
            setShowOtherOptionsModal(false);
            setShowServicesModal(true);
          }}
          onOpenInstallModal={() => setShowInstallModal(true)}
          onPlayDemoLine={(line, act, expr, spokenLine) => {
            setCurrentAction(act);
            setCurrentExpression(expr);
            handleFeedZoyaMessage(line, spokenLine);
          }}
          girlfriendMode={girlfriendMode}
          onToggleGirlfriendMode={toggleGirlfriendMode}
          isAadhaarVerified={isAadhaarVerified}
          onOpenAadhaarModal={() => setShowAadhaarModal(true)}
        />
      )}

      {showInstallModal && (
        <InstallAppModal
          isOpen={showInstallModal}
          onClose={() => setShowInstallModal(false)}
        />
      )}

      {showCustomerAuthModal && (
        <CustomerAuthModal
          isOpen={showCustomerAuthModal}
          onClose={() => {
            if (!isTrialExpired) setShowCustomerAuthModal(false);
          }}
          currentCustomer={currentCustomer}
          onCustomerLogin={handleCustomerLogin}
          onCustomerLogout={handleCustomerLogout}
          onSelectCustomerPrompt={(prompt) => {
            handleTextCommand(prompt);
          }}
          girlfriendMode={girlfriendMode}
          isAadhaarVerified={isAadhaarVerified}
          onOpenAadhaarModal={() => setShowAadhaarModal(true)}
          verifiedData={verifiedAadhaarData}
          isTrialExpired={isTrialExpired}
          guestTimeLeft={guestSecondsLeft}
          onStartGuestTrial={handleStartGuestTrial}
        />
      )}

      {showLearningGamesModal && (
        <LearningGamesModal
          isOpen={showLearningGamesModal}
          onClose={() => setShowLearningGamesModal(false)}
          customerName={currentCustomer?.name}
          onZoyaSpeak={handleFeedZoyaMessage}
        />
      )}

      {showSkillsModal && (
        <SkillsHubModal
          isOpen={showSkillsModal}
          onClose={() => {
            setShowSkillsModal(false);
            setActiveSkillsCount(getStoredSkills().filter((s) => s.installed && s.isActive).length);
          }}
          onExecutePrompt={(prompt) => {
            handleTextCommand(prompt);
          }}
          onOpenStudio={(tab) => {
            const validTabs = ["music", "images", "videos", "vision", "history"] as const;
            if (tab && validTabs.includes(tab as any)) {
              setStudioInitialTab(tab as (typeof validTabs)[number]);
            }
            setActiveView("studio");
          }}
          onOpenServices={() => {
            setShowServicesModal(true);
          }}
          onOpenCustomerModal={() => {
            setShowCustomerAuthModal(true);
          }}
          onOpenOptions={() => {
            setShowOtherOptionsModal(true);
          }}
        />
      )}

      {/* Aadhaar 18+ Verification Modal */}
      {showAadhaarModal && (
        <AadhaarVerificationModal
          isOpen={showAadhaarModal}
          onClose={() => setShowAadhaarModal(false)}
          onVerified={handleVerificationSuccess}
          currentCustomer={currentCustomer}
          isAlreadyVerified={isAadhaarVerified}
          verifiedData={verifiedAadhaarData}
        />
      )}

      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* 15-Minute Guest Trial Expired Floating Bar */}
      <AnimatePresence>
        {isTrialExpired && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-14 md:top-20 z-45 left-1/2 -translate-x-1/2 w-[92%] max-w-lg p-3 rounded-2xl bg-gradient-to-r from-red-950/95 via-rose-900/90 to-amber-950/95 border border-red-500/60 shadow-[0_10px_35px_rgba(0,0,0,0.8),0_0_20px_rgba(239,68,68,0.3)] backdrop-blur-xl flex items-center justify-between gap-3 text-white text-xs select-none pointer-events-auto"
          >
            <div className="flex items-center gap-2.5">
              <Clock size={18} className="text-red-400 shrink-0 animate-pulse" />
              <div>
                <span className="font-bold text-red-200 block">15-Minute Guest Trial Ended</span>
                <span className="text-amber-200/80 text-[11px]">Please log in with your phone number to continue.</span>
              </div>
            </div>
            <button
              onClick={() => setShowCustomerAuthModal(true)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-serif font-bold text-xs shadow hover:brightness-110 active:scale-95 transition cursor-pointer shrink-0"
            >
              Log In Now
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Upper Header (Floating cleanly over full-screen video, auto-hides after 2 mins) */}
      <motion.header
        initial={{ opacity: 1, y: 0 }}
        animate={{
          opacity: areIconsVisible ? 1 : 0,
          y: areIconsVisible ? 0 : -20,
          pointerEvents: areIconsVisible ? "auto" : "none",
        }}
        transition={{ duration: 0.45, ease: "easeInOut" }}
        className="absolute top-0 left-0 w-full flex justify-between items-center z-40 px-3.5 py-3 md:px-8 md:py-5"
      >
        {/* Brand identity - Official Logo & Creator attribution */}
        <div className="flex items-center gap-2.5 md:gap-3.5">
          <div className="relative">
            <img
              src="/assets/aistudio/1_d895c6a4.png"
              alt="Zoya - Royal AI"
              className="h-10 md:h-12 w-auto object-contain rounded-xl shadow-[0_0_15px_rgba(245,158,11,0.25)] border border-amber-400/40 hover:border-amber-300 transition-all select-none cursor-pointer"
              onClick={() => setActiveView("hologram")}
              title="Zoya - Created & Designed by Abhishek Angur"
              loading="eager"
              referrerPolicy="no-referrer"
            />
            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-gradient-to-tr from-amber-600 to-yellow-400 flex items-center justify-center shadow-md">
              <Crown size={10} className="text-black fill-current" />
            </span>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-sm md:text-base font-serif font-bold tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-300 to-yellow-500 drop-shadow">
                Zoya AI
              </span>
              <span className="text-[9px] uppercase tracking-widest font-mono text-amber-400/80 px-1.5 py-0.2 rounded border border-amber-400/30 bg-amber-400/10 hidden sm:inline">
                Royal Edition
              </span>
            </div>
            <span className="text-[10px] md:text-[11px] text-amber-200/80 font-medium tracking-wide flex items-center gap-1">
              {girlfriendMode ? (
                <>
                  <Heart size={10} className="text-rose-400 fill-rose-400" />
                  <span>
                    {currentCustomer && currentCustomer.role !== "creator"
                      ? `Royal Girlfriend to ${currentCustomer.name}`
                      : "Abhishek Angur's Royal Girlfriend"}
                  </span>
                </>
              ) : (
                <>
                  <Crown size={10} className="text-amber-400" />
                  <span>
                    {currentCustomer
                      ? `Language Coach to ${currentCustomer.name}`
                      : "Royal Language Coach"}
                  </span>
                </>
              )}
            </span>
          </div>
        </div>

        {/* View Switch (Voice Call / Studio) - Centered & Tablet/PC Optimized */}
        <div className="hidden md:flex items-center gap-3">
          <div className="flex bg-black/75 border border-amber-400/30 rounded-full p-1 shadow-[0_4px_25px_rgba(0,0,0,0.7)] backdrop-blur-2xl">
            <button
              onClick={() => setActiveView("hologram")}
              className={`px-4 py-1.5 md:px-5 md:py-2 rounded-full text-xs font-serif font-medium tracking-wide transition-all cursor-pointer ${
                activeView === "hologram"
                  ? "bg-gradient-to-r from-amber-500/30 via-yellow-500/20 to-amber-600/30 border border-amber-400/50 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.25)]"
                  : "text-white/60 hover:text-amber-200"
              }`}
            >
              Voice Call
            </button>
            <button
              onClick={() => setActiveView("studio")}
              className={`px-4 py-1.5 md:px-5 md:py-2 rounded-full text-xs font-serif font-medium tracking-wide transition-all flex items-center gap-1.5 cursor-pointer ${
                activeView === "studio"
                  ? "bg-gradient-to-r from-amber-500/30 via-yellow-500/20 to-amber-600/30 border border-amber-400/50 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.25)]"
                  : "text-white/60 hover:text-amber-200"
              }`}
            >
              <Sparkles size={13} className={activeView === "studio" ? "text-amber-400" : "text-white/60"} />
              <span>Studio</span>
            </button>
          </div>
        </div>

        {/* Header Controls: Mobile-adapted & Royal-styled Buttons */}
        <div className="flex items-center gap-1.5 md:gap-2.5">
          {/* Girlfriend Mode Active / Deactive Toggle Button */}
          <button
            onClick={toggleGirlfriendMode}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 md:px-3.5 md:py-2 rounded-full border text-xs font-serif font-medium cursor-pointer shadow-md transition-all active:scale-95 backdrop-blur-xl ${
              girlfriendMode
                ? "bg-gradient-to-r from-rose-950/80 via-pink-900/60 to-rose-950/80 border-rose-400/70 text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.35)] hover:border-rose-300"
                : "bg-gradient-to-r from-amber-950/40 via-black/80 to-black/80 border-amber-400/40 text-amber-200/90 hover:text-amber-100 hover:border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.15)]"
            }`}
            title={
              girlfriendMode
                ? "Girlfriend Mode is ACTIVE (18+ Verified). Click to deactivate and switch to Language Coaching Mode."
                : isAadhaarVerified
                ? "Default Mode: Language Coaching. Click to activate Girlfriend Mode (18+ Verified)."
                : "Default Mode: Language Coaching. Requires 18+ Aadhaar verification to unlock Girlfriend Mode."
            }
          >
            {girlfriendMode ? (
              <>
                <Heart size={13} className="text-rose-400 fill-rose-400 animate-pulse shrink-0" />
                <span className="font-semibold text-rose-100">GF: ON</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-0.5">
                  <ShieldCheck size={9} /> 18+
                </span>
                <span className="hidden xl:inline text-[10px] text-rose-300/80 font-sans">
                  (Deactivate)
                </span>
              </>
            ) : (
              <>
                <Sparkles size={12} className="text-amber-400 shrink-0" />
                <span className="font-medium text-amber-200">Coach Mode</span>
                {isAadhaarVerified ? (
                  <span className="text-[10px] text-emerald-300/90 font-sans flex items-center gap-0.5 bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.2 rounded-full">
                    <ShieldCheck size={9} /> 18+ Ready
                  </span>
                ) : (
                  <span className="text-[10px] text-amber-300/90 font-sans flex items-center gap-0.5 bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.2 rounded-full">
                    <Lock size={9} /> 18+ Aadhaar
                  </span>
                )}
              </>
            )}
          </button>

          {/* Phone Login & Guest Trial Status (Replaced Client Access) */}
          {!currentCustomer ? (
            <button
              onClick={() => setShowCustomerAuthModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 md:px-4 md:py-2 rounded-full border border-amber-400/50 bg-gradient-to-r from-amber-600/30 via-yellow-500/20 to-amber-700/30 text-amber-200 hover:text-white hover:border-amber-300 text-xs font-serif font-medium cursor-pointer shadow-[0_0_15px_rgba(245,158,11,0.25)] transition-all active:scale-95 backdrop-blur-xl"
              title="Log in with Phone Number or Try 15-Min Guest Trial"
            >
              <LogIn size={13} className="text-amber-400" />
              <span>Log In</span>
            </button>
          ) : currentCustomer.isGuest ? (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowCustomerAuthModal(true)}
                className={`flex items-center gap-1 px-2.5 py-1.5 md:px-3 md:py-2 rounded-full border text-xs font-serif font-medium cursor-pointer transition-all active:scale-95 backdrop-blur-xl ${
                  isTrialExpired
                    ? "bg-red-950/80 border-red-500/80 text-red-200 shadow-[0_0_15px_rgba(239,68,68,0.4)] animate-pulse"
                    : guestSecondsLeft <= 120
                    ? "bg-amber-950/80 border-amber-400/80 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                    : "bg-black/70 border-amber-400/40 text-amber-200"
                }`}
                title={isTrialExpired ? "Guest trial ended - click to log in with phone" : "Guest Trial Active - click to view or log in"}
              >
                <Clock size={12} className={isTrialExpired ? "text-red-400 animate-pulse" : "text-amber-400"} />
                <span className="max-w-[65px] truncate font-medium">{currentCustomer.name}</span>
                <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded border ${
                  isTrialExpired
                    ? "bg-red-500/30 border-red-500/50 text-red-200 font-bold"
                    : "bg-amber-400/20 border-amber-400/40 text-amber-200"
                }`}>
                  {isTrialExpired
                    ? "Expired"
                    : `${Math.floor(guestSecondsLeft / 60)}:${(guestSecondsLeft % 60).toString().padStart(2, "0")}`}
                </span>
              </button>
              <button
                onClick={() => setShowCustomerAuthModal(true)}
                className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-600 to-yellow-500 text-slate-950 text-xs font-serif font-bold shadow-md hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                title="Verify Phone Number to Log In"
              >
                <Phone size={11} />
                <span>Log In</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowCustomerAuthModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 md:px-4 md:py-2 rounded-full border border-amber-400/60 bg-gradient-to-r from-amber-950/60 via-purple-950/40 to-black/80 text-amber-200 hover:border-amber-300 text-xs font-serif font-medium cursor-pointer shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all active:scale-95 backdrop-blur-xl"
              title={`User Profile: ${currentCustomer.name}`}
            >
              <UserIcon size={13} className="text-amber-400" />
              <span className="max-w-[75px] sm:max-w-[120px] md:max-w-[140px] truncate">
                {currentCustomer.name || currentCustomer.phoneNumber || "My Account"}
              </span>
            </button>
          )}

          {/* Quick Visibility Toggle */}
          <button
            onClick={() => setAreIconsVisible(false)}
            className="p-2 md:p-2.5 rounded-full bg-black/60 hover:bg-black/80 border border-amber-400/30 text-amber-200/80 hover:text-amber-100 hover:border-amber-400 shadow-md transition-all cursor-pointer backdrop-blur-xl"
            title="Hide all icons (Auto-hides after 2 mins)"
          >
            <EyeOff size={15} />
          </button>

          {/* In-App PWA Install / Download App Button */}
          <PWAInstallButton onOpenModal={() => setShowInstallModal(true)} />

          {/* Audio Mute Button */}
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 md:p-2.5 rounded-full bg-black/60 hover:bg-black/80 border border-amber-400/30 text-amber-200/80 hover:text-amber-100 hover:border-amber-400 shadow-md transition-all cursor-pointer backdrop-blur-xl"
            title={isMuted ? "Unmute royal vocal audio" : "Mute royal vocal audio"}
          >
            {isMuted ? (
              <VolumeX size={15} className="text-rose-400" />
            ) : (
              <Volume2 size={15} className="text-amber-400" />
            )}
          </button>

          {/* Royal Skills Hub Button */}
          <button
            onClick={() => setShowSkillsModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 md:px-3.5 md:py-2 rounded-full bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-600/25 hover:from-amber-500/35 hover:to-amber-600/35 text-amber-200 border border-amber-400/40 shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all cursor-pointer group backdrop-blur-xl active:scale-95"
            title={`Open Royal Skills Hub (${activeSkillsCount} active skills)`}
          >
            <Zap size={14} className="text-amber-400 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-serif font-medium">Skills</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 hidden sm:inline">
              {activeSkillsCount}
            </span>
          </button>

          {/* Royal Settings / Options Button */}
          <button
            onClick={() => setShowOtherOptionsModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 md:px-3.5 md:py-2 rounded-full bg-gradient-to-r from-amber-950/40 via-black/80 to-amber-950/30 hover:bg-black/90 text-amber-200 border border-amber-400/35 hover:border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.15)] transition-all cursor-pointer group backdrop-blur-xl"
            title="Open Royal Settings & Voice Options"
          >
            <SlidersHorizontal size={14} className="text-amber-400 group-hover:rotate-45 transition-transform" />
            <span className="text-xs font-serif font-medium hidden sm:inline">Settings</span>
          </button>
        </div>
      </motion.header>

      {/* Primary Dynamic Content Frame */}
      {activeView === "hologram" ? (
        <div className="absolute inset-0 w-full h-full overflow-hidden z-0 pointer-events-auto">
          <ZoyaAvatar 
            state={appState} 
            lastZoyaMessage={lastZoyaMessage}
            isMuted={isMuted}
            pitch={pitch}
            audioLevel={audioLevel}
          />
        </div>
      ) : (
        <div className="flex-1 w-full h-full pt-20 pb-36 px-4 relative flex items-center justify-center z-30 overflow-y-auto">
          <motion.div
            key="s_creator"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full h-full py-4 z-30"
          >
            <CreatorStudio initialTab={studioInitialTab} onFeedZoyaMessage={handleFeedZoyaMessage} />
          </motion.div>
        </div>
      )}

      {/* Bottom control docks (Auto-hides after 2 mins of app opening / user inactivity) */}
      {activeView === "hologram" && (
        <motion.footer
          initial={{ opacity: 1, y: 0 }}
          animate={{
            opacity: areIconsVisible ? 1 : 0,
            y: areIconsVisible ? 0 : 25,
            pointerEvents: areIconsVisible ? "auto" : "none",
          }}
          transition={{ duration: 0.45, ease: "easeInOut" }}
          className="absolute bottom-0 left-0 w-full flex flex-col items-center justify-center pb-4 sm:pb-6 md:pb-8 z-40 shrink-0 gap-2.5 px-3 md:px-4"
        >
          {/* Royal Text Input Drawer */}
          <AnimatePresence>
            {showTextInput && (
              <motion.form 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 15 }}
                onSubmit={handleTextSubmit}
                className="w-full max-w-md md:max-w-xl flex items-center gap-2 bg-gradient-to-r from-[#141120]/98 via-[#0b0a13]/98 to-[#141120]/98 border border-amber-400/40 rounded-full p-2 pl-4 md:pl-5 backdrop-blur-2xl shadow-[0_12px_40px_rgba(0,0,0,0.9),0_0_20px_rgba(245,158,11,0.2)] mb-2 pointer-events-auto"
              >
                <input 
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={
                    girlfriendMode
                      ? (currentCustomer ? `${currentCustomer.name}, chat with your girlfriend Zoya...` : "Chat with your girlfriend Zoya...")
                      : (currentCustomer ? `${currentCustomer.name}, ask or talk to Zoya...` : "Ask or talk to Zoya...")
                  }
                  className="flex-1 bg-transparent border-none outline-none text-amber-100 placeholder:text-amber-200/40 text-xs md:text-sm focus:ring-0"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowTextInput(false)}
                  className="p-1.5 text-amber-200/50 hover:text-amber-100 transition-colors cursor-pointer"
                  title="Close input"
                >
                  <X size={16} />
                </button>
                <button 
                  type="submit"
                  disabled={!textInput.trim()}
                  className="p-2.5 rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 font-bold hover:brightness-110 disabled:opacity-40 transition-all cursor-pointer shadow-[0_0_15px_rgba(245,158,11,0.4)] active:scale-95"
                  title="Send message"
                >
                  <Send size={15} />
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Royal Mode Badge & Coach Games / Skills Quick Switcher (Mobile & PC) */}
          <div className="flex flex-wrap justify-center items-center gap-2 mb-1 pointer-events-auto select-none">
            <button
              onClick={toggleGirlfriendMode}
              className={`px-3.5 py-1 rounded-full text-[11px] font-serif border flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer backdrop-blur-md ${
                girlfriendMode
                  ? "bg-gradient-to-r from-rose-950/80 via-pink-900/60 to-rose-950/80 border-rose-400/60 text-rose-200 shadow-[0_0_15px_rgba(244,63,94,0.3)] hover:brightness-110"
                  : "bg-gradient-to-r from-amber-950/70 via-black/90 to-amber-950/60 border-amber-400/40 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.2)] hover:border-amber-300"
              }`}
              title="Click to toggle between Language Coaching Mode (Default) and Girlfriend Mode (18+ Aadhaar Protected)"
            >
              {girlfriendMode ? (
                <>
                  <Heart size={12} className="text-rose-400 fill-rose-400 animate-pulse shrink-0" />
                  <span className="font-semibold text-rose-100">Mode: Girlfriend (Active)</span>
                  <span className="text-[10px] text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 px-1.5 py-0.2 rounded-full flex items-center gap-1">
                    <ShieldCheck size={10} /> 18+ Verified
                  </span>
                  <span className="text-[10px] text-rose-300/80 font-sans hidden sm:inline">· Switch Mode</span>
                </>
              ) : (
                <>
                  <Sparkles size={12} className="text-amber-400 shrink-0" />
                  <span className="font-medium text-amber-200">Mode: Coach (Default)</span>
                  {isAadhaarVerified ? (
                    <span className="text-[10px] text-emerald-300/90 bg-emerald-950/40 border border-emerald-500/40 px-1.5 py-0.2 rounded-full flex items-center gap-1">
                      <ShieldCheck size={10} /> 18+ Ready
                    </span>
                  ) : (
                    <span className="text-[10px] text-amber-300/90 bg-amber-950/50 border border-amber-500/40 px-1.5 py-0.2 rounded-full flex items-center gap-1">
                      <Lock size={10} /> 18+ Aadhaar
                    </span>
                  )}
                  <span className="text-[10px] text-amber-300/70 font-sans hidden sm:inline">
                    {isAadhaarVerified ? "· Click to activate GF" : "· Verify 18+ to unlock"}
                  </span>
                </>
              )}
            </button>

            {/* Coach Mode Learning Games Button (Talking Skills + PC Typing by Age) */}
            {!girlfriendMode && (
              <button
                onClick={() => setShowLearningGamesModal(true)}
                className="px-3 py-1 rounded-full text-[11px] font-sans font-semibold border border-amber-400/50 bg-amber-400/15 hover:bg-amber-400/25 text-amber-100 shadow-md active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer backdrop-blur-md"
                title="Open Coach Learning Games: Talking Skills & Desktop Typing by Age"
              >
                <Gamepad2 size={13} className="text-amber-300 shrink-0" />
                <span>Learning Games</span>
              </button>
            )}

            {/* Quick Skills Hub Pill */}
            <button
              onClick={() => setShowSkillsModal(true)}
              className="px-3 py-1 rounded-full text-[11px] font-serif border border-amber-400/40 bg-gradient-to-r from-amber-950/70 via-black/90 to-amber-950/60 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.2)] hover:border-amber-300 flex items-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer backdrop-blur-md"
              title={`Open Royal Skills Hub - ${activeSkillsCount} Skills Active`}
            >
              <Zap size={12} className="text-amber-400 fill-amber-400 animate-pulse shrink-0" />
              <span className="font-semibold text-amber-100">Skills Hub</span>
              <span className="px-1.5 py-0.2 text-[9px] font-sans font-bold bg-amber-400/20 text-amber-300 rounded-full border border-amber-400/40">{activeSkillsCount} Active</span>
            </button>
          </div>

          {/* 1. MOBILE-ONLY ROYAL CONTROLS DOCK (Ergonomic, Thumb-Optimized) */}
          <div className="flex md:hidden items-center justify-between w-full max-w-[325px] px-3.5 py-2 rounded-full bg-gradient-to-b from-[#14121e]/95 via-black/95 to-[#0b0a12]/98 border border-amber-400/40 backdrop-blur-2xl shadow-[0_12px_40px_rgba(0,0,0,0.9),0_0_25px_rgba(245,158,11,0.2)] select-none pointer-events-auto">
            {/* Mobile Keyboard Button */}
            <button
              onClick={() => setShowTextInput(!showTextInput)}
              className={`w-11 h-11 rounded-full border transition-all cursor-pointer shadow-md active:scale-90 flex items-center justify-center ${
                showTextInput
                  ? "bg-amber-400/25 border-amber-300 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.3)]"
                  : "bg-gradient-to-br from-amber-950/40 to-black/80 hover:bg-black text-amber-300/80 hover:text-amber-200 border-amber-400/35"
              }`}
              title={showTextInput ? "Hide Keyboard Input" : "Type a Message"}
            >
              <Keyboard size={18} />
            </button>

            {/* Mobile Skills Hub Button */}
            <button
              onClick={() => setShowSkillsModal(true)}
              className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-950/40 to-black/80 hover:bg-black text-amber-300 hover:text-amber-100 border border-amber-400/35 transition-all cursor-pointer shadow-md active:scale-90 flex items-center justify-center relative"
              title={`Open Royal Skills Hub (${activeSkillsCount} Active)`}
            >
              <Zap size={18} className="text-amber-400" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400" />
            </button>

            {/* Mobile Central Royal Call Medallion */}
            <div className="relative flex items-center justify-center">
              {/* Royal Breathing Aura when Active */}
              {isSessionActive && (
                <>
                  <span className="absolute w-24 h-24 rounded-full bg-amber-400/15 animate-ping pointer-events-none" />
                  <span className="absolute w-20 h-20 rounded-full border border-amber-400/50 animate-pulse pointer-events-none" />
                </>
              )}

              <button
                onClick={toggleListening}
                className="w-[68px] h-[68px] rounded-full p-[2.5px] bg-gradient-to-tr from-amber-600 via-yellow-300 to-amber-700 shadow-[0_0_25px_rgba(245,158,11,0.45),inset_0_0_12px_rgba(251,191,36,0.25)] relative flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                title={isSessionActive ? "End Royal Call" : "Start Live Voice Call with Royal Zoya"}
              >
                <div
                  className={`w-full h-full rounded-full flex items-center justify-center transition-all ${
                    isSessionActive
                      ? "bg-gradient-to-br from-red-600 via-rose-700 to-amber-700 text-white shadow-inner"
                      : "bg-gradient-to-br from-[#1d1927] via-[#120f1a] to-[#08070b] border border-amber-400/30 text-amber-300 shadow-inner"
                  }`}
                >
                  {isSessionActive ? (
                    <MicOff size={24} className="text-white drop-shadow" />
                  ) : (
                    <Mic size={24} className="text-amber-300 drop-shadow hover:scale-110 transition-transform" />
                  )}
                </div>
              </button>
            </div>

            {/* Mobile Settings Button */}
            <button
              onClick={() => setShowOtherOptionsModal(true)}
              className="w-11 h-11 rounded-full bg-gradient-to-br from-amber-950/40 to-black/80 hover:bg-black text-amber-300/80 hover:text-amber-200 border border-amber-400/35 transition-all cursor-pointer shadow-md active:scale-90 flex items-center justify-center"
              title="Open Royal Settings & Voice Options"
            >
              <SlidersHorizontal size={18} />
            </button>
          </div>

          {/* 2. TABLET & PC ROYAL CONSOLE DOCK (Widescreen, Grand Imperial Presence) */}
          <div className="hidden md:flex items-center gap-6 px-8 py-3.5 rounded-full bg-gradient-to-b from-[#13111d]/95 via-black/95 to-[#0a0910]/98 border border-amber-400/40 backdrop-blur-2xl shadow-[0_16px_50px_rgba(0,0,0,0.9),0_0_30px_rgba(245,158,11,0.25)] select-none pointer-events-auto">
            {/* Keyboard Button (Text mode) */}
            <button
              onClick={() => setShowTextInput(!showTextInput)}
              className={`w-12 h-12 rounded-full border transition-all cursor-pointer shadow-lg active:scale-95 flex items-center justify-center ${
                showTextInput
                  ? "bg-amber-400/25 border-amber-300 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.35)]"
                  : "bg-gradient-to-br from-amber-950/30 to-black hover:bg-black/90 text-amber-200/80 hover:text-amber-100 border-amber-400/35 hover:border-amber-400"
              }`}
              title={showTextInput ? "Hide Keyboard Input" : "Type a Message to Zoya"}
            >
              <Keyboard size={20} />
            </button>

            {/* PC Royal Skills Hub Button */}
            <button
              onClick={() => setShowSkillsModal(true)}
              className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-950/40 via-[#181324] to-black hover:bg-black/90 text-amber-300 hover:text-amber-100 border border-amber-400/40 hover:border-amber-300 transition-all cursor-pointer shadow-lg active:scale-95 flex items-center justify-center relative group"
              title={`Open Royal Skills Hub (${activeSkillsCount} Active)`}
            >
              <Zap size={20} className="text-amber-400 group-hover:scale-110 transition-transform" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-black" />
            </button>

            {/* GRAND IMPERIAL VOICE CALL MEDALLION (Centerpiece for Tablet & PC) */}
            <div className="relative flex items-center justify-center">
              {/* Grand Breathing Halo when Call is Active */}
              {isSessionActive && (
                <>
                  <span className="absolute w-32 h-32 rounded-full bg-amber-400/15 animate-ping pointer-events-none" />
                  <span className="absolute w-28 h-28 rounded-full border border-amber-400/50 animate-pulse pointer-events-none" />
                </>
              )}

              <button
                onClick={toggleListening}
                className="w-[84px] h-[84px] rounded-full p-[3px] bg-gradient-to-tr from-amber-600 via-yellow-300 to-amber-700 shadow-[0_0_35px_rgba(245,158,11,0.5),inset_0_0_15px_rgba(251,191,36,0.3)] relative flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                title={isSessionActive ? "End Royal Call" : "Start Live Voice Call with Royal Zoya"}
              >
                <div
                  className={`w-full h-full rounded-full flex items-center justify-center transition-all ${
                    isSessionActive
                      ? "bg-gradient-to-br from-red-600 via-rose-700 to-amber-700 text-white shadow-inner"
                      : "bg-gradient-to-br from-[#1e1929] via-[#120f1b] to-[#08070c] border border-amber-400/35 text-amber-300 hover:text-amber-100 hover:border-amber-300 shadow-inner hover:scale-105"
                  }`}
                >
                  {isSessionActive ? (
                    <MicOff size={32} className="text-white drop-shadow-md" />
                  ) : (
                    <Mic size={32} className="text-amber-300 drop-shadow-md hover:scale-110 transition-transform" />
                  )}
                </div>
              </button>
            </div>

            {/* Other Options / Royal Settings Button */}
            <button
              onClick={() => setShowOtherOptionsModal(true)}
              className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-950/30 to-black hover:bg-black/90 text-amber-200/80 hover:text-amber-100 border border-amber-400/35 hover:border-amber-400 transition-all cursor-pointer shadow-lg active:scale-95 flex items-center justify-center"
              title="Open Royal Settings & Voice Options"
            >
              <SlidersHorizontal size={20} className="text-amber-400" />
            </button>
          </div>
        </motion.footer>
      )}

      {/* Tap anywhere to wake up UI icons when hidden */}
      {!areIconsVisible && (
        <div
          className="absolute inset-0 z-30 cursor-pointer pointer-events-auto"
          onClick={() => resetAutoHideTimer()}
          onTouchStart={() => resetAutoHideTimer()}
          title="Tap anywhere to show royal controls"
        />
      )}

      {/* Royal Tap to Reveal Hint when Icons are Hidden */}
      <AnimatePresence>
        {!areIconsVisible && activeView === "hologram" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 0.85, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.3 }}
            onClick={() => resetAutoHideTimer()}
            className="absolute bottom-5 left-1/2 -translate-x-1/2 z-40 pointer-events-auto cursor-pointer select-none"
          >
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-black/85 via-[#13111f]/95 to-black/85 border border-amber-400/40 text-xs font-serif text-amber-200 backdrop-blur-xl shadow-[0_0_20px_rgba(245,158,11,0.25)] hover:scale-105 transition-all">
              <Crown size={14} className="text-amber-400 animate-pulse" />
              <span>Tap anywhere to reveal royal controls</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
