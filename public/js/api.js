/* Schedly API layer.
   Live mode uses the Node server for Groq + Hindsight. Local browser state is always
   the source of truth for contacts/meetings/tasks, so user-entered data survives reloads. */
(function () {
  const CFG = window.SCHEDLY_CONFIG || { mode: 'auto', apiBase: '' };
  const D = window.SCHEDLY_DATA;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let live = false;
<<<<<<< HEAD
  const AUTH_STORE = 'schedly-auth-session-v1';
  let saveTimer = null;
  let pendingSnapshot = null;
  let saveInFlight = Promise.resolve();

  function currentSession() {
    try { return JSON.parse(sessionStorage.getItem(AUTH_STORE) || 'null'); } catch (_) { return null; }
  }
  async function authFetch(url, options = {}) {
    let session = currentSession();
    const send = (active) => {
      const headers = { ...(options.headers || {}) };
      if (active?.access_token) headers.Authorization = `Bearer ${active.access_token}`;
      return fetch(url, { ...options, headers });
    };
    let response = await send(session);
    if (response.status === 401 && session?.refresh_token && CFG.supabaseUrl && CFG.supabaseAnonKey) {
      try {
        const refreshed = await fetch(`${CFG.supabaseUrl.replace(/\/$/, '')}/auth/v1/token?grant_type=refresh_token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: CFG.supabaseAnonKey },
          body: JSON.stringify({ refresh_token: session.refresh_token }),
        });
        if (refreshed.ok) {
          const next = await refreshed.json();
          next.expires_at = Date.now() / 1000 + Number(next.expires_in || 3600);
          sessionStorage.setItem(AUTH_STORE, JSON.stringify(next));
          session = next;
          response = await send(session);
        }
      } catch (_) {}
    }
    return response;
  }
=======
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1

  async function post(path, body) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000);
    let res;
    try {
<<<<<<< HEAD
      res = await authFetch(CFG.apiBase + path, {
=======
      res = await fetch(CFG.apiBase + path, {
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (error) {
      if (error?.name === 'AbortError') throw new Error('AI request timed out after 2 minutes. Your transcript is still here; try a shorter transcript or check the server logs.');
      throw new Error(`Could not reach the Schedly AI server: ${error?.message || 'network error'}. Confirm npm run dev is running and refresh the page.`);
    } finally {
      clearTimeout(timeoutId);
    }
    const raw = await res.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch (_) { data = {}; }
    if (!res.ok) throw new Error(data.error || data.message || `Request failed (${res.status}): ${raw.slice(0, 300) || res.statusText}`);

    return data;
  }

  async function postFile(path, formData) {
<<<<<<< HEAD
    const res = await authFetch(CFG.apiBase + path, { method: 'POST', body: formData });
=======
    const res = await fetch(CFG.apiBase + path, { method: 'POST', body: formData });
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
    const raw = await res.text();
    let data = {};
    try { data = raw ? JSON.parse(raw) : {}; } catch (_) { data = {}; }
    if (!res.ok) throw new Error(data.error || data.message || `Upload failed (${res.status}): ${raw.slice(0, 300) || res.statusText}`);

    return data;
  }

  const localFallback = {
    async generateIntelligence(contact, history, meetings, tasks) {
      return post('/api/intelligence', { contact: pick(contact), history: history || [], meetings: meetings || [], tasks: tasks || [] });
    },
    async generateBrief(meeting, contact, ctx) {
      await wait(150);
      const history = contact.history || [];
      const tasks = (ctx.tasks || []).filter((t) => t.cid === contact.id && t.status !== 'Completed');
      const latest = history[0];
      return {
        who: `${contact.name} is ${contact.role || 'a contact'} at ${contact.co || 'their organisation'}. ${contact.style || ''}`.trim(),
        prev: latest ? `${latest.date || 'Previous meeting'} — ${latest.title || 'Interaction'}: ${latest.text}` : 'No previous meeting is stored yet.',
        you: tasks.filter((t) => t.who === 'You').map((t) => `${t.t}${t.due ? ` (due ${t.due})` : ''}`),
        them: tasks.filter((t) => t.who !== 'You').map((t) => `${t.t}${t.due ? ` (due ${t.due})` : ''}`),
        pending: tasks.map((t) => `${t.t}${t.due ? ` (due ${t.due})` : ''}`),
        discuss: [
          ...(contact.points || []).slice(0, 3),
          ...(history[0] ? [history[0].title] : []),
        ].slice(0, 3),
        qs: [
          `What is the latest status on ${contact.name}'s open items?`,
          'What changed since our last meeting?',
          'What should we agree on next?',
        ],
      };
    },

    async askHistory(question, contact, ctx) {
      await wait(150);
      const q = question.toLowerCase();
      const history = contact.history || [];
      const tasks = (ctx.tasks || []).filter((t) => t.cid === contact.id && t.status !== 'Completed');
      if (/who|about|role|company|style|prefer|contact/.test(q)) {
        return { a: `${contact.name} is ${contact.role || 'a contact'} at ${contact.co || 'their organisation'}. ${contact.email ? `Email: ${contact.email}. ` : ''}${contact.style || ''}`.trim(), src: 'Contact profile' };
      }
      if (/previous|last|history|meeting|happened/.test(q)) {
        if (!history.length) return { a: `No previous meetings or interactions are stored for ${contact.name} yet.`, src: 'Interaction history' };
        return { a: history.slice(0, 8).map((h) => `${h.date || ''} — ${h.title || 'Interaction'}: ${h.text}`).join(' '), src: 'Interaction history' };
      }
      if (/promis|commit|owe|follow/.test(q)) {
        if (!tasks.length) return { a: `There are no open commitments or follow-ups stored for ${contact.name}.`, src: 'Commitment tracker' };
        return { a: tasks.map((t) => `${t.who} — ${t.t}${t.due ? `, due ${t.due}` : ''}`).join('; '), src: 'Commitment tracker' };
      }
      if (/discuss|next|focus|agenda/.test(q)) {
        return { a: (contact.points || []).slice(0, 5).join('; ') || 'No discussion points have been stored yet.', src: 'Contact profile' };
      }
      return { a: `I could not find a stored answer for that yet. I can use ${history.length} interaction(s) and ${tasks.length} open item(s) already stored for ${contact.name}.`, src: 'Stored contact data' };
    },

    async extractFromNotes() {
      throw new Error('AI summarization is not connected. Add GEMINI_API_KEY or GROQ_API_KEY to the server .env file, run npm start, and refresh. Schedly will not save the raw transcript as a summary.');
    },

    async transcribe() {
      throw new Error('Recording transcription needs the Schedly server with Groq configured.');
    },
    async readDocument() {
      throw new Error('PDF/Word extraction needs the Schedly server. Start the server and configure Groq/Hindsight.');
    },
    async syncContact() { return { ok: true }; },
    async sendFeedback(payload) {
      await wait(100);
      try {
        const list = JSON.parse(sessionStorage.getItem('schedly-feedback') || '[]');
        list.push(payload);
        sessionStorage.setItem('schedly-feedback', JSON.stringify(list));
      } catch (_) {}
      return { ok: true };
    },
    async transcribeChunk() { throw new Error('Live transcription requires the Schedly server and GROQ_API_KEY. Run npm install and npm start.'); },
    async analyzeLiveChunk(delta, context) {
      await wait(100);
      const lines = String(delta || '').split(/[.!?\n]+/).map((x) => x.trim()).filter((x) => x.length > 12);
      const points = lines.slice(0, 4);
      const actions = lines.filter((x) => /\b(will|need to|should|by friday|by monday|follow up|send|deliver|complete|schedule)\b/i.test(x)).map((task) => ({ task, owner: '', due: '' }));
      const decisions = lines.filter((x) => /\b(decided|agreed|decision|approved|must|will proceed)\b/i.test(x));
      return { summary: [...(context?.summary ? [context.summary] : []), ...points].join(' ').slice(-800), points, actions, decisions, questions: lines.filter((x) => /\?/.test(x)) };
    },
  };

  const server = {
    async generateIntelligence(contact, history, meetings, tasks) {
      const r = await post('/api/intelligence', {
        contact: pick(contact), history: history || [], meetings: meetings || [], tasks: tasks || [],
      });
      return r;
    },
    async generateBrief(meeting, contact, ctx) {
      const r = await post('/api/brief', {
        contact: pick(contact),
        meeting: { id: meeting.id, when: meeting.whenLabel, agenda: meeting.agenda },
        history: contact.history || [],
        meetings: ctx.meetings || [],
        openTasks: ctx.tasks.filter((t) => t.cid === contact.id && t.status !== 'Completed')
          .map((t) => ({ t: t.t, who: t.who, due: t.due, status: t.status })),
      });
      return r.brief;
    },
    async askHistory(question, contact, ctx) {
      const r = await post('/api/ask', {
        contact: pick(contact),
        question,
        history: contact.history || [],
        meetings: (ctx.meetings || []).filter((m) => m.cid === contact.id),
        tasks: (ctx.tasks || []).filter((t) => t.cid === contact.id),
      });
      return { a: r.answer, src: r.source || 'Hindsight + stored contact history' };
    },
    async extractFromNotes(text, meeting, contact, opts = {}) {
      const content = String(text || '').trim();
      if (!content) throw new Error('Add notes or upload a transcript before extracting.');
      if (!meeting?.id || !contact?.id) throw new Error('Select a meeting linked to a contact before extracting.');
      if (content.length > 60000) throw new Error('The notes are too long. Keep the source text under 60,000 characters.');
      const r = await post('/api/extract', {
        contact: pick(contact),
        meeting: { id: meeting.id, when: meeting.whenLabel || meeting.date || meeting.at || '', agenda: meeting.agenda || '' },
        notes: content,
        source: opts.source || 'notes',
        consent: !!opts.consent,
      });
      if (!r?.extracted || typeof r.extracted !== 'object') {
        throw new Error('The AI service returned an empty extraction. Please try again.');
      }
      return r.extracted;
    },
    async transcribe(file, consent) {
      if (!consent) throw new Error('Recording consent is required before transcription.');
      const fd = new FormData();
      fd.append('recording', file, file.name);
      fd.append('consent', 'true');
      const r = await postFile('/api/transcribe', fd);
      return r.text;
    },
    async transcribeChunk(blob, mimeType, language = 'auto') {
      const fd = new FormData();
      const ext = String(mimeType || blob.type || '').includes('mp4') ? 'mp4' : 'webm';
      fd.append('chunk', blob, `live-chunk.${ext}`);
      if (language && language !== 'auto') fd.append('language', language);
      return (await postFile('/api/live/transcribe-chunk', fd)).text;
    },
    async analyzeLiveChunk(delta, context) {
      return post('/api/live/analyze', { delta, context: context || {} });
    },
    async analyzeScreenFrame(blob, context) {
      const fd = new FormData();
      fd.append('frame', blob, 'shared-screen.jpg');
      fd.append('context', JSON.stringify(context || {}));
      return postFile('/api/live/analyze-screen', fd);
    },
    async readDocument(file) {
      const fd = new FormData();
      fd.append('document', file, file.name);
      return (await postFile('/api/read-document', fd)).text;
    },
    async syncContact(contact, meetings, tasks) {
      return post('/api/contact-sync', {
        contact: pick(contact),
        history: contact.history || [],
        meetings: (meetings || []).filter((m) => m.cid === contact.id),
        tasks: (tasks || []).filter((t) => t.cid === contact.id),
      });
    },
    async sendFeedback(payload) { return post('/api/feedback', payload); },
  };

<<<<<<< HEAD
  async function loadWorkspaceData() {
    const session = currentSession();
    if (!session?.access_token) throw new Error('Your Supabase session is missing. Please sign in again.');
    const res = await authFetch(CFG.apiBase + '/api/workspace-data', { cache: 'no-store' });
    const raw = await res.text();
    let payload = {};
    try { payload = raw ? JSON.parse(raw) : {}; } catch (_) {}
    if (!res.ok) throw new Error(payload.error || payload.message || `Could not load workspace data (${res.status}).`);
    const data = payload.data || {};
    return {
      contacts: Array.isArray(data.contacts) ? data.contacts : [],
      meetings: Array.isArray(data.meetings) ? data.meetings : [],
      tasks: Array.isArray(data.tasks) ? data.tasks : [],
    };
  }
  function saveWorkspaceData(snapshot) {
    pendingSnapshot = JSON.parse(JSON.stringify(snapshot || { contacts: [], meetings: [], tasks: [] }));
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const payload = pendingSnapshot;
      pendingSnapshot = null;
      saveInFlight = saveInFlight.catch(() => {}).then(async () => {
        const res = await authFetch(CFG.apiBase + '/api/workspace-data', {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: payload }),
        });
        const raw = await res.text();
        let result = {};
        try { result = raw ? JSON.parse(raw) : {}; } catch (_) {}
        if (!res.ok) throw new Error(result.error || result.message || `Could not save workspace (${res.status}).`);
        return result;
      });
      saveInFlight.catch((error) => {
        console.error('[Schedly workspace save]', error);
        window.dispatchEvent(new CustomEvent('schedly:data-error', { detail: { message: error.message } }));
      });
    }, 450);
    return saveInFlight;
  }

