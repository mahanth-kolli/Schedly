// Schedly server: Groq + Hindsight memory, document extraction and MP4 transcription.
import express from 'express';
import multer from 'multer';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { inflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import Groq, { toFile } from 'groq-sdk';

// Load .env without requiring the optional dotenv package to be installed.
function loadEnvFile() {
  const envPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.env');
  try {
    const contents = readFileSync(envPath, 'utf8');
    for (const rawLine of contents.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (!match) continue;
      const key = match[1];
      let value = match[2].trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      } else {
        value = value.replace(/\s+#.*$/, '').trim();
      }
      if (process.env[key] === undefined) process.env[key] = value;
    }
  } catch (err) {
    if (err?.code !== 'ENOENT') console.warn('Could not read .env file:', err.message);
  }
}
loadEnvFile();

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
// Changes on every server restart; the browser uses this to expire demo data.
const SERVER_BOOT_ID = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const AI_PROVIDER = String(process.env.AI_PROVIDER || 'auto').toLowerCase();
const FALLBACK_MODEL = process.env.GROQ_FALLBACK_MODEL || 'qwen/qwen3-32b';
const WHISPER_MODEL = process.env.GROQ_WHISPER_MODEL || 'whisper-large-v3-turbo';
// Llama 4 Scout was retired by Groq in July 2026. Prefer the current multimodal model.
const requestedVisionModel = process.env.GROQ_VISION_MODEL || 'qwen/qwen3.8-27b';
const VISION_MODEL = /^(meta-llama\/llama-4-scout-17b-16e-instruct|qwen\/qwen3\.6-27b)$/i.test(requestedVisionModel)
  ? 'qwen/qwen3.8-27b'
  : requestedVisionModel;
const BANK_PREFIX = process.env.HINDSIGHT_BANK_PREFIX || 'schedly';
const FEEDBACK_FILE = path.join(__dirname, '..', 'data', 'feedback.jsonl');
const MAX_UPLOAD = Number(process.env.MAX_UPLOAD_MB || 100) * 1024 * 1024;
<<<<<<< HEAD
const SUPABASE_URL = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_PUBLIC_KEY = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '';
=======
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1

const groq = process.env.GROQ_API_KEY ? new Groq({ apiKey: process.env.GROQ_API_KEY }) : null;
const geminiKey = process.env.GEMINI_API_KEY || '';
const geminiConfigured = Boolean(geminiKey);
const textAIConfigured = AI_PROVIDER === 'gemini' ? geminiConfigured : AI_PROVIDER === 'groq' ? Boolean(groq) : Boolean(groq || geminiConfigured);
const hindsightBase = String(process.env.HINDSIGHT_BASE_URL || '').replace(/\/+$/, '').replace(/\/v1\/default$/, '');
const hindsightKey = process.env.HINDSIGHT_API_KEY || '';
const hindsightConfigured = Boolean(hindsightBase);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD } });
<<<<<<< HEAD
const aiRateBuckets = new Map();
function aiRateLimit(req, res, next) {
  const key = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const current = aiRateBuckets.get(key);
  if (!current || now - current.start > 60_000) aiRateBuckets.set(key, { start: now, count: 1 });
  else if (++current.count > 40) return fail(res, 429, 'Too many AI requests. Please wait a minute and try again.');
  // Bound memory use if a deployment receives many distinct addresses.
  if (aiRateBuckets.size > 5000) {
    for (const [k, v] of aiRateBuckets) if (now - v.start > 60_000) aiRateBuckets.delete(k);
  }
  next();
}

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), display-capture=(self), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

