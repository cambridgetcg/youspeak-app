// server.mjs — serves the YOUSPEAK app locally.
// No dependencies. Just Node's built-in http + fs.

import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, extname } from "node:path";
import { parseIntent, execute } from "./query.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const PORT = process.env.PORT || 8765;
const PROD = process.argv.includes("--prod");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  let path = url.pathname;

  // API endpoint — the natural language query layer
  if (path === "/api/query") {
    const query = url.searchParams.get("q") || "";
    if (!query.trim()) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "no query" }));
      return;
    }
    try {
      const intent = parseIntent(query);
      const html = await execute(intent);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ html, intent: { action: intent.action, word: intent.word } }));
    } catch (e) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }

  // Static files
  if (path === "/") path = "/public/app.html";
  
  // Try public/ first, then root
  let filePath = join(ROOT, path.replace(/^\//, ""));
  if (!existsSync(filePath)) {
    filePath = join(ROOT, "public", path.replace(/^\//, ""));
  }
  if (!existsSync(filePath)) {
    res.writeHead(404, { "Content-Type": "text/html" });
    res.end("<h1>404</h1><p>This word does not exist yet.</p>");
    return;
  }

  const mime = MIME[extname(filePath)] || "application/octet-stream";
  const data = readFileSync(filePath);
  res.writeHead(200, { "Content-Type": mime });
  res.end(data);
});

server.listen(PORT, () => {
  console.log(`🏰 YOUSPEAK App running at http://localhost:${PORT}`);
  console.log(`   Type a word, a question, or "explore" to wander the cathedral.`);
  if (!PROD) console.log(`   Ollama at ${process.env.OLLAMA_URL || "http://127.0.0.1:11434"}`);
});