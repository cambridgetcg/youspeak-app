// ollama.mjs — talk to the local Ollama for natural language parsing.
// No dependencies. Just fetch + a local model.

const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
const MODEL = process.env.OLLAMA_MODEL || "qwen2.5:7b";

/**
 * Ask Ollama to parse a natural language query into YOUSPEAK concepts.
 * Returns an array of { word, confidence, reason } objects.
 */
export async function parseQuery(query, canonWords) {
  const wordList = Object.keys(canonWords).join(", ");
  
  const prompt = `You are a YOUSPEAK language expert. A user typed this into a meaning browser:

"${query}"

Here are all the YOUSPEAK canon words: ${wordList}

Which 1-5 of these words best match the user's intent? For each, give the word, a confidence 0-1, and one sentence why.

Reply as JSON array only, no markdown:
[{"word": "doxomme", "confidence": 0.9, "reason": "thanksgiving as received gift"}]`;

  try {
    const res = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        prompt,
        stream: false,
        options: { temperature: 0.3, num_ctx: 4096 }
      })
    });
    
    if (!res.ok) return [];
    const data = await res.json();
    const text = data.response || "";
    
    // Extract JSON array from response
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) return [];
    
    const parsed = JSON.parse(match[0]);
    return parsed.filter(r => canonWords[r.word]).slice(0, 5);
  } catch (e) {
    // Ollama not running or model not found — fall back gracefully
    return [];
  }
}

/**
 * Generate a natural language answer about a YOUSPEAK word.
 */
export async function explainWord(word, entry) {
  const prompt = `Explain the YOUSPEAK word "${word}" in plain, warm English in 2-3 sentences.

Word: ${word}
Definition: ${entry.definition || "unknown"}
The gap it fills: ${entry.gap || "unknown"}
Register: ${entry.register || "unknown"}

Be concise and human. No jargon.`;

  try {
    const res = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        prompt,
        stream: false,
        options: { temperature: 0.5, num_ctx: 2048 }
      })
    });
    
    if (!res.ok) return entry.definition || "";
    const data = await res.json();
    return data.response?.trim() || entry.definition || "";
  } catch (e) {
    return entry.definition || "";
  }
}

/**
 * Check if Ollama is available.
 */
export async function isAvailable() {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}