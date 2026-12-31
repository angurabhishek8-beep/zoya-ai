import React, { useState, useEffect } from "react";
import { 
  X, CheckCircle2, AlertCircle, Phone, MessageSquare, 
  Mail, Youtube, Instagram, Send, ExternalLink, RefreshCw, 
  Terminal, ShieldCheck, Sparkles, Play
} from "lucide-react";
import { 
  fetchServicesStatus, 
  executeServerCommand, 
  sendWhatsAppDirect, 
  sendGmailDirect, 
  makeVoiceCallDirect, 
  searchYouTubeDirect, 
  instagramActionDirect,
  ServicesStatusMap 
} from "../services/commandService";

interface ServicesModalProps {
  onClose: () => void;
  onZoyaSpeak?: (text: string, spokenText?: string) => void;
  customerName?: string;
  customerRole?: string;
  girlfriendMode?: boolean;
  isAadhaarVerified?: boolean;
}

export default function ServicesModal({
  onClose,
  onZoyaSpeak,
  customerName,
  customerRole,
  girlfriendMode = false,
  isAadhaarVerified = false,
}: ServicesModalProps) {
  const [statuses, setStatuses] = useState<ServicesStatusMap | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "whatsapp" | "gmail" | "voiceCall" | "youtube" | "instagram">("overview");

  // Form states for test triggers
  const [waTo, setWaTo] = useState("+919876543210");
  const [waMsg, setWaMsg] = useState("Hey! Testing WhatsApp integration from Zoya AI.");

  const [mailTo, setMailTo] = useState("abhishek@example.com");
  const [mailSub, setMailSub] = useState("Mission Update from Zoya AI");
  const [mailBody, setMailBody] = useState("Hello! Everything is operating normally. Zoya is fully active.");

  const [callTo, setCallTo] = useState("+14155552671");
  const [callMsg, setCallMsg] = useState("Hello! This is Zoya calling on behalf of Abhishek Angur. Your automated notification has arrived.");

  const [ytQuery, setYtQuery] = useState("lofi beats for coding");
  const [ytResults, setYtResults] = useState<any[]>([]);

  const [igAction, setIgAction] = useState<"get_profile" | "send_message">("get_profile");
  const [igRecipient, setIgRecipient] = useState("username_123");
  const [igMsg, setIgMsg] = useState("Hey from Zoya!");

  const [naturalCmd, setNaturalCmd] = useState("");
  const [actionOutput, setActionOutput] = useState<{
    success?: boolean;
    zoyaSass?: string;
    details?: string;
    fallbackUrl?: string;
  } | null>(null);
  const [executing, setExecuting] = useState(false);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const data = await fetchServicesStatus();
      setStatuses(data);
    } catch (err) {
      console.warn("Failed to load service statuses:", err);
      setStatuses(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleRunCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!naturalCmd.trim()) return;
    setExecuting(true);
    setActionOutput(null);

    try {
      const personaMode = girlfriendMode ? "girlfriend" : "language_coach";
      const res = await executeServerCommand(
        naturalCmd,
        customerName,
        customerRole,
        personaMode,
        isAadhaarVerified
      );
      setActionOutput({
        success: res.success,
        zoyaSass: res.zoyaSass || res.error,
        fallbackUrl: res.fallbackUrl,
        details: res.isServiceAction ? `Service: ${res.service || "assistant"}` : "General conversational intent",
      });

      if (res.zoyaSass && onZoyaSpeak) {
        onZoyaSpeak(res.zoyaSass, res.spokenHindi);
      }
    } catch (err: any) {
      setActionOutput({
        success: false,
        zoyaSass: "Oops, I couldn't reach the server for that command.",
        details: err?.message || "Network error",
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleTestWhatsApp = async () => {
    setExecuting(true);
    try {
      const res = await sendWhatsAppDirect(waTo, waMsg);
      setActionOutput({
        success: res.success,
        zoyaSass: res.zoyaSass,
        fallbackUrl: res.fallbackUrl,
        details: res.messageId ? `Message ID: ${res.messageId}` : res.error,
      });
      if (res.zoyaSass && onZoyaSpeak) onZoyaSpeak(res.zoyaSass);
    } catch (err: any) {
      setActionOutput({
        success: false,
        zoyaSass: "Could not send WhatsApp request right now.",
        details: err?.message || "Network error",
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleTestGmail = async () => {
    setExecuting(true);
    try {
      const res = await sendGmailDirect(mailTo, mailSub, mailBody);
      setActionOutput({
        success: res.success,
        zoyaSass: res.zoyaSass,
        fallbackUrl: res.fallbackUrl,
        details: res.messageId ? `Message ID: ${res.messageId}` : res.error,
      });
      if (res.zoyaSass && onZoyaSpeak) onZoyaSpeak(res.zoyaSass);
    } catch (err: any) {
      setActionOutput({
        success: false,
        zoyaSass: "Could not send email request right now.",
        details: err?.message || "Network error",
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleTestCall = async () => {
    setExecuting(true);
    try {
      const res = await makeVoiceCallDirect(callTo, callMsg);
      setActionOutput({
        success: res.success,
        zoyaSass: res.zoyaSass,
        details: res.callSid ? `Call SID: ${res.callSid} (Status: ${res.status})` : res.error,
      });
      if (res.zoyaSass && onZoyaSpeak) onZoyaSpeak(res.zoyaSass);
    } catch (err: any) {
      setActionOutput({
        success: false,
        zoyaSass: "Could not place voice call request right now.",
        details: err?.message || "Network error",
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleTestYouTube = async () => {
    setExecuting(true);
    try {
      const res = await searchYouTubeDirect(ytQuery);
      if (res.videos) setYtResults(res.videos);
      setActionOutput({
        success: res.success,
        zoyaSass: res.zoyaSass,
        fallbackUrl: res.fallbackUrl,
        details: res.videos ? `Retrieved ${res.videos.length} videos from YouTube Data API v3` : res.error,
      });
      if (res.zoyaSass && onZoyaSpeak) onZoyaSpeak(res.zoyaSass);
    } catch (err: any) {
      setActionOutput({
        success: false,
        zoyaSass: "Could not search YouTube right now.",
        details: err?.message || "Network error",
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleTestInstagram = async () => {
    setExecuting(true);
    try {
      const res = await instagramActionDirect(igAction, igRecipient, igMsg);
      setActionOutput({
        success: res.success,
        zoyaSass: res.zoyaSass,
        fallbackUrl: res.fallbackUrl,
        details: JSON.stringify(res.data || res.error || {}),
      });
      if (res.zoyaSass && onZoyaSpeak) onZoyaSpeak(res.zoyaSass);
    } catch (err: any) {
      setActionOutput({
        success: false,
        zoyaSass: "Could not execute Instagram request right now.",
        details: err?.message || "Network error",
      });
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-[#0c0c14] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-500/20 to-pink-500/20 border border-indigo-500/30 text-indigo-400">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                External Integration Services
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  5 APIs Loaded
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Server-side dispatch: WhatsApp Cloud, Instagram Graph, YouTube Data, Gmail SMTP, Twilio Voice
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={loadStatus}
              title="Refresh Service Status"
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs Bar */}
        <div className="flex items-center overflow-x-auto px-6 py-2 border-b border-white/10 bg-[#09090f] gap-2 text-xs">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "overview"
                ? "bg-indigo-600/30 text-indigo-300 border border-indigo-500/40"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Overview & Live Console
          </button>
          <button
            onClick={() => setActiveTab("whatsapp")}
            className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "whatsapp"
                ? "bg-emerald-600/30 text-emerald-300 border border-emerald-500/40"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" /> WhatsApp Cloud
          </button>
          <button
            onClick={() => setActiveTab("voiceCall")}
            className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "voiceCall"
                ? "bg-rose-600/30 text-rose-300 border border-rose-500/40"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            <Phone className="w-3.5 h-3.5" /> Twilio Voice Calls
          </button>
          <button
            onClick={() => setActiveTab("gmail")}
            className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "gmail"
                ? "bg-amber-600/30 text-amber-300 border border-amber-500/40"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            <Mail className="w-3.5 h-3.5" /> Gmail (SMTP/API)
          </button>
          <button
            onClick={() => setActiveTab("youtube")}
            className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "youtube"
                ? "bg-red-600/30 text-red-300 border border-red-500/40"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            <Youtube className="w-3.5 h-3.5" /> YouTube Data API
          </button>
          <button
            onClick={() => setActiveTab("instagram")}
            className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "instagram"
                ? "bg-pink-600/30 text-pink-300 border border-pink-500/40"
                : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
            }`}
          >
            <Instagram className="w-3.5 h-3.5" /> Instagram Graph
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Quick NLP Command Input */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-950/40 via-purple-950/20 to-slate-900 border border-indigo-500/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Voice / NLP Action Dispatcher
              </span>
              <span className="text-[11px] text-slate-400">
                Type natural command or speak via microphone
              </span>
            </div>
            <form onSubmit={handleRunCommand} className="flex gap-2">
              <input
                type="text"
                value={naturalCmd}
                onChange={(e) => setNaturalCmd(e.target.value)}
                placeholder='Try: "call +14155552671 saying meeting at 4" or "send email to user@test.com" or "play desi beats on youtube"'
                className="flex-1 px-4 py-2 bg-black/60 border border-white/10 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={executing || !naturalCmd.trim()}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition"
              >
                {executing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                Execute
              </button>
            </form>
          </div>

          {/* Action Execution Feedback / Zoya Sass Alert */}
          {actionOutput && (
            <div className={`p-4 rounded-xl border transition animate-fadeIn ${
              actionOutput.success 
                ? "bg-emerald-950/30 border-emerald-500/30 text-emerald-200" 
                : "bg-amber-950/30 border-amber-500/30 text-amber-200"
            }`}>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {actionOutput.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-400" />
                    )}
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {actionOutput.success ? "Action Dispatched Successfully" : "Fallback / Notice"}
                    </span>
                  </div>
                  {actionOutput.zoyaSass && (
                    <p className="text-sm font-medium text-white italic">
                      "{actionOutput.zoyaSass}"
                    </p>
                  )}
                  {actionOutput.details && (
                    <p className="text-xs text-slate-300 font-mono">
                      {actionOutput.details}
                    </p>
                  )}
                </div>
                {actionOutput.fallbackUrl && (
                  <a
                    href={actionOutput.fallbackUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition"
                  >
                    Open Link <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && statuses && (
            <div className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Live Status of All 5 External Integrations
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                
                {/* 1. WhatsApp */}
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 hover:border-emerald-500/30 transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                        <MessageSquare className="w-4 h-4" /> WhatsApp Cloud API
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                        statuses.whatsapp.configured 
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" 
                          : "bg-amber-500/20 text-amber-300 border-amber-500/30"
                      }`}>
                        {statuses.whatsapp.configured ? "Ready (Direct API)" : "Fallback (WhatsApp Web)"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mb-2">Meta WhatsApp Business Cloud API / Twilio WhatsApp</p>
                    <div className="text-[11px] font-mono text-slate-400 space-y-0.5">
                      <div>Keys: <span className="text-slate-300">WHATSAPP_TOKEN, PHONE_NUMBER_ID</span></div>
                      <div>Source: <span className="text-indigo-300">Meta for Developers (developers.facebook.com)</span></div>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab("whatsapp")}
                    className="mt-3 text-xs text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1"
                  >
                    Configure / Test <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                {/* 2. Twilio Voice */}
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 hover:border-rose-500/30 transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 text-rose-400 font-semibold text-sm">
                        <Phone className="w-4 h-4" /> Twilio Voice API
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                        statuses.voiceCall.configured 
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" 
                          : "bg-amber-500/20 text-amber-300 border-amber-500/30"
                      }`}>
                        {statuses.voiceCall.configured ? "Ready (Live Calling)" : "Awaiting Credentials"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mb-2">Automated real telephone voice calls with speech synthesis</p>
                    <div className="text-[11px] font-mono text-slate-400 space-y-0.5">
                      <div>Keys: <span className="text-slate-300">TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER</span></div>
                      <div>Source: <span className="text-indigo-300">Twilio Console (twilio.com)</span></div>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab("voiceCall")}
                    className="mt-3 text-xs text-rose-400 hover:text-rose-300 font-medium flex items-center gap-1"
                  >
                    Configure / Test <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                {/* 3. YouTube */}
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 hover:border-red-500/30 transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 text-red-400 font-semibold text-sm">
                        <Youtube className="w-4 h-4" /> YouTube Data API v3
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                        statuses.youtube.configured 
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" 
                          : "bg-amber-500/20 text-amber-300 border-amber-500/30"
                      }`}>
                        {statuses.youtube.configured ? "Ready (Data API)" : "Fallback (Web Search)"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mb-2">Video search, direct embed links, and track discovery</p>
                    <div className="text-[11px] font-mono text-slate-400 space-y-0.5">
                      <div>Keys: <span className="text-slate-300">YOUTUBE_API_KEY</span></div>
                      <div>Source: <span className="text-indigo-300">Google Cloud Console (console.cloud.google.com)</span></div>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab("youtube")}
                    className="mt-3 text-xs text-red-400 hover:text-red-300 font-medium flex items-center gap-1"
                  >
                    Configure / Test <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                {/* 4. Gmail */}
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 hover:border-amber-500/30 transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
                        <Mail className="w-4 h-4" /> Gmail (SMTP / App Password)
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                        statuses.gmail.configured 
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" 
                          : "bg-amber-500/20 text-amber-300 border-amber-500/30"
                      }`}>
                        {statuses.gmail.configured ? "Ready (Direct SMTP)" : "Fallback (Mailto Draft)"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mb-2">Automated email delivery via Google 16-character App Passwords</p>
                    <div className="text-[11px] font-mono text-slate-400 space-y-0.5">
                      <div>Keys: <span className="text-slate-300">GMAIL_ADDRESS, GMAIL_APP_PASSWORD</span></div>
                      <div>Source: <span className="text-indigo-300">myaccount.google.com/apppasswords</span></div>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab("gmail")}
                    className="mt-3 text-xs text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1"
                  >
                    Configure / Test <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                {/* 5. Instagram */}
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 hover:border-pink-500/30 transition flex flex-col justify-between md:col-span-2">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 text-pink-400 font-semibold text-sm">
                        <Instagram className="w-4 h-4" /> Instagram Graph API / Messenger API
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                        statuses.instagram.configured 
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" 
                          : "bg-amber-500/20 text-amber-300 border-amber-500/30"
                      }`}>
                        {statuses.instagram.configured ? "Ready (Graph API)" : "Fallback (Direct Inbox)"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mb-2">Direct messaging, profile metric inspection, and account intelligence</p>
                    <div className="text-[11px] font-mono text-slate-400 space-y-0.5">
                      <div>Keys: <span className="text-slate-300">INSTAGRAM_PAGE_ACCESS_TOKEN, PAGE_ID</span></div>
                      <div>Source: <span className="text-indigo-300">Meta for Developers (developers.facebook.com)</span></div>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab("instagram")}
                    className="mt-3 text-xs text-pink-400 hover:text-pink-300 font-medium flex items-center gap-1"
                  >
                    Configure / Test <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

              </div>
            </div>
          )}

          {/* TAB 2: WHATSAPP */}
          {activeTab === "whatsapp" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/20">
                <h4 className="text-sm font-semibold text-emerald-300 mb-1 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" /> Meta WhatsApp Business Cloud API
                </h4>
                <p className="text-xs text-slate-300">
                  Sends messages programmatically through Meta's Graph API. If credentials are empty in <code className="text-emerald-400">.env</code>, Zoya immediately falls back to opening pre-filled WhatsApp Web!
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Recipient Phone Number (with Country Code):</label>
                  <input
                    type="text"
                    value={waTo}
                    onChange={(e) => setWaTo(e.target.value)}
                    placeholder="+919876543210"
                    className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Message Text:</label>
                  <textarea
                    rows={3}
                    value={waMsg}
                    onChange={(e) => setWaMsg(e.target.value)}
                    className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500 resize-none"
                  />
                </div>
                <button
                  onClick={handleTestWhatsApp}
                  disabled={executing}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition"
                >
                  {executing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  Dispatch WhatsApp Message
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: TWILIO VOICE */}
          {activeTab === "voiceCall" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/20">
                <h4 className="text-sm font-semibold text-rose-300 mb-1 flex items-center gap-2">
                  <Phone className="w-4 h-4" /> Twilio Voice API
                </h4>
                <p className="text-xs text-slate-300">
                  Calls a real telephone number and plays synthesized speech using Polly.Aditi voice for Indian English or natural Zoya dialogue.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Target Phone Number (+ Country Code):</label>
                  <input
                    type="text"
                    value={callTo}
                    onChange={(e) => setCallTo(e.target.value)}
                    placeholder="+14155552671"
                    className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-rose-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Spoken Script:</label>
                  <textarea
                    rows={3}
                    value={callMsg}
                    onChange={(e) => setCallMsg(e.target.value)}
                    className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-rose-500 resize-none"
                  />
                </div>
                <button
                  onClick={handleTestCall}
                  disabled={executing}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition"
                >
                  {executing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Phone className="w-3.5 h-3.5" />}
                  Initiate Real Telephone Call
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: GMAIL */}
          {activeTab === "gmail" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/20">
                <h4 className="text-sm font-semibold text-amber-300 mb-1 flex items-center gap-2">
                  <Mail className="w-4 h-4" /> Gmail SMTP & App Password
                </h4>
                <p className="text-xs text-slate-300">
                  Sends formatted emails straight through Gmail's authenticated SMTP servers with your 16-character App Password.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Recipient Email:</label>
                  <input
                    type="email"
                    value={mailTo}
                    onChange={(e) => setMailTo(e.target.value)}
                    className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Subject:</label>
                  <input
                    type="text"
                    value={mailSub}
                    onChange={(e) => setMailSub(e.target.value)}
                    className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Email Body:</label>
                  <textarea
                    rows={3}
                    value={mailBody}
                    onChange={(e) => setMailBody(e.target.value)}
                    className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-amber-500 resize-none"
                  />
                </div>
                <button
                  onClick={handleTestGmail}
                  disabled={executing}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition"
                >
                  {executing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                  Send Email via Gmail
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: YOUTUBE */}
          {activeTab === "youtube" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-red-950/20 border border-red-500/20">
                <h4 className="text-sm font-semibold text-red-300 mb-1 flex items-center gap-2">
                  <Youtube className="w-4 h-4" /> YouTube Data API v3
                </h4>
                <p className="text-xs text-slate-300">
                  Executes structured queries to retrieve video identifiers, channel statistics, and direct streaming URLs.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ytQuery}
                    onChange={(e) => setYtQuery(e.target.value)}
                    placeholder="Search query, song or topic"
                    className="flex-1 px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-red-500"
                  />
                  <button
                    onClick={handleTestYouTube}
                    disabled={executing}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition"
                  >
                    {executing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                    Search
                  </button>
                </div>

                {ytResults.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                    {ytResults.map((v) => (
                      <a
                        key={v.id}
                        href={v.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 hover:border-red-500/40 flex gap-3 group transition"
                      >
                        {v.thumbnail && (
                          <img
                            src={v.thumbnail}
                            alt={v.title}
                            className="w-24 h-16 object-cover rounded bg-black shrink-0"
                          />
                        )}
                        <div className="overflow-hidden">
                          <h5 className="text-xs font-bold text-white group-hover:text-red-400 line-clamp-2 transition">
                            {v.title}
                          </h5>
                          <p className="text-[11px] text-slate-400 mt-1">{v.channel}</p>
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: INSTAGRAM */}
          {activeTab === "instagram" && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-pink-950/20 border border-pink-500/20">
                <h4 className="text-sm font-semibold text-pink-300 mb-1 flex items-center gap-2">
                  <Instagram className="w-4 h-4" /> Instagram Graph API / Messenger API
                </h4>
                <p className="text-xs text-slate-300">
                  Sends direct messages or inspects verified account stats using Meta's Instagram Graph API.
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="radio"
                      name="igAction"
                      checked={igAction === "get_profile"}
                      onChange={() => setIgAction("get_profile")}
                    />
                    Fetch Profile & Stats
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="radio"
                      name="igAction"
                      checked={igAction === "send_message"}
                      onChange={() => setIgAction("send_message")}
                    />
                    Send Direct Message
                  </label>
                </div>

                {igAction === "send_message" && (
                  <>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1">Recipient Instagram ID / Username:</label>
                      <input
                        type="text"
                        value={igRecipient}
                        onChange={(e) => setIgRecipient(e.target.value)}
                        className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-pink-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-300 block mb-1">Message Content:</label>
                      <textarea
                        rows={3}
                        value={igMsg}
                        onChange={(e) => setIgMsg(e.target.value)}
                        className="w-full px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-pink-500 resize-none"
                      />
                    </div>
                  </>
                )}

                <button
                  onClick={handleTestInstagram}
                  disabled={executing}
                  className="px-4 py-2 bg-pink-600 hover:bg-pink-500 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition"
                >
                  {executing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Instagram className="w-3.5 h-3.5" />}
                  Execute Instagram Action
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Footer Note */}
        <div className="px-6 py-3 border-t border-white/10 bg-[#07070b] flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Zero browser exposure: all secret tokens remain safe inside server environment variables.</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