=======
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
  function pick(c) {
    return {
      id: c.id, name: c.name, co: c.co, role: c.role, email: c.email,
      phone: c.phone, style: c.style, points: c.points || [],
    };
  }

  window.SchedlyAPI = {
<<<<<<< HEAD
    loadWorkspaceData,
    saveWorkspaceData,
=======
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
    async init() {
      if (CFG.mode === 'mock') { live = false; return 'mock'; }
      try {
        const res = await fetch(CFG.apiBase + '/api/health', { cache: 'no-store' });
        const data = await res.json().catch(() => ({}));
        live = !!res.ok && data.ok === true;
      } catch (_) { live = false; }
      return live ? 'live' : 'mock';
    },
    get mode() { return live ? 'live' : 'mock'; },
    generateIntelligence: (...a) => { if (!live) throw new Error('AI intelligence requires the Schedly server with GEMINI_API_KEY or GROQ_API_KEY configured.'); return server.generateIntelligence(...a); },
    generateBrief: (...a) => (live ? server : localFallback).generateBrief(...a),
    askHistory: (...a) => (live ? server : localFallback).askHistory(...a),
    extractFromNotes: (...a) => (live ? server : localFallback).extractFromNotes(...a),
    transcribe: (...a) => (live ? server : localFallback).transcribe(...a),
    transcribeChunk: (...a) => (live ? server : localFallback).transcribeChunk(...a),
    analyzeLiveChunk: (...a) => (live ? server : localFallback).analyzeLiveChunk(...a),
    analyzeScreenFrame: (...a) => {
      if (!live) throw new Error('Screen analysis requires the Schedly server and a configured Groq API key. Start the server and refresh the page.');
      return server.analyzeScreenFrame(...a);
    },
    readDocument: (...a) => (live ? server : localFallback).readDocument(...a),
    syncContact: (...a) => (live ? server : localFallback).syncContact(...a),
    sendFeedback: (...a) => (live ? server : localFallback).sendFeedback(...a),
  };
})();
