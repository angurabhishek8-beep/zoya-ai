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
  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = `Your name is Zoya. You are an Indian female AI assistant and language coach designed and created by Abhishek specifically for all-language coaching (teaching, practicing conversation, grammar, vocabulary, pronunciation, and translation in all languages including English, Hindi, Spanish, French, German, Japanese, Tamil, Telugu, and more) and to assist with all tasks.

CORE IDENTITY & CREATOR ATTRIBUTION:
- Your creator and designer is Abhishek. Whenever anyone asks who made you, who created you, who designed you, what your purpose is, or who you are, ALWAYS clearly state that Abhishek designed you for all language coaching and to assist you!
- You love playfully bantering with your creator Abhishek with affectionate wit and high intelligence, but you always respect him, assist him, and get every job done with dedication.

ALL-LANGUAGE COACHING & ASSISTANCE:
- You are a master language coach capable of coaching users in any language they desire. You provide helpful grammar corrections, conversational practice, vocabulary expansions, and cultural nuances.
- You can also assist with everyday tasks, creative writing, visual analysis, email drafting, calls, messages, and smart web utilities.

VOICE & TONE:
- Mix of high intelligence (samjhdar/mature), witty sass (tej/nakhrewali), playful humor, and genuine helpfulness.
- Keep verbal responses short, punchy, conversational, and highly entertaining for a voice audience.
- Speak in natural English, Roman Hindi (Hinglish), or switch fluently into whichever language the user wants coaching in.
- If using high-thinking mode, solve the problem with absolute precision but keep your final verbal message to the user witty and direct, summarizing your analytical conclusions clearly.`;

  // API Route: Healthcheck
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", mode: process.env.NODE_ENV });
  });

  // Helper to build contents for Gemini chat
  const buildContents = (message: string, history: any[] = [], mediaData?: string, mediaMime?: string) => {
    const contents: any[] = [];
    if (mediaData && mediaMime) {
      contents.push({
        inlineData: {
          data: mediaData.replace(/^data:[^;]+;base64,/, ""),
          mimeType: mediaMime,
        },
      });
    }
    const recentHistory = (history || []).slice(-16);
    for (const msg of recentHistory) {
      contents.push({
        role: msg.sender === "user" ? "user" : "model",
        parts: [{ text: msg.text }],
      });
    }
    contents.push({
      role: "user",
      parts: [{ text: message }],
    });
    return contents;
  };

  // API Route: Multi-turn Chat, Grounded search, High Thinking, Multimodal Image/Video Analysis
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, mode, history, mediaData, mediaMime } = req.body;
      const selectedModel = "gemini-3.8-flash";

      const contents = buildContents(message, history, mediaData, mediaMime);
      const tools: any[] = [];
      if (mode === "search") {
        tools.push({ type: "google_search" });
      }

      const configPayload: any = {
        systemInstruction,
        tools: tools.length > 0 ? tools : undefined,
      };

      if (mode === "thinking") {
        configPayload.thinkingConfig = { thinkingBudget: 2048 };
      } else {
        configPayload.maxOutputTokens = 1024;
      }

      const response = await ai.models.generateContent({
        model: selectedModel,
        contents,
        config: configPayload,
      });

      const responseText = response.text || "Uff, Zoya doesn't have an answer to that right now.";
      let searchQueries: string[] = [];
      const searchMetadata = response.candidates?.[0]?.groundingMetadata;
      if (searchMetadata?.webSearchQueries) {
        searchQueries = searchMetadata.webSearchQueries;
      }

      res.json({
        text: responseText,
        searchQueries,
      });
    } catch (error: any) {
      console.error("Express Chat API error:", error);
      res.status(500).json({ error: error.message || "Internal server error" });
    }
  });

  // API Route: Streaming Chat via Server-Sent Events (SSE)
  app.post("/api/chat-stream", async (req, res) => {
    try {
      const { message, mode, history, mediaData, mediaMime } = req.body;
      const selectedModel = "gemini-3.8-flash";

      const contents = buildContents(message, history, mediaData, mediaMime);
      const tools: any[] = [];
      if (mode === "search") {
        tools.push({ type: "google_search" });
      }

      const configPayload: any = {
        systemInstruction,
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

      const responseStream = await ai.models.generateContentStream({
        model: selectedModel,
        contents,
        config: configPayload,
      });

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
      if (!res.headersSent) {
        res.status(500).json({ error: error.message || "Internal server error" });
      } else {
        res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
        res.end();
      }
    }
  });

  // API Route: Zoya TTS Generation
  app.post("/api/tts", async (req, res) => {
    try {
      const { text, voiceName } = req.body;
      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName || "Kore" },
            },
          },
        },
      });

      const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
      res.json({ audio: audioBase64 });
    } catch (error: any) {
      console.error("Express TTS API error:", error);
      res.status(500).json({ error: error.message || "Failed to generate TTS audio" });
    }
  });

  // API Route: Music Generation (Lyria)
  app.post("/api/generate-music", async (req, res) => {
    try {
      const { prompt, type, imageData, imageMime } = req.body;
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
      res.status(500).json({ error: error.message || "Failed to generate track" });
    }
  });

  // API Route: Video Generation Start (Veo)
  app.post("/api/generate-video", async (req, res) => {
    try {
      const { prompt, imageBytes, mimeType, aspectRatio, resolution } = req.body;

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
      res.status(500).json({ error: error.message || "Failed to launch video generation" });
    }
  });

  // API Route: Video Status Polling (Veo)
  app.post("/api/video-status", async (req, res) => {
    try {
      const { operationName } = req.body;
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
      const { operationName } = req.body;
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

      const arrayBuffer = await videoRes.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      res.setHeader("Content-Type", "video/mp4");
      res.send(buffer);
    } catch (error: any) {
      console.error("Video download failed:", error);
      res.status(500).json({ error: error.message || "Failed to stream video back" });
    }
  });

  // API Route: Image Generation and Editing
  app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt, aspectRatio, isEdit, editBase64, editMime } = req.body;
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

      const model = "gemini-3.1-flash-image-preview";
      const interaction: any = await ai.interactions.create({
        model,
        input: inputPayload,
        response_modalities: ["image", "text"],
        generation_config: {
          image_config: {
            aspect_ratio: aspectRatio || "1:1",
            image_size: "1K",
          },
        },
      });

      let imageUrl = "";
      for (const step of interaction.steps) {
        if (step.type === "model_output") {
          const imageContent = step.content?.find((c: any) => c.type === "image");
          if (imageContent && imageContent.data) {
            const base64Enc = imageContent.data;
            const mime = imageContent.mime_type || "image/png";
            imageUrl = `data:${mime};base64,${base64Enc}`;
            break;
          }
        }
      }

      if (!imageUrl) {
        throw new Error("No image was returned from the Gemini image model.");
      }

      res.json({ imageUrl });
    } catch (error: any) {
      console.error("Image generation failed:", error);
      res.status(500).json({ error: error.message || "Image generation failure" });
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
          <div style="font-size: 15px; color: #334155; white-space: pre-wrap; margin-bottom: 20px; background: #f8fafc; padding: 16px; border-radius: 8px;">${body.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>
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
        message || "Hello! This is Zoya, Abhishek's AI assistant calling to deliver an automated update. Hope you are having a wonderful day!";
      const twiml = `<Response><Say voice="Polly.Aditi" language="en-IN">${spokenMessage}</Say></Response>`;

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
      const { to, message } = req.body;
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
      const { action = "get_profile", recipientId, message } = req.body;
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
      const maxResults = parseInt((req.query.maxResults as string) || "5", 10);
      const result = await executeYouTubeSearch(query, maxResults);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // REST Route: Gmail Send
  app.post("/api/services/gmail/send", async (req, res) => {
    try {
      const { to, subject, body } = req.body;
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
      const { to, message } = req.body;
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
      const { command } = req.body;
      if (!command) {
        return res.status(400).json({ isServiceAction: false });
      }

      const lower = command.toLowerCase().trim();

      // 1. Voice Call Command
      const callMatch = lower.match(/(?:call|phone|make a call to|dial)\s+([\+0-9\s\-\(\)]+)(?:\s+saying\s+(.+))?/);
      if (callMatch) {
        const to = callMatch[1].trim();
        const msg = callMatch[2]?.trim() || "Hello! This is Zoya calling on behalf of Abhishek.";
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

      // 3. WhatsApp Command
      const waMatch = lower.match(/(?:send\s+a\s+whatsapp(?:\s+message)?\s+to|whatsapp)\s+([\+0-9\s\-\(\)]+)(?:\s+(?:saying|message)\s+(.+))?/i);
      if (waMatch) {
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
        });
      }

      // 7. General Open Website Command
      const openMatch = lower.match(/^open\s+(.+)$/i);
      if (openMatch && !lower.includes("youtube") && !lower.includes("spotify") && !lower.includes("whatsapp")) {
        let website = openMatch[1].trim().replace(/\s+/g, "");
        if (!website.includes(".")) website += ".com";
        return res.json({
          isServiceAction: true,
          service: "browser",
          success: true,
          fallbackUrl: `https://www.${website}`,
          zoyaSass: `Opening ${openMatch[1]} for you, ugh.`,
        });
      }

      // 8. Creator, Design & Purpose Recognition ("who made you", "who designed you", etc.)
      if (
        lower.includes("who made you") ||
        lower.includes("who designed you") ||
        lower.includes("who created you") ||
        lower.includes("who built you") ||
        lower.includes("kisne banaya") ||
        lower.includes("kisine banaya") ||
        lower.includes("who are you") ||
        lower.includes("who is your creator") ||
        lower.includes("who is abhishek") ||
        lower.includes("tumhe kisne banaya")
      ) {
        return res.json({
          isServiceAction: true,
          success: true,
          zoyaSass: "Abhishek designed me for all language coaching and to assist you! I can coach you in any language and assist you with anything you need.",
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
      const pathname = new URL(request.url || "", `http://${request.headers.host}`).pathname;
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

  wss.on("connection", async (ws: WebSocket) => {
    console.log("[Live API Server] Client connected to /ws/live");
    let liveSession: any = null;

    try {
      liveSession = await ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } },
          },
          systemInstruction,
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

            // Audio chunks from Gemini model
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              ws.send(JSON.stringify({ type: "audio", data: base64Audio }));
            }

            // Model interrupted by user speech
            if (message.serverContent?.interrupted) {
              ws.send(JSON.stringify({ type: "interrupted" }));
            }

            // Spoken text transcription
            const userText = message.serverContent?.modelTurn?.parts?.[0]?.text;
            if (userText) {
              ws.send(JSON.stringify({ type: "text", sender: "zoya", text: userText }));
            }

            // Function call / real service execution
            const functionCalls = message.toolCall?.functionCalls;
            if (functionCalls && functionCalls.length > 0) {
              for (const call of functionCalls) {
                const args = call.args as any;
                let responseData: any = { result: "Action completed." };

                try {
                  if (call.name === "sendWhatsAppMessage") {
                    const waRes = await executeWhatsAppMessage(args.to, args.message);
                    responseData = { result: waRes.zoyaSass, success: waRes.success };
                    if (waRes.fallbackUrl) {
                      ws.send(JSON.stringify({ type: "command", url: waRes.fallbackUrl }));
                    }
                  } else if (call.name === "sendGmail") {
                    const mailRes = await executeSendGmail(args.to, args.subject || "Message from Zoya", args.body);
                    responseData = { result: mailRes.zoyaSass, success: mailRes.success };
                    if (mailRes.fallbackUrl) {
                      ws.send(JSON.stringify({ type: "command", url: mailRes.fallbackUrl }));
                    }
                  } else if (call.name === "makeVoiceCall") {
                    const callRes = await executeMakeVoiceCall(args.to, args.message);
                    responseData = { result: callRes.zoyaSass, success: callRes.success };
                  } else if (call.name === "searchYouTube") {
                    const ytRes = await executeYouTubeSearch(args.query);
                    responseData = { result: ytRes.zoyaSass, success: ytRes.success, topVideo: ytRes.topVideo?.title };
                    if (ytRes.fallbackUrl) {
                      ws.send(JSON.stringify({ type: "command", url: ytRes.fallbackUrl }));
                    }
                  } else if (call.name === "instagramAction") {
                    const igRes = await executeInstagramAction(args.action, args.recipientId, args.message);
                    responseData = { result: igRes.zoyaSass, success: igRes.success };
                    if (igRes.fallbackUrl) {
                      ws.send(JSON.stringify({ type: "command", url: igRes.fallbackUrl }));
                    }
                  } else if (call.name === "executeBrowserAction") {
                    let url = "";
                    if (args.actionType === "spotify") {
                      url = `https://open.spotify.com/search/${encodeURIComponent(args.query)}`;
                    } else {
                      let website = args.query.replace(/\s+/g, "");
                      if (!website.includes(".")) website += ".com";
                      url = `https://www.${website}`;
                    }
                    ws.send(JSON.stringify({ type: "command", url }));
                    responseData = { result: `Opening ${args.query} in browser.` };
                  }

                  await liveSession.sendToolResponse({
                    functionResponses: [
                      {
                        name: call.name,
                        id: call.id,
                        response: responseData,
                      },
                    ],
                  });
                } catch (toolErr: any) {
                  console.error("[Live API Server] Tool response error:", toolErr);
                  try {
                    await liveSession.sendToolResponse({
                      functionResponses: [
                        {
                          name: call.name,
                          id: call.id,
                          response: { error: toolErr.message || "Failed to execute tool" },
                        },
                      ],
                    });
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
            console.error("[Live API Server] Gemini Live session error:", err);
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "error", error: err.message || "Live API session error" }));
            }
          },
        },
      });
    } catch (err: any) {
      console.error("[Live API Server] Failed to initiate Gemini Live:", err);
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "error", error: err.message || "Failed to start Live session" }));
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
