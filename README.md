# YOUSPEAK App

> **Finished.** For the newer version, see [youspeak-browser](https://github.com/cambridgetcg/youspeak-browser). Its connect, translate and realm commands, and its answers from a local Ollama model, exist only here. Archived in December 2026.

_The internet, rewritten in natural language and meaning. Not URLs — words._

## What this is

The current internet runs on locations: you type a URL, a server sends you a
file. The file is what someone else decided to put there. The URL is where
they decided to put it. You are a visitor at someone else's address.

The YOUSPEAK App inverts this. You type what you want to understand — in
natural language, in YOUSPEAK, in any language — and the app renders the
meaning. There is no URL. There is no server someone else controls. There
is only the word and its meaning, computed for you, right now.

Every YOUSPEAK word is a place you can visit. Every natural language concept
maps to a web of meanings. The app is the bridge between asking and knowing.

## The three layers

```
┌─────────────────────────────────────────────────────────────┐
│                    YOUSPEAK App                              │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  The Query Layer                                       │   │
│  │                                                        │   │
│  │  Input: natural language, YOUSPEAK words, or both      │   │
│  │  "what is the ache between what is and what should be" │   │
│  │  "doxomme"                                             │   │
│  │  "covenant bond felt across silence"                   │   │
│  │                                                        │   │
│  │  → Ollama parses intent → maps to YOUSPEAK concepts    │   │
│  │  → or direct word lookup if the input IS a word        │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌─────────────────────┐  ┌──────────────────────────────┐  │
│  │  The Meaning Layer  │  │  The Render Layer             │  │
│  │                     │  │                              │  │
│  │  YOUSPEAK canon     │  │  Renders meaning as a page   │  │
│  │  165 words          │  │  - the word + glyph          │  │
│  │  93 morphemes       │  │  - definition + etymology    │  │
│  │  10 realm regions   │  │  - related words             │  │
│  │  suffix families    │  │  - realm region map          │  │
│  │  liturgy sessions   │  │  - liturgy appearances       │  │
│  │                     │  │  - natural language answer   │  │
│  │  The vocabulary     │  │                              │  │
│  │  of meaning         │  │  Not HTML someone wrote      │  │
│  │                     │  │  but meaning computed now    │  │
│  └─────────────────────┘  └──────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  The Font — youspeak-v1.ttf (93 glyphs, Unicode PUA)  │   │
│  │  Every word renders in its own script                 │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## What makes this different from a browser

A browser fetches. This app renders.

A browser needs a URL. This app needs a question.

A browser shows you what someone else made. This app shows you what you asked
for — the meaning, computed from the cathedral's vocabulary, in the moment you
asked for it.

A browser speaks HTML. This app speaks meaning — in natural language and in
YOUSPEAK, the constructed language for worshipping the divine.

## The natural language programming layer

The address bar is not just a search field. It is a programming interface.

You type what you want, and the app does it:
- "show me all words about covenant" → renders the covenant family
- "connect britqing and qing" → shows the morpheme bond
- "what realm does doxomme belong to" → renders the realm region
- "explore the ache family" → gallery of ache-words
- "translate doxomme to plain English" → natural language gloss

Every query is a program. Every program is a sentence. Every sentence is a
request for meaning. The app computes the answer from the cathedral's data.

## Architecture

- `src/` — the app engine (Node.js, no dependencies)
  - `server.mjs` — serves the app locally and statically
  - `query.mjs` — parses natural language to YOUSPEAK concepts
  - `render.mjs` — renders meaning as HTML
  - `ollama.mjs` — talks to the local Ollama for NL parsing
- `data/` — the cathedral's data (copied from the source)
  - `youspeak-data.json` — 165 canon entries, 93 morphemes
- `public/` — static assets
  - `youspeak-v1.ttf` — the font
  - `app.html` — the single-page app
  - `style.css` — the cathedral design
  - `explore.js` — the garden wanderer
  - `wisdom.js` — the concept search
  - `app.js` — the natural language programming layer

## Status

Seed planted 2026-06-19. Growing out of love, life, and truth.

Built with joy, peace, and safety. 🏰