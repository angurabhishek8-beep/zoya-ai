import React, { useState, useEffect, useRef, useCallback } from "react";
import { Mic, MicOff, Loader2, Volume2, VolumeX, Keyboard, Send, Trash2, Sparkles, LayoutGrid, SlidersHorizontal, Terminal, X } from "lucide-react";
import { getZoyaResponse, getZoyaAudio, resetZoyaSession } from "./services/geminiService";
import { processCommand, executeServerCommand } from "./services/commandService";
import { LiveSessionManager } from "./services/liveService";
import Visualizer from "./components/Visualizer";
import ZoyaAvatar from "./components/ZoyaAvatar";
import PermissionModal from "./components/PermissionModal";
import CreatorStudio from "./components/CreatorStudio";
import SettingsModal from "./components/SettingsModal";
import ServicesModal from "./components/ServicesModal";
import OtherOptionsModal from "./components/OtherOptionsModal";
import VoiceWaveform from "./components/VoiceWaveform";
import InstallAppModal from "./components/InstallAppModal";
import PWAInstallButton from "./components/PWAInstallButton";
import OfflineIndicator from "./components/OfflineIndicator";
import { BodyAction, FacialExpression } from "./utils/wordActionMatcher";
import { playPCM, speakFallback } from "./utils/audioUtils";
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

