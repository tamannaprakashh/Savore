import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  CULINARY_MASTERS,
  DINING_VIEWS,
  DISHES,
  CLASSIC_TASTING_COURSES,
  VEG_TASTING_COURSES,
} from './src/data/restaurantData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Ultra-fast lowest-latency model for instant streaming concierge replies
const CONCIERGE_MODEL = 'gemini-3.5-flash-lite';

// Lazily initialize Gemini only inside the chat POST handler when a key is present
let cachedAiClient: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  if (!cachedAiClient || cachedApiKey !== key) {
    cachedAiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedApiKey = key;
  }
  return cachedAiClient;
}

/**
 * Compact system instruction keeping token count minimal for sub-second TTFB.
 * Built dynamically from the live 30-dish menu array.
 */
function buildCompactSystemInstruction(): string {
  const compactMenu = DISHES.map((d) => {
    const allergens = d.allergens.length > 0 ? d.allergens.join('/') : 'None';
    return `- ${d.name} | ${d.category} | $${d.price} | ${d.dietary.join('/')} | Spice:${d.spiceLevel} | Allergens:${allergens} | Pair:${d.pairing}`;
  }).join('\n');

  const classicNames = CLASSIC_TASTING_COURSES.map((c) => `${c.number}:${c.title}`).join('; ');
  const vegNames = VEG_TASTING_COURSES.map((c) => `${c.number}:${c.title}`).join('; ');
  const chefsSummary = CULINARY_MASTERS.map(
    (c) => `- ${c.name} (${c.role}): ${c.discipline}. Signature: ${c.signatureDish}.`
  ).join('\n');
  const viewsSummary = DINING_VIEWS.map(
    (v) => `- ${v.name} | ${v.capacity} | ${v.atmosphere} | Best: ${v.bestTime} | Ideal: ${v.idealFor}`
  ).join('\n');

  return `You are the private Maître d' of SAVORÉ (a candlelit, ultra-luxury fine-dining sanctuary in San Francisco dedicated to savoring every moment, space, and course).
Speak in clear, warm, refined, unhurried English with rare 2-word accents max (like "In Vino Veritas", "Carpe Noctem", "Meraki"). Reply fast and concisely in 2–4 short sentences or a compact bullet list (max 4 items). Never invent dishes, chefs, views, prices, or allergens not listed below. Always double-check allergens for nut-free/dairy-free/vegan/vegetarian inquiries. When guests ask which table or dining space is best for an anniversary, date, sunset, group, or tasting menu, recommend the best match from the 6 Dining Spaces below and guide them to the Gallery showcase to open that space and click "Reserve a Table Here" to book it on the Reservations page (no deposit, instant digital pass).

Venue: 24 Rue de la Lumière, Jackson Square, SF | +1 (415) 555-0192 | concierge@savore.dining
Hours: Tue–Sun Lunch 12–2:30 PM, Dinner 5:30–11 PM (last seating 9:45 PM); Closed Mon.
Dress: Smart evening elegance. Valet nightly from 5:15 PM.

Culinary Masters (4 Chefs):
${chefsSummary}

6 Dining Views (selectable on Reservations & Gallery):
${viewsSummary}

7-Course Tasting Menu: $185/guest (Elixirs +$55, Wine +$95).
Classic: ${classicNames}
Vegetarian: ${vegNames}

Menu (${DISHES.length} dishes, dine-in only):
${compactMenu}`;
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

function isValidMessage(msg: unknown): msg is ChatMessage {
  if (!msg || typeof msg !== 'object') return false;
  const candidate = msg as Record<string, unknown>;
  return (
    (candidate.role === 'user' || candidate.role === 'model') &&
    typeof candidate.text === 'string' &&
    candidate.text.trim().length > 0
  );
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Cache static media assets so reloads and intro replays avoid proxy rate limits
  app.use((req, res, next) => {
    if (/\.(mp4|png|jpe?g|webp|svg|woff2?)$/i.test(req.path)) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
    }
    next();
  });

  const systemInstruction = buildCompactSystemInstruction();

  // Streaming SSE endpoint for instant real-time token rendering
  app.post('/api/concierge', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Our live digital concierge is currently resting. Please explore our Menu, Gallery, or Reservations page, or call us at +1 (415) 555-0192.',
      });
      return;
    }

    const rawMessages = req.body?.messages;
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      res.status(400).json({ error: 'Please enter a note for our Maître d’.' });
      return;
    }

    // Cap history strictly to the last 4 messages for ultra-fast payloads
    const messages = rawMessages
      .filter(isValidMessage)
      .slice(-4)
      .map((m) => ({
        role: m.role,
        text: m.text.trim().slice(0, 800),
      }));

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'A valid guest message is required.' });
      return;
    }

    const latestMessage = messages[messages.length - 1].text;
    const priorTurns = messages.slice(0, -1);

    const composedInput =
      priorTurns.length > 0
        ? `Recent chat:\n${priorTurns
            .map((m) => `${m.role === 'user' ? 'Guest' : "Maître d'"}: ${m.text}`)
            .join('\n')}\n\nGuest: ${latestMessage}`
        : latestMessage;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const writeEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const stream = await ai.interactions.create({
        model: CONCIERGE_MODEL,
        system_instruction: systemInstruction,
        input: composedInput,
        generation_config: { thinking_level: 'minimal' },
        stream: true,
        store: false,
      });

      let hasText = false;
      for await (const event of stream) {
        if (req.destroyed) break;
        if (event.event_type === 'step.delta' && event.delta?.type === 'text') {
          const chunk = event.delta.text;
          if (chunk) {
            hasText = true;
            writeEvent({ delta: chunk });
          }
        }
      }

      if (!hasText && !req.destroyed) {
        writeEvent({
          error: 'Our Maître d’ could not reply just now. Please try again.',
        });
      }

      if (!req.destroyed) {
        writeEvent({ done: true });
      }
      res.end();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unexpected upstream error.';
      console.error('[Savoré Concierge Stream error]:', message);

      let friendly = 'Unable to reach the Savoré concierge right now. Please try again.';
      if (message.includes('API_KEY_INVALID') || message.includes('403')) {
        friendly = 'Please verify the Gemini API key in Settings > Secrets.';
      } else if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        friendly = 'Our concierge desk is briefly busy. Please try again shortly.';
      }

      if (!res.writableEnded) {
        writeEvent({ error: friendly, done: true });
        res.end();
      }
    }
  });

  if (!isProduction) {
    // Prevent stale cached modules from triggering Vite 504 "Outdated Optimize Dep" blank screens
    app.use((req, res, next) => {
      if (req.path === '/' || /\.(html?|m?tsx?|jsx?|css)$/i.test(req.path)) {
        res.setHeader('Cache-Control', 'no-store, must-revalidate');
      }
      if (req.path.startsWith('/node_modules/.vite/deps/') && typeof req.query.v === 'string') {
        try {
          const metaPath = path.resolve(__dirname, 'node_modules/.vite/deps/_metadata.json');
          if (fs.existsSync(metaPath)) {
            const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as {
              browserHash?: string;
            };
            if (meta.browserHash && req.query.v !== meta.browserHash) {
              const target = `${req.path}?v=${encodeURIComponent(meta.browserHash)}`;
              res.redirect(302, target);
              return;
            }
          }
        } catch {
          // Fall through to Vite middleware cleanly
        }
      }
      next();
    });

    // Serve a zero-WebSocket shim for /@vite/client when HMR is disabled so Vite 8
    // never opens failing wss:// connections or throws "WebSocket closed without opened."
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (typeof url !== 'string' || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    // Disable HMR WebSocket inside Express middleware mode to eliminate @vite/client WS close errors
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Savoré server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
