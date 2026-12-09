import express from "express";
import limiter from "./ai_limiter.js";

const router = express.Router();

router.post("/", limiter, async (req, res) => {
  const messages = req.body?.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > 21 ||
      messages.length % 2 === 0 || !messages.every((message, index) =>
        message?.role === (index % 2 === 0 ? "user" : "model") &&
        typeof message.text === "string" && message.text.trim() &&
        message.text.length <= (message.role === "user" ? 4000 : 20000)
      )) {
    return res.status(400).json({ message: "Send a conversation ending with a user message of up to 4,000 characters." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ message: "The server needs a Gemini API key before chat is available." });
  }

  const model = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: messages.map(({ role, text }) => ({ role, parts: [{ text }] })),
        }),
        signal: AbortSignal.timeout(60000),
      }
    );
    if (response.status === 429) {
      return res.status(429).json({ message: "Gemini's usage limit has been reached. Please try again later." });
    }
    if (!response.ok) {
      return res.status(502).json({ message: "Gemini could not complete the request. Please try again." });
    }
    const data = await response.json();
    const reply = data.candidates?.[0]?.content?.parts
      ?.filter(part => !part.thought && typeof part.text === "string")
      .map(part => part.text).join("").trim();
    if (!reply) {
      return res.status(422).json({ message: "Gemini returned no text. Try rephrasing your message." });
    }
    return res.json({ reply });
  } catch (error) {
    const timedOut = error.name === "TimeoutError";
    return res.status(timedOut ? 504 : 502).json({
      message: timedOut ? "Gemini took too long to reply. Try again." : "Could not reach Gemini. Try again.",
    });
  }
});

export default router;
