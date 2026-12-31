export interface ChatHistoryItem {
  sender: "user" | "zoya";
  text: string;
}

export function resetZoyaSession() {
  // Session state managed cleanly across turns
}

// 1. Server-side Non-Streaming Chat via /api/chat
export async function getZoyaResponse(
  prompt: string,
  history: ChatHistoryItem[] = [],
  mode: "fast" | "search" | "thinking" = "fast",
  mediaData?: string,
  mediaMime?: string,
  customerName?: string,
  customerRole?: string,
  personaMode?: "girlfriend" | "language_coach"
): Promise<{ text: string; spokenText?: string; searchQueries?: string[] }> {
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: prompt,
        mode,
        history,
        mediaData,
        mediaMime,
        customerName,
        customerRole,
        personaMode,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error ${response.status}`);
    }

    const data = await response.json();
    return {
      text: data.text || "Something went wrong. Please try again.",
      spokenText: data.spokenText,
      searchQueries: data.searchQueries,
    };
  } catch (error) {
    console.warn("Zoya response error:", error);
    return {
      text: "The server encountered an error. Please try again in a moment.",
      spokenText: "माफ़ कीजिए, सर्वर में थोड़ी दिक्कत आ गई है। कृपया थोड़ी देर में फिर प्रयास करें।",
    };
  }
}

// 2. Server-side Streaming Chat via /api/chat-stream (Server-Sent Events)
export async function streamZoyaResponse(
  prompt: string,
  onChunk: (chunkText: string) => void,
  history: ChatHistoryItem[] = [],
  mode: "fast" | "search" | "thinking" = "fast",
  mediaData?: string,
  mediaMime?: string,
  customerName?: string,
  customerRole?: string,
  personaMode?: "girlfriend" | "language_coach"
): Promise<string> {
  try {
    const response = await fetch("/api/chat-stream", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: prompt,
        mode,
        history,
        mediaData,
        mediaMime,
        customerName,
        customerRole,
        personaMode,
      }),
    });

    if (!response.ok || !response.body) {
      throw new Error(`HTTP error ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let accumulatedText = "";
    let sseBuffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      sseBuffer += decoder.decode(value, { stream: true });
      const frames = sseBuffer.split("\n\n");
      sseBuffer = frames.pop() ?? "";

      for (const frame of frames) {
        const line = frame.trim();
        if (line.startsWith("data: ")) {
          const raw = line.slice(6).trim();
          if (raw === "[DONE]") break;
          try {
            const parsed = JSON.parse(raw);
            if (parsed.text) {
              accumulatedText += parsed.text;
              onChunk(parsed.text);
            }
          } catch (_) {}
        }
      }
    }

    // Flush any remaining complete SSE frame
    const trailing = sseBuffer.trim();
    if (trailing.startsWith("data: ")) {
      const raw = trailing.slice(6).trim();
      if (raw && raw !== "[DONE]") {
        try {
          const parsed = JSON.parse(raw);
          if (parsed.text) {
            accumulatedText += parsed.text;
            onChunk(parsed.text);
          }
        } catch (_) {}
      }
    }

    return accumulatedText || "Something went wrong. Please try again.";
  } catch (err) {
    console.warn("Streaming notice:", err);
    const fallback = await getZoyaResponse(
      prompt,
      history,
      mode,
      mediaData,
      mediaMime,
      customerName,
      customerRole,
      personaMode
    );
    onChunk(fallback.text);
    return fallback.text;
  }
}

// 3. Server-side TTS Audio Generation via /api/tts (with automatic 429 quota cooldown)
let ttsCooldownUntil = 0;

export async function getZoyaAudio(
  text: string,
  voiceName: string = "Aoede",
  personaMode?: "girlfriend" | "language_coach"
): Promise<string | null> {
  if (!text || !text.trim()) return null;
  if (Date.now() < ttsCooldownUntil) {
    return null;
  }

  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text, voiceName, personaMode }),
    });

    if (res.status === 429) {
      // Back off backend TTS for 60 seconds after quota limit so voice stays instant via local hi-IN fallback
      ttsCooldownUntil = Date.now() + 60_000;
      console.warn("Backend TTS quota reached; using browser Hindi voice fallback temporarily.");
      return null;
    }

    if (res.ok) {
      const data = await res.json();
      if (data?.audio) {
        return data.audio;
      }
    }
  } catch (err) {
    console.warn("Backend TTS notice:", err);
  }
  return null;
}