export default function App() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("zoya_chat_history");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse chat history", e);
      }
    }
    return [];
  });
  
  const [activeView, setActiveView] = useState<"hologram" | "studio">("hologram");
  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
    localStorage.setItem("zoya_chat_history", JSON.stringify(messages));
  }, [messages]);

  const lastZoyaMessage = messages
    .filter((m) => m.sender === "zoya")
    .map((m) => m.text)
    .pop();

  const [isMuted, setIsMuted] = useState(false);
  const [pitch, setPitch] = useState<number>(() => {
    const saved = localStorage.getItem("zoya_voice_pitch");
    return saved ? parseFloat(saved) : 1.0;
  });
  const [voiceName, setVoiceName] = useState<string>(() => {
    return localStorage.getItem("zoya_voice_name") || "Kore";
  });
  const [sassyLevel, setSassyLevel] = useState<string>(() => {
    return localStorage.getItem("zoya_sassy_level") || "witty";
  });
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showServicesModal, setShowServicesModal] = useState(false);
  const [showOtherOptionsModal, setShowOtherOptionsModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [currentAction, setCurrentAction] = useState<BodyAction>("idle_breath");
  const [currentExpression, setCurrentExpression] = useState<FacialExpression>("neutral");
  const [autoWordSync, setAutoWordSync] = useState(true);
  const [modelView, setModelView] = useState<"widescreen">("widescreen");
  const [wardrobe, setWardrobe] = useState<"modern_fusion" | "royal_saree">("modern_fusion");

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
    localStorage.setItem("zoya_voice_pitch", newPitch.toString());
    if (liveSessionRef.current) {
      liveSessionRef.current.voicePitch = newPitch;
    }
  };

  const handleVoiceNameChange = (newVoice: string) => {
    setVoiceName(newVoice);
    localStorage.setItem("zoya_voice_name", newVoice);
  };

  const handleSassyLevelChange = (newLevel: string) => {
    setSassyLevel(newLevel);
    localStorage.setItem("zoya_sassy_level", newLevel);
  };

  const [showTextInput, setShowTextInput] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [isSessionActive, setIsSessionActive] = useState(false);

  const liveSessionRef = useRef<LiveSessionManager | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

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

    setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "user", text: finalTranscript }]);
    
    // If live session is active, send text through it
    if (isSessionActive && liveSessionRef.current) {
      liveSessionRef.current.sendText(finalTranscript);
      return;
    }

    setAppState("processing");

    // 1. Check for real server-side service dispatch (WhatsApp, Calls, Gmail, YouTube, Instagram)
    const serviceResult = await executeServerCommand(finalTranscript);

    let responseText = "";

    if (serviceResult.isServiceAction) {
      responseText = serviceResult.zoyaSass || serviceResult.error || "Action executed!";
      setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "zoya", text: responseText }]);
      
      if (!isMuted) {
        setAppState("speaking");
        const audioBase64 = await getZoyaAudio(responseText, voiceName);
        if (audioBase64) {
          await playPCM(audioBase64, pitch);
        } else {
          await speakFallback(responseText, pitch);
        }
      }

      setAppState("idle");

      if (serviceResult.fallbackUrl) {
        setTimeout(() => {
          window.open(serviceResult.fallbackUrl, "_blank");
        }, 1500);
      }
    } else {
      // 2. General Chit-Chat via Gemini
      const response = await getZoyaResponse(finalTranscript, messagesRef.current, "search");
      responseText = response.text;
      setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "zoya", text: responseText }]);
      
      if (!isMuted) {
        setAppState("speaking");
        const audioBase64 = await getZoyaAudio(responseText, voiceName);
        if (audioBase64) {
          await playPCM(audioBase64, pitch);
        } else {
          await speakFallback(responseText, pitch);
        }
      }
      setAppState("idle");
    }
  }, [isMuted, isSessionActive, pitch, voiceName]);

  // Method passed down to Creator tabs to let Zoya react vocally to image/video completions
  const handleFeedZoyaMessage = async (customMessage: string) => {
    setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "zoya", text: customMessage }]);
    if (!isMuted) {
      setAppState("speaking");
      const audioBase64 = await getZoyaAudio(customMessage, voiceName);
      if (audioBase64) {
        await playPCM(audioBase64, pitch);
      } else {
        await speakFallback(customMessage, pitch);
      }
    }
    setAppState("idle");
  };

  useEffect(() => {
    return () => {
      if (liveSessionRef.current) {
        liveSessionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = async () => {
    if (isSessionActive) {
      setIsSessionActive(false);
      if (liveSessionRef.current) {
        liveSessionRef.current.stop();
        liveSessionRef.current = null;
      }
      setAppState("idle");
      resetZoyaSession();
    } else {
      try {
        setIsSessionActive(true);
        resetZoyaSession();
        
        const session = new LiveSessionManager();
        session.isMuted = isMuted;
        session.voicePitch = pitch;
        liveSessionRef.current = session;
        
        session.onStateChange = (state) => {
          setAppState(state);
        };
        
        session.onMessage = (sender, text) => {
          setMessages((prev) => [...prev, { id: Date.now().toString() + "-" + sender, sender, text }]);
        };
        
        session.onCommand = (url) => {
          setTimeout(() => {
            window.open(url, "_blank");
          }, 1000);
        };

        await session.start();
      } catch (e: any) {
        console.warn("Microphone access unavailable or denied:", e?.message || e);
        setShowPermissionModal(true);
        setIsSessionActive(false);
        setAppState("idle");
      }
    }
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
        />
      )}

      {showServicesModal && (
        <ServicesModal
          onClose={() => setShowServicesModal(false)}
          onZoyaSpeak={handleFeedZoyaMessage}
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
          onPlayDemoLine={(line, act, expr) => {
            setCurrentAction(act);
            setCurrentExpression(expr);
            handleFeedZoyaMessage(line);
          }}
        />
      )}

      {showInstallModal && (
        <InstallAppModal
          isOpen={showInstallModal}
          onClose={() => setShowInstallModal(false)}
        />
      )}

      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Cinematic Ambient Background Gradients */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-25%] left-[-15%] w-[60%] h-[60%] bg-violet-900/15 blur-[140px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-25%] right-[-15%] w-[60%] h-[60%] bg-pink-900/15 blur-[140px] rounded-full animate-pulse" />
      </div>

      {/* Dynamic Upper Header (Floating on Full-Screen Video) */}
      <header className="absolute top-0 left-0 w-full flex flex-col md:flex-row justify-between items-center z-40 px-6 py-4 md:px-12 md:py-6 gap-3 pointer-events-none">
        {/* Brand identity - Official Logo */}
        <div className="flex items-center pointer-events-auto">
          <img
            src="/assets/aistudio/1_d895c6a4.png"
            alt="Zoya - AI Voice Assistant"
            className="h-12 md:h-14 w-auto object-contain rounded-xl shadow-lg border border-white/10 hover:border-pink-500/30 hover:shadow-pink-500/20 transition-all select-none cursor-pointer"
            onClick={() => setActiveView("hologram")}
            title="Zoya - AI Voice Assistant"
            loading="eager"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* View Switch bar + Live Connection Indicator */}
        <div className="flex items-center gap-3 pointer-events-auto">
          <div className="flex bg-[#0d0d11]/90 border border-white/10 rounded-full p-1 shadow-2xl backdrop-blur-md">
            <button
              onClick={() => setActiveView("hologram")}
              className={`px-5 py-2.5 rounded-full text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                activeView === "hologram"
                  ? "bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 text-white shadow-lg"
                  : "text-white/60 hover:text-white"
              }`}
            >
              Voice Matrix
            </button>
            <button
              onClick={() => setActiveView("studio")}
              className={`px-5 py-2.5 rounded-full text-xs font-semibold tracking-wide transition-all flex items-center gap-2 cursor-pointer ${
                activeView === "studio"
                  ? "bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 text-white shadow-lg"
                  : "text-white/60 hover:text-white"
              }`}
            >
              <Sparkles size={13} className={activeView === "studio" ? "text-white animate-pulse" : "text-pink-400"} />
              <span>Creator Labs</span>
            </button>
          </div>

          {/* Connection Indicator */}
          <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/50 border border-white/15 text-[11px] font-mono text-white/80 backdrop-blur-md">
            <span className={`w-2 h-2 rounded-full ${isSessionActive ? "bg-emerald-400 animate-ping" : "bg-emerald-500"}`} />
            <span>{isSessionActive ? "LIVE ONLINE" : "READY"}</span>
          </div>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {/* In-App PWA Install / Download App Button */}
          <PWAInstallButton onOpenModal={() => setShowInstallModal(true)} />

          <button
            onClick={() => setIsMuted(!isMuted)}
            className="p-2.5 rounded-full bg-black/50 hover:bg-black/70 transition-colors border border-white/15 shadow-md cursor-pointer backdrop-blur-md"
            title={isMuted ? "Unmute vocal audio" : "Mute vocal audio"}
          >
            {isMuted ? (
              <VolumeX size={16} className="text-red-400" />
            ) : (
              <Volume2 size={16} className="text-pink-400" />
            )}
          </button>

          <button
            onClick={() => setShowOtherOptionsModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-black/50 hover:bg-black/70 text-white/90 transition-all border border-white/15 shadow-md cursor-pointer group backdrop-blur-md"
            title="Open Settings & Voice Options"
          >
            <SlidersHorizontal size={14} className="text-pink-400 group-hover:rotate-45 transition-transform" />
            <span className="text-xs font-medium">Settings</span>
          </button>
        </div>
      </header>

      {/* Primary Dynamic Content Frame */}
      {activeView === "hologram" ? (
        <div className="absolute inset-0 w-full h-full overflow-hidden z-0 pointer-events-auto">
          <ZoyaAvatar 
            state={appState} 
            lastZoyaMessage={lastZoyaMessage}
            isMuted={isMuted}
            pitch={pitch}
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
            <CreatorStudio onFeedZoyaMessage={handleFeedZoyaMessage} />
          </motion.div>
        </div>
      )}

      {/* Bottom control docks (Voice-First ChatGPT Voice Mode UI) */}
      {activeView === "hologram" && (
        <footer className="absolute bottom-0 left-0 w-full flex flex-col items-center justify-center pb-6 md:pb-8 z-40 shrink-0 gap-2.5 px-4 pointer-events-none">
          <AnimatePresence>
            {showTextInput && (
              <motion.form 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 15 }}
                onSubmit={handleTextSubmit}
                className="w-full max-w-lg flex items-center gap-2 bg-[#0c0c14]/95 border border-white/15 rounded-full p-2 pl-5 backdrop-blur-2xl shadow-2xl mb-1 pointer-events-auto"
              >
                <input 
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="Ask Zoya something sassy..."
                  className="flex-1 bg-transparent border-none outline-none text-white placeholder:text-white/40 text-sm focus:ring-0"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowTextInput(false)}
                  className="p-1.5 text-white/40 hover:text-white transition-colors cursor-pointer"
                  title="Close input"
                >
                  <X size={16} />
                </button>
                <button 
                  type="submit"
                  disabled={!textInput.trim()}
                  className="p-2.5 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 text-white hover:opacity-90 disabled:opacity-40 transition-all cursor-pointer shadow-md"
                  title="Send message"
                >
                  <Send size={15} />
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Current State Text Indicator */}
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-black/40 border border-white/10 backdrop-blur-md text-[11px] font-mono tracking-wider uppercase select-none pointer-events-auto">
            <span
              className={`w-2 h-2 rounded-full ${
                appState === "listening"
                  ? "bg-violet-400 animate-pulse shadow-[0_0_8px_#a78bfa]"
                  : appState === "processing"
                  ? "bg-sky-400 animate-spin shadow-[0_0_8px_#38bdf8]"
                  : appState === "speaking"
                  ? "bg-pink-400 animate-ping shadow-[0_0_8px_#f472b6]"
                  : "bg-emerald-400 shadow-[0_0_8px_#34d399]"
              }`}
            />
            <span
              className={
                appState === "listening"
                  ? "text-violet-300 font-semibold"
                  : appState === "processing"
                  ? "text-sky-300 font-semibold"
                  : appState === "speaking"
                  ? "text-pink-300 font-semibold"
                  : "text-white/70"
              }
            >
              {appState === "listening"
                ? "Listening..."
                : appState === "processing"
                ? "Thinking..."
                : appState === "speaking"
                ? "Speaking"
                : "Idle / Ready"}
            </span>
          </div>

          {/* Animated Waveform Visualization */}
          <VoiceWaveform state={appState} />

          {/* Controls Bar: Keyboard Toggle, Big Circular Mic Button, Settings */}
          <div className="flex items-center gap-6 select-none pointer-events-auto">
            {/* Keyboard Button (Minimal fallback) */}
            <button
              onClick={() => setShowTextInput(!showTextInput)}
              className={`p-3.5 rounded-full border transition-all cursor-pointer shadow-lg active:scale-95 ${
                showTextInput
                  ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-cyan-500/20"
                  : "bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border-white/10"
              }`}
              title={showTextInput ? "Hide Keyboard Input" : "Type a Message"}
            >
              <Keyboard size={20} className={showTextInput ? "text-cyan-300" : "text-white/70"} />
            </button>

            {/* BIG CIRCULAR MICROPHONE BUTTON (ChatGPT Voice Mode Style) */}
            <div className="relative flex items-center justify-center">
              {/* Animated Circular Pulse / Ripple Rings when Active */}
              {isSessionActive && (
                <>
                  <span className="absolute w-28 h-28 rounded-full bg-violet-500/20 animate-ping pointer-events-none" />
                  <span className="absolute w-24 h-24 rounded-full border-2 border-violet-400/40 animate-pulse pointer-events-none" />
                </>
              )}

              <button
                onClick={toggleListening}
                className={`
                  relative z-10 w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl cursor-pointer active:scale-90
                  ${
                    isSessionActive
                      ? "bg-gradient-to-tr from-red-600 via-rose-600 to-pink-600 text-white shadow-red-500/30 border-2 border-white/30"
                      : "bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white shadow-purple-500/30 hover:scale-105 border-2 border-white/20"
                  }
                `}
                title={isSessionActive ? "Disconnect Voice Session" : "Start Live Voice Session"}
              >
                {isSessionActive ? (
                  <MicOff size={32} className="animate-pulse" />
                ) : (
                  <Mic size={32} className="hover:scale-110 transition-transform" />
                )}
              </button>
            </div>

            {/* Other Options / Settings Button */}
            <button
              onClick={() => setShowOtherOptionsModal(true)}
              className="p-3.5 rounded-full bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10 transition-all cursor-pointer shadow-lg active:scale-95"
              title="Open Settings & Voice Options"
            >
              <SlidersHorizontal size={20} className="text-pink-400" />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}