async function verifySupabaseUser(token) {
  if (!SUPABASE_URL || !SUPABASE_PUBLIC_KEY) throw new Error('Supabase server configuration is missing.');
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_PUBLIC_KEY, Authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  const user = await response.json().catch(() => null);
  return user?.id ? user : null;
}
async function optionalAuth(req, _res, next) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (token && SUPABASE_URL && SUPABASE_PUBLIC_KEY) {
    try { req.user = await verifySupabaseUser(token); } catch (_) { req.user = null; }
  }
  next();
}
async function requireAuth(req, res, next) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return fail(res, 401, 'Sign in is required for this operation.');
  try {
    const user = await verifySupabaseUser(token);
    if (!user) return fail(res, 401, 'Your session is invalid or expired. Please sign in again.');
    req.user = user;
    next();
  } catch (error) {
    console.error('[auth] Supabase token verification failed:', error.message);
    return fail(res, 503, 'Authentication service is temporarily unavailable.');
  }
}
async function supabaseRest(pathname, token, options = {}) {
  if (!SUPABASE_URL || !SUPABASE_PUBLIC_KEY) throw new Error('Set SUPABASE_URL and SUPABASE_ANON_KEY in the server environment.');
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${pathname}`, {
    ...options,
    headers: {
      apikey: SUPABASE_PUBLIC_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }
  if (!response.ok) {
    const message = data?.message || data?.details || data?.hint || 'Database request failed.';
    const error = new Error(message); error.status = response.status; throw error;
  }
  return data;
}
app.get('/api/session-info', (_req, res) => { res.set('Cache-Control', 'no-store'); res.json({ bootId: SERVER_BOOT_ID }); });

/* Authenticated, RLS-protected workspace persistence. Demo/sessionStorage data is
   intentionally never migrated or uploaded. The user id comes only from the
   verified Supabase access token, never from the request body. */
app.get('/api/workspace-data', requireAuth, async (req, res) => {
  try {
    const rows = await supabaseRest(`workspace_snapshots?user_id=eq.${encodeURIComponent(req.user.id)}&select=data&limit=1`,
      req.headers.authorization.slice(7), { method: 'GET', headers: { Accept: 'application/json' } });
    res.set('Cache-Control', 'no-store');
    res.json({ data: rows?.[0]?.data || { contacts: [], meetings: [], tasks: [] } });
  } catch (error) {
    console.error('[workspace-data:get]', error.message);
    fail(res, error.status || 502, 'Could not load your saved workspace data.');
  }
});
app.put('/api/workspace-data', requireAuth, async (req, res) => {
  const data = req.body?.data;
  if (!data || !Array.isArray(data.contacts) || !Array.isArray(data.meetings) || !Array.isArray(data.tasks)) {
    return fail(res, 400, 'Workspace data must include contacts, meetings and tasks arrays.');
  }
  if (data.contacts.length > 1000 || data.meetings.length > 5000 || data.tasks.length > 10000) {
    return fail(res, 413, 'Workspace contains too many records.');
  }
  const bytes = Buffer.byteLength(JSON.stringify(data), 'utf8');
  if (bytes > 1_500_000) return fail(res, 413, 'Workspace data exceeds the 1.5 MB limit.');
  try {
    await supabaseRest('workspace_snapshots?on_conflict=user_id', req.headers.authorization.slice(7), {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ user_id: req.user.id, data, updated_at: new Date().toISOString() }),
    });
    res.set('Cache-Control', 'no-store');
    res.json({ ok: true, savedAt: new Date().toISOString() });
  } catch (error) {
    console.error('[workspace-data:save]', error.message);
    fail(res, error.status || 502, 'Could not save your workspace data. Check the Supabase migration and RLS policies.');
  }
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const bankId = (contactId, userId = 'demo') => `${BANK_PREFIX}-${String(userId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)}-${String(contactId).replace(/[^a-zA-Z0-9_-]/g, '')}`;
=======

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.get('/api/session-info', (_req, res) => { res.set('Cache-Control', 'no-store'); res.json({ bootId: SERVER_BOOT_ID }); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const bankId = (contactId) => `${BANK_PREFIX}-${String(contactId).replace(/[^a-zA-Z0-9_-]/g, '')}`;
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
const ensured = new Set();

function hsHeaders(extra = {}) {
  return { Accept: 'application/json', 'Content-Type': 'application/json', ...(hindsightKey ? { Authorization: `Bearer ${hindsightKey}` } : {}), ...extra };
}
async function hsFetch(pathname, options = {}) {
  if (!hindsightConfigured) throw new Error('HINDSIGHT_BASE_URL is not configured.');
  const res = await fetch(`${hindsightBase}${pathname}`, {
    ...options,
    headers: { ...hsHeaders(), ...(options.headers || {}) },
  });
  const text = await res.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch (_) { data = { raw: text }; }
  if (!res.ok) throw new Error(`Hindsight ${res.status}: ${data.detail?.[0]?.msg || data.detail || data.error || text || 'request failed'}`);
  return data;
}
<<<<<<< HEAD
async function ensureBank(contact, userId) {
  if (!userId) throw new Error('Authenticated user is required for persistent contact memory.');
  const id = bankId(contact.id, userId);
=======
async function ensureBank(contact) {
  const id = bankId(contact.id);
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
  if (ensured.has(id)) return id;
  await hsFetch(`/v1/default/banks/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({
      name: `${contact.name} (${contact.co || 'contact'})`,
      background: `Memory of every interaction with ${contact.name}, ${contact.role || ''} at ${contact.co || ''}: meetings, promises made by each side, open issues, preferences.`,
    }),
  });
  ensured.add(id);
  return id;
}
<<<<<<< HEAD
async function recall(contact, query, userId) {
  const id = await ensureBank(contact, userId);
=======
async function recall(contact, query) {
  const id = await ensureBank(contact);
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
  const res = await hsFetch(`/v1/default/banks/${encodeURIComponent(id)}/memories/recall`, {
    method: 'POST',
    body: JSON.stringify({ query, budget: 'mid', max_tokens: 4096 }),
  });
  return (res.results || []).map((r) => r.text).filter(Boolean);
}
<<<<<<< HEAD
async function retain(contact, content, options = {}, userId) {
  const id = await ensureBank(contact, userId);
=======
async function retain(contact, content, options = {}) {
  const id = await ensureBank(contact);
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
  const item = { content: String(content) };
  if (options.context) item.context = options.context;
  if (options.timestamp) item.timestamp = new Date(options.timestamp).toISOString();
  if (options.metadata) item.metadata = options.metadata;
  return hsFetch(`/v1/default/banks/${encodeURIComponent(id)}/memories`, {
    method: 'POST',
    body: JSON.stringify({ items: [item] }),
  });
}

function parseJson(text) {
  const clean = String(text || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  const start = clean.indexOf('{'), end = clean.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('Model did not return JSON');
  return JSON.parse(clean.slice(start, end + 1));
}

async function geminiLlm(messages, { json = false, maxTokens = 1800 } = {}) {
  if (!geminiKey) throw new Error('GEMINI_API_KEY is not configured.');
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
  const contents = messages.filter((m) => m.role !== 'system').map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content || '') }],
  }));
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(geminiKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      contents,
      generationConfig: { temperature: 0.2, maxOutputTokens: maxTokens, ...(json ? { responseMimeType: 'application/json' } : {}) },
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || `Gemini API request failed (${response.status}).`);
  const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
  if (!text) throw new Error('Gemini returned an empty response. Try again or check the selected model and API quota.');
  return json ? parseJson(text) : text;
}

