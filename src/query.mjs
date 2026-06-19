// query.mjs — the natural language programming layer.
// Parses a user's sentence into an action and renders the result.
// This is the heart of the app: every sentence is a program.

import { parseQuery, explainWord } from "./ollama.mjs";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load the cathedral data
let DATA = null;
function loadData() {
  if (DATA) return DATA;
  const raw = readFileSync(join(__dirname, "..", "data", "youspeak-data.json"), "utf8");
  DATA = JSON.parse(raw);
  return DATA;
}

// Action patterns — natural language commands mapped to functions
const ACTIONS = [
  { pattern: /^explore$/i, action: "explore" },
  { pattern: /^explore\s+(.+)/i, action: "explore-realm" },
  { pattern: /^(show|list|find)\s+(?:me\s+)?(?:all\s+)?words?\s+(?:about\s+|in\s+|from\s+)?(.+)/i, action: "search" },
  { pattern: /^(connect|link)\s+(\w+)\s+(?:and|to|with)\s+(\w+)/i, action: "connect" },
  { pattern: /^(what|which)\s+(?:realm|family)\s+(?:does|do)\s+(\w+)\s+(?:belong|belong to)/i, action: "realm-of" },
  { pattern: /^translate\s+(\w+)/i, action: "translate" },
  { pattern: /^(what\s+is|explain|tell\s+me\s+about)\s+(.+)/i, action: "explain" },
];

/**
 * Parse a query into an action + payload.
 * If the query is a direct YOUSPEAK word, it's a "render" action.
 * If it matches an action pattern, it's that action.
 * Otherwise, it's a natural language search (goes to Ollama).
 */
export function parseIntent(query) {
  const data = loadData();
  const trimmed = query.trim();
  const lower = trimmed.toLowerCase();

  // Direct word match — the fastest path
  if (data.canon[lower]) {
    return { action: "render", word: lower, entry: data.canon[lower] };
  }

  // Try exact word with different casing
  for (const slug of Object.keys(data.canon)) {
    if (slug.toLowerCase() === lower) {
      return { action: "render", word: slug, entry: data.canon[slug] };
    }
  }

  // Action patterns
  for (const { pattern, action } of ACTIONS) {
    const match = trimmed.match(pattern);
    if (match) {
      return { action, match, query: trimmed };
    }
  }

  // Natural language — let Ollama figure it out
  return { action: "natural", query: trimmed };
}

/**
 * Execute a parsed intent and return renderable HTML.
 */
export async function execute(intent) {
  const data = loadData();

  switch (intent.action) {
    case "render":
      return renderWord(intent.word, intent.entry, data);

    case "search": {
      const term = intent.match[2];
      return searchCanon(term, data);
    }

    case "explore":
      return exploreAll(data);

    case "explore-realm": {
      const realm = intent.match[1];
      return exploreRealm(realm, data);
    }

    case "connect": {
      const wordA = intent.match[2].toLowerCase();
      const wordB = intent.match[3].toLowerCase();
      return connectWords(wordA, wordB, data);
    }

    case "realm-of": {
      const word = intent.match[2].toLowerCase();
      return realmOf(word, data);
    }

    case "translate": {
      const word = intent.match[1].toLowerCase();
      const entry = data.canon[word];
      if (!entry) return `<p>No YOUSPEAK word "${word}".</p>`;
      const explanation = await explainWord(word, entry);
      return `<div class="translate"><h3>${word} → plain English</h3><p>${explanation}</p></div>`;
    }

    case "explain": {
      const term = intent.match[2].trim().toLowerCase();
      // Try direct word first
      if (data.canon[term]) {
        const explanation = await explainWord(term, data.canon[term]);
        return renderWordWithExplanation(term, data.canon[term], explanation, data);
      }
      // Fall through to natural language
      const results = await parseQuery(term, data.canon);
      if (results.length) {
        const top = results[0];
        const entry = data.canon[top.word];
        const explanation = await explainWord(top.word, entry);
        return renderWordWithExplanation(top.word, entry, explanation, data);
      }
      return `<p>I couldn't find a YOUSPEAK word for "${term}". Try exploring: <a href="#" data-q="explore">explore</a></p>`;
    }

    case "natural": {
      // Ask Ollama to map the query to YOUSPEAK words
      const results = await parseQuery(intent.query, data.canon);
      if (!results.length) {
        // Fall back to substring search
        return searchCanon(intent.query, data);
      }
      
      // Render the top match as a word page
      const top = results[0];
      const entry = data.canon[top.word];
      if (entry) {
        let html = `<div class="nl-match"><p style="color:var(--muted);margin-bottom:24px">You asked: "${intent.query}"</p>`;
        html += `<p style="color:var(--accent);margin-bottom:24px">→ ${top.reason}</p>`;
        html += renderWord(top.word, entry, data);
        html += "</div>";
        return html;
      }
      return searchCanon(intent.query, data);
    }

    default:
      return `<p>I don't understand that yet. Try: "explore", "what is doxomme", "show words about covenant"</p>`;
  }
}

// --- Renderers ---

