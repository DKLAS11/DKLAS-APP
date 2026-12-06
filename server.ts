import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config({ path: ".env.local" });
dotenv.config();

const firebaseApiKey: string = JSON.parse(fs.readFileSync("firebase-applet-config.json", "utf8")).apiKey;

// Verifies a Firebase ID token and returns the user's uid (or null).
async function verifyToken(header?: string): Promise<string | null> {
  const token = (header || "").replace(/^Bearer /, "");
  if (!token) return null;
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseApiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: token }),
    });
    if (!r.ok) return null;
    const j: any = await r.json();
    return j.users?.[0]?.localId ?? null;
  } catch {
    return null;
  }
}

// Simple per-user rate limit: 20 AI requests per minute.
const hits = new Map<string, number[]>();
function allowed(uid: string): boolean {
  const now = Date.now();
  const recent = (hits.get(uid) || []).filter((t) => now - t < 60_000);
  if (recent.length >= 20) return false;
  recent.push(now);
  hits.set(uid, recent);
  return true;
}

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, { cors: { origin: "*" } });
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "100kb" }));

  io.on("connection", (socket) => {
    socket.on("new_notification", (data) => {
      socket.broadcast.emit("notification_received", data);
    });
  });

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Gemini proxy: the API key stays on the server.
  app.post("/api/ai", async (req, res) => {
    const uid = await verifyToken(req.headers.authorization);
    if (!uid) return res.status(401).json({ error: "unauthorized" });
    if (!allowed(uid)) return res.status(429).json({ error: "too_many_requests" });
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "server_not_configured" });

    const { kind, contents, systemInstruction } = req.body || {};
    if (typeof contents !== "string" || !contents.trim() || contents.length > 4000) {
      return res.status(400).json({ error: "bad_request" });
    }
    const ai = new GoogleGenAI({ apiKey });
    try {
      if (kind === "image") {
        const r = await ai.models.generateContent({
          model: "gemini-2.5-flash-image",
          contents: { parts: [{ text: contents }] },
        });
        const part = r.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
        const image = part?.inlineData ? `data:${part.inlineData.mimeType};base64,${part.inlineData.data}` : null;
        return res.json({ image });
      }
      const r = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents,
        config: typeof systemInstruction === "string" ? { systemInstruction: systemInstruction.slice(0, 2000) } : undefined,
      });
      return res.json({ text: r.text || "" });
    } catch (e) {
      console.error("AI error:", e);
      return res.status(502).json({ error: "ai_failed" });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
