import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Music, 
  Image as ImageIcon, 
  Video, 
  Compass, 
  History, 
  User, 
  LogIn, 
  LogOut, 
  Play, 
  Pause, 
  Plus, 
  Download, 
  RefreshCw, 
  Trash2, 
  Search, 
  Sparkles, 
  Cpu, 
  Mic, 
  Send, 
  ArrowRight, 
  Info,
  CheckCircle,
  FileVideo,
  FileQuestion,
  Maximize2
} from "lucide-react";
import { 
  subscribeToAuth, 
  loginWithGoogle, 
  logoutUser, 
  saveDocument, 
  getDocuments, 
  getActiveUser 
} from "../lib/firebase";
import { getZoyaResponse } from "../services/geminiService";

type ActiveStudioTab = "music" | "images" | "videos" | "vision" | "history";

const getMimeFromDataUrl = (dataUrl: string | null, fallback = "image/png"): string => {
  if (!dataUrl) return fallback;
  const match = dataUrl.match(/^data:([^;]+);base64,/);
  return match?.[1] || fallback;
};

const readApiError = async (res: Response, fallback: string): Promise<string> => {
  try {
    const json = await res.json();
    if (json?.error) return json.error;
  } catch (_) {}
  return fallback;
};

export default function CreatorStudio({
  onFeedZoyaMessage,
  initialTab,
}: {
  onFeedZoyaMessage: (msg: string, spokenMsg?: string) => void;
  initialTab?: ActiveStudioTab;
}) {
  const [activeTab, setActiveTab] = useState<ActiveStudioTab>(initialTab || "images");
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Authentication & Global Subscriptions
  useEffect(() => {
    const unsubscribe = subscribeToAuth((usr) => {
      setUser(usr);
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    try {
      await loginWithGoogle();
    } catch (e) {
      console.warn("Sign-in notice:", e);
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutUser();
    } catch (e) {
      console.warn("Sign-out notice:", e);
    }
  };

  return (
    <div className="w-full bg-[#0d0d11]/90 border border-white/5 rounded-3xl overflow-hidden backdrop-blur-xl shadow-2xl flex flex-col md:flex-row h-[760px] max-w-7xl mx-auto">
      
      {/* Dynamic Sidebar Controls */}
      <div className="w-full md:w-64 bg-[#0a0a0d] border-b md:border-b-0 md:border-r border-white/5 p-5 flex flex-col justify-between shrink-0">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-pink-500 via-purple-600 to-cyan-500 flex items-center justify-center shadow-lg">
                <Sparkles size={16} className="text-white" />
              </div>
              <h3 className="font-serif font-semibold text-lg text-white">Creator Studio</h3>
            </div>
            <div className="px-2 py-0.5 rounded text-[9px] font-mono bg-cyan-500/10 text-cyan-400 uppercase tracking-widest border border-cyan-500/20">
              Active v2.1
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex flex-row md:flex-col gap-1.5 overflow-x-auto pb-2 md:pb-0 scrollbar-none">
            <TabLink icon={<ImageIcon size={16} />} label="Illusion (Image)" active={activeTab === "images"} onClick={() => setActiveTab("images")} />
            <TabLink icon={<Video size={16} />} label="Motion (Video)" active={activeTab === "videos"} onClick={() => setActiveTab("videos")} />
            <TabLink icon={<Music size={16} />} label="DJ Composer" active={activeTab === "music"} onClick={() => setActiveTab("music")} />
            <TabLink icon={<Compass size={16} />} label="Oracle Vision" active={activeTab === "vision"} onClick={() => setActiveTab("vision")} />
            <TabLink icon={<History size={16} />} label="Vault (History)" active={activeTab === "history"} onClick={() => setActiveTab("history")} />
          </div>
        </div>

        {/* User Account Module (Database connected!) */}
        <div className="mt-4 md:mt-0 pt-4 border-t border-white/5 flex flex-col gap-3">
          {user ? (
            <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/[0.02] border border-white/5">
              <div className="flex items-center gap-2.5">
                <img src={user.photoURL || "https://images.unsplash.com/photo-1534528741775-53994a69daeb"} alt="User profile" className="w-8 h-8 rounded-full object-cover border border-pink-500/30" referrerPolicy="no-referrer" />
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-white truncate max-w-[100px]">{user.displayName || "Abhishek"}</span>
                  <span className="text-[9px] font-mono text-white/40 truncate max-w-[100px]">Cloud Account</span>
                </div>
              </div>
              <button onClick={handleSignOut} title="Sign Out" className="p-1.5 hover:bg-white/10 rounded-lg text-white/50 hover:text-red-400 transition-colors">
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button 
              onClick={handleSignIn}
              className="w-full py-2.5 px-3 bg-gradient-to-r from-pink-500/20 to-purple-500/20 hover:from-pink-500/30 hover:to-purple-500/30 border border-pink-500/30 hover:border-pink-500/50 rounded-xl text-white font-medium text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg"
            >
              <LogIn size={14} className="text-pink-400" />
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </div>

      {/* Dynamic Content Frame */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-[#08080a] relative flex flex-col">
        <AnimatePresence mode="wait">
          {activeTab === "images" && (
            <React.Fragment key="images">
              <ImagesTab user={user} onFeedZoyaMessage={onFeedZoyaMessage} />
            </React.Fragment>
          )}
          {activeTab === "videos" && (
            <React.Fragment key="videos">
              <VideosTab user={user} onFeedZoyaMessage={onFeedZoyaMessage} />
            </React.Fragment>
          )}
          {activeTab === "music" && (
            <React.Fragment key="music">
              <MusicTab user={user} onFeedZoyaMessage={onFeedZoyaMessage} />
            </React.Fragment>
          )}
          {activeTab === "vision" && (
            <React.Fragment key="vision">
              <VisionTab user={user} onFeedZoyaMessage={onFeedZoyaMessage} />
            </React.Fragment>
          )}
          {activeTab === "history" && (
            <React.Fragment key="history">
              <HistoryTab user={user} />
            </React.Fragment>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// Helper: Custom Tab Navigation Link
function TabLink({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-xs tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer ${
        active 
          ? "bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-cyan-500/10 border border-purple-500/30 text-white font-semibold" 
          : "bg-transparent text-white/60 hover:text-white hover:bg-white/[0.02]"
      }`}
    >
      <span className={active ? "text-pink-400" : ""}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

// ==========================================
// 1. COMPONENT: ILLUSION IMAGE GENERATION
// ==========================================
function ImagesTab({ user, onFeedZoyaMessage }: { user: any; onFeedZoyaMessage: (msg: string, spokenMsg?: string) => void }) {
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [loading, setLoading] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  
  const aspectRatios = ["1:1", "2:3", "3:2", "3:4", "4:3", "9:16", "16:9", "21:9"];

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    const baseImage = isEditMode ? resultImage : null;
    setLoading(true);
    if (!isEditMode) {
      setResultImage(null);
    }
    setErrorNotice(null);

    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          aspectRatio,
          isEdit: isEditMode && Boolean(baseImage),
          editBase64: baseImage || undefined,
          editMime: baseImage ? getMimeFromDataUrl(baseImage, "image/png") : undefined,
        }),
      });

      if (!response.ok) {
        throw new Error(await readApiError(response, "Gemini Image generation failed."));
      }

      const data = await response.json();
      if (!data?.imageUrl) {
        throw new Error("No image was returned from the server. Please try again.");
      }
      setResultImage(data.imageUrl);

      // Save to Firebase (or simulated persistence)
      try {
        await saveDocument("creations", {
          userId: user?.uid || "anonymous",
          type: "image",
          prompt,
          url: data.imageUrl,
          aspectRatio,
          meta: { isEdited: isEditMode },
        });
      } catch (saveErr) {
        console.warn("Could not persist generated image:", saveErr);
      }

      onFeedZoyaMessage(
        isEditMode
          ? "Your edited image is ready! How do you like this new render?"
          : "Your custom image is ready! Tell me if you want to refine or edit it.",
        isEditMode
          ? "वाह! मैंने पिछली इमेज को नया रूप दे दिया है। यह नई तस्वीर कैसी लगी?"
          : "वाह! आपकी नई इमेज तैयार हो गई है। बताइए, यह कैसी लगी?"
      );
    } catch (e: any) {
      console.warn("Image generation notice:", e);
      setErrorNotice(e.message || "Failed to finalize image synthesis. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex flex-col gap-6 h-full justify-between">
      <div className="flex flex-col gap-5">
        <div>
          <h4 className="text-xl font-serif text-white flex items-center gap-2">
            <Sparkles className="text-pink-400" size={18} />
            <span>Illusion Engine</span>
          </h4>
          <p className="text-xs text-white/50 mt-1">Generate stellar studio-grade art using Gemini 3.1 Neural Imaging with high fidelity.</p>
        </div>

        {/* Configuration Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 flex flex-col gap-4">
            {/* Aspect Ratio Picker (Aspect ratio control requested!) */}
            <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex flex-col gap-2.5">
              <span className="text-xs font-mono text-white/60">Aspect Ratio Selector</span>
              <div className="grid grid-cols-4 gap-2">
                {aspectRatios.map((ar) => (
                  <button
                    key={ar}
                    onClick={() => setAspectRatio(ar)}
                    className={`py-1.5 px-1 rounded-lg text-[10px] font-mono border transition-all ${
                      aspectRatio === ar 
                        ? "bg-pink-500/10 border-pink-500/50 text-white font-semibold" 
                        : "bg-white/[0.02] border-white/5 text-white/50 hover:bg-white/[0.05]"
                    }`}
                  >
                    {ar}
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt input */}
            <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex flex-col gap-3">
              <span className="text-xs font-mono text-white/60">Creative Prompt Command</span>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="A futuristic cybernetic Zoya wearing traditional Indian jewellery, 8k Resolution, highly detailed..."
                className="w-full h-32 bg-slate-950/40 border border-white/10 rounded-xl p-3 text-xs text-white placeholder-white/30 focus:outline-none focus:border-pink-500/50 resize-none leading-relaxed"
              />
              
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  id="editMode"
                  checked={isEditMode}
                  disabled={!resultImage}
                  onChange={(e) => setIsEditMode(e.target.checked)}
                  className="rounded border-white/10 text-pink-500 focus:ring-pink-500/30"
                />
                <label htmlFor="editMode" className={`text-xs select-none cursor-pointer ${resultImage ? "text-white/80" : "text-white/30"}`}>
                  Repaint Mode (Use last output as base)
                </label>
              </div>

              <button
                onClick={handleGenerate}
                disabled={loading || !prompt.trim()}
                className="w-full py-3 px-4 bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 hover:opacity-90 disabled:opacity-40 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg active:scale-[0.98] cursor-pointer"
              >
                {loading ? <RefreshCw className="animate-spin text-white" size={14} /> : <Cpu size={14} />}
                <span>{loading ? "Synthesizing Canvas..." : "Generate Neural Image"}</span>
              </button>
            </div>
            
            {errorNotice && (
              <div className="bg-red-500/10 border border-red-500/25 rounded-2xl p-4 text-xs text-red-400">
                {errorNotice}
              </div>
            )}
          </div>

          {/* Visual Showcase Deck */}
          <div className="lg:col-span-8 bg-[#0a0a0d] border border-white/5 rounded-2xl p-4 flex items-center justify-center min-h-[400px] relative overflow-hidden group">
            {loading ? (
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="relative">
                  <div className="w-14 h-14 rounded-full border-t-2 border-pink-500 animate-spin" />
                  <Sparkles size={18} className="absolute inset-0 m-auto text-cyan-400 animate-pulse" />
                </div>
                <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest animate-pulse">Running image_generator model turn</span>
                <span className="text-[10px] text-white/40 italic">Zoya is working her digital crayons...</span>
              </div>
            ) : resultImage ? (
              <div className="relative max-h-[500px] rounded-lg overflow-hidden flex items-center justify-center">
                <img src={resultImage} alt="Neural Generation output" className="max-h-[480px] rounded border border-white/10 object-contain shadow-2xl" />
                <a 
                  href={resultImage} 
                  download={`Zoya_Art_${Date.now()}.png`}
                  className="absolute bottom-4 right-4 bg-slate-900/90 text-white hover:text-cyan-400 p-2.5 rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-all shadow-lg backdrop-blur"
                >
                  <Download size={16} />
                </a>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-center py-10">
                <ImageIcon size={42} className="text-white/10 stroke-[1.2]" />
                <span className="text-xs text-white/50">Your synthesized masterpieces will render here</span>
                <span className="text-[10px] font-mono text-cyan-500/50">gemini-3.1-flash-lite-image</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ==========================================
// 2. COMPONENT: MOTION VIDEO GENERATION
// ==========================================
function VideosTab({ user, onFeedZoyaMessage }: { user: any; onFeedZoyaMessage: (msg: string, spokenMsg?: string) => void }) {
  const [prompt, setPrompt] = useState("");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [loading, setLoading] = useState(false);
  const [reassuranceIndex, setReassuranceIndex] = useState(0);
  const [polledStatus, setPolledStatus] = useState<string | null>(null);
  const [resultVideoUrl, setResultVideoUrl] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  
  // Custom uploaded image payload to animate image into video (Image-to-video requested!)
  const [videoImageRef, setVideoImageRef] = useState<string | null>(null);

  const reassuranceMessages = [
    "Zoya is spinning up spatial rendering engines...",
    "Embedding temporal vector motion paths...",
    "Rendering dynamic background fluid fields...",
    "Synthesizing high fidelity interpolations...",
    "Optimizing lighting shaders across frames...",
    "Compiling final H.264 neural MP4 feed...",
    "Almost done, prepping the vocal download..."
  ];

  // Cycling loaders & cleanup created object URLs
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (loading) {
      interval = setInterval(() => {
        setReassuranceIndex((prev) => (prev + 1) % reassuranceMessages.length);
      }, 7000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [loading]);

  useEffect(() => {
    return () => {
      if (resultVideoUrl && resultVideoUrl.startsWith("blob:")) {
        URL.revokeObjectURL(resultVideoUrl);
      }
    };
  }, [resultVideoUrl]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      setVideoImageRef(evt.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateVideo = async () => {
    if (!prompt.trim() && !videoImageRef) return;
    setLoading(true);
    setPolledStatus("Initiating video task on Veo 3.1...");
    setResultVideoUrl(null);
    setErrorNotice(null);

    try {
      // 1. Start generation
      const response = await fetch("/api/generate-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          imageBytes: videoImageRef,
          mimeType: videoImageRef ? getMimeFromDataUrl(videoImageRef, "image/png") : undefined,
          aspectRatio,
        }),
      });

      if (!response.ok) throw new Error(await readApiError(response, "Veo video engine rejected execution."));
      const { operationName } = await response.json();

      // 2. Poll for completion (as required by streaming server patterns)
      let done = false;
      let attempts = 0;
      const maxAttempts = 30; // ~5-6 minutes maximum

      while (!done && attempts < maxAttempts) {
        attempts++;
        setPolledStatus(`Synthesizing motion... Step ${attempts} (updates every 10s)`);
        await new Promise((resolve) => setTimeout(resolve, 10000));

        const statusRes = await fetch("/api/video-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ operationName }),
        });

        if (!statusRes.ok) throw new Error(await readApiError(statusRes, "Error fetching task state."));
        const statusData = await statusRes.json();
        
        if (statusData.error) {
          throw new Error(statusData.error.message || "Synthesis error");
        }

        if (statusData.done) {
          done = true;
          setPolledStatus("Assembling spatial stream...");
          break;
        }
      }

      if (!done) {
        throw new Error("Video synthesis timed out, but still processing on servers. Check history later!");
      }

      // 3. Initiate Download and pipe to state
      const downloadRes = await fetch("/api/video-download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operationName }),
      });

      if (!downloadRes.ok) throw new Error(await readApiError(downloadRes, "Video pipeline download failed."));
      const videoBlob = await downloadRes.blob();
      const videoLocalUrl = URL.createObjectURL(videoBlob);
      setResultVideoUrl((prev) => {
        if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
        return videoLocalUrl;
      });

      // Save metadata to cloud DB (skip ephemeral blob URLs so reloads never show broken video tags)
      try {
        await saveDocument("creations", {
          userId: user?.uid || "anonymous",
          type: "video",
          prompt,
          url: "",
          aspectRatio,
          meta: { ephemeral: true },
        });
      } catch (saveErr) {
        console.warn("Could not persist video record:", saveErr);
      }

      onFeedZoyaMessage(
        "Your cinematic video clip is ready to preview!",
        "आपकी शानदार सिनेमैटिक वीडियो क्लिप तैयार हो गई है! इसे देखकर बताइए कैसी लगी।"
      );
    } catch (e: any) {
      console.warn("Video generation notice:", e);
      setErrorNotice(e.message || "Veo model turnover error, please retry.");
    } finally {
      setLoading(false);
      setPolledStatus(null);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex flex-col gap-6 h-full justify-between">
      <div className="flex flex-col gap-5">
        <div>
          <h4 className="text-xl font-serif text-white flex items-center gap-2">
            <Video className="text-pink-400" size={18} />
            <span>Motion Director (Veo)</span>
          </h4>
          <p className="text-xs text-white/50 mt-1">Animate static photos or generate premium video cards from text using veo-3.1-lite-generate-preview.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 flex flex-col gap-4">
            {/* Aspect Ratio */}
            <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex flex-col gap-2.5">
              <span className="text-xs font-mono text-white/60">Choose aspect ratio</span>
              <div className="flex gap-2.5">
                <button
                  onClick={() => setAspectRatio("16:9")}
                  className={`flex-1 py-2 rounded-xl text-xs font-mono border transition-all ${
                    aspectRatio === "16:9" 
                      ? "bg-pink-500/10 border-pink-500/50 text-white font-semibold" 
                      : "bg-white/[0.02] border-white/5 text-white/50 hover:bg-white/[0.05]"
                  }`}
                >
                  Landscape (16:9)
                </button>
                <button
                  onClick={() => setAspectRatio("9:16")}
                  className={`flex-1 py-2 rounded-xl text-xs font-mono border transition-all ${
                    aspectRatio === "9:16" 
                      ? "bg-pink-500/10 border-pink-500/50 text-white font-semibold" 
                      : "bg-white/[0.02] border-white/5 text-white/50 hover:bg-white/[0.05]"
                  }`}
                >
                  Portrait (9:16)
                </button>
              </div>
            </div>

            {/* Optional image animator slot */}
            <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex flex-col gap-3">
              <span className="text-xs font-mono text-white/60">Upload photo (Animate mode)</span>
              {videoImageRef ? (
                <div className="relative h-28 rounded-lg overflow-hidden border border-white/10">
                  <img src={videoImageRef} alt="Source thumbnail" className="w-full h-full object-cover" />
                  <button 
                    onClick={() => setVideoImageRef(null)}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/95 hover:bg-red-500 hover:text-white transition-all text-white/60 text-xs"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center h-28 border border-dashed border-white/10 rounded-xl hover:bg-white/[0.02] cursor-pointer transition-all">
                  <Plus size={20} className="text-white/30" />
                  <span className="text-[10px] text-white/40 mt-1">Animate reference photo</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              )}
            </div>

            {/* Text prompt & Trigger */}
            <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex flex-col gap-3">
              <span className="text-xs font-mono text-white/60">Cinematic Prompt description</span>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="A realistic slow-panning shot of glowing cybernetic waves breaking on a pitch-black beach, slow-motion..."
                className="w-full h-24 bg-slate-950/40 border border-white/10 rounded-xl p-3 text-xs text-white placeholder-white/30 focus:outline-none focus:border-pink-500/50 resize-none leading-relaxed"
              />

              <button
                onClick={handleGenerateVideo}
                disabled={loading || (!prompt.trim() && !videoImageRef)}
                className="w-full py-3 px-4 bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 hover:opacity-90 disabled:opacity-40 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg cursor-pointer"
              >
                {loading ? <RefreshCw className="animate-spin text-white" size={14} /> : <Video size={14} />}
                <span>{loading ? "Initializing..." : "Animate with Veo"}</span>
              </button>
            </div>
            
            {errorNotice && (
              <div className="bg-red-500/10 border border-red-500/25 rounded-2xl p-4 text-xs text-red-400">
                {errorNotice}
              </div>
            )}
          </div>

          <div className="lg:col-span-8 bg-[#0a0a0d] border border-white/5 rounded-2xl p-4 flex items-center justify-center min-h-[400px] relative overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center gap-4 text-center max-w-sm">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full border-b-2 border-dashed border-cyan-400 animate-spin" />
                  <Video size={22} className="absolute inset-0 m-auto text-pink-400 animate-bounce" />
                </div>
                <div className="flex flex-col gap-1.5 mt-2">
                  <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest animate-pulse">Running veo_generation worker</span>
                  <span className="text-[11px] text-white/80 font-medium px-4">{reassuranceMessages[reassuranceIndex]}</span>
                  <span className="text-[9px] text-white/40 font-mono tracking-wider">{polledStatus}</span>
                </div>
              </div>
            ) : resultVideoUrl ? (
              <div className="relative max-h-[500px] rounded-lg overflow-hidden flex flex-col items-center w-full">
                <video src={resultVideoUrl} controls autoPlay loop className="max-h-[450px] border border-white/10 rounded-lg shadow-2xl bg-black" />
                <div className="flex gap-4 mt-4">
                  <a 
                    href={resultVideoUrl} 
                    download={`Zoya_Motion_${Date.now()}.mp4`}
                    className="flex items-center gap-2 py-2 px-4 bg-white/5 hover:bg-white/10 rounded-xl text-xs font-medium text-white transition-all"
                  >
                    <Download size={14} />
                    <span>Download Neural MP4</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-center py-10">
                <FileVideo size={42} className="text-white/10 stroke-[1.2]" />
                <span className="text-xs text-white/50">Your synthesized motion feeds will render here</span>
                <span className="text-[10px] font-mono text-cyan-500/50">veo-3.1-lite-generate-preview</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ==========================================
// 3. COMPONENT: DJ COMPOSER (MUSIC)
// ==========================================
function MusicTab({ user, onFeedZoyaMessage }: { user: any; onFeedZoyaMessage: (msg: string, spokenMsg?: string) => void }) {
  const [prompt, setPrompt] = useState("");
  const [type, setType] = useState<"clip" | "pro">("clip");
  const [loading, setLoading] = useState(false);
  const [lyricsBuffer, setLyricsBuffer] = useState<string | null>(null);
  const [playableTrackUrl, setPlayableTrackUrl] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  
  // Image reference for image-to-music generation
  const [musicImageRef, setMusicImageRef] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (playableTrackUrl && playableTrackUrl.startsWith("blob:")) {
        URL.revokeObjectURL(playableTrackUrl);
      }
    };
  }, [playableTrackUrl]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      setMusicImageRef(evt.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateMusic = async () => {
    if (!prompt.trim() && !musicImageRef) return;
    setLoading(true);
    setLyricsBuffer(null);
    setPlayableTrackUrl(null);
    setErrorNotice(null);

    try {
      const response = await fetch("/api/generate-music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          type,
          imageData: musicImageRef,
          imageMime: musicImageRef ? getMimeFromDataUrl(musicImageRef, "image/png") : undefined,
        }),
      });

      if (!response.ok) throw new Error(await readApiError(response, "Lyria Synthesis rejected track generation."));
      const data = await response.json();
      if (!data?.audio) {
        throw new Error("No audio track was returned from the server. Please try again.");
      }

      // Accumulate audio chunks with Wav decoding
      const binary = atob(data.audio);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: data.mimeType || "audio/wav" });
      const audioUrl = URL.createObjectURL(blob);

      setPlayableTrackUrl((prev) => {
        if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
        return audioUrl;
      });
      setLyricsBuffer(data.lyrics);

      // Save metadata to persistence (skip ephemeral blob URLs so reloads never show broken audio tags)
      try {
        await saveDocument("creations", {
          userId: user?.uid || "anonymous",
          type: "music",
          prompt,
          url: "",
          lyrics: data.lyrics,
          meta: { trackType: type, ephemeral: true },
        });
      } catch (saveErr) {
        console.warn("Could not persist music record:", saveErr);
      }

      onFeedZoyaMessage(
        type === "clip"
          ? "Your 30-second custom music clip is ready to play!"
          : "Your custom full music track is ready to play!",
        type === "clip"
          ? "लीजिए! आपका तीस सेकंड का नया म्यूज़िक क्लिप तैयार है। सुनकर बताइए कैसा लगा!"
          : "लीजिए! आपका पूरा कस्टम म्यूज़िक ट्रैक तैयार हो गया है। सुनकर बताइए कैसा लगा!"
      );
    } catch (e: any) {
      console.warn("Music compilation notice:", e);
      setErrorNotice(e.message || "Failed to compile track. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex flex-col gap-6 h-full justify-between">
      <div className="flex flex-col gap-5">
        <div>
          <h4 className="text-xl font-serif text-white flex items-center gap-2">
            <Music className="text-pink-400" size={18} />
            <span>DJ Composer (Lyria)</span>
          </h4>
          <p className="text-xs text-white/50 mt-1">Generate custom cinematic clips or full audio tracks using lyria-3-clip-preview and lyria-3-pro-preview models.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 flex flex-col gap-4">
            {/* Track configuration */}
            <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex flex-col gap-2.5">
              <span className="text-xs font-mono text-white/60">Choose Track Limit</span>
              <div className="flex gap-2.5">
                <button
                  onClick={() => setType("clip")}
                  className={`flex-1 py-2 rounded-xl text-xs font-mono border transition-all ${
                    type === "clip" 
                      ? "bg-pink-500/10 border-pink-500/50 text-white font-semibold" 
                      : "bg-white/[0.02] border-white/5 text-white/50 hover:bg-white/[0.05]"
                  }`}
                >
                  Short Clip (30s max)
                </button>
                <button
                  onClick={() => setType("pro")}
                  className={`flex-1 py-2 rounded-xl text-xs font-mono border transition-all ${
                    type === "pro" 
                      ? "bg-pink-500/10 border-pink-500/50 text-white font-semibold" 
                      : "bg-white/[0.02] border-white/5 text-white/50 hover:bg-white/[0.05]"
                  }`}
                >
                  Full Masterpiece
                </button>
              </div>
            </div>

            {/* Optional image track trigger */}
            <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex flex-col gap-3">
              <span className="text-xs font-mono text-white/60">Upload Image Source (Optional inspire)</span>
              {musicImageRef ? (
                <div className="relative h-24 rounded-lg overflow-hidden border border-white/10">
                  <img src={musicImageRef} alt="Source thumbnail" className="w-full h-full object-cover" />
                  <button 
                    onClick={() => setMusicImageRef(null)}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/95 hover:bg-red-500 hover:text-white transition-all text-white/60 text-xs"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center h-24 border border-dashed border-white/10 rounded-xl hover:bg-white/[0.02] cursor-pointer transition-all">
                  <Plus size={20} className="text-white/30" />
                  <span className="text-[10px] text-white/40 mt-1">Trigger track from static art</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
              )}
            </div>

            {/* Prompt Description */}
            <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex flex-col gap-3">
              <span className="text-xs font-mono text-white/60">Composer Guidelines / Lyrics</span>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="A warm, atmospheric Indian fusion beat combining classical sitar with dynamic lofi hiphop rhythms..."
                className="w-full h-24 bg-slate-950/40 border border-white/10 rounded-xl p-3 text-xs text-white placeholder-white/30 focus:outline-none focus:border-pink-500/50 resize-none leading-relaxed"
              />

              <button
                onClick={handleGenerateMusic}
                disabled={loading || (!prompt.trim() && !musicImageRef)}
                className="w-full py-3 px-4 bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 hover:opacity-90 disabled:opacity-40 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg cursor-pointer"
              >
                {loading ? <RefreshCw className="animate-spin text-white" size={14} /> : <Music size={14} />}
                <span>{loading ? "Composing audio..." : `Synthesize ${type === 'clip' ? '30s Clip' : 'Full Track'}`}</span>
              </button>
            </div>
            
            {errorNotice && (
              <div className="bg-red-500/10 border border-red-500/25 rounded-2xl p-4 text-xs text-red-400">
                {errorNotice}
              </div>
            )}
          </div>

          {/* Player showcase deck */}
          <div className="lg:col-span-8 bg-[#0a0a0d] border border-white/5 rounded-2xl p-6 flex flex-col justify-center min-h-[400px] relative overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center gap-4 text-center max-w-sm mx-auto">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full border-r-2 border-pink-500 animate-spin" />
                  <Music size={22} className="absolute inset-0 m-auto text-cyan-400 animate-pulse" />
                </div>
                <div className="flex flex-col gap-1.5 mt-2">
                  <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest animate-pulse">Running lyria_music model turn</span>
                  <span className="text-[11px] text-white/50">Zoya is weaving chord architectures and harmonies. Turn up your volume!</span>
                </div>
              </div>
            ) : playableTrackUrl ? (
              <div className="flex flex-col gap-6 max-w-xl mx-auto w-full">
                {/* Embedded Player console */}
                <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/10 flex flex-col gap-5 items-center justify-center shadow-lg">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-pink-500 to-cyan-400 flex items-center justify-center animate-pulse">
                    <Music size={28} className="text-white" />
                  </div>
                  <div className="text-center">
                    <span className="text-sm font-semibold text-white">Synthesized Masterpiece</span>
                    <p className="text-[10px] font-mono text-white/40 mt-1 max-w-sm">{prompt}</p>
                  </div>
                  
                  <audio ref={audioPlayerRef} src={playableTrackUrl} controls className="w-full" />
                </div>

                {lyricsBuffer && (
                  <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex flex-col gap-2 max-h-52 overflow-y-auto">
                    <span className="text-xs font-mono text-white/40 border-b border-white/5 pb-1">Model Lyrics / Metadata</span>
                    <p className="text-xs text-white/80 whitespace-pre-wrap font-sans italic leading-relaxed">{lyricsBuffer}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-center py-10">
                <Music size={42} className="text-white/10 stroke-[1.2]" />
                <span className="text-xs text-white/50">Your synthesized soundtrack loops will render here</span>
                <span className="text-[10px] font-mono text-cyan-500/50">lyria-3-pro-preview</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ==========================================
// 4. COMPONENT: ORACLE VISION (ANALYZER)
// ==========================================
function VisionTab({ user, onFeedZoyaMessage }: { user: any; onFeedZoyaMessage: (msg: string, spokenMsg?: string) => void }) {
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<"search" | "thinking">("thinking");
  const [loading, setLoading] = useState(false);
  const [mediaRef, setMediaRef] = useState<string | null>(null);
  const [mediaMime, setMediaMime] = useState<string | null>(null);
  const [visionResponse, setVisionResponse] = useState<string | null>(null);
  const [searchGroundQueries, setSearchGroundQueries] = useState<string[]>([]);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaMime(file.type);
    const reader = new FileReader();
    reader.onload = (evt) => {
      setMediaRef(evt.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleAskOracle = async () => {
    if (!prompt.trim() && !mediaRef) return;
    setLoading(true);
    setVisionResponse(null);
    setSearchGroundQueries([]);
    setErrorNotice(null);

    try {
      const response = await getZoyaResponse(
        prompt, 
        [], 
        mode, 
        mediaRef || undefined, 
        mediaMime || undefined
      );
      
      setVisionResponse(response.text);
      if (response.searchQueries) {
        setSearchGroundQueries(response.searchQueries);
      }

      // Save analysis to history pool (non-blocking so storage issues never hide a valid response)
      try {
        await saveDocument("creations", {
          userId: user?.uid || "anonymous",
          type: "vision",
          prompt,
          response: response.text,
          searchQueries: response.searchQueries || [],
        });
      } catch (saveErr) {
        console.warn("Could not persist vision analysis:", saveErr);
      }

      onFeedZoyaMessage(
        "Your Oracle Vision analysis is complete!",
        "मैंने आपके सवाल का पूरा विश्लेषण तैयार कर दिया है। स्क्रीन पर देख लीजिए!"
      );
    } catch (e: any) {
      console.warn("Model inquiry notice:", e);
      setErrorNotice(e.message || "Failed to complete model inquiry.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex flex-col gap-6 h-full justify-between">
      <div className="flex flex-col gap-5">
        <div>
          <h4 className="text-xl font-serif text-white flex items-center gap-2">
            <Compass className="text-pink-400" size={18} />
            <span>Oracle Vision (Image/Video Understanding)</span>
          </h4>
          <p className="text-xs text-white/50 mt-1">Ask questions or analyze dense photos and media files using High Thinking gemini-3.5-flash-lite or Google Search grounding.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 flex flex-col gap-4">
            {/* Model switch */}
            <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex flex-col gap-2.5">
              <span className="text-xs font-mono text-white/60">Choose Intelligence Mode</span>
              <div className="flex gap-2.5">
                <button
                  onClick={() => setMode("thinking")}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-mono border transition-all flex items-center justify-center gap-1.5 ${
                    mode === "thinking" 
                      ? "bg-pink-500/10 border-pink-500/50 text-white font-semibold" 
                      : "bg-white/[0.02] border-white/5 text-white/50 hover:bg-white/[0.05]"
                  }`}
                >
                  <Cpu size={12} />
                  <span>High Thinking (Pro)</span>
                </button>
                <button
                  onClick={() => setMode("search")}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-mono border transition-all flex items-center justify-center gap-1.5 ${
                    mode === "search" 
                      ? "bg-pink-500/10 border-pink-500/50 text-white font-semibold" 
                      : "bg-white/[0.02] border-white/5 text-white/50 hover:bg-white/[0.05]"
                  }`}
                >
                  <Search size={12} />
                  <span>Grounded Search</span>
                </button>
              </div>
            </div>

            {/* Media drop */}
            <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex flex-col gap-3">
              <span className="text-xs font-mono text-white/60">Upload context frame / photo / video clip</span>
              {mediaRef ? (
                <div className="relative h-28 rounded-lg overflow-hidden border border-white/10">
                  {mediaMime?.startsWith("video/") ? (
                    <video src={mediaRef} className="w-full h-full object-cover bg-black" muted controls />
                  ) : (
                    <img src={mediaRef} alt="Context file" className="w-full h-full object-cover" />
                  )}
                  <button 
                    onClick={() => { setMediaRef(null); setMediaMime(null); }}
                    className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/95 hover:bg-red-500 hover:text-white transition-all text-white/60 text-xs"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center h-28 border border-dashed border-white/10 rounded-xl hover:bg-white/[0.02] cursor-pointer transition-all">
                  <Plus size={20} className="text-white/30" />
                  <span className="text-[10px] text-white/40 mt-1">Upload Photo or Video</span>
                  <input type="file" accept="image/*,video/*" onChange={handleMediaUpload} className="hidden" />
                </label>
              )}
            </div>

            {/* Prompt input */}
            <div className="bg-white/[0.01] border border-white/5 rounded-2xl p-4 flex flex-col gap-3">
              <span className="text-xs font-mono text-white/60">Ask the Oracle</span>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="What parameters exist inside this screenshot? Explain the logic..."
                className="w-full h-24 bg-slate-950/40 border border-white/10 rounded-xl p-3 text-xs text-white placeholder-white/30 focus:outline-none focus:border-pink-500/50 resize-none leading-relaxed"
              />

              <button
                onClick={handleAskOracle}
                disabled={loading || (!prompt.trim() && !mediaRef)}
                className="w-full py-3 px-4 bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 hover:opacity-90 disabled:opacity-40 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg cursor-pointer"
              >
                {loading ? <RefreshCw className="animate-spin text-white" size={14} /> : <Compass size={14} />}
                <span>{loading ? "Querying mind..." : "Analyze Media Context"}</span>
              </button>
            </div>

            {errorNotice && (
              <div className="bg-red-500/10 border border-red-500/25 rounded-2xl p-4 text-xs text-red-400">
                {errorNotice}
              </div>
            )}
          </div>

          {/* Analysis Viewboard */}
          <div className="lg:col-span-8 bg-[#0a0a0d] border border-white/5 rounded-2xl p-6 flex flex-col min-h-[400px] relative overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center gap-4 text-center max-w-sm mx-auto my-auto">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full border-b-2 border-cyan-400 animate-spin" />
                  <Cpu size={22} className="absolute inset-0 m-auto text-pink-400 animate-bounce" />
                </div>
                <div className="flex flex-col gap-1 mt-2">
                  <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest animate-pulse">
                    {mode === "thinking" ? "Activating Thinking Level HIGH" : "Broadcasting Search Grounding"}
                  </span>
                  <p className="text-[11px] text-white/40">Zoya is analyzing frames and looking up dense facts...</p>
                </div>
              </div>
            ) : visionResponse ? (
              <div className="flex flex-col gap-6 w-full h-full justify-between">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <span className="text-xs font-mono text-pink-400 font-semibold tracking-wider uppercase">Zoya's High-Thinking Response</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-white/5 text-white/55 font-mono">{mode} mode</span>
                  </div>
                  <div className="text-xs text-white/90 leading-relaxed font-sans whitespace-pre-wrap max-h-96 overflow-y-auto pr-2">
                    {visionResponse}
                  </div>
                </div>

                {searchGroundQueries.length > 0 && (
                  <div className="bg-cyan-500/5 border border-cyan-500/10 rounded-xl p-3 flex flex-col gap-2">
                    <span className="text-[10px] font-mono text-cyan-400 tracking-wider flex items-center gap-1.5">
                      <Search size={10} />
                      <span>Google Search Grounding Queries performed:</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {searchGroundQueries.map((q, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded-md bg-white/[0.02] border border-white/5 text-[9px] font-mono text-white/60">
                          "{q}"
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 text-center py-10 my-auto">
                <FileQuestion size={42} className="text-white/10 stroke-[1.2]" />
                <span className="text-xs text-white/50">Dense analyses and grounded lookups render here</span>
                <span className="text-[10px] font-mono text-cyan-500/50">config: thinkingLevel = HIGH</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ==========================================
// 5. COMPONENT: HISTORY VAULT
// ==========================================
function HistoryTab({ user }: { user: any }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const docs = await getDocuments("creations", user?.uid || "anonymous");
        setItems(docs);
      } catch (e) {
        console.warn("History fetch notice:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [user]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex flex-col gap-6 h-full">
      <div>
        <h4 className="text-xl font-serif text-white flex items-center gap-2">
          <History className="text-pink-400" size={18} />
          <span>Creation Ledger Vault</span>
        </h4>
        <p className="text-xs text-white/50 mt-1">Historically compiled multimedia assets that you saved of Zoya's magic outputs.</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <RefreshCw className="animate-spin text-pink-400" size={24} />
        </div>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 overflow-y-auto max-h-[500px] pr-2">
          {items.map((item) => (
            <div key={item.id} className="bg-[#0a0a0d] border border-white/5 rounded-2xl p-4 flex flex-col gap-4 relative overflow-hidden group hover:border-pink-500/25 transition-all">
              <span className="absolute top-3 right-3 py-0.5 px-2 rounded-full font-mono text-[9px] uppercase font-semibold tracking-widest bg-pink-500/10 text-pink-400">
                {item.type}
              </span>

              {/* Rendering media cards according to type */}
              {item.type === "image" && (
                <div className="h-44 bg-neutral-950 rounded-lg overflow-hidden border border-white/5 relative flex items-center justify-center">
                  <img src={item.url} alt="Historic masterpiece" className="w-full h-full object-cover" />
                  <a href={item.url} download className="absolute bottom-2 right-2 p-1.5 bg-slate-900/95 text-white rounded-full hover:text-cyan-400 opacity-0 group-hover:opacity-100 transition-all text-xs border border-white/10">
                    <Download size={12} />
                  </a>
                </div>
              )}

              {item.type === "video" && (
                <div className="h-44 bg-neutral-950 rounded-lg overflow-hidden border border-white/5 relative flex items-center justify-center">
                  {item.url && !item.url.startsWith("blob:") ? (
                    <video src={item.url} controls muted className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-center px-3">
                      <FileVideo size={26} className="text-pink-400/70" />
                      <span className="text-[10px] text-white/45">Session video clip (re-generate to preview)</span>
                    </div>
                  )}
                </div>
              )}

              {item.type === "music" && (
                <div className="h-44 bg-neutral-950 rounded-lg p-3 flex flex-col gap-3 justify-center items-center border border-white/5">
                  <Music size={28} className="text-cyan-400" />
                  {item.url && !item.url.startsWith("blob:") ? (
                    <audio src={item.url} controls className="w-full text-xs" />
                  ) : (
                    <span className="text-[10px] text-white/45 text-center">Session audio clip (lyrics & metadata saved)</span>
                  )}
                </div>
              )}

              {item.type === "vision" && (
                <div className="h-44 bg-neutral-950 rounded-lg p-3 overflow-y-auto text-[10px] font-mono text-white/50 leading-relaxed border border-white/5 flex flex-col gap-2">
                  <span className="text-white border-b border-white/5 pb-1 block font-sans">Analysis Query:</span>
                  <p className="italic text-white/[0.65]">"{item.prompt}"</p>
                  <p className="mt-1 text-white/80 whitespace-pre-wrap font-sans">{item.response}</p>
                </div>
              )}

              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-white/90 truncate pr-16">{item.prompt || "No text query"}</span>
                <div className="flex justify-between items-center text-[9px] font-mono text-white/30">
                  <span>
                    Created: {(() => {
                      const raw = item.createdAt;
                      const ms = typeof raw?.seconds === "number" ? raw.seconds * 1000 : Date.parse(String(raw || ""));
                      return Number.isFinite(ms) ? new Date(ms).toLocaleDateString() : "Recent";
                    })()}
                  </span>
                  {item.aspectRatio && <span>Ratio: {item.aspectRatio}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <History size={36} className="text-white/15 mb-3" />
          <span className="text-xs text-white/50">Your Vault is currently empty</span>
          <p className="text-[10px] text-white/30 mt-1">Synthesize and save music, designs or motion stories to fill your ledger!</p>
        </div>
      )}
    </motion.div>
  );
}