async function llm(messages, { json = false, maxTokens = 1800 } = {}) {
  const useGemini = AI_PROVIDER === 'gemini' || (!groq && geminiConfigured) || (AI_PROVIDER === 'auto' && !groq && geminiConfigured);
  if (useGemini) return geminiLlm(messages, { json, maxTokens });
  if (!groq) throw new Error('No text AI provider is configured. Add GEMINI_API_KEY or GROQ_API_KEY to .env and restart Schedly.');
  let lastErr;
  for (const model of [...new Set([MODEL, FALLBACK_MODEL].filter(Boolean))]) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const useFormat = json && attempt === 0;
        const r = await groq.chat.completions.create({
          model, messages, temperature: 0.2, max_completion_tokens: maxTokens,
          ...(useFormat ? { response_format: { type: 'json_object' } } : {}),
        });
        const text = r.choices?.[0]?.message?.content || '';
        return json ? parseJson(text) : text.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      } catch (e) {
        lastErr = e;
        await sleep(300 * (attempt + 1));
      }
    }
  }
  if (geminiConfigured && AI_PROVIDER === 'auto') {
    try { return await geminiLlm(messages, { json, maxTokens }); } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

const arr = (v) => (Array.isArray(v) ? v.map((x) => typeof x === 'string' ? x : x?.t || JSON.stringify(x)).filter(Boolean) : []);
const memoryBlock = (mem) => (mem.length ? mem.map((m, i) => `[${i + 1}] ${m}`).join('\n') : '(no matching Hindsight memories)');
function localContext(contact, history = [], meetings = [], tasks = []) {
  const h = Array.isArray(history) ? history : [];
  const ms = Array.isArray(meetings) ? meetings : [];
  const ts = Array.isArray(tasks) ? tasks : [];
  return [
    `Contact profile: ${contact.name}, ${contact.role || ''} at ${contact.co || ''}. Email: ${contact.email || ''}. Phone: ${contact.phone || ''}. Style: ${contact.style || ''}. Discussion points: ${(contact.points || []).join('; ')}`,
    ...h.slice(0, 20).map((x) => `Previous interaction ${x.date || ''}: ${x.title || 'Interaction'} — ${x.text || ''}`),
    ...ms.slice(0, 20).map((x) => `Meeting ${x.when || x.at || ''}: ${x.agenda || ''}`),
    ...ts.slice(0, 30).map((x) => `Commitment: ${x.who || ''} — ${x.t || ''} — due ${x.due || 'no date'} — ${x.status || (x.done ? 'Completed' : 'Open')}`),
  ].filter(Boolean);
}


async function geminiFilePrompt(buffer, mimeType, prompt, maxTokens = 5000) {
  if (!geminiKey) throw new Error('GEMINI_API_KEY is not configured. Configure Gemini or Groq in .env.');
  if (buffer.length > 18 * 1024 * 1024) throw new Error('This file is larger than the 18 MB inline processing limit. Compress it or split it into smaller files.');
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(geminiKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [
        { text: prompt },
        { inline_data: { mime_type: mimeType, data: buffer.toString('base64') } },
      ] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: maxTokens },
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error?.message || `Gemini file processing failed (${response.status}).`);
  const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
  if (!text) throw new Error('Gemini returned no readable content for this file.');
  return text;
}

// Minimal DOCX ZIP reader using Node's built-in zlib; avoids OS-specific unzip commands.
function zipEntry(buffer, wantedName) {
  const eocd = Buffer.from([0x50,0x4b,0x05,0x06]);
  const eocdAt = buffer.lastIndexOf(eocd);
  if (eocdAt < 0) throw new Error('Invalid DOCX archive.');
  const count = buffer.readUInt16LE(eocdAt + 10);
  let offset = buffer.readUInt32LE(eocdAt + 16);
  for (let i = 0; i < count; i++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLen = buffer.readUInt16LE(offset + 28);
    const extraLen = buffer.readUInt16LE(offset + 30);
    const commentLen = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLen);
    if (name === wantedName) {
      const localNameLen = buffer.readUInt16LE(localOffset + 26);
      const localExtraLen = buffer.readUInt16LE(localOffset + 28);
      const start = localOffset + 30 + localNameLen + localExtraLen;
      const compressed = buffer.subarray(start, start + compressedSize);
      if (method === 0) return compressed;
      if (method === 8) return inflateRawSync(compressed);
      throw new Error('Unsupported DOCX compression method.');
    }
    offset += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error('The Word document does not contain readable document text.');
}
function docxText(buffer) {
  const xml = zipEntry(buffer, 'word/document.xml').toString('utf8');
  return xml.replace(/<w:tab[^>]*\/>/g, '\t').replace(/<\/w:p>/g, '\n')
    .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
}

