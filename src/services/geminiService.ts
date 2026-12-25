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
  mediaMime?: string
): Promise<{ text: string; searchQueries?: string[] }> {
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
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error ${response.status}`);
    }

    const data = await response.json();
    return {
      text: data.text || "Kuch toh gadbad hai, daya! Try again.",
      searchQueries: data.searchQueries,
    };
  } catch (error) {
    console.error("Zoya response error:", error);
    return {
      text: "Arey yaar, server responds with error. Dimaag mat kha please, try again in a bit!",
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
  mediaMime?: string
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
      }),
    });

    if (!response.ok || !response.body) {
      throw new Error(`HTTP error ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let accumulatedText = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split("\n\n");
      for (const line of lines) {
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

    return accumulatedText || "Kuch toh gadbad hai, daya!";
  } catch (err) {
    console.error("Streaming error:", err);
    const fallback = await getZoyaResponse(prompt, history, mode, mediaData, mediaMime);
    onChunk(fallback.text);
    return fallback.text;
  }
}

// 3. Server-side TTS Audio Generation via /api/tts
export async function getZoyaAudio(text: string, voiceName: string = "Kore"): Promise<string | null> {
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text, voiceName }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.audio) {
        return data.audio;
      }
    }
  } catch (err) {
    console.error("Backend TTS error:", err);
  }
  return null;
}
