export interface ServiceStatus {
  id: string;
  name: string;
  configured: boolean;
  keys: string[];
  provider: string;
  details: string;
}

export interface ServicesStatusMap {
  whatsapp: ServiceStatus;
  instagram: ServiceStatus;
  youtube: ServiceStatus;
  gmail: ServiceStatus;
  voiceCall: ServiceStatus;
}

export interface ServiceExecutionResult {
  isServiceAction: boolean;
  service?: "whatsapp" | "instagram" | "youtube" | "gmail" | "call" | "spotify" | "browser";
  success?: boolean;
  isConfigured?: boolean;
  zoyaSass?: string;
  spokenHindi?: string;
  fallbackUrl?: string;
  error?: string;
  requireAadhaarVerification?: boolean;
  data?: any;
  videos?: Array<{
    id: string;
    title: string;
    channel: string;
    thumbnail: string;
    url: string;
  }>;
}

// Fetch configured status of all 5 integration services from server
export async function fetchServicesStatus(): Promise<ServicesStatusMap | null> {
  try {
    const res = await fetch("/api/services/status");
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    console.warn("Failed to fetch services status:", e);
    return null;
  }
}

// Unified NLP command execution on server
export async function executeServerCommand(
  command: string,
  customerName?: string,
  customerRole?: string,
  personaMode?: "girlfriend" | "language_coach",
  isAadhaarVerified?: boolean
): Promise<ServiceExecutionResult> {
  try {
    const res = await fetch("/api/services/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ command, customerName, customerRole, personaMode, isAadhaarVerified }),
    });
    if (!res.ok) {
      throw new Error(`Server returned ${res.status}`);
    }
    return await res.json();
  } catch (e: any) {
    console.warn("Failed to execute service command on server:", e);
    return {
      isServiceAction: false,
      error: e.message,
    };
  }
}

// Direct Service Trigger: WhatsApp
export async function sendWhatsAppDirect(to: string, message: string) {
  const res = await fetch("/api/services/whatsapp/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to, message }),
  });
  return await res.json();
}

// Direct Service Trigger: Gmail
export async function sendGmailDirect(to: string, subject: string, body: string) {
  const res = await fetch("/api/services/gmail/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to, subject, body }),
  });
  return await res.json();
}

// Direct Service Trigger: Twilio Voice Call
export async function makeVoiceCallDirect(to: string, message?: string) {
  const res = await fetch("/api/services/voice-call/make", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to, message }),
  });
  return await res.json();
}

// Direct Service Trigger: YouTube Search
export async function searchYouTubeDirect(query: string) {
  const res = await fetch(`/api/services/youtube/search?query=${encodeURIComponent(query)}`);
  return await res.json();
}

// Direct Service Trigger: Instagram Action
export async function instagramActionDirect(action: string, recipientId?: string, message?: string) {
  const res = await fetch("/api/services/instagram/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, recipientId, message }),
  });
  return await res.json();
}

// Client-side quick parser (fallback & instant preview)
export function processCommand(command: string): {
  action: string;
  url?: string;
  isBrowserAction: boolean;
  serviceType?: string;
} {
  const lowerCmd = command.toLowerCase().trim();

  // Voice Call: "Call [number] saying [message]"
  const callMatch = lowerCmd.match(/(?:call|phone|dial)\s+([\+0-9\s\-\(\)]+)/i);
  if (callMatch) {
    return {
      action: `Connecting phone call to ${callMatch[1].trim()} via Twilio Voice!`,
      isBrowserAction: false,
      serviceType: "call",
    };
  }

  // Gmail / Email: "Send email to [recipient] saying [message]"
  const mailMatch = lowerCmd.match(/(?:email|send email to|send gmail to|mail)\s+([^\s,]+@[^\s,]+)/i);
  if (mailMatch) {
    return {
      action: `Drafting and dispatching email to ${mailMatch[1].trim()} via Gmail.`,
      isBrowserAction: false,
      serviceType: "gmail",
    };
  }

  // Instagram
  if (lowerCmd.includes("instagram")) {
    return {
      action: `Connecting to Instagram Graph API!`,
      isBrowserAction: false,
      serviceType: "instagram",
    };
  }

  // General Browsing: "Open [website name]"
  const openMatch = lowerCmd.match(/^open\s+(.+)$/);
  if (
    openMatch &&
    !lowerCmd.includes("youtube") &&
    !lowerCmd.includes("spotify") &&
    !lowerCmd.includes("whatsapp")
  ) {
    let website = openMatch[1].trim().replace(/\s+/g, "");
    if (!website.includes(".")) {
      website += ".com";
    }
    return {
      action: `Opening ${openMatch[1]} for you, ugh.`,
      url: `https://www.${website}`,
      isBrowserAction: true,
      serviceType: "browser",
    };
  }

  // Media Search: "Play [song/video] on YouTube"
  const ytMatch = lowerCmd.match(/^play\s+(.+?)\s+on\s+youtube$/) || lowerCmd.match(/^search\s+(.+?)\s+on\s+youtube$/);
  if (ytMatch) {
    const query = encodeURIComponent(ytMatch[1].trim());
    return {
      action: `Searching and playing ${ytMatch[1]} on YouTube Data API.`,
      url: `https://www.youtube.com/results?search_query=${query}`,
      isBrowserAction: true,
      serviceType: "youtube",
    };
  }

  // Media Search: "Search [query] on Spotify"
  const spotifyMatch = lowerCmd.match(/^search\s+(.+?)\s+on\s+spotify$/);
  if (spotifyMatch) {
    const query = encodeURIComponent(spotifyMatch[1].trim());
    return {
      action: `Searching ${spotifyMatch[1]} on Spotify. Hope it's a banger.`,
      url: `https://open.spotify.com/search/${query}`,
      isBrowserAction: true,
      serviceType: "spotify",
    };
  }

  // WhatsApp Web / Cloud API: "Send a WhatsApp message to [number] saying [message]"
  const waMatch = lowerCmd.match(
    /(?:send\s+a\s+whatsapp\s+message\s+to|whatsapp)\s+([\d\+\s]+)(?:\s+saying\s+(.+))?/i
  );
  if (waMatch) {
    const number = waMatch[1].replace(/\s+/g, "");
    const message = encodeURIComponent(waMatch[2]?.trim() || "Hey");
    return {
      action: `Sending your WhatsApp message to ${number}! Let's hope they reply, Abhishek Angur.`,
      url: `https://web.whatsapp.com/send?phone=${number}&text=${message}`,
      isBrowserAction: true,
      serviceType: "whatsapp",
    };
  }

  return { action: "", isBrowserAction: false };
}