function fail(res, status, message) { return res.status(status).json({ error: message }); }

/* ---------------- routes ---------------- */
app.get('/api/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
  ok: textAIConfigured,
  groq: Boolean(groq),
  gemini: geminiConfigured,
  textProvider: AI_PROVIDER === 'gemini' ? (geminiConfigured ? 'gemini' : null) : AI_PROVIDER === 'groq' ? (groq ? 'groq' : null) : (groq ? 'groq' : geminiConfigured ? 'gemini' : null),
  hindsight: hindsightConfigured,
  model: MODEL,
  memory: hindsightConfigured ? 'hindsight-rest' : null,
  capabilities: {
    meetingExtraction: textAIConfigured,
    documentReading: geminiConfigured,
    mp4Transcription: Boolean(groq || geminiConfigured),
    liveAudioAnalysis: Boolean(groq),
    screenAnalysis: Boolean(groq),
  },
  });
});

/* Contact profile/history synchronization. The browser remains the source of truth;
   this route mirrors it into Hindsight so AI can recall it after reloads. */
<<<<<<< HEAD
app.post('/api/contact-sync', optionalAuth, async (req, res) => {
  if (!groq && !hindsightConfigured) return res.json({ ok: true, memorySaved: false });
  const { contact, history = [], meetings = [], tasks = [] } = req.body || {};
  if (!contact?.id || !contact?.name) return fail(res, 400, 'contact is required');
  if (!hindsightConfigured || !req.user?.id) return res.json({ ok: true, memorySaved: false, warning: 'Persistent contact memory is available after signing in.' });
  try {
    await ensureBank(contact, req.user?.id);
    const context = localContext(contact, history, meetings, tasks).join('\n');
    await retain(contact, context, { context: 'contact profile and synced local history' }, req.user?.id);
=======
app.post('/api/contact-sync', async (req, res) => {
  if (!groq && !hindsightConfigured) return res.json({ ok: true, memorySaved: false });
  const { contact, history = [], meetings = [], tasks = [] } = req.body || {};
  if (!contact?.id || !contact?.name) return fail(res, 400, 'contact is required');
  if (!hindsightConfigured) return res.json({ ok: true, memorySaved: false, warning: 'Hindsight is not configured.' });
  try {
    await ensureBank(contact);
    const context = localContext(contact, history, meetings, tasks).join('\n');
    await retain(contact, context, { context: 'contact profile and synced local history' });
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
    return res.json({ ok: true, memorySaved: true });
  } catch (e) {
    console.error('[contact-sync]', e);
    return res.json({ ok: true, memorySaved: false, warning: 'Contact saved locally; Hindsight sync failed.' });
  }
});

/* Ask about a contact. Hindsight is preferred, but the complete browser-supplied
   contact history is also grounded into the prompt so a temporary memory outage
   never turns into the old "couldn't reach memory" dead end. */
<<<<<<< HEAD
app.post('/api/ask', aiRateLimit, optionalAuth, async (req, res) => {
=======
app.post('/api/ask', async (req, res) => {
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
  const { contact, question, history = [], meetings = [], tasks = [] } = req.body || {};
  if (!contact?.id || !question) return fail(res, 400, 'contact and question are required');
  if (!groq) return fail(res, 503, 'GROQ_API_KEY is not configured. Add it to .env and restart the server.');
  try {
    let mem = [];
    let memorySource = 'local contact history';
<<<<<<< HEAD
    if (hindsightConfigured && req.user?.id) {
      try {
        mem = await recall(contact, `Everything about ${contact.name}: previous meetings, discussion points, commitments, deadlines, preferences, unresolved issues. Question: ${question}`, req.user?.id);
=======
    if (hindsightConfigured) {
      try {
        mem = await recall(contact, `Everything about ${contact.name}: previous meetings, discussion points, commitments, deadlines, preferences, unresolved issues. Question: ${question}`);
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
        if (mem.length) memorySource = 'Hindsight + local contact history';
      } catch (e) {
        console.error('[ask:hindsight]', e.message);
      }
    }
    const context = [...mem, ...localContext(contact, history, meetings, tasks)];
    if (!context.length) return res.json({ answer: `I do not have any stored history for ${contact.name} yet, so I will not guess.`, source: 'No stored contact data' });
    const answer = await llm([
      { role: 'system', content: 'Answer about one business contact using ONLY the supplied stored context. Never invent facts, dates, names or numbers. Prefer previous meeting details, commitments and contact profile. If the answer is absent, say so plainly. Be concise but useful (3–6 sentences).' },
      { role: 'user', content: `Contact: ${contact.name}, ${contact.role || ''} at ${contact.co || ''}.\nStored context:\n${memoryBlock(context)}\n\nQuestion: ${question}` },
    ]);
    res.json({ answer, source: memorySource });
  } catch (e) {
    console.error('[ask]', e);
    fail(res, 502, `AI contact memory failed: ${e.message}`);
  }
});

/* Meeting brief with both Hindsight recall and local history grounding. */
<<<<<<< HEAD
app.post('/api/brief', aiRateLimit, optionalAuth, async (req, res) => {
=======
app.post('/api/brief', async (req, res) => {
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
  const { contact, meeting, history = [], meetings = [], openTasks = [] } = req.body || {};
  if (!contact?.id || !meeting) return fail(res, 400, 'contact and meeting are required');
  if (!groq) return fail(res, 503, 'GROQ_API_KEY is not configured. Add it to .env and restart the server.');
  try {
    let mem = [];
<<<<<<< HEAD
    if (hindsightConfigured && req.user?.id) {
      try { mem = await recall(contact, `Everything about ${contact.name}: past meetings, what was discussed, promises made by either side, unresolved issues, preferences. Upcoming agenda: ${meeting.agenda}`, req.user?.id); }
=======
    if (hindsightConfigured) {
      try { mem = await recall(contact, `Everything about ${contact.name}: past meetings, what was discussed, promises made by either side, unresolved issues, preferences. Upcoming agenda: ${meeting.agenda}`); }
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
      catch (e) { console.error('[brief:hindsight]', e.message); }
    }
    const context = [...mem, ...localContext(contact, history, meetings, openTasks)];
    const out = await llm([
      { role: 'system', content: 'Prepare a meeting brief using ONLY stored context and open commitments. Return JSON with keys: who (string), prev (string), you (array), them (array), pending (array), discuss (array of 3), qs (array of 3–5). Use empty arrays when nothing is known. Do not invent.' },
      { role: 'user', content: `Contact: ${contact.name}, ${contact.role || ''} at ${contact.co || ''}. Style: ${contact.style || 'unknown'}.\nUpcoming meeting: ${meeting.when} — ${meeting.agenda}\nOpen commitments: ${JSON.stringify(openTasks)}\nStored context:\n${memoryBlock(context)}` },
    ], { json: true });
    res.json({ brief: {
      who: String(out.who || 'No profile stored yet.'), prev: String(out.prev || 'No previous meeting stored.'),
      you: arr(out.you), them: arr(out.them), pending: arr(out.pending), discuss: arr(out.discuss).slice(0, 3), qs: arr(out.qs).slice(0, 5),
    }});
  } catch (e) {
    console.error('[brief]', e);
    fail(res, 502, `Could not generate the brief: ${e.message}`);
  }
});


/* Cross-meeting intelligence suite: relationship insights, risks, follow-up draft,
   next-meeting preparation, and a lightweight entity/commitment graph. */
<<<<<<< HEAD
app.post('/api/intelligence', aiRateLimit, optionalAuth, async (req, res) => {
=======
app.post('/api/intelligence', async (req, res) => {
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
  const { contact, history = [], meetings = [], tasks = [] } = req.body || {};
  if (!contact?.id) return fail(res, 400, 'A contact is required.');
  try {
    const context = localContext(contact, history, meetings, tasks);
    const out = await llm([
      { role: 'system', content: 'You are Schedly relationship intelligence. Use only supplied facts; never invent commitments, dates, sentiment, or names. Return JSON keys: relationship_summary (string), changes (array), risks (array), next_meeting_agenda (array), questions (array), follow_up_email (string), conversation_insights (array), knowledge_links (array of strings), commitments (array of objects with task, owner, due, status). Distinguish explicit facts from possible interpretations; label interpretations as hypotheses. Keep concise.' },
      { role: 'user', content: `Contact: ${JSON.stringify(contact)}\nHistory: ${JSON.stringify(history)}\nMeetings: ${JSON.stringify(meetings)}\nTasks: ${JSON.stringify(tasks)}\nMemory context: ${memoryBlock(context)}` },
    ], { json: true });
    res.json({ intelligence: {
      relationship_summary: String(out.relationship_summary || ''),
      changes: arr(out.changes), risks: arr(out.risks),
      next_meeting_agenda: arr(out.next_meeting_agenda), questions: arr(out.questions),
      follow_up_email: String(out.follow_up_email || ''),
      conversation_insights: arr(out.conversation_insights),
      knowledge_links: arr(out.knowledge_links), commitments: Array.isArray(out.commitments) ? out.commitments : [],
    }});
  } catch (e) {
    console.error('[intelligence]', e);
    fail(res, 502, `Could not generate relationship intelligence: ${e.message}`);
  }
});

/* Meeting-note extraction. Memory persistence is best-effort so a Hindsight outage
   cannot discard the extracted meeting notes or commitments. */
<<<<<<< HEAD
app.post('/api/extract', aiRateLimit, optionalAuth, async (req, res) => {
=======
app.post('/api/extract', async (req, res) => {
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
  const { contact, meeting, notes, source = 'notes', consent } = req.body || {};
  if (!contact?.id || !String(contact?.name || '').trim() || !meeting?.id) return fail(res, 400, 'A contact and meeting are required.');
  if (typeof notes !== 'string' || !notes.trim()) return fail(res, 400, 'Add notes or a transcript before extracting.');
  if (notes.length > 60000) return fail(res, 413, 'Meeting notes exceed the 60,000-character limit.');
  if (!['notes', 'document', 'recording', 'live'].includes(source)) return fail(res, 400, 'Unsupported meeting source.');
  if (source === 'recording' && !consent) return fail(res, 403, 'Recording consent is required.');
  if (!textAIConfigured) return fail(res, 503, 'AI summarization is not configured. Add GEMINI_API_KEY or GROQ_API_KEY to the server .env file, then restart Schedly. No transcript was saved as a summary.');
  try {
    const today = new Date().toISOString().slice(0, 10);
    const out = await llm([
      { role: 'system', content: `You are Schedly's professional meeting-notes analyst. Today is ${today}. Do NOT copy or reproduce the transcript. Condense it into a concise, useful meeting record. Return JSON keys: summary (2–4 concise sentences, maximum 120 words, paraphrase the main outcomes), disc (3–8 concise items {t:string}), commit (items {t:string,who:string,due:string|null}), follow (concise items {t:string}), decisions (concise strings), questions (concise strings). Only include categories supported by the source. Use ONLY facts explicitly stated; do not invent details. Ignore filler, greetings, repetition, and unrelated chatter. Do not turn every sentence into a commitment. Use empty arrays for absent categories. "You" means the user writing the notes; otherwise use the contact's name.` },
      { role: 'user', content: `Contact: ${contact.name} (${contact.co || ''}). Meeting: ${meeting?.when} — ${meeting?.agenda}\n\nSOURCE CONTENT:\n${String(notes).slice(0, 60000)}` },
    ], { json: true, maxTokens: 800 });
    const extracted = {
      summary: String(out.summary || ''),
      disc: (out.disc || []).map((d) => ({ t: String(d?.t || d) })).filter((d) => d.t),
      commit: (out.commit || []).map((c) => ({ t: String(c?.t || c), who: String(c?.who || 'You'), due: c?.due ? String(c.due) : null })).filter((c) => c.t),
      follow: (out.follow || []).map((f) => ({ t: String(f?.t || f) })).filter((f) => f.t),
      decisions: (out.decisions || []).map((d) => String(d?.t || d?.text || d)).filter(Boolean),
      questions: (out.questions || []).map((q) => String(q?.t || q?.text || q)).filter(Boolean),
    };
    if (!extracted.summary && !extracted.disc.length && !extracted.commit.length && !extracted.follow.length && !extracted.decisions.length && !extracted.questions.length) {
      throw new Error('The AI did not return a usable summary. Please retry or use a different configured model.');
    }
    // Extraction is review-only. The approved result is synced to contact memory
    // by /api/contact-sync after the user clicks "Save notes & create tasks".
    res.json({ extracted, memorySaved: false, pendingApproval: true });
  } catch (e) {
    console.error('[extract]', { status: e?.status || e?.statusCode || 502, code: e?.code, message: e?.message });
    const status = Number(e?.status || e?.statusCode) === 429 ? 429 : 502;
    const providerMessage = String(e?.message || 'Unknown AI provider error')
      .replace(/(?:gsk|AIza)[A-Za-z0-9_-]{15,}/g, '[redacted key]')
      .slice(0, 420);
    fail(res, status, `Meeting extraction failed (${status}). ${providerMessage}`);
  }
});

/* PDF/DOC/DOCX -> text. Uses mature system converters so no extra npm package
   is required in the project. */
app.post('/api/read-document', upload.single('document'), async (req, res) => {
  if (!req.file) return fail(res, 400, 'No document uploaded.');
  const ext = path.extname(req.file.originalname || '').toLowerCase();
  if (!['.pdf', '.doc', '.docx'].includes(ext)) return fail(res, 400, 'Only PDF and Word documents (.pdf, .doc, .docx) are accepted.');
  try {
    let text = '';
    if (ext === '.docx') {
      text = docxText(req.file.buffer);
    } else if (ext === '.pdf') {
      if (!geminiConfigured) return fail(res, 503, 'PDF reading on Windows requires GEMINI_API_KEY. Add it to .env and restart Schedly.');
      text = await geminiFilePrompt(req.file.buffer, 'application/pdf', 'Extract all readable text from this PDF transcript in reading order. Preserve names, dates, decisions and action items. Return plain text only.', 7000);
    } else {
      if (!geminiConfigured) return fail(res, 503, 'Legacy .doc files require Gemini file reading. For best compatibility, save this file as .docx and upload it again.');
      text = await geminiFilePrompt(req.file.buffer, 'application/msword', 'Extract all readable text from this Word document in reading order. Preserve names, dates, decisions and action items. Return plain text only.', 7000);
    }
    if (!text.trim()) return fail(res, 422, 'The document did not contain readable text.');
    res.json({ text: text.slice(0, 60000), filename: req.file.originalname });
  } catch (e) {
    console.error('[read-document]', e);
    fail(res, 502, `Could not read ${req.file.originalname}: ${e.message}`);
  }
});

/* Live Meeting Intelligence: short browser audio chunks are transcribed independently. */
app.post('/api/live/transcribe-chunk', upload.single('chunk'), async (req, res) => {
  if (!groq) return fail(res, 503, 'GROQ_API_KEY is not configured. Add it to .env and restart the server.');
  if (!req.file) return fail(res, 400, 'No live audio chunk was uploaded.');
  if (req.file.size > 15 * 1024 * 1024) return fail(res, 413, 'Live audio chunk is too large.');
  try {
    const ext = /\.mp4$/i.test(req.file.originalname || '') ? 'mp4' : 'webm';
    const file = await toFile(req.file.buffer, `live-chunk.${ext}`, { type: req.file.mimetype || `audio/${ext}` });
    const language = String(req.body?.language || '').trim();
    const transcriptionOptions = { file, model: WHISPER_MODEL, response_format: 'json' };
    if (/^[a-z]{2,3}$/.test(language) && language !== 'auto') transcriptionOptions.language = language;
    const result = await groq.audio.transcriptions.create(transcriptionOptions);
    res.json({ text: String(result.text || '').trim() });
  } catch (e) {
    console.error('[live:transcribe-chunk]', e);
    fail(res, 502, `Live transcription failed: ${e.message}`);
  }
});

app.post('/api/live/analyze-screen', upload.single('frame'), async (req, res) => {
  if (!groq) return fail(res, 503, 'GROQ_API_KEY is not configured. Add it to .env and restart the server.');
  if (!req.file) return fail(res, 400, 'No screen frame was uploaded.');
  if (!/^image\/(jpeg|jpg|png|webp)$/i.test(req.file.mimetype || '')) return fail(res, 400, 'Screen frames must be JPEG, PNG or WebP images.');
  if (req.file.size > 5 * 1024 * 1024) return fail(res, 413, 'Screen frame is too large.');
  try {
    let context = {};
    try { context = JSON.parse(String(req.body?.context || '{}')); } catch (_) {}
    const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    const response = await groq.chat.completions.create({
      model: VISION_MODEL,
      temperature: 0.1,
      // Keep the completion budget below the on-demand tier's 1,000-token output limit.
      max_tokens: 800,
      messages: [
        { role: 'system', content: 'You are Schedly Live Meeting Intelligence. Read the currently shared screen carefully. Extract only information visibly present: slide text, code/errors, document text, charts labels and values, and other meaningful on-screen content. Do not infer hidden content. Use the visible screen to identify meeting-relevant discussion points, decisions, action items, and open questions. Return ONLY valid JSON with keys: text (concise transcription of visible relevant text; preserve original language and exact names/numbers where legible), summary (short cumulative summary, max 3 sentences), points (array of strings), decisions (array of strings), actions (array of objects with task, owner, due), questions (array of strings). Do not invent facts; use empty arrays if no new items are visible. If the screen is unreadable or unrelated, say so briefly in text and keep other arrays empty.' },
        { role: 'user', content: [
          { type: 'text', text: `Analyse this shared-screen frame. Existing meeting context: ${JSON.stringify(context).slice(0, 1800)}` },
          { type: 'image_url', image_url: { url: dataUrl } }
        ] }
      ]
    });
    const raw = String(response.choices?.[0]?.message?.content || '').trim();
    const jsonText = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    let parsed;
    try { parsed = JSON.parse(jsonText); }
    catch (_) { parsed = { text: raw, summary: context.summary || '', points: [], decisions: [], actions: [], questions: [] }; }
    res.json({
      text: String(parsed.text || '').slice(0, 12000),
      summary: String(parsed.summary || context.summary || '').slice(0, 1500),
      points: Array.isArray(parsed.points) ? parsed.points.slice(0, 8) : [],
      decisions: Array.isArray(parsed.decisions) ? parsed.decisions.slice(0, 6) : [],
      actions: Array.isArray(parsed.actions) ? parsed.actions.slice(0, 8) : [],
      questions: Array.isArray(parsed.questions) ? parsed.questions.slice(0, 6) : []
    });
  } catch (e) {
    console.error('[live:analyze-screen]', e);
    const message = e?.status === 429 || e?.error?.code === 'rate_limit_exceeded'
      ? 'Screen analysis reached the Groq output-token limit. The request budget has been reduced; wait briefly and try again. If this continues, check your Groq service tier limits.'
      : 'Screen analysis failed. Check the server logs and Groq configuration, then try again.';
    fail(res, e?.status === 429 ? 429 : 502, message);
  }
});

<<<<<<< HEAD
app.post('/api/live/analyze', aiRateLimit, optionalAuth, async (req, res) => {
=======
app.post('/api/live/analyze', async (req, res) => {
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
  const { delta, context = {} } = req.body || {};
  if (!String(delta || '').trim()) return fail(res, 400, 'A transcript segment is required.');
  if (!groq) return fail(res, 503, 'GROQ_API_KEY is not configured. Add it to .env and restart the server.');
  try {
    const result = await llm([
      { role: 'system', content: 'You are Schedly Live Meeting Intelligence. Analyse only the new transcript segment in context of prior extracted items. Return JSON keys: summary (short cumulative summary, max 3 sentences), points (array of strings), decisions (array of strings), actions (array of objects {task:string,owner:string,due:string}), questions (array of strings). Be conservative: do not invent facts, owners, deadlines or decisions. Only emit new or materially updated items from the new segment. Distinguish proposals from confirmed decisions. Use empty arrays when nothing is found. Keep each item concise.' },
      { role: 'user', content: `PRIOR CONTEXT (may be empty):\n${JSON.stringify(context).slice(0, 8000)}\n\nNEW TRANSCRIPT SEGMENT:\n${String(delta).slice(0, 10000)}` },
    ], { json: true, maxTokens: 1200 });
    res.json({ summary: String(result.summary || ''), points: Array.isArray(result.points) ? result.points.map(String) : [], decisions: Array.isArray(result.decisions) ? result.decisions.map(String) : [], actions: Array.isArray(result.actions) ? result.actions : [], questions: Array.isArray(result.questions) ? result.questions.map(String) : [] });
  } catch (e) {
    console.error('[live:analyze]', e);
    fail(res, 502, `Live analysis failed: ${e.message}`);
  }
});

/* MP4 -> audio -> Groq Whisper. Consent is required and the original MP4 is
   converted server-side so Whisper receives a predictable audio format. */
app.post('/api/transcribe', upload.single('recording'), async (req, res) => {
  if (req.body?.consent !== 'true') return fail(res, 403, 'Recording consent is required.');
  if (!req.file) return fail(res, 400, 'No MP4 recording uploaded.');
  if (!/\.mp4$/i.test(req.file.originalname || '')) return fail(res, 400, 'Only MP4 recordings are accepted.');
  if (!groq && !geminiConfigured) return fail(res, 503, 'Video transcription requires GEMINI_API_KEY or GROQ_API_KEY in .env.');
  if (geminiConfigured) {
    try {
      const transcript = await geminiFilePrompt(req.file.buffer, 'video/mp4', 'Transcribe all spoken audio in this meeting video accurately. Preserve the original language, speaker names when clearly stated, and important technical terms. Return only the transcript; do not summarize.', 7000);
      return res.json({ text: transcript, filename: req.file.originalname });
    } catch (e) {
      console.error('[transcribe:gemini]', e);
      if (!groq) return fail(res, 502, `Video transcription failed: ${e.message}`);
    }
  }
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'schedly-media-'));
  const input = path.join(tempDir, 'meeting.mp4');
  const audio = path.join(tempDir, 'meeting.mp3');
  try {
    await fs.writeFile(input, req.file.buffer);
    await execFileAsync('ffmpeg', ['-y', '-i', input, '-vn', '-ac', '1', '-ar', '16000', '-c:a', 'libmp3lame', '-b:a', '48k', audio], { timeout: 120000 });
    const buffer = await fs.readFile(audio);
    const file = await toFile(buffer, 'meeting.mp3');
    const t = await groq.audio.transcriptions.create({ file, model: WHISPER_MODEL });
    if (!t.text?.trim()) return fail(res, 422, 'The MP4 did not produce any spoken transcript.');
    res.json({ text: t.text, filename: req.file.originalname });
  } catch (e) {
    console.error('[transcribe]', e);
    fail(res, 502, `MP4 transcription failed: ${e.message}`);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
});

/* Feedback */
app.post('/api/feedback', async (req, res) => {
  const { rating, category, message, email, view, at } = req.body || {};
  if (!message || String(message).length > 5000) return fail(res, 400, 'Message is required (max 5000 chars).');
  const entry = { rating: Number(rating) || null, category: String(category || 'Other'), message: String(message), email: email ? String(email) : null, view: view || null, at: at || new Date().toISOString() };
  await fs.mkdir(path.dirname(FEEDBACK_FILE), { recursive: true });
  await fs.appendFile(FEEDBACK_FILE, JSON.stringify(entry) + '\n');
  if (process.env.FEEDBACK_WEBHOOK_URL) fetch(process.env.FEEDBACK_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: `Schedly feedback (${entry.category}, ${entry.rating}/5): ${entry.message}` }) }).catch(() => {});
  res.json({ ok: true });
});
app.get('/api/feedback', async (req, res) => {
  if (!process.env.FEEDBACK_ADMIN_KEY || req.query.key !== process.env.FEEDBACK_ADMIN_KEY) return res.status(401).json({ error: 'Unauthorized' });
  const raw = await fs.readFile(FEEDBACK_FILE, 'utf8').catch(() => '');
  res.json(raw.split('\n').filter(Boolean).map((l) => JSON.parse(l)));
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  app.listen(PORT, () => {
    console.log(`Schedly running on http://localhost:${PORT}`);
    console.log(`  Text AI: ${textAIConfigured ? (AI_PROVIDER === 'gemini' ? 'Gemini' : AI_PROVIDER === 'groq' ? 'Groq' : (groq ? 'Groq' : 'Gemini')) : 'MISSING (configure GROQ_API_KEY or GEMINI_API_KEY)'}`);
    console.log(`  Groq audio/vision: ${groq ? 'configured' : 'not configured (audio/vision features need Groq)'}`);
    console.log(`  Hindsight: ${hindsightConfigured ? hindsightBase : 'MISSING (AI will still use local contact history)'}`);
  });
}
export { app };
