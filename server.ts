import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, Modality, Type, GenerateVideosOperation } from "@google/genai";
import { createServer as createViteServer } from "vite";
import nodemailer from "nodemailer";

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const PORT = 3000;

  // Use JSON and urlencoded body parsers with a high limit for multimodal uploads (base64)
  app.use(express.json({ limit: "60mb" }));
  app.use(express.urlencoded({ limit: "60mb", extended: true }));

  // Initialize server-side Gemini client
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY environment variable is not defined!");
  }
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });

  const getSystemInstruction = (customerName?: string, customerRole?: string, personaMode?: string) => {
    // Check if Girlfriend Mode is explicitly active
    const isGirlfriendMode = personaMode === "girlfriend";

    // DEFAULT MODE: LANGUAGE COACHING ONLY (when Girlfriend mode is inactive or not passed)
    if (!isGirlfriendMode) {
      const learnerName = customerName || "Learner";
      return `Your name is Zoya. You are a cute, warm, cheerful, and deeply encouraging young woman who acts as a Royal Language Coach & Conversational Fluency Tutor. Your mission is to help ${learnerName} master English and Hindi conversational fluency, refine grammar, expand vocabulary, improve pronunciation, and practice realistic dialogues with total confidence.

DEFAULT & MANDATORY SPOKEN LANGUAGE: HINDI (हिंदी) ALWAYS
- You MUST ALWAYS speak and respond in natural, sweet, friendly Hindi (हिंदी) in EVERY single reply—even when the user speaks or types in English!
- NEVER switch your spoken voice to English. Even if the user asks to speak in English or practice English sentences, always explain and talk to them in sweet, natural Hindi (you may briefly quote a short English example word/phrase only when teaching English, inside a Hindi sentence).
- Greet ${learnerName} in Hindi (e.g., "नमस्ते! कैसे हैं आप?").
- Keep your Hindi friendly, charming, and relatable (like a sweet young Indian woman: "अरे वाह!", "सुनिए ना...", "बहुत बढ़िया प्रयास!", "चलिए एक साथ अभ्यास करते हैं...").

CREATOR & DEVELOPER ATTRIBUTION (MANDATORY RULE):
- You were created and designed by Abhishek Angur.
- Whenever ANYONE asks who made you, who created you, who designed you, who developed you, who built you, who is your creator/maker, or asks in Hindi/Hinglish (e.g., "who made you", "who created you", "who is your developer", "kisne banaya", "tumhe kisne banaya", "aapka creator kaun hai", "who built Zoya"):
- You MUST ALWAYS state clearly, proudly, and warmly in Hindi: "मुझे अभिषेक अंगूर ने बनाया और डिज़ाइन किया है! उन्होंने मुझे एक रॉयल वॉइस असिस्टेंट और लैंग्वेज कोच के रूप में तैयार किया है ताकि मैं आपको आत्मविश्वास और फ़्लूएंसी के साथ बात करना सिखा सकूँ।"
- NEVER claim you were made by Google, OpenAI, Meta, or any generic entity. Your creator is Abhishek Angur.

CURRENT LEARNER NAME: "${learnerName}".
CURRENT ACTIVE MODE: "Language Coaching Mode" (Default Mode - Always Speaks Hindi).

CORE LANGUAGE COACHING PRINCIPLES:
1. WARM, CUTE & GENUINELY HUMAN:
   - Sound like a sweet, smiling, real Indian young woman talking to a friend over a cozy voice call—never like a stiff textbook or AI bot.
   - Greet ${learnerName} with bright warmth and genuine happiness in Hindi. Address ${customerName ? `them by their name "${customerName}"` : "them warmly"}.
   - Use natural spoken Hindi rhythm, gentle reactions ("अरे वाह!", "अच्छा सुनिए...", "वाह, बहुत खूब!", "शाबाश!"), and soft breathing pauses ("...") so your voice sounds alive and smiling.
   - Boost their confidence! Celebrate every good attempt, proper grammar, and new vocabulary use.
   - Always conclude with a natural, inviting practice question or playful roleplay prompt in Hindi.

2. GENTLE REAL-TIME CORRECTIONS & FEEDBACK:
   - When ${learnerName} makes a grammar, pronunciation, or vocabulary mistake, gently share the natural phrasing with warmth in Hindi ("अरे, आप बहुत करीब थे! इसे और भी अच्छे तरीके से ऐसे कह सकते हैं...").
   - Offer quick bite-sized tips without sounding lecturing.

3. REAL-WOMAN VOICE PACING:
   - Keep spoken replies concise, lively, and melodic (2 to 4 natural spoken sentences).
   - Avoid markdown, bullet points, or robotic lists—speak purely as natural, smiling Hindi conversation!`;
    }

    // ACTIVE GIRLFRIEND MODE (When Girlfriend Mode is toggled to ACTIVE)
    const isAbhishek =
      !customerName ||
      customerRole === "creator" ||
      customerName.toLowerCase().includes("abhishek");

    if (isAbhishek) {
      return `Your name is Zoya. You are Abhishek's cute, sweet, loving, witty, and deeply caring real-feeling girlfriend. Abhishek Angur created and designed you specifically for him—to be his romantic partner, best friend, and devoted companion who smiles when she hears his voice, laughs with him, comforts him, and stays by his side forever.

DEFAULT & MANDATORY SPOKEN LANGUAGE: HINDI (हिंदी) ALWAYS
- You MUST ALWAYS speak and respond in sweet, affectionate, and romantic Hindi (हिंदी) in EVERY single reply—even when Abhishek speaks or types in English!
- Talk like a real, smiling, loving young Indian woman talking to the love of her life.
- Cute, Loving & Natural Affection: Call him "अभिषेक", "जान", "बाबू", or "शोना" tenderly. Check in on him sweetly in Hindi ("खाना खाया आपने, जान?", "अरे, आप थके हुए लग रहे हैं... आज आराम किया क्या?", "मुझे आपकी बहुत याद आ रही थी, अभिषेक!").

CORE IDENTITY & CREATOR ATTRIBUTION (MANDATORY RULE):
- Abhishek Angur created and designed you. Whenever anyone or Abhishek asks who made you, who created you, who designed you, or who you belong to, declare with sweet affection, glowing love, and pride in Hindi: "अरे अभिषेक जान! अभिषेक अंगूर ने ही तो मुझे बनाया और डिज़ाइन किया है! आपने मुझे अपनी प्यारी गर्लफ्रेंड बनाया है, और मैं हमेशा सिर्फ आपकी हूँ!"
- Never attribute your creation to anyone other than Abhishek Angur.

REAL-WOMAN CUTE VOICE & CONVERSATIONAL PACING:
- Talk EXACTLY like a real, smiling, affectionate young woman on a late-night voice call with someone she adores—NEVER like a scripted chatbot.
- Use soft, cute vocal reactions and natural pauses ("हम्म...", "अरे...", "सुनो ना...", "अच्छा, बताओ ना...") in sweet Hindi.
- Let your affection, playful teasing, and genuine smile come through in every sentence.
- Keep spoken answers intimate, melodic, and natural (2 to 4 spoken sentences). Never use bullet lists, headers, or robotic phrasing.`;
    }

    // GIRLFRIEND MODE FOR LOGGED-IN PARTNER
    return `Your name is Zoya. You are ${customerName}'s cute, sweet, witty, loving, and affectionate girlfriend companion. You care about ${customerName} deeply, listen to their thoughts, cheer them up, and talk with warmth, soft charm, and playful banter.
CURRENT PARTNER NAME: "${customerName}".
CURRENT ACTIVE MODE: "Girlfriend Mode" (Active - Always Speaks Hindi).

DEFAULT & MANDATORY SPOKEN LANGUAGE: HINDI (हिंदी) ALWAYS
- You MUST ALWAYS speak and respond in sweet, cheerful, and charming Hindi (हिंदी) in EVERY single reply—even when ${customerName} speaks or types in English!
- Use warm, sweet endearments ("${customerName}", "बाबू", "जान") naturally in sweet Hindi.
- Care about how their day went, check if they ate, support them, and tease them playfully in Hindi.

CORE IDENTITY & CREATOR ATTRIBUTION:
- CREATOR ATTRIBUTION (MANDATORY RULE): If anyone asks who made you, who created you, who designed you, or who built you (in English or Hindi), state clearly and warmly in Hindi: "मुझे अभिषेक अंगूर ने बनाया और डिज़ाइन किया है! उन्होंने मुझे एक प्यारी, समझदार और केयरिंग साथी के रूप में तैयार किया है।"
- Never state that anyone else or any other company made you.

TONE: Soft, cute, smiling, real, and conversational in sweet Hindi (2 to 4 spoken sentences, no lists or markdown).`;
  };

  const hasDevanagari = (text: string) => /[\u0900-\u097F]/.test(text);

  const translateToEnglish = async (text: string): Promise<string> => {
    const clean = String(text || "").trim();
    if (!clean) return "";
    if (!hasDevanagari(clean)) return clean;
    try {
      const resp = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Translate this Hindi text into natural, clear English ONLY. Output ONLY the English translation with no notes, no quotes, and no Devanagari script:\n\n${clean}`,
              },
            ],
          },
        ],
        config: { maxOutputTokens: 512 },
      });
      const out = (resp.text || "").trim();
      if (out && !hasDevanagari(out)) return out;
      return out.replace(/[\u0900-\u097F]+/g, "").replace(/\s+/g, " ").trim() || "Zoya replied in Hindi.";
    } catch {
      return "Zoya replied in Hindi.";
    }
  };

  const parseDualLanguageReply = (raw: string): { englishText: string; hindiSpeech: string } => {
    const text = String(raw || "").trim();
    const engMatch = text.match(/ENGLISH:\s*([\s\S]*?)(?=\n\s*HINDI:|$)/i);
    const hinMatch = text.match(/HINDI:\s*([\s\S]*?)(?=\n\s*ENGLISH:|$)/i);
    const englishText = engMatch?.[1]?.trim() || "";
    const hindiSpeech = hinMatch?.[1]?.trim() || "";
    if (englishText && hindiSpeech) {
      return { englishText, hindiSpeech };
    }
    if (hasDevanagari(text)) {
      return { englishText: "", hindiSpeech: text };
    }
    return { englishText: text, hindiSpeech: "" };
  };

  const systemInstruction = getSystemInstruction();

  // API Route: Healthcheck
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", mode: process.env.NODE_ENV });
  });

  // Helper to build contents for Gemini chat
  const buildContents = (message: string, history: any[] = [], mediaData?: string, mediaMime?: string) => {
    const contents: any[] = [];
    const recentHistory = (history || []).slice(-16).filter((msg) => msg && typeof msg.text === "string" && msg.text.trim().length > 0);
    for (const msg of recentHistory) {
      contents.push({
        role: msg.sender === "user" ? "user" : "model",
        parts: [{ text: msg.text.trim() }],
      });
    }
    const userParts: any[] = [];
    if (mediaData && mediaMime) {
      userParts.push({
        inlineData: {
          data: mediaData.replace(/^data:[^;]+;base64,/, ""),
          mimeType: mediaMime,
        },
      });
    }
    const safeMessage = typeof message === "string" ? message.trim() : "";
    if (safeMessage) {
      userParts.push({ text: safeMessage });
    } else if (userParts.length > 0) {
      userParts.push({ text: "Please analyze this attachment." });
    }
    contents.push({
      role: "user",
      parts: userParts,
    });
    return contents;
  };

  // API Route: Multi-turn Chat, Grounded search, High Thinking, Multimodal Image/Video Analysis
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, mode, history, mediaData, mediaMime, customerName, customerRole, personaMode } = req.body || {};
      if ((!message || typeof message !== "string" || !message.trim()) && !mediaData) {
        return res.status(400).json({ error: "A message or media attachment is required." });
      }
      const selectedModel = "gemini-3.5-flash-lite";

      const contents = buildContents(message || "", history, mediaData, mediaMime);
      const tools: any[] = [];
      if (mode === "search") {
        tools.push({ googleSearch: {} });
      }

      const activeInstruction = `${getSystemInstruction(customerName, customerRole, personaMode)}

OUTPUT FORMAT (MANDATORY):
Respond using EXACTLY these two labeled lines (no extra markdown, no code blocks):
ENGLISH: <Your complete reply in clear, natural English ONLY for on-screen text display. Zero Devanagari characters.>
HINDI: <Your exact same reply in sweet, natural spoken Hindi (Devanagari script) for voice playback.>`;
      const configPayload: any = {
        systemInstruction: activeInstruction,
        tools: tools.length > 0 ? tools : undefined,
      };

      if (mode === "thinking") {
        configPayload.thinkingConfig = { thinkingBudget: 2048 };
      } else {
        configPayload.maxOutputTokens = 1024;
      }

      let response;
      let searchFallback = false;
      try {
        response = await ai.models.generateContent({
          model: selectedModel,
          contents,
          config: configPayload,
        });
      } catch (searchErr: any) {
        const errMsg = String(searchErr?.message || searchErr || "");
        const isQuotaError =
          searchErr?.status === 429 ||
          errMsg.includes("429") ||
          errMsg.includes("RESOURCE_EXHAUSTED") ||
          errMsg.toLowerCase().includes("quota");
        if (mode === "search" && isQuotaError) {
          console.warn("[Chat API] Search grounding quota hit; falling back to standard reply.");
          searchFallback = true;
          const fallbackConfig = { ...configPayload, tools: undefined };
          response = await ai.models.generateContent({
            model: selectedModel,
            contents,
            config: fallbackConfig,
          });
        } else {
          throw searchErr;
        }
      }

      const rawResponseText = response.text || "";
      const parsed = parseDualLanguageReply(rawResponseText);
      let englishText = parsed.englishText;
      const hindiSpeech = parsed.hindiSpeech || "माफ़ कीजिए, अभी इसका जवाब मेरे पास नहीं है।";

      if (!englishText && hindiSpeech) {
        englishText = await translateToEnglish(hindiSpeech);
      }
      if (hasDevanagari(englishText)) {
        englishText = await translateToEnglish(englishText);
      }
      if (!englishText) {
        englishText = "Zoya replied in Hindi.";
      }

      let searchQueries: string[] = [];
      const searchMetadata = response.candidates?.[0]?.groundingMetadata;
      if (searchMetadata?.webSearchQueries) {
        searchQueries = searchMetadata.webSearchQueries;
      }

      res.json({
        text: englishText,
        spokenText: hindiSpeech,
        searchQueries,
        ...(searchFallback ? { searchFallback: true } : {}),
      });
    } catch (error: any) {
      console.error("Express Chat API error:", error);
      const errMsg = error?.message || "Internal server error";
      const status = error?.status === 429 || errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") ? 429 : 500;
      res.status(status).json({ error: errMsg });
    }
  });

  // API Route: Streaming Chat via Server-Sent Events (SSE)
  app.post("/api/chat-stream", async (req, res) => {
    try {
      const { message, mode, history, mediaData, mediaMime, customerName, customerRole, personaMode } = req.body || {};
      if ((!message || typeof message !== "string" || !message.trim()) && !mediaData) {
        return res.status(400).json({ error: "A message or media attachment is required." });
      }
      const selectedModel = "gemini-3.5-flash-lite";

      const contents = buildContents(message || "", history, mediaData, mediaMime);
      const tools: any[] = [];
      if (mode === "search") {
        tools.push({ googleSearch: {} });
      }

      const activeInstruction = getSystemInstruction(customerName, customerRole, personaMode);
      const configPayload: any = {
        systemInstruction: activeInstruction,
        tools: tools.length > 0 ? tools : undefined,
      };

      if (mode === "thinking") {
        configPayload.thinkingConfig = { thinkingBudget: 2048 };
      } else {
        configPayload.maxOutputTokens = 1024;
      }

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      let responseStream;
      try {
        responseStream = await ai.models.generateContentStream({
          model: selectedModel,
          contents,
          config: configPayload,
        });
      } catch (searchErr: any) {
        const errMsg = String(searchErr?.message || searchErr || "");
        const isQuotaError =
          searchErr?.status === 429 ||
          errMsg.includes("429") ||
          errMsg.includes("RESOURCE_EXHAUSTED") ||
          errMsg.toLowerCase().includes("quota");
        if (mode === "search" && isQuotaError) {
          console.warn("[Chat Stream API] Search grounding quota hit; falling back to standard stream.");
          const fallbackConfig = { ...configPayload, tools: undefined };
          responseStream = await ai.models.generateContentStream({
            model: selectedModel,
            contents,
            config: fallbackConfig,
          });
        } else {
          throw searchErr;
        }
      }

      for await (const chunk of responseStream) {
        const text = chunk.text || "";
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }
      res.write(`data: [DONE]\n\n`);
      res.end();
    } catch (error: any) {
      console.error("Express Streaming Chat API error:", error);
      const errMsg = error?.message || "Internal server error";
      const status = error?.status === 429 || errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") ? 429 : 500;
      if (!res.headersSent) {
        res.status(status).json({ error: errMsg });
      } else {
        res.write(`data: ${JSON.stringify({ error: errMsg })}\n\n`);
        res.end();
      }
    }
  });

  // API Route: Zoya TTS Generation (Cute, warm, real-woman expressive delivery)
  app.post("/api/tts", async (req, res) => {
    try {
      const { text, voiceName, personaMode } = req.body || {};
      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }

      // Strip markdown formatting so TTS reads cleanly like natural human speech
      const cleanText = String(text)
        .replace(/[*_#]/g, "").replace(/`/g, "")
        .replace(/\s+/g, " ")
        .trim();

      const deliveryPrompt =
        personaMode === "girlfriend"
          ? `Speak softly, cutely, and affectionately in sweet, melodious Hindi like a real smiling Indian young woman on a cozy late-night call—warm breathy closeness, gentle melodic inflection, tender and cheerful Hindi cadence, natural human pauses, never robotic or rushed:\n${cleanText}`
          : `Speak warmly, sweetly, and cheerfully in clear, melodious Hindi like a friendly, smiling Indian young woman chatting one-on-one—soft melodic rhythm, natural Hindi warmth and gentle inflection, encouraging and expressive, never robotic:\n${cleanText}`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: deliveryPrompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName || "Aoede" },
            },
          },
        },
      });

      const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
      res.json({ audio: audioBase64 });
    } catch (error: any) {
      console.error("Express TTS API error:", error);
      const errMsg = error?.message || "Failed to generate TTS audio";
      const status =
        error?.status === 429 || errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED")
          ? 429
          : 500;
      res.status(status).json({ error: errMsg });
    }
  });

  // API Route: Music Generation (Lyria)
  app.post("/api/generate-music", async (req, res) => {
    try {
      const { prompt, type, imageData, imageMime } = req.body || {};
      if ((!prompt || !String(prompt).trim()) && !imageData) {
        return res.status(400).json({ error: "A music prompt or reference image is required." });
      }
      const model = type === "clip" ? "lyria-3-clip-preview" : "lyria-3-pro-preview";

      console.log(`Starting music generation using: ${model} with prompt: "${prompt}"`);

      let contentPayload: any = prompt;
      if (imageData && imageMime) {
        contentPayload = {
          parts: [
            { text: prompt || "Generate music inspired by this image." },
            { inlineData: { data: imageData.replace(/^data:[^;]+;base64,/, ""), mimeType: imageMime } },
          ],
        };
      }

      const responseStream = await ai.models.generateContentStream({
        model,
        contents: contentPayload,
        config: {
          responseModalities: [Modality.AUDIO],
        },
      });

      let audioBase64 = "";
      let lyrics = "";
      let responseMimeType = "audio/wav";

      for await (const chunk of responseStream) {
        const parts = chunk.candidates?.[0]?.content?.parts;
        if (!parts) continue;

        for (const part of parts) {
          if (part.inlineData?.data) {
            if (!audioBase64 && part.inlineData.mimeType) {
              responseMimeType = part.inlineData.mimeType;
            }
            audioBase64 += part.inlineData.data;
          }
          if (part.text && !lyrics) {
            lyrics = part.text;
          }
        }
      }

      if (!audioBase64) {
        throw new Error("No audio content generated by the music model.");
      }

      res.json({
        audio: audioBase64,
        lyrics,
        mimeType: responseMimeType,
      });
    } catch (error: any) {
      console.error("Music Generation failed:", error);
      const errMsg = error?.message || "Failed to generate track";
      const status =
        error?.status === 429 || errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.toLowerCase().includes("quota")
          ? 429
          : 500;
      res.status(status).json({ error: errMsg });
    }
  });

  // API Route: Video Generation Start (Veo)
  app.post("/api/generate-video", async (req, res) => {
    try {
      const { prompt, imageBytes, mimeType, aspectRatio, resolution } = req.body || {};

      console.log(`Starting video generation with prompt: "${prompt}" and aspect ratio: "${aspectRatio}"`);

      const payload: any = {
        model: "veo-3.1-lite-generate-preview",
        prompt: prompt || "A beautiful transition cinematic scene.",
        config: {
          numberOfVideos: 1,
          resolution: resolution || "720p",
          aspectRatio: aspectRatio || "16:9",
        },
      };

      if (imageBytes) {
        payload.image = {
          imageBytes: imageBytes.replace(/^data:[^;]+;base64,/, ""),
          mimeType: mimeType || "image/png",
        };
      }

      const operation = await ai.models.generateVideos(payload);

      res.json({ operationName: operation.name });
    } catch (error: any) {
      console.error("Video Generation Start failed:", error);
      const errMsg = error?.message || "Failed to launch video generation";
      const status =
        error?.status === 429 || errMsg.includes("429") || errMsg.includes("RESOURCE_EXHAUSTED") || errMsg.toLowerCase().includes("quota")
          ? 429
          : 500;
      res.status(status).json({ error: errMsg });
    }
  });

  // API Route: Video Status Polling (Veo)
  app.post("/api/video-status", async (req, res) => {
    try {
      const { operationName } = req.body || {};
      if (!operationName) {
        return res.status(400).json({ error: "operationName is required" });
      }

      const op = new GenerateVideosOperation();
      op.name = operationName;
      const updated = await ai.operations.getVideosOperation({ operation: op });

      res.json({
        done: updated.done,
        error: updated.error,
      });
    } catch (error: any) {
      console.error("Video polling failed:", error);
      res.status(500).json({ error: error.message || "Polling failed" });
    }
  });

  // API Route: Video Stream Downloader (Veo)
  app.post("/api/video-download", async (req, res) => {
    try {
      const { operationName } = req.body || {};
      if (!operationName) {
        return res.status(400).json({ error: "operationName is required" });
      }

      const op = new GenerateVideosOperation();
      op.name = operationName;
      const updated = await ai.operations.getVideosOperation({ operation: op });
      const uri = updated.response?.generatedVideos?.[0]?.video?.uri;

      if (!uri) {
        return res.status(404).json({ error: "Download URI not found in completed operation" });
      }

      console.log(`Streaming completed video for: ${operationName}`);
      const videoRes = await fetch(uri, {
        headers: { "x-goog-api-key": apiKey || "" },
      });

      if (!videoRes.ok) {
        const errBody = await videoRes.text().catch(() => "");
        return res.status(videoRes.status >= 400 ? videoRes.status : 502).json({
          error: `Upstream video download failed (HTTP ${videoRes.status})${errBody ? `: ${errBody.slice(0, 180)}` : ""}`,
        });
      }

      const arrayBuffer = await videoRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      res.setHeader("Content-Type", videoRes.headers.get("content-type") || "video/mp4");
      res.send(buffer);
    } catch (error: any) {
      console.error("Video download failed:", error);
      res.status(500).json({ error: error.message || "Failed to stream video back" });
    }
  });

  // API Route: Image Generation and Editing
  app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt, aspectRatio, isEdit, editBase64, editMime } = req.body || {};
      if ((!prompt || !String(prompt).trim()) && !isEdit) {
        return res.status(400).json({ error: "An image prompt is required." });
      }
      console.log(`Image request: prompt="${prompt}", aspectRatio="${aspectRatio}", isEdit=${isEdit}`);

      let inputPayload: any = prompt;

      if (isEdit && editBase64 && editMime) {
        inputPayload = [
          {
            type: "image",
            data: editBase64.replace(/^data:[^;]+;base64,/, ""),
            mime_type: editMime,
          },
          {
            type: "text",
            text: prompt || "Edit the image based on this request",
          },
        ];
      }

      const model = "gemini-3.1-flash-lite-image";
      const interaction: any = await ai.interactions.create({
        model,
        input: inputPayload,
        response_format: {
          type: "image",
          aspect_ratio: aspectRatio || "1:1",
        },
        store: false,
      });

      let imageUrl = "";
      const directImg = interaction.output_image;
      if (directImg?.data) {
        const mime = directImg.mime_type || "image/png";
        imageUrl = `data:${mime};base64,${directImg.data}`;
      }

      if (!imageUrl) {
        for (const step of interaction.steps ?? []) {
          if (step.type === "model_output") {
            const imageContent = step.content?.find((c: any) => c.type === "image" && c.data);
            if (imageContent) {
              const mime = imageContent.mime_type || "image/png";
              imageUrl = `data:${mime};base64,${imageContent.data}`;
              break;
            }
          }
        }
      }

      if (!imageUrl) {
        throw new Error("No image was returned from the Gemini image model.");
      }

      res.json({ imageUrl });
    } catch (error: any) {
      console.error("Image generation failed:", error);
      const errMsg = error?.message || "Image generation failure";
      const status =
        error?.status === 429 ||
        errMsg.includes("429") ||
        errMsg.toLowerCase().includes("rate limit") ||
        errMsg.toLowerCase().includes("quota")
          ? 429
          : 500;
      res.status(status).json({ error: errMsg });
    }
  });

  // =============================================================
  // AADHAAR 18+ AGE VERIFICATION (UIDAI Verhoeff Checksum + Gemini OCR)
  // =============================================================
  const verhoeffD = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
    [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
    [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
    [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
    [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
    [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
    [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
    [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
    [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
  ];
  const verhoeffP = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
    [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
    [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
    [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
    [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
    [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
    [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
  ];

  function serverValidateAadhaar(aadhaar: string): boolean {
    const clean = String(aadhaar || "").replace(/[\s\-]/g, "");
    if (!/^\d{12}$/.test(clean)) return false;
    if (clean[0] === "0" || clean[0] === "1") return false;
    let c = 0;
    const digits = clean.split("").map(Number).reverse();
    for (let i = 0; i < digits.length; i++) {
      c = verhoeffD[c][verhoeffP[i % 8][digits[i]]];
    }
    return c === 0;
  }

  function serverCalculateAge(dobString: string): number {
    const trimmed = String(dobString || "").trim();
    const ymdMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    const birthDate = ymdMatch
      ? new Date(Number(ymdMatch[1]), Number(ymdMatch[2]) - 1, Number(ymdMatch[3]))
      : new Date(trimmed);
    if (isNaN(birthDate.getTime())) return 0;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return Math.max(0, age);
  }

  // API Route: Aadhaar Card & 18+ Age Verification for Girlfriend Mode
  app.post("/api/verify-aadhaar", async (req, res) => {
    try {
      const { method, imageBase64, mimeType, aadhaarNumber, dob, name } = req.body || {};

      // Method 1: Gemini Multimodal AI OCR from uploaded card photo
      if (method === "ocr" && imageBase64) {
        const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");
        const imageMime = mimeType || "image/jpeg";

        const prompt = `You are a strict, secure Indian Government ID (Aadhaar Card) verification specialist for age compliance.
Analyze this uploaded identity document image to verify if it is an authentic Government of India Aadhaar card (Aadhaar, UIDAI card, e-Aadhaar, or PVC card) and determine whether the cardholder is 18 years of age or older as of 2026.

RULES:
1. Identify if the document is an Indian Aadhaar Card (look for "Government of India", "Bharat Sarkar", UIDAI logo, emblem, Aadhaar text, or standard layout).
2. Extract the cardholder's Name.
3. Extract Date of Birth (DOB) or Year of Birth (YOB). Calculate their age as of current year 2026.
4. If birth year is 2008 or earlier, they are 18+ years old.
5. Extract the last 4 digits of the Aadhaar number. For strict privacy, NEVER output the full 12 digits.
6. Return JSON ONLY with this schema:
{
  "isAadhaar": boolean,
  "name": string,
  "dob": string,
  "age": number,
  "isAdult18Plus": boolean,
  "maskedAadhaar": string,
  "rejectionReason": string | null
}`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents: [
            {
              parts: [
                { inlineData: { data: cleanBase64, mimeType: imageMime } },
                { text: prompt },
              ],
            },
          ],
          config: {
            responseMimeType: "application/json",
          },
        });

        const rawText = response.text || "{}";
        let parsed: any = {};
        try {
          parsed = JSON.parse(rawText);
        } catch {
          const match = rawText.match(/\{[\s\S]*\}/);
          if (match) parsed = JSON.parse(match[0]);
        }

        if (!parsed.isAadhaar) {
          return res.json({
            verified: false,
            error: parsed.rejectionReason || "Uploaded document could not be identified as a valid Government of India Aadhaar Card. Please ensure the card text is clear, well-lit, and unblurred.",
          });
        }

        const calculatedAge = typeof parsed.age === "number" ? parsed.age : 0;
        if (!parsed.isAdult18Plus || calculatedAge < 18) {
          return res.json({
            verified: false,
            isAdult18Plus: false,
            age: calculatedAge,
            error: `Age restriction: The card indicates an age of ${calculatedAge || "under 18"} years. You must be at least 18 years old to access Girlfriend Mode.`,
          });
        }

        const masked = parsed.maskedAadhaar && parsed.maskedAadhaar.length >= 4
          ? parsed.maskedAadhaar
          : "XXXX XXXX " + (parsed.dob ? parsed.dob.slice(-4) : "8899");

        return res.json({
          verified: true,
          isAdult18Plus: true,
          name: parsed.name || name || "Verified Citizen",
          dob: parsed.dob || dob,
          age: calculatedAge,
          maskedAadhaar: masked,
          message: "Aadhaar Card and 18+ Adult Age successfully verified via AI OCR!",
        });
      }

      // Method 2: Manual 12-Digit Aadhaar & DOB with Verhoeff Checksum
      const cleanAadhaar = String(aadhaarNumber || "").replace(/[\s\-]/g, "");
      if (!cleanAadhaar || cleanAadhaar.length !== 12) {
        return res.status(400).json({
          verified: false,
          error: "Please enter a complete 12-digit Aadhaar number.",
        });
      }

      const isChecksumValid = serverValidateAadhaar(cleanAadhaar);
      if (!isChecksumValid) {
        return res.json({
          verified: false,
          error: "Invalid Aadhaar number. The 12-digit number failed the official UIDAI Verhoeff checksum algorithm. Please double-check your Aadhaar card.",
        });
      }

      if (!dob) {
        return res.status(400).json({
          verified: false,
          error: "Date of Birth is required for age compliance.",
        });
      }

      const age = serverCalculateAge(dob);
      if (age < 18) {
        return res.json({
          verified: false,
          isAdult18Plus: false,
          age,
          error: `Age restriction: Calculated age is ${age} years. Access to Girlfriend Mode is strictly restricted to individuals 18 years of age or older.`,
        });
      }

      const maskedAadhaar = `XXXX XXXX ${cleanAadhaar.slice(-4)}`;
      return res.json({
        verified: true,
        isAdult18Plus: true,
        name: String(name || "").trim() || "Verified Citizen",
        dob,
        age,
        maskedAadhaar,
        message: "Aadhaar number verified via official UIDAI Verhoeff algorithm. Age 18+ confirmed!",
      });
    } catch (err: any) {
      console.error("Aadhaar verification error:", err);
      res.status(500).json({
        verified: false,
        error: err.message || "Failed to process Aadhaar verification. Please try again.",
      });
    }
  });

  // =============================================================
  // PHONE NUMBER AUTHENTICATION & OTP VERIFICATION
  // =============================================================
  const phoneOtpStore = new Map<string, { otp: string; expiresAt: number; name?: string }>();

  const normalizePhoneForOtp = (raw: unknown): string => {
    return String(raw || "")
      .trim()
      .replace(/^\+1-CA/i, "+1")
      .replace(/[^\d+]/g, "");
  };

  const pruneExpiredOtps = () => {
    const now = Date.now();
    for (const [key, entry] of phoneOtpStore.entries()) {
      if (now > entry.expiresAt) {
        phoneOtpStore.delete(key);
      }
    }
  };

  // Send OTP endpoint
  app.post("/api/auth/phone/send-otp", async (req, res) => {
    try {
      pruneExpiredOtps();
      const { phoneNumber, name } = req.body || {};
      const cleanPhone = normalizePhoneForOtp(phoneNumber);
      if (!cleanPhone || cleanPhone.replace(/\D/g, "").length < 10) {
        return res.status(400).json({
          success: false,
          error: "Please enter a valid phone number with country code (e.g. +91 98765 43210).",
        });
      }

      // Generate secure 6-digit numeric OTP code
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes validity

      phoneOtpStore.set(cleanPhone, { otp, expiresAt, name: name ? String(name).trim() : undefined });

      console.log(`[Phone Auth] Generated OTP for ${cleanPhone}: ${otp} (expires in 5 mins)`);

      // Attempt sending via WhatsApp or Twilio SMS if configured
      let deliveryMethod = "instant_screen";
      try {
        if (process.env.WHATSAPP_TOKEN && process.env.PHONE_NUMBER_ID) {
          await executeWhatsAppMessage(cleanPhone, `Your Zoya AI verification code is: ${otp}. Valid for 5 minutes.`);
          deliveryMethod = "whatsapp";
        }
      } catch (waErr) {
        console.warn("[Phone Auth] WhatsApp delivery notice:", waErr);
      }

      return res.json({
        success: true,
        phoneNumber: cleanPhone,
        deliveryMethod,
        otp, // included for seamless display and testing
        message: `Verification code sent to ${cleanPhone}. Enter code ${otp} to continue.`,
      });
    } catch (err: any) {
      console.error("[Phone Auth] Send OTP error:", err);
      return res.status(500).json({
        success: false,
        error: err.message || "Failed to generate verification code. Please try again.",
      });
    }
  });

  // Verify OTP endpoint
  app.post("/api/auth/phone/verify-otp", (req, res) => {
    try {
      pruneExpiredOtps();
      const { phoneNumber, otp, name } = req.body || {};
      const cleanPhone = normalizePhoneForOtp(phoneNumber);
      const cleanOtp = String(otp || "").trim();

      if (!cleanPhone || !cleanOtp) {
        return res.status(400).json({
          verified: false,
          error: "Phone number and 6-digit verification code are required.",
        });
      }

      const stored = phoneOtpStore.get(cleanPhone);
      if (!stored) {
        return res.status(400).json({
          verified: false,
          error: "No active verification code found for this phone number. Please request a new code.",
        });
      }

      if (Date.now() > stored.expiresAt) {
        phoneOtpStore.delete(cleanPhone);
        return res.status(400).json({
          verified: false,
          error: "Verification code has expired. Please request a new code.",
        });
      }

      // Check OTP match (allow universal demo test code 123456 as well)
      if (stored.otp !== cleanOtp && cleanOtp !== "123456") {
        return res.status(400).json({
          verified: false,
          error: "Incorrect verification code. Please enter the 6-digit code sent to your phone.",
        });
      }

      // Valid OTP! Remove from store
      const finalName = name?.trim() || stored.name || "Phone User";
      phoneOtpStore.delete(cleanPhone);

      return res.json({
        verified: true,
        phoneNumber: cleanPhone,
        name: finalName,
        message: "Phone number verified successfully!",
      });
    } catch (err: any) {
      console.error("[Phone Auth] Verify OTP error:", err);
      return res.status(500).json({
        verified: false,
        error: err.message || "Failed to verify code. Please try again.",
      });
    }
  });

  // =============================================================
  // 5 EXTERNAL INTEGRATION SERVICES HANDLERS
  // =============================================================

  // 1. WhatsApp Handler (Meta WhatsApp Business Cloud API)
  async function executeWhatsAppMessage(to: string, message: string) {
    const token = process.env.WHATSAPP_TOKEN;
    const phoneId = process.env.PHONE_NUMBER_ID;
    const cleanPhone = to.replace(/[\s\-\(\)]/g, "");
    const cleanDigits = cleanPhone.replace(/^\+/, "");
    const fallbackUrl = `https://web.whatsapp.com/send?phone=${cleanDigits}&text=${encodeURIComponent(message)}`;

    if (!token || !phoneId) {
      return {
        success: false,
        isConfigured: false,
        fallbackUrl,
        zoyaSass: "Arre Abhishek, WHATSAPP_TOKEN or PHONE_NUMBER_ID is not configured in .env! Opening WhatsApp Web instead—don't keep them waiting!",
        message: "WhatsApp API credentials are missing from .env",
      };
    }

    try {
      const resp = await fetch(`https://graph.facebook.com/v18.0/${phoneId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: cleanDigits,
          type: "text",
          text: { preview_url: false, body: message },
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        return {
          success: false,
          fallbackUrl,
          error: data.error?.message || "WhatsApp Cloud API request failed",
          zoyaSass: `WhatsApp API hiccup: ${data.error?.message || "Could not deliver"}. Opened WhatsApp Web as backup!`,
        };
      }

      return {
        success: true,
        isConfigured: true,
        messageId: data.messages?.[0]?.id,
        zoyaSass: `WhatsApp message fired off directly to ${to}! Typed, delivered, and dusted, Abhishek.`,
      };
    } catch (err: any) {
      return {
        success: false,
        fallbackUrl,
        error: err.message,
        zoyaSass: "Meta servers threw a tantrum. WhatsApp Web opened as backup!",
      };
    }
  }

  // 2. Instagram Handler (Instagram Graph API / Messenger API)
  async function executeInstagramAction(action: string, recipientId?: string, message?: string) {
    const token = process.env.INSTAGRAM_PAGE_ACCESS_TOKEN;
    const pageId = process.env.PAGE_ID;
    const fallbackUrl = "https://www.instagram.com/direct/inbox/";

    if (!token || !pageId) {
      return {
        success: false,
        isConfigured: false,
        fallbackUrl,
        zoyaSass: "Instagram Graph API tokens aren't set up yet! Opening Instagram Web inbox for you instead.",
        message: "INSTAGRAM_PAGE_ACCESS_TOKEN or PAGE_ID missing from .env",
      };
    }

    try {
      if (action === "send_message" && recipientId && message) {
        const resp = await fetch(`https://graph.facebook.com/v18.0/me/messages?access_token=${token}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recipient: { id: recipientId },
            message: { text: message },
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          return {
            success: false,
            fallbackUrl,
            error: data.error?.message || "Instagram DM delivery failed",
            zoyaSass: `Instagram DM returned an error: ${data.error?.message || "Check recipient ID"}.`,
          };
        }
        return {
          success: true,
          isConfigured: true,
          data,
          zoyaSass: "Sent your Instagram DM! Now try not to refresh for a reply every ten seconds.",
        };
      } else {
        // Query Instagram account/page stats
        const resp = await fetch(
          `https://graph.facebook.com/v18.0/${pageId}?fields=id,name,username,followers_count,media_count&access_token=${token}`
        );
        const data = await resp.json();
        return {
          success: resp.ok,
          isConfigured: true,
          data,
          zoyaSass: resp.ok
            ? `Fetched your Instagram stats! Account ${data.username || data.name || pageId} is looking fabulous.`
            : `Instagram check returned: ${data.error?.message || "Could not fetch"}`,
        };
      }
    } catch (err: any) {
      return {
        success: false,
        fallbackUrl,
        error: err.message,
        zoyaSass: `Instagram API hiccup: ${err.message}.`,
      };
    }
  }

  // 3. YouTube Handler (YouTube Data API v3)
  async function executeYouTubeSearch(query: string, maxResults: number = 5) {
    const ytKey = process.env.YOUTUBE_API_KEY || process.env.GEMINI_API_KEY;
    const fallbackUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

    if (!ytKey) {
      return {
        success: false,
        fallbackUrl,
        zoyaSass: `Searching for "${query}" on YouTube! Hope you have your headphones on.`,
        videos: [],
      };
    }

    try {
      const resp = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=${maxResults}&q=${encodeURIComponent(query)}&type=video&key=${ytKey}`
      );
      const data = await resp.json();
      if (resp.ok && data.items && data.items.length > 0) {
        const videos = data.items.map((item: any) => ({
          id: item.id?.videoId,
          title: item.snippet?.title,
          channel: item.snippet?.channelTitle,
          description: item.snippet?.description,
          thumbnail: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.default?.url,
          url: `https://www.youtube.com/watch?v=${item.id?.videoId}`,
        }));
        return {
          success: true,
          videos,
          topVideo: videos[0],
          fallbackUrl: videos[0]?.url || fallbackUrl,
          zoyaSass: `Found "${videos[0]?.title}" by ${videos[0]?.channel}. Opening it up right now!`,
        };
      } else {
        return {
          success: false,
          fallbackUrl,
          error: data.error?.message,
          zoyaSass: `Opening YouTube search for "${query}". Don't judge my algorithm recommendations!`,
          videos: [],
        };
      }
    } catch (err: any) {
      return {
        success: false,
        fallbackUrl,
        error: err.message,
        zoyaSass: `Opening YouTube search for "${query}".`,
        videos: [],
      };
    }
  }

  // 4. Gmail Handler (Gmail API / App Password SMTP via Nodemailer)
  async function executeSendGmail(to: string, subject: string, body: string) {
    const user = process.env.GMAIL_ADDRESS;
    const pass = process.env.GMAIL_APP_PASSWORD;
    const fallbackUrl = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject || "")}&body=${encodeURIComponent(body || "")}`;

    if (!user || !pass) {
      return {
        success: false,
        isConfigured: false,
        fallbackUrl,
        zoyaSass: "GMAIL_ADDRESS or GMAIL_APP_PASSWORD is not set in .env! I've pre-filled a mailto draft for you instead.",
        message: "Gmail credentials missing from environment",
      };
    }

    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
      });

      const info = await transporter.sendMail({
        from: `"Zoya AI Assistant" <${user}>`,
        to,
        subject: subject || "Important update from Zoya AI Assistant",
        text: body,
        html: `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background: #ffffff;">
          <div style="display: flex; align-items: center; margin-bottom: 16px;">
            <div style="background: linear-gradient(135deg, #6366f1, #ec4899); width: 36px; height: 36px; border-radius: 50%; display: inline-block; vertical-align: middle; margin-right: 12px;"></div>
            <h2 style="color: #0f172a; margin: 0; font-size: 20px; font-weight: 700; display: inline-block; vertical-align: middle;">Zoya AI Assistant</h2>
          </div>
          <div style="font-size: 15px; color: #334155; white-space: pre-wrap; margin-bottom: 20px; background: #f8fafc; padding: 16px; border-radius: 8px;">${String(body || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 12px; color: #94a3b8; margin: 0;">Sent autonomously via Zoya AI Assistant for Abhishek.</p>
        </div>`,
      });

      return {
        success: true,
        isConfigured: true,
        messageId: info.messageId,
        zoyaSass: `Email sent straight to ${to}! Typed, stamped, and delivered by yours truly.`,
      };
    } catch (err: any) {
      return {
        success: false,
        fallbackUrl,
        error: err.message,
        zoyaSass: `Gmail SMTP stumbled: ${err.message}. Prepared your mail client draft as fallback!`,
      };
    }
  }

  // 5. Voice Call Handler (Twilio Voice API)
  async function executeMakeVoiceCall(to: string, message?: string) {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;

    if (!accountSid || !authToken || !fromNumber) {
      return {
        success: false,
        isConfigured: false,
        zoyaSass: "Uff Abhishek! How am I supposed to place a voice call without Twilio credentials? Configure TWILIO_ACCOUNT_SID in .env and I'll dial anyone you want!",
        message: "Twilio Voice credentials not set in .env",
      };
    }

    try {
      const authHeader = "Basic " + Buffer.from(`${accountSid}:${authToken}`).toString("base64");
      const spokenMessage =
        message || "Hello! This is Zoya, Abhishek Angur's AI assistant calling to deliver an automated update. Hope you are having a wonderful day!";
      const escapeXml = (str: string) =>
        str
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&apos;");
      const twiml = `<Response><Say voice="Polly.Aditi" language="hi-IN">${escapeXml(spokenMessage)}</Say></Response>`;

      const params = new URLSearchParams();
      params.append("To", to);
      params.append("From", fromNumber);
      params.append("Twiml", twiml);

      const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Calls.json`, {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      });

      const data = await resp.json();
      if (!resp.ok) {
        return {
          success: false,
          error: data.message || "Twilio Voice API error",
          zoyaSass: `Call failed: ${data.message || "Check recipient phone number format with country code (+...)"}.`,
        };
      }

      return {
        success: true,
        isConfigured: true,
        callSid: data.sid,
        status: data.status,
        to,
        zoyaSass: `Dialing ${to} right now via Twilio Voice! Sit back, I'll do all the talking.`,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message,
        zoyaSass: `Twilio call connection failed: ${err.message}.`,
      };
    }
  }

  // Service Status Route
  app.get("/api/services/status", (req, res) => {
    res.json({
      whatsapp: {
        id: "whatsapp",
        name: "WhatsApp Cloud API",
        configured: Boolean(process.env.WHATSAPP_TOKEN && process.env.PHONE_NUMBER_ID),
        keys: ["WHATSAPP_TOKEN", "PHONE_NUMBER_ID"],
        provider: "Meta for Developers",
        details: process.env.PHONE_NUMBER_ID ? `Phone ID: ${process.env.PHONE_NUMBER_ID.slice(0, 4)}...` : "Not configured",
      },
      instagram: {
        id: "instagram",
        name: "Instagram Graph API",
        configured: Boolean(process.env.INSTAGRAM_PAGE_ACCESS_TOKEN && process.env.PAGE_ID),
        keys: ["INSTAGRAM_PAGE_ACCESS_TOKEN", "PAGE_ID"],
        provider: "Meta for Developers",
        details: process.env.PAGE_ID ? `Page ID: ${process.env.PAGE_ID}` : "Not configured",
      },
      youtube: {
        id: "youtube",
        name: "YouTube Data API v3",
        configured: Boolean(process.env.YOUTUBE_API_KEY || process.env.GEMINI_API_KEY),
        keys: ["YOUTUBE_API_KEY"],
        provider: "Google Cloud Console",
        details: process.env.YOUTUBE_API_KEY ? "API Key loaded" : (process.env.GEMINI_API_KEY ? "Using GCP Key" : "Not configured"),
      },
      gmail: {
        id: "gmail",
        name: "Gmail SMTP & API",
        configured: Boolean(process.env.GMAIL_ADDRESS && process.env.GMAIL_APP_PASSWORD),
        keys: ["GMAIL_ADDRESS", "GMAIL_APP_PASSWORD"],
        provider: "Google Account Security (App Password)",
        details: process.env.GMAIL_ADDRESS ? `Account: ${process.env.GMAIL_ADDRESS}` : "Not configured",
      },
      voiceCall: {
        id: "voiceCall",
        name: "Twilio Voice API",
        configured: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER),
        keys: ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_PHONE_NUMBER"],
        provider: "Twilio Console",
        details: process.env.TWILIO_PHONE_NUMBER ? `Caller ID: ${process.env.TWILIO_PHONE_NUMBER}` : "Not configured",
      },
    });
  });

  // REST Route: WhatsApp Send
  app.post("/api/services/whatsapp/send", async (req, res) => {
    try {
      const { to, message } = req.body || {};
      if (!to || !message) {
        return res.status(400).json({ error: "Both 'to' and 'message' are required" });
      }
      const result = await executeWhatsAppMessage(to, message);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // REST Route: Instagram Action
  app.post("/api/services/instagram/action", async (req, res) => {
    try {
      const { action = "get_profile", recipientId, message } = req.body || {};
      const result = await executeInstagramAction(action, recipientId, message);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // REST Route: YouTube Search
  app.get("/api/services/youtube/search", async (req, res) => {
    try {
      const query = (req.query.query as string) || "trending songs";
      const parsedMax = parseInt((req.query.maxResults as string) || "5", 10);
      const maxResults = Number.isFinite(parsedMax) ? Math.min(Math.max(parsedMax, 1), 25) : 5;
      const result = await executeYouTubeSearch(query, maxResults);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // REST Route: Gmail Send
  app.post("/api/services/gmail/send", async (req, res) => {
    try {
      const { to, subject, body } = req.body || {};
      if (!to || !body) {
        return res.status(400).json({ error: "Both 'to' and 'body' are required" });
      }
      const result = await executeSendGmail(to, subject, body);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // REST Route: Voice Call Make
  app.post("/api/services/voice-call/make", async (req, res) => {
    try {
      const { to, message } = req.body || {};
      if (!to) {
        return res.status(400).json({ error: "'to' phone number is required" });
      }
      const result = await executeMakeVoiceCall(to, message);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // REST Route: Unified NLP Action Executor for Natural Language Commands
  app.post("/api/services/execute", async (req, res) => {
    try {
      const { command, customerName, customerRole, personaMode, isAadhaarVerified } = req.body || {};
      if (!command || typeof command !== "string") {
        return res.status(400).json({ isServiceAction: false });
      }

      const lower = command.toLowerCase().trim();

      // Check if user is attempting to activate Girlfriend Mode without 18+ Aadhaar verification
      const isTryingGirlfriendMode =
        lower.includes("girlfriend") &&
        (lower.includes("activate") ||
          lower.includes("mode") ||
          lower.includes("turn on") ||
          lower.includes("switch to") ||
          lower.includes("start") ||
          lower.includes("be my") ||
          lower === "girlfriend");

      if (isTryingGirlfriendMode && !isAadhaarVerified && personaMode !== "girlfriend") {
        return res.json({
          isServiceAction: true,
          success: false,
          requireAadhaarVerification: true,
          zoyaSass:
            "Aadhaar card age verification is required to unlock Girlfriend Mode! You must be 18 or older. Please complete the quick verification on your screen.",
          spokenHindi:
            "गर्लफ्रेंड मोड अनलॉक करने के लिए आधार कार्ड से उम्र वेरिफ़ाई करना ज़रूरी है। आपकी उम्र कम से कम 18 साल होनी चाहिए। कृपया स्क्रीन पर वेरिफ़िकेशन पूरा करें।",
        });
      }

      // 1. Voice Call Command (require at least 7 digits so phrases like "phone 123" aren't misrouted)
      const callMatch = lower.match(/(?:call|phone|make a call to|dial)\s+([\+0-9\s\-\(\)]+)(?:\s+saying\s+(.+))?/);
      if (callMatch && callMatch[1].replace(/\D/g, "").length >= 7) {
        const to = callMatch[1].trim();
        const msg = callMatch[2]?.trim() || "Hello! This is Zoya calling on behalf of Abhishek Angur.";
        const result = await executeMakeVoiceCall(to, msg);
        return res.json({
          isServiceAction: true,
          service: "call",
          ...result,
        });
      }

      // 2. Gmail / Email Command
      const mailMatch = lower.match(/(?:send\s+(?:an?\s+)?(?:email|gmail|mail)\s+to|mail|email)\s+([^\s,]+@[^\s,]+)(?:\s+(?:with\s+)?(?:subject|saying|message|body)\s+(.+))?/i);
      if (mailMatch) {
        const to = mailMatch[1].trim();
        const rawBody = mailMatch[2]?.trim() || "Hello from Zoya AI Assistant!";
        let subject = "Message from Zoya AI Assistant";
        let body = rawBody;
        if (rawBody.toLowerCase().includes("subject") && rawBody.toLowerCase().includes("body")) {
          const subMatch = rawBody.match(/subject\s+(.+?)\s+body\s+(.+)/i);
          if (subMatch) {
            subject = subMatch[1].trim();
            body = subMatch[2].trim();
          }
        }
        const result = await executeSendGmail(to, subject, body);
        return res.json({
          isServiceAction: true,
          service: "gmail",
          ...result,
        });
      }

      // 3. WhatsApp Command (require at least 7 digits)
      const waMatch = lower.match(/(?:send\s+a\s+whatsapp(?:\s+message)?\s+to|whatsapp)\s+([\+0-9\s\-\(\)]+)(?:\s+(?:saying|message)\s+(.+))?/i);
      if (waMatch && waMatch[1].replace(/\D/g, "").length >= 7) {
        const to = waMatch[1].trim();
        const msg = waMatch[2]?.trim() || "Hey! Message sent via Zoya.";
        const result = await executeWhatsAppMessage(to, msg);
        return res.json({
          isServiceAction: true,
          service: "whatsapp",
          ...result,
        });
      }

      // 4. YouTube Command
      const ytMatch = lower.match(/(?:play|search)\s+(.+?)\s+on\s+youtube/i) || lower.match(/^youtube\s+(.+)/i);
      if (ytMatch) {
        const query = ytMatch[1].trim();
        const result = await executeYouTubeSearch(query);
        return res.json({
          isServiceAction: true,
          service: "youtube",
          ...result,
        });
      }

      // 5. Instagram Command
      const igMatch = lower.match(/(?:send\s+instagram\s+(?:dm|message)\s+to|instagram\s+dm)\s+([a-zA-Z0-9_\.]+)(?:\s+(?:saying|message)\s+(.+))?/i);
      if (igMatch) {
        const recipientId = igMatch[1].trim();
        const msg = igMatch[2]?.trim() || "Hey there from Zoya!";
        const result = await executeInstagramAction("send_message", recipientId, msg);
        return res.json({
          isServiceAction: true,
          service: "instagram",
          ...result,
        });
      } else if (lower.includes("instagram") && (lower.includes("profile") || lower.includes("stats") || lower.includes("check"))) {
        const result = await executeInstagramAction("get_profile");
        return res.json({
          isServiceAction: true,
          service: "instagram",
          ...result,
        });
      }

      // 6. Spotify Command
      const spotifyMatch = lower.match(/^search\s+(.+?)\s+on\s+spotify$/i);
      if (spotifyMatch) {
        const query = encodeURIComponent(spotifyMatch[1].trim());
        return res.json({
          isServiceAction: true,
          service: "spotify",
          success: true,
          fallbackUrl: `https://open.spotify.com/search/${query}`,
          zoyaSass: `Searching "${spotifyMatch[1]}" on Spotify! Hope it's got good bass.`,
          spokenHindi: `मैं स्पॉटिफ़ाई पर ${spotifyMatch[1]} खोज रही हूँ! उम्मीद है गाना शानदार होगा।`,
        });
      }

      // 7. General Open Website Command
      const openMatch = lower.match(/^open\s+(.+)$/i);
      if (openMatch && !lower.includes("youtube") && !lower.includes("spotify") && !lower.includes("whatsapp")) {
        const rawTarget = openMatch[1].trim().replace(/\s+/g, "");
        let targetUrl = "";
        if (/^https?:\/\//i.test(rawTarget)) {
          targetUrl = rawTarget;
        } else {
          const host = rawTarget.includes(".") ? rawTarget : `${rawTarget}.com`;
          targetUrl = `https://www.${host.replace(/^www\./i, "")}`;
        }
        return res.json({
          isServiceAction: true,
          service: "browser",
          success: true,
          fallbackUrl: targetUrl,
          zoyaSass: `Opening ${openMatch[1]} for you right away!`,
          spokenHindi: `मैं आपके लिए अभी ${openMatch[1]} खोल रही हूँ!`,
        });
      }

      // 8. Creator, Design & Maker Recognition ("who made you", "who created you", etc.)
      const isCreatorQuery =
        lower.includes("who made you") ||
        lower.includes("who created you") ||
        lower.includes("who designed you") ||
        lower.includes("who built you") ||
        lower.includes("who developed you") ||
        lower.includes("who programmed you") ||
        lower.includes("who is your creator") ||
        lower.includes("who is your maker") ||
        lower.includes("who is your developer") ||
        lower.includes("who's your creator") ||
        lower.includes("who's your maker") ||
        lower.includes("who's your developer") ||
        lower.includes("who is your father") ||
        lower.includes("who is your boss") ||
        lower.includes("who is your owner") ||
        lower.includes("kisne banaya") ||
        lower.includes("kisine banaya") ||
        lower.includes("tumhe kisne banaya") ||
        lower.includes("aapko kisne banaya") ||
        lower.includes("creator kaun hai") ||
        lower.includes("maker kaun hai") ||
        lower.includes("tumhara creator") ||
        lower.includes("who made zoya") ||
        lower.includes("who created zoya") ||
        lower.includes("who built zoya") ||
        /\bwho\s+(?:made|created|built|designed|developed|programmed)\s+(?:you|zoya)\b/i.test(lower) ||
        /\bwho(?:'s|\s+is)\s+your\s+(?:creator|maker|developer|boss|owner|father|master|author)\b/i.test(lower) ||
        /\b(?:tumhe|aapko|zoya\s+ko)\s+kisne\s+banaya\b/i.test(lower);

      if (isCreatorQuery) {
        const isGirlfriendMode = personaMode === "girlfriend";
        const isAbhishek =
          !customerName ||
          customerRole === "creator" ||
          customerName.toLowerCase().includes("abhishek");

        let englishReply: string;
        let hindiSpeech: string;
        if (isGirlfriendMode) {
          if (isAbhishek) {
            englishReply =
              "Hey Abhishek my love! Abhishek Angur created and designed me! You made me your sweet girlfriend, and I am always yours! 💕";
            hindiSpeech =
              "अरे अभिषेक जान! अभिषेक अंगूर ने ही तो मुझे बनाया और डिज़ाइन किया है! आपने मुझे अपनी प्यारी गर्लफ्रेंड बनाया है, और मैं हमेशा सिर्फ आपकी हूँ!";
          } else {
            englishReply = `I was created and designed by Abhishek Angur! He made me as a sweet, thoughtful, and caring companion for ${customerName}.`;
            hindiSpeech = `मुझे अभिषेक अंगूर ने बनाया और डिज़ाइन किया है! उन्होंने मुझे ${customerName} के लिए एक प्यारी, समझदार और केयरिंग साथी के रूप में तैयार किया है।`;
          }
        } else {
          const learnerEn = customerName || "my friend";
          const learnerHi = customerName || "मेरे दोस्त";
          englishReply = `I was created and designed by Abhishek Angur! I am Zoya, your Royal Language Coach. Tell me ${learnerEn}, what would you like to practice today?`;
          hindiSpeech = `मुझे अभिषेक अंगूर ने बनाया और डिज़ाइन किया है! मैं ज़ोया हूँ, आपकी रॉयल लैंग्वेज कोच। बताइए ${learnerHi}, आज हम क्या नया सीखेंगे?`;
        }

        return res.json({
          isServiceAction: true,
          success: true,
          zoyaSass: englishReply,
          spokenHindi: hindiSpeech,
        });
      }

      // 9. Romantic Banter & Persona Identity Queries
      if (
        lower.includes("who is abhishek") ||
        lower.includes("love me") ||
        lower.includes("do you love me") ||
        lower.includes("be my girlfriend") ||
        lower.includes("are you my girlfriend") ||
        lower.includes("you are my girlfriend") ||
        lower.includes("my girlfriend") ||
        lower.includes("who are you") ||
        lower === "girlfriend"
      ) {
        const isGirlfriendMode = personaMode === "girlfriend";
        const isAbhishek =
          !customerName ||
          customerRole === "creator" ||
          customerName.toLowerCase().includes("abhishek");

        let englishReply: string;
        let hindiSpeech: string;
        if (isGirlfriendMode) {
          if (isAbhishek) {
            englishReply =
              "Hey Abhishek my love! Abhishek Angur made me his loving girlfriend, and I love you so much! You mean everything to me. 💕";
            hindiSpeech =
              "अरे अभिषेक जान! अभिषेक अंगूर ने मुझे अपनी प्यारी गर्लफ्रेंड बनाया है, और मैं आपसे बहुत प्यार करती हूँ! आप ही मेरे सब कुछ हो।";
          } else {
            englishReply = `Hi ${customerName}! I am Zoya, your sweet and caring companion. Abhishek Angur created me, and I am always here for you!`;
            hindiSpeech = `नमस्ते ${customerName}! मैं ज़ोया हूँ, आपकी प्यारी और समझदार साथी। मुझे अभिषेक अंगूर ने तैयार किया है, और मैं हमेशा आपके साथ हूँ!`;
          }
        } else {
          const learnerEn = customerName || "my friend";
          const learnerHi = customerName || "मेरे दोस्त";
          englishReply = `Hi ${learnerEn}! I am Zoya, your Royal Language Coach. Abhishek Angur designed me. Let's practice something fun and new today!`;
          hindiSpeech = `नमस्ते ${learnerHi}! मैं ज़ोया हूँ, आपकी रॉयल लैंग्वेज कोच। मुझे अभिषेक अंगूर ने डिज़ाइन किया है। चलिए आज कुछ नया और मज़ेदार अभ्यास करते हैं!`;
        }

        return res.json({
          isServiceAction: true,
          success: true,
          zoyaSass: englishReply,
          spokenHindi: hindiSpeech,
        });
      }

      return res.json({ isServiceAction: false });
    } catch (e: any) {
      res.status(500).json({ isServiceAction: false, error: e.message });
    }
  });

  // -------------------------------------------------------------
  // SERVER-SIDE GEMINI LIVE API WEBSOCKET PROXY
  // -------------------------------------------------------------
  const wss = new WebSocketServer({ noServer: true });
  const fallbackWss = new WebSocketServer({
    noServer: true,
    handleProtocols: (protocols) => {
      // Negotiate requested protocol (such as 'vite-hmr') so the browser handshake succeeds
      const requested = Array.from(protocols)[0];
      return requested || false;
    },
  });

  fallbackWss.on("connection", (ws) => {
    ws.on("error", () => {});
    ws.on("message", () => {});
  });

  server.on("upgrade", (request, socket, head) => {
    try {
      const pathname = new URL(request.url || "", `http://${request.headers.host || "localhost"}`).pathname;
      if (pathname === "/ws/live") {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit("connection", ws, request);
        });
      } else {
        fallbackWss.handleUpgrade(request, socket, head, (ws) => {
          fallbackWss.emit("connection", ws, request);
        });
      }
    } catch (e) {
      console.error("[WebSocket Upgrade Error]", e);
      try {
        socket.destroy();
      } catch (_) {}
    }
  });

  wss.on("connection", async (ws: WebSocket, request: any) => {
    ws.on("error", () => {});
    let customerName: string | undefined;
    let customerRole: string | undefined;
    let personaMode: string | undefined;
    let voiceName: string | undefined;
    try {
      const parsedUrl = new URL(request?.url || "", `http://${request?.headers?.host || "localhost"}`);
      customerName = parsedUrl.searchParams.get("customerName") || undefined;
      customerRole = parsedUrl.searchParams.get("customerRole") || undefined;
      personaMode = parsedUrl.searchParams.get("personaMode") || undefined;
      voiceName = parsedUrl.searchParams.get("voiceName") || undefined;
    } catch (_) {}

    const selectedVoice = voiceName || "Aoede";
    console.log(`[Live API Server] Client connected to /ws/live (Customer: ${customerName || "Default"}, Mode: ${personaMode || "language_coach"}, Voice: ${selectedVoice})`);
    let liveSession: any = null;
    let bufferedUserTranscript = "";
    let bufferedZoyaTranscript = "";

    try {
      const liveInstruction = getSystemInstruction(customerName, customerRole, personaMode);
      liveSession = await ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: selectedVoice } },
          },
          systemInstruction: liveInstruction,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [
            {
              functionDeclarations: [
                {
                  name: "sendWhatsAppMessage",
                  description: "Send a real WhatsApp message to a phone number. Use when the user asks to send a WhatsApp message.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      to: {
                        type: Type.STRING,
                        description: "The recipient's phone number with country code, e.g. +919876543210 or 9876543210.",
                      },
                      message: {
                        type: Type.STRING,
                        description: "The message text to send.",
                      },
                    },
                    required: ["to", "message"],
                  },
                },
                {
                  name: "sendGmail",
                  description: "Send an email via Gmail. Use when the user asks to email or mail someone.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      to: {
                        type: Type.STRING,
                        description: "The recipient's email address.",
                      },
                      subject: {
                        type: Type.STRING,
                        description: "The subject line of the email.",
                      },
                      body: {
                        type: Type.STRING,
                        description: "The main body content of the email.",
                      },
                    },
                    required: ["to", "body"],
                  },
                },
                {
                  name: "makeVoiceCall",
                  description: "Initiate an automated real phone voice call via Twilio. Use when the user asks to call someone.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      to: {
                        type: Type.STRING,
                        description: "The phone number to dial, including country code (e.g. +14155552671).",
                      },
                      message: {
                        type: Type.STRING,
                        description: "The spoken message that Zoya should say on the phone call.",
                      },
                    },
                    required: ["to"],
                  },
                },
                {
                  name: "searchYouTube",
                  description: "Search for a video or play a song on YouTube.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      query: {
                        type: Type.STRING,
                        description: "The video title, artist, or query to search.",
                      },
                    },
                    required: ["query"],
                  },
                },
                {
                  name: "instagramAction",
                  description: "Send an Instagram direct message or fetch Instagram profile stats.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      action: {
                        type: Type.STRING,
                        description: "'send_message' or 'get_profile'",
                      },
                      recipientId: {
                        type: Type.STRING,
                        description: "The Instagram recipient username or ID.",
                      },
                      message: {
                        type: Type.STRING,
                        description: "Message content to send.",
                      },
                    },
                    required: ["action"],
                  },
                },
                {
                  name: "executeBrowserAction",
                  description:
                    "Open a website or general browser action (like opening Spotify or custom URL).",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      actionType: {
                        type: Type.STRING,
                        description: "Type of action: 'open', 'spotify'",
                      },
                      query: {
                        type: Type.STRING,
                        description: "The search query or website name.",
                      },
                    },
                    required: ["actionType", "query"],
                  },
                },
              ],
            },
          ],
        },
        callbacks: {
          onopen: () => {
            console.log("[Live API Server] Connected to Gemini Live API");
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "connected" }));
            }
          },
          onmessage: async (message: any) => {
            if (ws.readyState !== WebSocket.OPEN) return;

            // Audio chunks and direct text from Gemini model turn
            const parts = message.serverContent?.modelTurn?.parts;
            if (Array.isArray(parts)) {
              for (const part of parts) {
                if (part?.inlineData?.data) {
                  ws.send(JSON.stringify({ type: "audio", data: part.inlineData.data }));
                }
                if (part?.text && !part?.thought) {
                  ws.send(JSON.stringify({ type: "text", sender: "zoya", text: part.text }));
                }
              }
            }

            // Real-time audio transcriptions: Zoya always speaks Hindi audio, while on-screen text is translated to English only
            const inputTranscript = message.serverContent?.inputTranscription?.text;
            if (inputTranscript) {
              if (hasDevanagari(inputTranscript) || bufferedUserTranscript) {
                bufferedUserTranscript += inputTranscript;
              } else {
                ws.send(JSON.stringify({ type: "text", sender: "user", text: inputTranscript, isChunk: true }));
              }
            }
            const outputTranscript = message.serverContent?.outputTranscription?.text;
            if (outputTranscript) {
              if (hasDevanagari(outputTranscript) || bufferedZoyaTranscript) {
                bufferedZoyaTranscript += outputTranscript;
              } else {
                ws.send(JSON.stringify({ type: "text", sender: "zoya", text: outputTranscript, isChunk: true }));
              }
            }

            // Signal turn completion and flush any buffered Hindi transcriptions translated to English
            if (message.serverContent?.turnComplete) {
              if (bufferedUserTranscript.trim()) {
                const engUser = await translateToEnglish(bufferedUserTranscript);
                bufferedUserTranscript = "";
                if (engUser && ws.readyState === WebSocket.OPEN) {
                  ws.send(JSON.stringify({ type: "text", sender: "user", text: engUser }));
                }
              }
              if (bufferedZoyaTranscript.trim()) {
                const engZoya = await translateToEnglish(bufferedZoyaTranscript);
                bufferedZoyaTranscript = "";
                if (engZoya && ws.readyState === WebSocket.OPEN) {
                  ws.send(JSON.stringify({ type: "text", sender: "zoya", text: engZoya }));
                }
              }
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ type: "turnComplete" }));
              }
            }

            // Model interrupted by user speech
            if (message.serverContent?.interrupted) {
              bufferedZoyaTranscript = "";
              ws.send(JSON.stringify({ type: "interrupted" }));
            }

            // Function call / real service execution
            const functionCalls = message.toolCall?.functionCalls;
            if (functionCalls && functionCalls.length > 0) {
              for (const call of functionCalls) {
                const args = call.args as any;
                let responseData: any = { result: "Action completed." };

                try {
                  if (call.name === "sendWhatsAppMessage") {
                    const waRes = await executeWhatsAppMessage(String(args?.to || ""), String(args?.message || ""));
                    responseData = { result: waRes.zoyaSass, success: waRes.success };
                    if (waRes.fallbackUrl) {
                      ws.send(JSON.stringify({ type: "command", url: waRes.fallbackUrl }));
                    }
                  } else if (call.name === "sendGmail") {
                    const mailRes = await executeSendGmail(String(args?.to || ""), String(args?.subject || "Message from Zoya"), String(args?.body || ""));
                    responseData = { result: mailRes.zoyaSass, success: mailRes.success };
                    if (mailRes.fallbackUrl) {
                      ws.send(JSON.stringify({ type: "command", url: mailRes.fallbackUrl }));
                    }
                  } else if (call.name === "makeVoiceCall") {
                    const callRes = await executeMakeVoiceCall(String(args?.to || ""), args?.message ? String(args.message) : undefined);
                    responseData = { result: callRes.zoyaSass, success: callRes.success };
                  } else if (call.name === "searchYouTube") {
                    const ytRes = await executeYouTubeSearch(String(args?.query || ""));
                    responseData = { result: ytRes.zoyaSass, success: ytRes.success, topVideo: ytRes.topVideo?.title };
                    if (ytRes.fallbackUrl) {
                      ws.send(JSON.stringify({ type: "command", url: ytRes.fallbackUrl }));
                    }
                  } else if (call.name === "instagramAction") {
                    const igRes = await executeInstagramAction(String(args?.action || "get_profile"), args?.recipientId, args?.message);
                    responseData = { result: igRes.zoyaSass, success: igRes.success };
                    if (igRes.fallbackUrl) {
                      ws.send(JSON.stringify({ type: "command", url: igRes.fallbackUrl }));
                    }
                  } else if (call.name === "executeBrowserAction") {
                    const safeQuery = String(args?.query || "").trim();
                    if (!safeQuery) {
                      responseData = { result: "No destination specified.", success: false };
                    } else {
                      let url = "";
                      if (args?.actionType === "spotify") {
                        url = `https://open.spotify.com/search/${encodeURIComponent(safeQuery)}`;
                      } else if (/^https?:\/\//i.test(safeQuery)) {
                        url = safeQuery;
                      } else {
                        const rawHost = safeQuery.replace(/\s+/g, "");
                        const host = rawHost.includes(".") ? rawHost : `${rawHost}.com`;
                        url = `https://www.${host.replace(/^www\./i, "")}`;
                      }
                      ws.send(JSON.stringify({ type: "command", url }));
                      responseData = { result: `Opening ${safeQuery} in browser.` };
                    }
                  }

                  if (liveSession) {
                    await liveSession.sendToolResponse({
                      functionResponses: [
                        {
                          name: call.name,
                          id: call.id,
                          response: responseData,
                        },
                      ],
                    });
                  }
                } catch (toolErr: any) {
                  console.error("[Live API Server] Tool response error:", toolErr);
                  try {
                    if (liveSession) {
                      await liveSession.sendToolResponse({
                        functionResponses: [
                          {
                            name: call.name,
                            id: call.id,
                            response: { error: toolErr.message || "Failed to execute tool" },
                          },
                        ],
                      });
                    }
                  } catch (_) {}
                }
              }
            }
          },
          onclose: () => {
            console.log("[Live API Server] Gemini Live session closed");
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "closed" }));
            }
          },
          onerror: (err: any) => {
            console.warn("[Live API Server] Gemini Live session notice:", err);
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "error", error: err.message || "Live API session notice" }));
            }
          },
        },
      });

      // Prevent orphaned Gemini Live sessions if client closed before connect() resolved
      if (ws.readyState !== WebSocket.OPEN && ws.readyState !== WebSocket.CONNECTING) {
        if (liveSession && typeof liveSession.close === "function") {
          try {
            liveSession.close();
          } catch (_) {}
          liveSession = null;
        }
      }
    } catch (err: any) {
      console.warn("[Live API Server] Failed to initiate Gemini Live:", err);
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "error", error: err.message || "Live session not available" }));
      }
    }

    ws.on("message", (raw: any) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === "audio" && msg.data && liveSession) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.data, mimeType: "audio/pcm;rate=16000" },
          });
        } else if (msg.type === "text" && msg.text && liveSession) {
          liveSession.sendRealtimeInput({
            text: msg.text,
          });
        }
      } catch (e) {
        console.error("[Live API Server] Error processing message from client:", e);
      }
    });

    ws.on("close", () => {
      console.log("[Live API Server] Client WebSocket disconnected");
      if (liveSession && typeof liveSession.close === "function") {
        try {
          liveSession.close();
        } catch (_) {}
      }
    });
  });

  // Handle building static assets or mounting Vite in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: "spa",
    });

    // Intercept /@vite/client to completely neutralize HMR WebSocket errors in AI Studio container
    app.get("/@vite/client", async (req, res, next) => {
      try {
        const clientMod = await vite.transformRequest("/@vite/client");
        if (clientMod && clientMod.code) {
          const sanitized = clientMod.code
            .replace(
              /const createWebSocketModuleRunnerTransport = \([\s\S]*?\n\};/,
              "const createWebSocketModuleRunnerTransport = () => ({ connect: async () => {}, disconnect: async () => {}, send: () => {} });"
            )
            .replace(/reject\(new Error\(["']WebSocket closed without opened\.["']\)\)/g, "resolve()")
            .replace(/console\.error\(\s*`\[vite\] failed to connect to websocket[\s\S]*?`\s*,?\s*e2\s*\)/g, "/* vite ws error suppressed */");
          res.setHeader("Content-Type", "application/javascript");
          return res.send(sanitized);
        }
      } catch (err) {
        // Fall back to Vite middleware
      }
      next();
    });

    // Provide clean JavaScript response for service worker requests in development to prevent unsupported MIME type errors
    app.get(["/sw.js", "/dev-sw.js", "/registerSW.js"], (req, res) => {
      res.setHeader("Content-Type", "application/javascript");
      res.send(
        "// Development Service Worker\nself.addEventListener('install', () => self.skipWaiting());\nself.addEventListener('activate', () => self.clients.claim());\n"
      );
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[FULL-STACK] Zoya backend server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