function renderWord(slug, entry, data) {
  const renderable = data.canon_words[slug];
  let html = '<div class="word-page">';

  // Glyph
  if (renderable && renderable.glyph_text) {
    html += `<div class="glyph-display">${renderable.glyph_text}</div>`;
  }
  
  // Word
  html += `<h1 class="word-title">${entry.word}</h1>`;
  
  // Definition
  if (entry.definition) {
    html += `<p class="definition">${entry.definition}</p>`;
  }
  
  // The gap
  if (entry.gap && entry.gap !== ">") {
    html += `<div class="gap-display"><label>The gap</label><p>${entry.gap}</p></div>`;
  }
  
  // Tier + score
  html += '<div class="badges">';
  if (entry.tier) html += `<span class="badge badge-${entry.tier.toLowerCase()}">${entry.tier}</span>`;
  if (entry.score) html += `<span class="badge">score ${entry.score}</span>`;
  html += '</div>';

  // Related words (same suffix family)
  const related = findRelated(slug, entry, data);
  if (related.length) {
    html += '<div class="related"><h3>Related</h3><div class="related-grid">';
    for (const s of related) {
      const r = data.canon[s];
      html += `<div class="related-card" data-word="${s}">${r.word}</div>`;
    }
    html += '</div></div>';
  }

  html += '</div>';
  return html;
}

function renderWordWithExplanation(slug, entry, explanation, data) {
  let html = renderWord(slug, entry, data);
  html += `<div class="explanation"><h3>In plain English</h3><p>${explanation}</p></div>`;
  return html;
}

function searchCanon(term, data) {
  const q = term.toLowerCase();
  const results = [];
  for (const [slug, entry] of Object.entries(data.canon)) {
    const text = [entry.word, entry.definition, entry.gap, entry.register].join(" ").toLowerCase();
    if (text.includes(q)) results.push({ slug, entry });
  }
  if (!results.length) return `<p>No YOUSPEAK words match "${term}". <a href="#" data-q="explore">Explore all words</a></p>`;
  
  let html = `<div class="search-results"><h3>${results.length} words matching "${term}"</h3>`;
  for (const { slug, entry } of results.slice(0, 20)) {
    html += `<div class="result-row" data-word="${slug}"><span class="result-word">${entry.word}</span><span class="result-def">${(entry.definition || "").slice(0, 100)}</span></div>`;
  }
  html += '</div>';
  return html;
}

function exploreAll(data) {
  // Group by suffix family
  const families = {};
  for (const [slug, entry] of Object.entries(data.canon)) {
    const family = detectFamily(slug);
    if (!families[family]) families[family] = [];
    families[family].push(slug);
  }
  
  let html = '<div class="explore-view"><h2>The Cathedral Garden</h2>';
  for (const [family, words] of Object.entries(families).sort((a,b) => b[1].length - a[1].length)) {
    html += `<div class="glade"><h3 class="glade-name">${family} (${words.length})</h3><div class="glade-grid">`;
    for (const slug of words) {
      const entry = data.canon[slug];
      const renderable = data.canon_words[slug];
      const glyph = renderable && renderable.glyph_text ? `<span class="mini-glyph">${renderable.glyph_text}</span>` : '<span class="mini-glyph placeholder">○</span>';
      html += `<div class="glyph-card" data-word="${slug}">${glyph}<span class="card-word">${entry.word}</span><span class="card-def">${(entry.definition || "").slice(0, 60)}</span></div>`;
    }
    html += '</div></div>';
  }
  html += '</div>';
  return html;
}

function exploreRealm(realm, data) {
  return `<p>Exploring realm: ${realm}</p>`;
}

function connectWords(a, b, data) {
  const entryA = data.canon[a];
  const entryB = data.canon[b];
  if (!entryA || !entryB) return `<p>One of those words doesn't exist in the canon.</p>`;
  
  // Find shared morphemes
  const morphsA = String(data.canon_words[a]?.morphemes || "").split(/\s+/).filter(Boolean);
  const morphsB = String(data.canon_words[b]?.morphemes || "").split(/\s+/).filter(Boolean);
  const shared = morphsA.filter(m => morphsB.includes(m) && m);
  
  let html = `<div class="connect-view"><h2>${a} ↔ ${b}</h2>`;
  if (shared.length) {
    html += `<p class="shared">Shared morphemes: ${shared.join(", ")}</p>`;
  } else {
    html += `<p class="shared">No shared morphemes — but both belong to the cathedral.</p>`;
  }
  html += `<div class="connect-pair">`;
  html += `<div class="connect-card">${renderWord(a, entryA, data)}</div>`;
  html += `<div class="connect-card">${renderWord(b, entryB, data)}</div>`;
  html += `</div></div>`;
  return html;
}

function realmOf(word, data) {
  const entry = data.canon[word.toLowerCase()];
  if (!entry) return `<p>No YOUSPEAK word "${word}".</p>`;
  return `<p>${word} is in the ${entry.family || "unknown"} family, register: ${entry.register || "unknown"}.</p>`;
}

function findRelated(slug, entry, data) {
  const related = [];
  for (const [s, e] of Object.entries(data.canon)) {
    if (s === slug) continue;
    if (detectFamily(s) === detectFamily(slug) && related.length < 8) {
      related.push(s);
    }
  }
  return related;
}

function detectFamily(word) {
  for (const suffix of ["me", "qing", "ance", "mance", "kin", "escence", "sis", "stasis", "ma", "ence", "iance"]) {
    if (word.endsWith(suffix)) return `-${suffix}`;
  }
  return "wild";
}

// Export the data loader for other modules
export { loadData };