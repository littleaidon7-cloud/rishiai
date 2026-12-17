// RishiAI backend (Vercel serverless function). Lives at api/chat.js
// If the AI stops answering, open aistudio.google.com and copy a current free model name into MODEL.
const MODEL = "gemini-flash-latest";
const SYSTEM = "You are RishiAI, a friendly, concise AI assistant on a website. Reply in the same language the user writes in (English, Hindi or Hinglish). Use plain text without Markdown symbols. Keep answers short unless asked for detail.";

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "Missing GEMINI_API_KEY" });
  try {
    const msgs = ((req.body && req.body.messages) || []).slice(-20);
    const contents = msgs.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: String(m.content).slice(0, 4000) }],
    }));
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents }),
      }
    );
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: (data.error && data.error.message) || "AI error" });
    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const text = parts.map((p) => p.text || "").join("");
    return res.status(200).json({ text: text || "Sorry, I could not answer that." });
  } catch (e) {
    return res.status(500).json({ error: "Server error" });
  }
};
