/* Schedly — UI.
   Demo data is kept only in the current browser tab session; AI calls are routed through the server when configured. */
(function () {
  const D = window.SCHEDLY_DATA;
  const API = window.SchedlyAPI;
  const root = document.getElementById('app');
  let STORE = 'schedly-user-data-v2';
  const AUTH_STORE = 'schedly-auth-session-v1';

  const S = {
    mode: 'mock', view: 'dash', mid: null, cid: null, scopeCid: null,
<<<<<<< HEAD
    authenticated: false, demoMode: false, authMode: 'login', authError: '', authMessage: '', authLoading: false, authUser: null, dataSyncError: '',
=======
    authenticated: false, demoMode: false, authMode: 'login', authError: '', authMessage: '', authLoading: false, authUser: null,
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
    contacts: [], meetings: [], tasks: [], briefs: {}, briefAt: {}, briefLoading: false, briefErr: '',
    speaking: false, intelligence: null, intelligenceLoading: false, intelligenceError: '', chat: {}, chatText: '', asking: false, contactSearch: '', sidebarHidden: false, mobileMenuOpen: false, contactTab: 'Overview', prepTab: 'brief', taskView: 'list', calendarMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1), extractStep: 1, extractOptions: { summary: true, discussion: true, commitments: true, decisions: true, questions: true },
    filter: 'All', showArchive: false, addOpen: false, addErr: '', add: { t: '', who: 'You', cid: '', due: '', priority: '' },
    contactEditing: null, contactFormOpen: false, contactFormErr: '', contactsSearch: '', addContactSearch: '', meetingContactSearch: '',
    notesMid: null, notesMeetingSearch: '', notesText: '', consent: false, extracting: false, extracted: null, pendingExtract: null,
    notesMsg: '', notesErr: '', savedFor: '', meetingFormOpen: false, meetingFormErr: '',
    meetingForm: { cid: '', dateTime: '', agenda: '' }, meetingFormReturnView: 'notes',
    fb: false, fbSent: false, fbSending: false, fbErr: '', rating: 4, cat: 'Idea', fbText: '', fbEmail: '',
    voice: false, voiceMsg: '',
    live: { status: 'idle', mode: 'audio', source: 'microphone', language: 'auto', transcript: '', summary: '', points: [], decisions: [], actions: [], questions: [], error: '', startedAt: 0, elapsed: 0, processing: false },
  };

  function loadData() {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch (_) {}
    const source = saved || { contacts: D.CONTACTS, meetings: D.MEETINGS, tasks: D.TASKS };
    S.contacts = JSON.parse(JSON.stringify(source.contacts || []));
    S.meetings = JSON.parse(JSON.stringify(source.meetings || []));
    S.tasks = JSON.parse(JSON.stringify(source.tasks || []));
    S.cid = S.contacts[0]?.id || null;
    S.add.cid = S.cid || '';
    S.meetingForm.cid = S.cid || '';
    S.briefs = {};
    S.chat = {};
  }

  function persist() {
<<<<<<< HEAD
    const snapshot = { contacts: S.contacts, meetings: S.meetings, tasks: S.tasks };
    if (S.authenticated && !S.demoMode) {
      // Registered users persist only to Supabase; never copy their records to browser storage.
      S.dataSyncError = '';
      API.saveWorkspaceData(snapshot);
      return;
    }
    try { sessionStorage.setItem(STORE, JSON.stringify(snapshot)); } catch (_) {}
=======
    try {
      sessionStorage.setItem(STORE, JSON.stringify({
        contacts: S.contacts, meetings: S.meetings, tasks: S.tasks,
      }));
    } catch (_) {}
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
  }

  /* ---------------- helpers ---------------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lcFirst = (s) => s ? s.charAt(0).toLowerCase() + s.slice(1) : '';
  function humanizeAIItem(value) {
    if (value == null) return '';
    if (typeof value === 'string') {
      const raw = value.trim();
      if ((raw.startsWith('{') && raw.endsWith('}')) || (raw.startsWith('[') && raw.endsWith(']'))) {
        try { return humanizeAIItem(JSON.parse(raw)); } catch (_) {}
      }
      return raw;
    }
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    if (Array.isArray(value)) return value.map(humanizeAIItem).filter(Boolean).join(' · ');
    if (typeof value === 'object') {
      const preferred = ['description', 'text', 'message', 'title', 'detail', 'summary', 'task', 'name', 'value'];
      for (const key of preferred) {
        if (value[key] != null && value[key] !== '') return humanizeAIItem(value[key]);
      }
      return Object.entries(value)
        .filter(([key, item]) => !['type', 'id', 'timestamp', 'created_at'].includes(key) && item != null)
        .map(([key, item]) => `${key.replace(/[_-]/g, ' ')}: ${humanizeAIItem(item)}`)
        .filter(Boolean).join(' · ');
    }
    return '';
  }
  const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const fmtDay = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
  const fmtTime = (d) => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const contactById = (id) => S.contacts.find((c) => c.id === id);
  const CHIP = { Upcoming: 'chip-up', Completed: 'chip-done', Missed: 'chip-missed', Pending: 'chip-pend', Overdue: 'chip-over', 'Due soon': 'chip-pend' };
  const chip = (status, label) => `<span class="chip ${CHIP[status] || 'chip-pend'}">${esc(label || status)}</span>`;
  const MIC = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"></rect><path d="M5 11a7 7 0 0 0 14 0M12 18v3"></path></svg>';
  const CONTACT_PICKER_LIMIT = 8;
  let contactSearchTimer = null;
  const CLOSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>';

  function initials(name) {
    return String(name || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?';
  }
  function parseDue(str) {
    if (!str) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    const d = new Date(`${str} ${new Date().getFullYear()}`);
    if (isNaN(d)) return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function isoLocal(dt) {
    const d = new Date(dt);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function nextMeeting(ms) { return ms.find((m) => m.status === 'Upcoming') || ms[ms.length - 1] || null; }
  function countdown(at) {
    if (!at) return 'No meeting';
    const ms = at - new Date();
    if (ms <= 0) return 'Past';
    const h = Math.floor(ms / 3.6e6), m = Math.floor((ms % 3.6e6) / 6e4);
    if (h >= 24) return `In ${Math.floor(h / 24)}d ${h % 24}h`;
    return `In ${h}h ${m}m`;
  }

  function meetingsView() {
    const now = new Date();
    return S.meetings.map((m) => {
      const c = contactById(m.cid);
      if (!c) return null;
      const at = new Date(m.at);
      const status = at > now ? 'Upcoming' : (m.outcome || 'Completed');
      return { ...m, at, status, who: c.name, first: c.name.split(' ')[0], co: c.co, role: c.role, init: c.init || initials(c.name),
        date: fmtDate(at), time: fmtTime(at), whenLabel: `${fmtDate(at)}, ${fmtTime(at)}` };
    }).filter(Boolean).sort((a, b) => a.at - b.at);
  }

  function tasksView() {
    const today = startOfDay(new Date());
    return S.tasks.map((t) => {
      const due = t.due ? new Date(t.due + 'T00:00:00') : null;
      const status = t.done ? 'Completed' : (due && due < today ? 'Overdue' : 'Pending');
      const c = contactById(t.cid);
      return { ...t, dueDate: due, dueLabel: due ? fmtDay(due) : 'No date', status, contactName: c ? c.name : '—',
        to: t.who === 'You' ? (c ? c.name : '—') : 'You' };
    });
  }

  function alertsView(tasks, ms) {
    const soon = new Date(); soon.setDate(soon.getDate() + 2);
    const out = [];
    for (const t of tasks) {
      if (t.status === 'Completed') continue;
      const mt = ms.find((m) => m.cid === t.cid && m.status === 'Upcoming');
      const whoLine = t.contactName + (mt ? ` · meeting ${mt.date}, ${mt.time}` : '');
      if (t.status === 'Overdue') {
        out.push({ level: 'Overdue', cid: t.cid, who: whoLine,
          text: t.who === 'You' ? `You promised to ${lcFirst(t.t)} by ${t.dueLabel}. Its status is still pending.` :
            `${t.who} promised to ${lcFirst(t.t)} by ${t.dueLabel}. It hasn’t arrived yet.` });
      } else if (t.who === 'You' && t.dueDate && t.dueDate <= soon) {
        out.push({ level: 'Due soon', cid: t.cid, who: whoLine,
          text: `${t.t} is due ${t.dueLabel}${mt ? `, before your meeting on ${mt.date}` : ''}.` });
      }
    }
    return out.sort((a, b) => (a.level === 'Overdue' ? 0 : 1) - (b.level === 'Overdue' ? 0 : 1));
  }

  /* ---------------- authentication ---------------- */
  function authPage() {
    const signup = S.authMode === 'signup';
    const reset = S.authMode === 'reset';
    const updatePassword = S.authMode === 'update';
    return `<div class="auth-shell">
      <section class="auth-brand-panel">
        <div class="auth-brand"><span class="logo"><span></span></span><span>Schedly</span></div>
        <div class="auth-pitch"><span class="eyebrow">MEETING INTELLIGENCE, MADE PERSONAL</span><h1>Never forget a client conversation again.</h1><p>Turn every meeting into useful memory, clear commitments, and a better next move.</p>
          <div class="auth-benefits"><div><span>✦</span><div><b>AI meeting preparation</b><small>Walk into every conversation ready.</small></div></div><div><span>◎</span><div><b>Contact memory</b><small>Keep decisions and context connected.</small></div></div><div><span>✓</span><div><b>Follow-up tracking</b><small>Remember what everyone promised.</small></div></div></div>
        </div><div class="auth-footnote">Your meetings. Your memory. Your next move.</div>
      </section>
      <section class="auth-form-panel"><div class="auth-mobile-brand"><span class="logo"><span></span></span><b>Schedly</b></div>
        <div class="auth-form-wrap"><span class="eyebrow">YOUR PERSONAL WORKSPACE</span><h2>${updatePassword ? 'Choose a new password' : reset ? 'Reset your password' : signup ? 'Create your account' : 'Welcome back!'}</h2><p class="muted">${updatePassword ? 'Set a new password for your Schedly account.' : reset ? 'We’ll send a secure password reset link to your inbox.' : signup ? 'Create an account to keep your meeting context in one place.' : 'Sign in to continue to your workspace.'}</p>
        ${S.authError ? `<div class="banner auth-error" role="alert">${esc(S.authError)}</div>` : ''}${S.authMessage ? `<div class="banner ok" role="status">${esc(S.authMessage)}</div>` : ''}
        <form data-form="auth" class="auth-form">
          ${signup ? `<label class="fl">Full name<input class="inp" name="fullName" autocomplete="name" placeholder="Your name" required></label>` : ''}
          ${!updatePassword ? `<label class="fl">Email address<input class="inp" type="email" name="email" autocomplete="email" placeholder="you@company.com" required></label>` : ''}
          ${!reset ? `<label class="fl">Password<input class="inp" type="password" name="password" autocomplete="${signup || updatePassword ? 'new-password' : 'current-password'}" placeholder="${signup || updatePassword ? 'At least 6 characters' : 'Enter your password'}" minlength="6" required></label>` : ''}
          ${updatePassword ? `<label class="fl">Confirm new password<input class="inp" type="password" name="confirmPassword" autocomplete="new-password" minlength="6" required></label>` : ''}
          ${!signup && !reset && !updatePassword ? `<div class="auth-options"><label><input type="checkbox" name="remember" checked> Remember me</label><button type="button" class="text-button" data-action="authMode" data-mode="reset">Forgot password?</button></div>` : ''}
          <button class="btn terra auth-submit" type="submit" ${S.authLoading ? 'disabled' : ''}>${S.authLoading ? 'Please wait…' : reset ? 'Send reset link' : signup ? 'Create account' : 'Sign in'}</button>
        </form>
        ${!reset && !updatePassword ? `<div class="auth-divider"><span></span>or<span></span></div><button class="btn2 auth-google" data-action="googleAuth" type="button"> <span class="google-g">G</span> Continue with Google</button>` : ''}
        <p class="auth-switch">${updatePassword ? 'Password updated?' : reset ? 'Remembered your password?' : signup ? 'Already have an account?' : 'Don’t have an account?'} <button class="text-button" data-action="authMode" data-mode="${reset || signup || updatePassword ? 'login' : 'signup'}">${reset || signup || updatePassword ? 'Sign in' : 'Create one'}</button></p>
        <div class="auth-demo"><span>Want to look around first?</span><button class="btn2 sm" type="button" data-action="demoLogin">Explore demo workspace</button></div>
        <p class="auth-security">Secure authentication is handled by Supabase when configured. Demo mode uses browser-local sample data.</p>
        </div></section></div>`;
  }

  function authConfig() { return window.SCHEDLY_CONFIG || {}; }
  function supabaseReady() { const c = authConfig(); return !!(c.supabaseUrl && c.supabaseAnonKey); }
  async function authRequest(path, body) {
    const c = authConfig();
    if (!supabaseReady()) throw new Error('Authentication is not configured yet. Add your Supabase project URL and anon key in public/js/config.js, or explore the demo workspace.');
    const response = await fetch(`${c.supabaseUrl.replace(/\/$/, '')}/auth/v1/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.supabaseAnonKey }, body: JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.msg || data.message || data.error_description || data.error || 'Authentication failed. Please try again.');
    return data;
  }
<<<<<<< HEAD
  async function activateUser(user, session) {
    S.authUser = user || null; S.demoMode = false; S.authenticated = true; S.authError = ''; S.authMessage = '';
    STORE = `schedly-user-data-v2:${user?.id || 'signed-in'}`;
    if (session) {
      const stored = { ...session, expires_at: session.expires_at || (Date.now() / 1000 + Number(session.expires_in || 3600)) };
      sessionStorage.setItem(AUTH_STORE, JSON.stringify(stored));
    }
    // Never hydrate registered accounts from demo/sample/browser data.
    S.contacts = []; S.meetings = []; S.tasks = []; S.cid = null; S.mid = null;
    try {
      const data = await API.loadWorkspaceData();
      S.contacts = data.contacts; S.meetings = data.meetings; S.tasks = data.tasks;
      S.cid = S.contacts[0]?.id || null; S.add.cid = S.cid || ''; S.meetingForm.cid = S.cid || '';
      S.dataSyncError = '';
    } catch (error) {
      S.dataSyncError = error?.message || 'Could not load your Supabase workspace.';
      console.error('[Schedly data load]', error);
    }
    render();
  }
  function activateDemo() {
    S.authUser = null; S.demoMode = true; S.authenticated = true; S.authError = ''; S.authMessage = ''; S.dataSyncError = '';
=======
  function activateUser(user, session) {
    S.authUser = user || null; S.demoMode = false; S.authenticated = true; S.authError = ''; S.authMessage = '';
    STORE = `schedly-user-data-v2:${user?.id || 'signed-in'}`;
    if (session) sessionStorage.setItem(AUTH_STORE, JSON.stringify(session));
    loadData(); render();
  }
  function activateDemo() {
    S.authUser = null; S.demoMode = true; S.authenticated = true; S.authError = ''; S.authMessage = '';
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
    STORE = 'schedly-user-data-v2'; loadData(); render();
  }
  async function submitAuth(form) {
    const fd = new FormData(form), email = String(fd.get('email') || '').trim(), password = String(fd.get('password') || '');
    S.authError = ''; S.authMessage = ''; S.authLoading = true; render();
    try {
      if (S.authMode === 'update') {
        const token = new URLSearchParams(location.hash.slice(1)).get('access_token');
        if (!token || !supabaseReady()) throw new Error('This password reset link is invalid or expired. Request a new one.');
        if (password !== String(fd.get('confirmPassword') || '')) throw new Error('The passwords do not match.');
        const c = authConfig(); const response = await fetch(`${c.supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, { method: 'PUT', headers: { 'Content-Type': 'application/json', apikey: c.supabaseAnonKey, Authorization: `Bearer ${token}` }, body: JSON.stringify({ password }) });
        const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.msg || data.message || 'Could not update password. Request a new reset link.');
        history.replaceState(null, '', location.pathname); S.authMode = 'login'; S.authMessage = 'Password updated successfully. Sign in with your new password.';
      } else if (S.authMode === 'reset') {
        const c = authConfig();
        if (!supabaseReady()) throw new Error('Add your Supabase project URL and anon key in public/js/config.js to enable password recovery.');
        const response = await fetch(`${c.supabaseUrl.replace(/\/$/, '')}/auth/v1/recover`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.supabaseAnonKey }, body: JSON.stringify({ email, redirect_to: `${location.origin}${location.pathname}?reset-password=1` }) });
        if (!response.ok) { const d = await response.json().catch(() => ({})); throw new Error(d.msg || d.message || 'Could not send reset email.'); }
        S.authMessage = 'If an account exists for this email, a password reset link will be sent.';
      } else if (S.authMode === 'signup') {
        const data = await authRequest('signup', { email, password, data: { full_name: String(fd.get('fullName') || '').trim() } });
<<<<<<< HEAD
        if (data.access_token && data.user) await activateUser(data.user, data); else S.authMessage = 'Account created. Check your email to confirm your address, then sign in.';
      } else {
        const data = await authRequest('token?grant_type=password', { email, password });
        await activateUser(data.user, data);
=======
        if (data.access_token && data.user) activateUser(data.user, data); else S.authMessage = 'Account created. Check your email to confirm your address, then sign in.';
      } else {
        const data = await authRequest('token?grant_type=password', { email, password });
        activateUser(data.user, data);
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
      }
    } catch (err) { S.authError = err.message || 'Something went wrong.'; }
    S.authLoading = false; if (!S.authenticated) render();
  }
  function logout() {
    if (!S.demoMode) { try { const session = JSON.parse(sessionStorage.getItem(AUTH_STORE) || 'null'); if (session?.access_token && supabaseReady()) fetch(`${authConfig().supabaseUrl.replace(/\/$/, '')}/auth/v1/logout`, { method: 'POST', headers: { apikey: authConfig().supabaseAnonKey, Authorization: `Bearer ${session.access_token}` } }).catch(() => {}); } catch (_) {} }
<<<<<<< HEAD
    sessionStorage.removeItem(AUTH_STORE); S.dataSyncError = ''; S.authenticated = false; S.demoMode = false; S.authUser = null; S.authMode = 'login'; STORE = 'schedly-user-data-v2'; render();
=======
    sessionStorage.removeItem(AUTH_STORE); S.authenticated = false; S.demoMode = false; S.authUser = null; S.authMode = 'login'; STORE = 'schedly-user-data-v2'; render();
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
  }

  /* ---------------- render ---------------- */
  function render(focusBind) {
    if (!S.authenticated) { root.innerHTML = authPage(); return; }
    const ms = meetingsView(), tasks = tasksView(), alerts = alertsView(tasks, ms);
    if (!S.mid && ms.length) S.mid = nextMeeting(ms).id;
    if (!S.cid && S.contacts.length) S.cid = S.contacts[0].id;
    if (S.add.cid && !contactById(S.add.cid)) S.add.cid = S.contacts[0]?.id || '';
    const views = { dash, contacts, prep, tracker, assistant, notes };
<<<<<<< HEAD
    root.innerHTML = header() + `${S.dataSyncError ? `<div class="data-sync-warning" role="alert">Database sync issue: ${esc(S.dataSyncError)}</div>` : ''}<main class="main" id="main">${views[S.view]({ ms, tasks, alerts })}</main><footer class="workspace-footer"><span>♧ &nbsp; Workspace tools</span><i></i><span>✦ &nbsp; Smart meeting memory</span><i></i><span>✓ &nbsp; Follow-ups that stay on track</span><span class="footer-tagline">Built for better conversations.</span></footer></div>` + voiceBar() + feedback();
=======
    root.innerHTML = header() + `<main class="main" id="main">${views[S.view]({ ms, tasks, alerts })}</main><footer class="workspace-footer"><span>♧ &nbsp; Workspace tools</span><i></i><span>✦ &nbsp; Smart meeting memory</span><i></i><span>✓ &nbsp; Follow-ups that stay on track</span><span class="footer-tagline">Built for better conversations.</span></footer></div>` + voiceBar() + feedback();
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
    const box = root.querySelector('.msgs'); if (box) box.scrollTop = box.scrollHeight;
    if (focusBind) { const focusEl = root.querySelector(`[data-bind=\"${focusBind}\"]`); if (focusEl) { focusEl.focus(); const end = focusEl.value?.length || 0; try { focusEl.setSelectionRange(end, end); } catch (_) {} } }
  }

  function header() {
    const NAV = [
      ['dash', 'Dashboard', '▦'], ['contacts', 'Contacts', '♧'], ['prep', 'Meeting Prep', '✦'],
      ['tracker', 'Task Tracker', '✓'], ['assistant', 'AI Contact Memory', '◉'], ['notes', 'Meeting Notes', '▤'],
    ];
    const activeTitle = (NAV.find(([v]) => v === S.view) || NAV[0])[1];
    const overdueCount = S.tasks.filter(t => !t.done && t.due && new Date(t.due + 'T00:00:00') < startOfDay(new Date())).length;
    return `<aside class="sidebar ${S.sidebarHidden ? 'sidebar-hidden' : ''} ${S.mobileMenuOpen ? 'mobile-drawer-open' : ''}" aria-label="Main navigation" id="workspace-sidebar">
      <button class="sidebar-brand" data-action="go" data-view="dash" aria-label="Schedly dashboard"><span class="logo" aria-hidden="true"><span></span></span><span class="sidebar-brand-copy"><strong>Schedly</strong><small>MEETING INTELLIGENCE</small></span></button>
      <div class="sidebar-workspace"><span class="workspace-avatar">${esc(initials(S.authUser?.email?.split('@')[0] || 'S'))}</span><span class="workspace-copy"><b>${S.demoMode ? 'Demo workspace' : 'My workspace'}</b><small>${S.demoMode ? 'Sample data' : 'Personal account'}</small></span><span class="workspace-caret">⌄</span></div>
      <div class="sidebar-section-label">WORKSPACE</div>
      <nav class="nav" aria-label="Sections">${NAV.map(([v, l, icon]) => `<button class="navb ${S.view === v ? 'on' : ''}" data-action="go" data-view="${v}" ${S.view === v ? 'aria-current="page"' : ''}><span class="nav-icon" aria-hidden="true">${icon}</span><span>${l}</span>${v === 'tracker' && overdueCount ? `<span class="nav-count">${overdueCount}</span>` : ''}</button>`).join('')}</nav>
      <div class="sidebar-spacer"></div>
      <div class="sidebar-tip"><span class="tip-spark">✦</span><b>Make every meeting count</b><p>Bring your context, commitments and next steps together.</p><button data-action="go" data-view="prep">Prepare a meeting <span>↗</span></button></div>
      <div class="sidebar-bottom"><button class="sidebar-footer-btn" data-action="openFb"><span class="nav-icon">♡</span><span>Give feedback</span></button><div class="sidebar-user"><span class="workspace-avatar">${esc(initials(S.authUser?.email?.split('@')[0] || (S.demoMode ? 'D' : 'S')))}</span><span class="workspace-copy"><b>${esc(S.authUser?.email || (S.demoMode ? 'Demo user' : 'Workspace'))}</b><small>${S.demoMode ? 'Preview mode' : 'Signed in'}</small></span><button class="logout-mini" data-action="logout" aria-label="Sign out" title="Sign out">↗</button></div></div>
    </aside>
    ${S.mobileMenuOpen ? '<button class="mobile-sidebar-backdrop" data-action="closeMobileMenu" aria-label="Close navigation"></button>' : ''}
    <div class="workspace-shell ${S.sidebarHidden ? 'workspace-wide' : ''}"><header class="top"><button class="btn2 plain icon sidebar-toggle" data-action="toggleSidebar" aria-label="Toggle navigation" aria-controls="workspace-sidebar" aria-expanded="${S.mobileMenuOpen ? 'true' : 'false'}" title="Toggle navigation">${S.mobileMenuOpen ? '×' : '☰'}</button><div class="top-page-title"><span class="mobile-header-brand"><span class="logo" aria-hidden="true"><span></span></span><b>Schedly</b></span><span class="eyebrow">YOUR WORKSPACE</span><h1>${esc(activeTitle)}</h1></div><div class="top-search"><span aria-hidden="true">⌕</span><input type="search" placeholder="Search contacts, meetings, or ask AI…" aria-label="Search workspace" data-bind="globalSearch"><kbd>Ctrl K</kbd></div><div class="top-actions"><button class="btn2 plain icon notification-btn" data-action="go" data-view="tracker" aria-label="View task alerts" title="View task alerts">♧<i></i></button><button class="btn2 plain icon" data-action="voice" aria-label="${S.voice ? 'Stop listening' : 'Voice meeting prep'}" aria-pressed="${S.voice}" title="Voice meeting prep">${MIC}</button><span class="top-divider"></span><span class="top-user">${esc(S.authUser?.email?.split('@')[0] || (S.demoMode ? 'Demo user' : 'Workspace'))}</span><button class="top-avatar" data-action="logout" aria-label="Sign out" title="Sign out">${esc(initials(S.authUser?.email?.split('@')[0] || 'S'))}</button></div></header>`;
  }

  function emptyCard(title, text, action, label) {
    return `<section class="card empty-state"><h2 class="h3" style="font-size:18px">${esc(title)}</h2><p class="bp muted">${esc(text)}</p>${action ? `<button class="btn" data-action="${esc(action)}">${esc(label)}</button>` : ''}</section>`;
  }

  /* ----- 1. Dashboard ----- */
  function dash({ ms, tasks, alerts }) {
    if (!S.contacts.length) {
      return `<div class="stack">${emptyCard('Your Schedly workspace is ready', 'There is no demo data. Add your first contact to start building meeting memory, commitments and AI briefs.', 'newContact', 'Add your first contact')}</div>`;
    }
    const next = nextMeeting(ms);
    const pending = tasks.filter((t) => t.status === 'Pending').length;
    const overdue = tasks.filter((t) => t.status === 'Overdue').length;
    const top = alerts[0];
    return `<div class="dashboard-page">
      <div class="dashboard-welcome"><div><span class="eyebrow">YOUR MEETINGS, AT A GLANCE</span><h2>Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, ${esc((S.authUser?.user_metadata?.full_name || S.authUser?.email?.split('@')[0] || 'there').split(/[ @._-]/)[0])} <span class="wave">✦</span></h2><p>Here’s what’s happening in your workspace today.</p></div><button class="btn" data-action="go" data-view="notes">＋ Add meeting</button></div>
      <div class="dashboard-stats">
        <button class="stat-card" data-action="go" data-view="prep"><span class="stat-icon orange">▦</span><span class="stat-copy"><small>Upcoming meetings</small><strong>${ms.filter(m=>m.status==='Upcoming').length}</strong><em>View meeting prep</em></span><span class="stat-arrow">↗</span></button>
        <button class="stat-card" data-action="go" data-view="tracker"><span class="stat-icon green">✓</span><span class="stat-copy"><small>Pending tasks</small><strong>${pending}</strong><em>Need your attention</em></span><span class="stat-arrow">↗</span></button>
        <button class="stat-card" data-action="go" data-view="tracker"><span class="stat-icon red">!</span><span class="stat-copy"><small>Overdue tasks</small><strong>${overdue}</strong><em>${overdue ? 'Follow up soon' : 'All caught up'}</em></span><span class="stat-arrow">↗</span></button>
        <button class="stat-card" data-action="go" data-view="assistant"><span class="stat-icon purple">◉</span><span class="stat-copy"><small>Contact memory</small><strong>${S.contacts.length}</strong><em>People in your workspace</em></span><span class="stat-arrow">↗</span></button>
      </div>
      <div class="bento">
      <section class="card hero" aria-labelledby="next-h">
        ${next ? `<div class="row-between"><span class="lbl">Next up · ${esc(next.date)}, ${esc(next.time)}</span>${chip(next.status, countdown(next.at))}</div>
        <div><h1 class="h3 hero-name" id="next-h">${esc(next.who)}</h1><div class="muted" style="font-size:15px;margin-top:8px">${esc(next.role)}${next.co ? `, ${esc(next.co)}` : ''} · ${esc(next.agenda)}</div></div>
        <div class="points"><div class="lbl">Talking points from memory</div>
          ${(S.briefs[next.id]?.qs || []).slice(0, 3).map((q, i) => `<div class="point"><b>${i + 1}</b><span>${esc(q)}</span></div>`).join('') || '<div class="muted small">Open Meeting Prep to generate talking points.</div>'}
        </div>
        <div class="wrap" style="margin-top:auto"><button class="btn" data-action="prep" data-id="${next.id}">Prepare for meeting</button><button class="btn2" data-action="voice">${MIC}${S.voice ? 'Stop listening' : 'Voice prep'}</button></div>`
        : `<h1 class="h3 hero-name">No meetings yet</h1><p class="bp muted">Add a meeting from Meeting Notes whenever you schedule one.</p><button class="btn" data-action="go" data-view="notes">Add meeting details</button>`}
      </section>
      <section class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px">
        <div class="lbl">Commitments</div><div class="commitment-metrics"><div><div class="h3 big">${pending}</div><div class="muted" style="font-size:13px;margin-top:4px">Pending</div></div><div><div class="h3 big" style="color:var(--terracotta-deep)">${overdue}</div><div class="muted" style="font-size:13px;margin-top:4px">Overdue</div></div></div>
        <button class="btn2" data-action="go" data-view="tracker">Open tracker</button>
      </section>
      <section class="card alert-card" aria-label="Most urgent follow-up">${top
        ? `<span>${chip(top.level)}</span><div style="font-size:16px;font-weight:600;line-height:1.4">${esc(top.text)}</div><div class="muted small" style="margin-top:auto">${esc(top.who)}</div>`
        : `<span>${chip('Completed', 'All clear')}</span><div style="font-size:16px;font-weight:600">No overdue commitments.</div>`}</section>
      <section class="card span2" style="padding:18px 22px">
        <div class="row-between" style="margin-bottom:8px"><h2 class="h3" style="font-size:17px">Upcoming & recent meetings</h2><span class="muted small">${ms.length} total</span></div>
        ${ms.length ? ms.map((m) => `<div class="meet-row"><span class="av" aria-hidden="true">${esc(m.init)}</span><div style="min-width:0"><div style="font-weight:600;font-size:14px">${esc(m.who)}${m.co ? ` · ${esc(m.co)}` : ''}</div><div class="muted small">${esc(m.date)}, ${esc(m.time)} · ${esc(m.agenda)}</div></div>${chip(m.status)}<button class="btn2 sm" data-action="prep" data-id="${m.id}">Prepare</button></div>`).join('') : '<div class="muted small">No meetings recorded yet.</div>'}
      </section>
      <section class="card span2 recent-activity-card" style="display:flex;flex-direction:column;gap:12px">
        <div class="row-between"><div><h2 class="h3" style="font-size:17px">Recent activity</h2><p class="muted small" style="margin:5px 0 0">The latest context added to your workspace.</p></div><button class="btn2 sm" data-action="go" data-view="contacts">View contacts ↗</button></div>
        ${S.contacts.slice(0, 4).map((person, i) => { const last = (person.history || [])[0]; return `<div class="activity-row"><span class="activity-icon">${last ? '▤' : '♧'}</span><span class="activity-main"><strong>${esc(last?.title || `Contact added · ${person.name}`)}</strong><small>${esc(person.name)}${person.co ? ` · ${esc(person.co)}` : ''}</small></span><span class="activity-time">${last?.date ? esc(last.date) : 'Contact'}</span><button class="activity-open" data-action="openContact" data-id="${person.id}" aria-label="Open ${esc(person.name)}">↗</button></div>`; }).join('')}
      </section>
      <section class="card span2" style="display:flex;flex-direction:column;gap:14px">
        <div class="row-between"><h2 class="h3" style="font-size:17px">Ask contact memory</h2>${chip('Completed', 'Grounded')}</div>
        <form class="wrap" data-form="askDash" style="flex-wrap:nowrap"><input id="dash-ask" class="inp soft" data-bind="chatText" value="${esc(S.chatText)}" placeholder="${S.scopeCid && contactById(S.scopeCid) ? `Ask about ${esc(contactById(S.scopeCid).name)}` : 'Ask about a contact'}"><button class="btn" type="submit" ${!S.scopeCid ? 'disabled' : ''}>Ask</button></form>
        <div class="wrap">${D.SUGGESTED_QUESTIONS.map((q, i) => `<button class="pill" data-action="suggest" data-i="${i}" data-go="1" ${!S.scopeCid ? 'disabled' : ''}>${esc(q)}</button>`).join('')}</div>
      </section>
      <section class="card" style="display:flex;flex-direction:column;gap:10px"><h2 class="h3" style="font-size:17px">Just finished a meeting?</h2><div class="muted" style="font-size:13px;line-height:1.5">Drop notes, PDF/Word transcript, or an MP4 recording. The agent extracts discussion points, commitments and follow-ups.</div><button class="btn terra" style="margin-top:auto" data-action="go" data-view="notes">Add meeting notes</button></section>
      <section class="card" style="display:flex;flex-direction:column;gap:6px"><h2 class="h3" style="font-size:17px;margin-bottom:4px">People</h2>${S.contacts.slice(0, 6).map((c) => `<button class="rowbtn" style="padding:4px" data-action="openContact" data-id="${c.id}"><span class="av sm">${esc(c.init || initials(c.name))}</span><span style="font-size:13px;font-weight:600">${esc(c.name)}</span></button>`).join('')}</section>
    </div></div>`;
  }

  function filteredContacts(query, limit = CONTACT_PICKER_LIMIT) {
    const q = String(query || '').trim().toLowerCase();
    const list = q
      ? S.contacts.filter((c) => `${c.name || ''} ${c.role || ''} ${c.co || ''} ${c.email || ''} ${c.phone || ''}`.toLowerCase().includes(q))
      : S.contacts;
    return list.slice(0, limit);
  }

  function contactPicker({ label, searchKey, searchValue, selectedId, action, bindKey, placeholder }) {
    const selected = contactById(selectedId);
    const matches = filteredContacts(searchValue);
    return `<div class="contact-picker">
      <label class="fl">${esc(label)}
        <input class="inp contact-search-input" data-bind="${esc(searchKey)}" value="${esc(searchValue || '')}" placeholder="${esc(placeholder || 'Search contacts by name, designation or company…')}" autocomplete="off" spellcheck="false">
      </label>
      <div class="contact-results" role="listbox" aria-label="Contact search results">
        ${matches.map((c) => `<button type="button" class="contact-result ${c.id === selectedId ? 'selected' : ''}" data-action="${esc(action)}" data-id="${esc(c.id)}" role="option" aria-selected="${c.id === selectedId ? 'true' : 'false'}">
          <span class="av sm">${esc(c.init || initials(c.name))}</span>
          <span class="contact-result-copy"><strong>${esc(c.name)}</strong><span class="muted small">${esc(c.role || 'Designation not provided')}${c.co ? ` · ${esc(c.co)}` : ''}</span></span>
          ${c.id === selectedId ? '<span class="contact-picked">Selected</span>' : ''}
        </button>`).join('') || '<div class="muted small contact-no-results">No matching contacts.</div>'}
      </div>
      ${selected ? `<div class="selected-contact"><span class="av sm">${esc(selected.init || initials(selected.name))}</span><div><div class="lbl">Selected contact</div><strong>${esc(selected.name)}</strong><div class="muted small">${esc(selected.role || 'Designation not provided')}${selected.co ? ` · ${esc(selected.co)}` : ''}</div></div></div>` : '<div class="muted small">Choose a contact from the results above.</div>'}
      </div></div>`;
  }

  /* ----- 2. Contacts ----- */
  function contactForm(c) {
    const x = c || { id: '', name: '', co: '', role: '', email: '', phone: '', style: '', points: [], history: [] };
    return `<form class="card stack" data-form="contact" style="gap:14px">
      <div class="row-between"><div><h2 class="h3" style="font-size:18px">${c ? 'Edit contact' : 'Add contact'}</h2><div class="muted small">Every field you enter is saved and remains editable.</div></div><button type="button" class="btn2 icon" data-action="cancelContact">${CLOSE}</button></div>
      ${S.contactFormErr ? `<div class="error" role="alert">${esc(S.contactFormErr)}</div>` : ''}
      <div class="grid2">
        <label class="fl">Full name<input class="inp" data-bind="contact.name" value="${esc(x.name)}" required></label>
        <label class="fl">Company / organisation<input class="inp" data-bind="contact.co" value="${esc(x.co)}"></label>
        <label class="fl">Role / title<input class="inp" data-bind="contact.role" value="${esc(x.role)}"></label>
        <label class="fl">Email<input class="inp" type="email" data-bind="contact.email" value="${esc(x.email)}"></label>
        <label class="fl">Phone (10 digits)<input class="inp" data-bind="contact.phone" value="${esc(x.phone)}" inputmode="numeric" autocomplete="tel-national" pattern="[0-9]{10}" minlength="10" maxlength="10" placeholder="Enter 10-digit mobile number" title="Enter exactly 10 digits"></label>
        <label class="fl">Communication style<textarea class="inp" rows="2" data-bind="contact.style">${esc(x.style)}</textarea></label>
      </div>
      <label class="fl">Important discussion points <span class="muted small">(one per line)</span><textarea class="inp" rows="4" data-bind="contact.points">${esc((x.points || []).join('\n'))}</textarea></label>
      <div class="wrap"><button class="btn" type="submit">${c ? 'Save changes' : 'Create contact'}</button><button type="button" class="btn2" data-action="cancelContact">Cancel</button></div>
    </form>`;
  }

  function contacts({ ms }) {
    if (!S.contacts.length && !S.contactFormOpen) {
      return `<div class="stack"><div class="row-between"><h1 class="h3">Contacts</h1><button class="btn" data-action="newContact">Add contact</button></div>${emptyCard('No contacts yet', 'Add a contact to start storing meeting history and AI memory.', 'newContact', 'Add contact')}</div>`;
    }
    const c = contactById(S.cid) || S.contacts[0];
    if (c && S.cid !== c.id) S.cid = c.id;
    const count = c ? ms.filter((m) => m.cid === c.id).length : 0;
    return `<div class="split">
      <div class="card contacts-sidebar" style="padding:10px;display:flex;flex-direction:column;gap:4px">
        <div class="row-between" style="padding:10px 12px 6px"><div class="lbl">Contacts</div><button class="btn2 sm" data-action="newContact">Add</button></div>
        <input class="inp contact-sidebar-search" data-bind="contactsSearch" value="${esc(S.contactsSearch)}" placeholder="Search contacts…" autocomplete="off" spellcheck="false">
        <div class="contact-sidebar-results">
          ${filteredContacts(S.contactsSearch, 50).map((x) => `<button class="rowbtn ${x.id === c?.id ? 'on' : ''}" data-action="pickContact" data-id="${x.id}" aria-current="${x.id === c?.id ? 'true' : 'false'}"><span class="av">${esc(x.init || initials(x.name))}</span><span style="display:flex;flex-direction:column;gap:2px;min-width:0"><span style="font-weight:600;font-size:14px">${esc(x.name)}</span><span class="muted small">${esc(x.role || 'Designation not provided')}${x.co ? ` · ${esc(x.co)}` : ''}</span></span></button>`).join('') || '<div class="muted small" style="padding:12px">No matching contacts.</div>'}
        </div>
      </div>
      <div class="stack" style="min-width:0">
        ${S.contactFormOpen ? contactForm(S.contactEditing) : c ? `<div class="card" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><span class="av lg">${esc(c.init || initials(c.name))}</span><div style="flex-grow:1;min-width:200px"><h1 class="h3" style="font-size:26px">${esc(c.name)}</h1><div class="muted" style="font-size:14px;margin-top:4px">${esc(c.role || '')}${c.co ? ` · ${esc(c.co)}` : ''}</div></div><div class="wrap"><button class="btn" data-action="askAbout" data-id="${c.id}">Ask AI about ${esc(c.name.split(' ')[0])}</button><button class="btn2" data-action="addMeetingForContact" data-id="${c.id}">Add meeting details</button><button class="btn2" data-action="editContact" data-id="${c.id}">Edit</button><button class="btn2" data-action="deleteContact" data-id="${c.id}">Delete</button></div></div>
        <div class="card contact-profile-card">
          <div class="contact-tabs">${['Overview','History','Commitments','AI Memory','Notes'].map(t=>`<button class="contact-tab ${S.contactTab===t?'active':''}" data-action="contactTab" data-tab="${t}">${t}</button>`).join('')}</div>
          ${S.contactTab==='Overview' ? `<div class="contact-overview-grid"><section class="contact-detail-panel"><h3>Contact Details</h3><dl><dt>Email</dt><dd>${c.email ? esc(c.email) : 'Not provided'}</dd><dt>Phone</dt><dd>${c.phone ? esc(c.phone) : 'Not provided'}</dd><dt>Communication</dt><dd>${esc(c.style || 'Not provided')}</dd><dt>Company</dt><dd>${esc(c.co || 'Not provided')}</dd></dl></section><section class="contact-detail-panel"><h3>Discussion Points</h3>${c.points?.length ? `<ul class="l">${c.points.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>` : '<p class="muted small">Add discussion points while editing this contact.</p>'}</section><section class="contact-detail-panel contact-ai-panel"><div class="row-between"><h3>AI Relationship Intelligence</h3><button class="btn sm" data-action="generateIntelligence" data-id="${c.id}" ${S.intelligenceLoading?'disabled':''}>${S.intelligenceLoading?'Analysing…':'Analyse contact'}</button></div>${S.intelligenceError?`<p class="error">${esc(S.intelligenceError)}</p>`:''}${S.intelligence?`<p class="bp">${esc(S.intelligence.relationship_summary||'No summary returned.')}</p><strong>Changes & risks</strong><ul class="l">${[...(Array.isArray(S.intelligence.changes)?S.intelligence.changes:[]),...(Array.isArray(S.intelligence.risks)?S.intelligence.risks:[])].map(x=>humanizeAIItem(x)).filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join('')||'<li>None identified</li>'}</ul><strong>Next meeting agenda</strong><ul class="l">${(S.intelligence.next_meeting_agenda||[]).map(x=>`<li>${esc(x)}</li>`).join('')||'<li>Not available</li>'}</ul><strong>Suggested questions</strong><ul class="l">${(S.intelligence.questions||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><strong>Conversation insights</strong><ul class="l">${(S.intelligence.conversation_insights||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><strong>Follow-up email draft</strong><p class="bp">${esc(S.intelligence.follow_up_email||'Not generated.')}</p><strong>Knowledge links</strong><ul class="l">${(S.intelligence.knowledge_links||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><strong>Commitments detected</strong><ul class="l">${(S.intelligence.commitments||[]).map(x=>`<li>${esc(x.owner||'Owner unknown')}: ${esc(x.task||'')}${x.due?` (due ${esc(x.due)})`:``} — ${esc(x.status||'status unknown')}</li>`).join('')||'<li>No explicit commitments found.</li>'}</ul>`:'<p class="muted small">Analyse meeting history for relationship changes, risks, commitments, next-meeting preparation, conversation insights and a follow-up email draft.</p>'}</section></div><section class="contact-detail-panel recent-activity"><h3>Recent Activity</h3>${c.history?.length ? c.history.slice(0,4).map(h=>`<div class="activity-line"><span class="activity-dot">•</span><span class="muted small">${esc(h.date||'')}</span><span>${esc(h.title||'Interaction')} — ${esc(h.text||'')}</span></div>`).join('') : '<p class="muted small">No activity yet.</p>'}<button class="btn2 sm" data-action="contactTab" data-tab="History">View full history</button></section>`
          : S.contactTab==='History' ? `<div class="stack">${c.history?.length ? c.history.map(h=>`<div class="history-row"><span class="muted small">${esc(h.date||'')}</span><div><strong>${esc(h.title||'Interaction')}</strong><p class="bp">${esc(h.text||'')}</p></div></div>`).join('') : '<p class="muted">No previous interactions recorded.</p>'}</div>`
          : S.contactTab==='Commitments' ? `<div class="stack">${S.tasks.filter(t=>t.cid===c.id&&!t.archived).map(t=>`<div class="commitment-row"><span>${esc(t.t)}</span><span class="muted small">${esc(t.due||'No due date')}</span>${chip(t.status)}</div>`).join('')||'<p class="muted">No commitments for this contact yet.</p>'}<button class="btn2" data-action="go" data-view="tracker">Open task tracker</button></div>`
          : S.contactTab==='AI Memory' ? `<div class="stack"><p class="bp">Ask questions about ${esc(c.name)} using stored meeting notes and contact history.</p><button class="btn" data-action="askAbout" data-id="${c.id}">Ask AI about this contact</button></div>`
          : `<div class="stack"><p class="bp">Meeting notes and interaction summaries are saved to this contact’s history.</p><button class="btn2" data-action="go" data-view="notes">Add meeting notes</button>${c.history?.slice(0,5).map(h=>`<div class="history-row"><span class="muted small">${esc(h.date||'')}</span><div><strong>${esc(h.title||'Meeting note')}</strong><p class="bp">${esc(h.text||'')}</p></div></div>`).join('')||'<p class="muted">No notes yet.</p>'}</div>`}
        </div>
        <div class="contact-memory-sections"><section class="card important-points-panel"><div class="lbl">Important discussion points</div>${c.points?.length ? `<ul class="l" style="margin-top:10px">${c.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : '<p class="bp muted">None stored yet.</p>'}</section><section class="card interaction-history-card"><div class="lbl">Interaction history · ${c.history.length} entries · ${count} scheduled meeting(s)</div>${c.history.length ? `<div class="stack" style="gap:14px;margin-top:14px">${c.history.map((h) => `<div class="hist"><div class="muted" style="font-size:13px;font-weight:600">${esc(h.date || '')}</div><div><div style="font-weight:600;font-size:14px">${esc(h.title || 'Interaction')}</div><div class="muted" style="font-size:13px;margin-top:3px;line-height:1.45">${esc(h.text || '')}</div></div></div>`).join('')}</div>` : '<p class="bp muted">No previous meetings or interactions stored yet.</p>'}</section></div>`
        : contactForm(S.contactEditing)}
      </div>
    </div>`;
  }

  /* ----- 3. Meeting prep ----- */
  function prep({ ms, alerts }) {
    const m = ms.find((x) => x.id === S.mid);
    if (!m) return `<div class="stack"><div class="row-between"><h1 class="h3">Meeting Prep</h1><button class="btn" data-action="openPrepMeetingForm">Add meeting details</button></div>${S.meetingFormOpen ? `<div class="card stack"><h2 class="h3">Add meeting details</h2>${contactPicker({ label: 'Contact', searchKey: 'meetingContactSearch', searchValue: S.meetingContactSearch, selectedId: S.meetingForm.cid, action: 'pickMeetingContact', bindKey: 'meetingForm.cid' })}<div class="grid2"><label class="fl">Date & time<input class="inp" type="datetime-local" data-bind="meetingForm.dateTime" value="${esc(S.meetingForm.dateTime || isoLocal(new Date()))}"></label><label class="fl">Meeting agenda<input class="inp" data-bind="meetingForm.agenda" value="${esc(S.meetingForm.agenda)}" placeholder="e.g. Project review and next steps"></label></div>${S.meetingFormErr ? `<div class="error">${esc(S.meetingFormErr)}</div>` : ''}<div class="wrap"><button class="btn" data-action="addMeetingFromNotes">Save meeting</button><button class="btn2" data-action="cancelMeetingForm">Cancel</button></div></div>` : emptyCard('No meeting selected', 'Add meeting details here to create your first meeting and prepare its brief.')}</div>`;
    const b = S.briefs[m.id];
    const a = alerts.find((x) => x.cid === m.cid);
    const alertText = a ? a.text : m.status === 'Completed' ? `Meeting completed. Add notes to update ${m.first}’s memory.` : `No overdue commitments with ${m.first}.`;
    const list = (arr) => (arr?.length ? `<ul class="l" style="margin-top:10px">${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="bp muted">Nothing recorded.</p>');
    return `<div class="stack">
      <div class="row-between" style="flex-wrap:wrap"><div class="wrap"><span class="lbl">Select meeting</span>${ms.map((x) => `<button class="pill ${x.id === S.mid ? 'on' : ''}" data-action="pickMeeting" data-id="${x.id}">${esc(x.who)} · ${esc(x.date)}</button>`).join('')}</div><button class="btn2" data-action="openPrepMeetingForm">+ Add meeting details</button></div>
      ${S.meetingFormOpen ? `<div class="card stack"><h2 class="h3">Add meeting details</h2>${contactPicker({ label: 'Contact', searchKey: 'meetingContactSearch', searchValue: S.meetingContactSearch, selectedId: S.meetingForm.cid, action: 'pickMeetingContact', bindKey: 'meetingForm.cid' })}<div class="grid2"><label class="fl">Date & time<input class="inp" type="datetime-local" data-bind="meetingForm.dateTime" value="${esc(S.meetingForm.dateTime || isoLocal(new Date()))}"></label><label class="fl">Meeting agenda<input class="inp" data-bind="meetingForm.agenda" value="${esc(S.meetingForm.agenda)}" placeholder="e.g. Project review and next steps"></label></div>${S.meetingFormErr ? `<div class="error">${esc(S.meetingFormErr)}</div>` : ''}<div class="wrap"><button class="btn" data-action="addMeetingFromNotes">Save meeting</button><button class="btn2" data-action="cancelMeetingForm">Cancel</button></div></div>` : ''}
      <div class="banner">${chip(a ? a.level : m.status, 'Follow-up')}<span>${esc(alertText)}</span></div>
      <div class="card row-between" style="flex-wrap:wrap"><div><div class="lbl">AI meeting brief</div><h1 class="h3" style="font-size:26px;margin-top:6px">${esc(m.who)}, ${esc(m.co || '')}</h1><div class="muted" style="font-size:14px;margin-top:4px">${esc(m.date)} at ${esc(m.time)} · ${esc(m.agenda)}</div></div><div class="wrap">${chip(m.status)}<button class="btn2" data-action="listen" ${b ? '' : 'disabled'}>${MIC}${S.speaking ? 'Stop reading' : 'Listen to brief'}</button><button class="btn" data-action="regen" ${S.briefLoading ? 'disabled' : ''}>${S.briefLoading ? 'Generating…' : 'Regenerate'}</button></div></div>
      ${S.briefErr ? `<div class="banner"><span class="error">Couldn’t generate the brief: ${esc(S.briefErr)}</span></div>` : ''}
      <div class="contact-tabs prep-tabs"><button class="contact-tab ${S.prepTab==='brief'?'active':''}" data-action="prepTab" data-tab="brief">Meeting Brief</button><button class="contact-tab ${S.prepTab==='questions'?'active':''}" data-action="prepTab" data-tab="questions">Suggested Questions</button><button class="contact-tab ${S.prepTab==='history'?'active':''}" data-action="prepTab" data-tab="history">Full History</button></div>
      ${S.prepTab==='brief' ? (!b ? `<div class="card muted">${S.briefLoading ? 'Recalling contact history and writing the brief…' : 'Generate the brief to see previous meetings, commitments and talking points.'}</div>` : `<div class="grid3"><div class="card"><div class="lbl">Who they are</div><p class="bp">${esc(b.who)}</p></div><div class="card"><div class="lbl">Previous meeting</div><p class="bp">${esc(b.prev)}</p></div><div class="card"><div class="lbl">Pending follow-ups</div>${list(b.pending)}</div><div class="card"><div class="lbl">You promised</div>${list(b.you)}</div><div class="card"><div class="lbl">${esc(m.first)} promised</div>${list(b.them)}</div><div class="card"><div class="lbl">Discuss next</div>${list(b.discuss)}</div></div><div class="muted small" style="margin-top:14px">Built from ${esc(m.first)}’s stored contact history, previous meetings and open commitments. Open the Suggested Questions tab for conversation prompts.</div>`) : S.prepTab==='questions' ? `<div class="card"><h2 class="h3">Questions to guide the conversation</h2><p class="muted small">Use these prompts to make the meeting focused and actionable.</p><div class="suggested-question-grid">${(b?.qs || ['What changed since our last discussion?','Are there any blockers we should resolve?','What is the next milestone and owner?']).map((q,i)=>`<button class="suggested-question" data-action="usePrepQuestion" data-question="${esc(q)}"><span>${i+1}</span>${esc(q)}<b>＋</b></button>`).join('')}</div><button class="btn2" data-action="go" data-view="assistant">Ask AI about this contact</button></div>` : `<div class="card"><h2 class="h3">Full contact history</h2>${contactById(m.cid)?.history?.length ? contactById(m.cid).history.map(h=>`<div class="history-row"><span class="muted small">${esc(h.date||'')}</span><div><strong>${esc(h.title||'Interaction')}</strong><p class="bp">${esc(h.text||'')}</p></div></div>`).join('') : '<p class="muted">No previous history is stored for this contact.</p>'}</div>`}
    </div>`;
  }

  /* ----- 4. Tracker ----- */
  function tracker({ tasks }) {
    const activeTasks = tasks.filter((t) => !t.archived);
    const archivedTasks = tasks.filter((t) => t.archived);
    const count = (f) => f === 'All' ? activeTasks.length : activeTasks.filter((t) => t.status === f).length;
    const rows = activeTasks.filter((t) => S.filter === 'All' || t.status === S.filter).sort((a, b) => ({ Overdue: 0, Pending: 1, Completed: 2 }[a.status] - { Overdue: 0, Pending: 1, Completed: 2 }[b.status]) || ((a.dueDate || 0) - (b.dueDate || 0)));
    const taskRows = (items, archived = false) => items.map((t) => `<div class="trow"><span style="font-weight:600">${esc(t.t)}</span><span>${esc(t.contactName || t.to || t.who || '—')}</span><span class="muted">${esc(t.who || 'You')}</span><span>${esc(t.dueLabel || t.due || 'No date')}</span><span>${chip(t.priority || 'Medium', t.priority || 'Medium')}</span><span>${chip(t.status)}</span><span>${archived ? `<button class="btn2 sm" data-action="restoreTask" data-id="${t.id}">Restore</button>` : `<button class="btn2 sm" data-action="toggleDone" data-id="${t.id}">${t.done ? 'Reopen' : 'Mark done'}</button> ${t.done ? `<button class="btn2 sm" data-action="archiveTask" data-id="${t.id}">Archive</button>` : ''}`}</span></div>`).join('') || '<div class="trow"><span class="muted">Nothing here.</span></div>';
    const month = new Date(S.calendarMonth || new Date());
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const startDay = new Date(first); startDay.setDate(1 - ((first.getDay() + 6) % 7));
    const cells = Array.from({length:42},(_,i)=>{const d=new Date(startDay);d.setDate(startDay.getDate()+i);return d;});
    const keyDate = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    const dueFor = t => t.due || t.dueDate || '';
    const cal = `<div class="calendar-head"><button class="btn2" data-action="calendarPrev" aria-label="Previous month">←</button><h2>${month.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</h2><button class="btn2" data-action="calendarNext" aria-label="Next month">→</button><button class="btn2 sm" data-action="calendarToday">Today</button></div><div class="task-calendar"><div class="calendar-weekdays">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<span>${d}</span>`).join('')}</div><div class="calendar-days">${cells.map(d=>{const dateKey=keyDate(d);const dayTasks=activeTasks.filter(t=>dueFor(t)===dateKey);return `<button class="calendar-day ${d.getMonth()!==month.getMonth()?'outside-month':''} ${dateKey===keyDate(new Date())?'today':''}" data-action="calendarDay" data-date="${dateKey}"><span class="calendar-day-number">${d.getDate()}</span>${dayTasks.length?`<span class="calendar-task-count">${dayTasks.length} task${dayTasks.length===1?'':'s'}</span><span class="calendar-task-dots">${dayTasks.slice(0,3).map(t=>`<i class="${t.status==='Overdue'?'overdue-dot':t.status==='Completed'?'done-dot':''}"></i>`).join('')}</span>`:''}</button>`}).join('')}</div></div><div class="calendar-legend"><span><i></i> Planned tasks</span><span><i class="overdue-dot"></i> Overdue</span><span><i class="done-dot"></i> Completed</span></div>`;
    const selectedDay = S.calendarSelectedDate;
    const selectedTasks = selectedDay ? activeTasks.filter(t=>dueFor(t)===selectedDay) : [];
    return `<div class="stack">
      <div class="tracker-toolbar"><div class="wrap">${['All', 'Pending', 'Overdue', 'Completed'].map((f) => `<button class="pill ${S.filter === f ? 'on' : ''}" data-action="filter" data-f="${f}">${f} (${count(f)})</button>`).join('')}</div><div class="wrap"><div class="segmented"><button class="${S.taskView==='list'?'active':''}" data-action="taskView" data-viewmode="list">List View</button><button class="${S.taskView==='calendar'?'active':''}" data-action="taskView" data-viewmode="calendar">Calendar View</button></div><button class="btn2" data-action="toggleArchiveView">${S.showArchive ? 'Hide archive' : `Archive · ${archivedTasks.length}`}</button><button class="btn" data-action="toggleAdd">${S.addOpen ? 'Cancel' : '+ Add Task'}</button></div></div>
      ${S.addOpen ? `<form class="card addform" data-form="add"><label class="fl">Commitment<input class="inp" data-bind="add.t" value="${esc(S.add.t)}" required></label>${contactPicker({ label: 'Contact', searchKey: 'addContactSearch', searchValue: S.addContactSearch, selectedId: S.add.cid, action: 'pickAddContact', bindKey: 'add.cid' })}<label class="fl">Responsible<select class="inp" data-bind="add.who"><option value="You" ${S.add.who==='You'?'selected':''}>You</option><option value="Contact" ${S.add.who==='Contact'?'selected':''}>The contact</option></select></label><label class="fl">Priority<select class="inp" data-bind="add.priority"><option value="" ${!S.add.priority?'selected':''} disabled>Select priority (optional)</option><option value="High" ${S.add.priority==='High'?'selected':''}>High</option><option value="Medium" ${S.add.priority==='Medium'?'selected':''}>Medium</option><option value="Low" ${S.add.priority==='Low'?'selected':''}>Low</option></select></label><label class="fl">Due date<input class="inp" type="date" data-bind="add.due" value="${esc(S.add.due)}" min="${keyDate(new Date())}"></label>${S.addErr ? `<div class="error" role="alert">${esc(S.addErr)}</div>` : ''}<button class="btn" type="button" data-action="saveManualTask">Save task</button></form>` : ''}
      ${S.taskView==='calendar' ? `<section class="card calendar-card">${cal}${selectedDay?`<div class="calendar-selected-tasks"><h3>Tasks planned for ${esc(selectedDay)}</h3>${selectedTasks.length?selectedTasks.map(t=>`<div class="calendar-task-row"><span>${esc(t.t)}</span><span class="muted small">${esc(t.who)} · ${esc(t.to)}</span>${chip(t.status)}</div>`).join(''):'<p class="muted small">No tasks planned for this date.</p>'}</div>`:''}</section>` : `<div class="card table" role="table"><div class="trow th"><span>Task / Commitment</span><span>Contact</span><span>Responsible</span><span>Due Date</span><span>Priority</span><span>Status</span><span>Actions</span></div>${taskRows(rows)}</div>`}
      ${S.showArchive ? `<section class="card stack"><h2 class="h3" style="font-size:18px">Archived completed tasks</h2><div class="card table" role="table"><div class="trow th"><span>Task / Commitment</span><span>Contact</span><span>Responsible</span><span>Due Date</span><span>Priority</span><span>Status</span><span></span></div>${taskRows(archivedTasks, true)}</div></section>` : ''}
      <div class="banner">${chip('Overdue', 'Reminder')}<span>Overdue items and anything due in the next 2 days are pinned to the relevant contact’s brief.</span></div></div>`;
  }

  /* ----- 5. AI contact memory ----- */
  function assistant({ ms, tasks }) {
    const c = contactById(S.scopeCid);
    if (!c) {
      const q = S.contactSearch.trim().toLowerCase();
      const matches = q ? S.contacts.filter((x) => `${x.name} ${x.co || ''} ${x.email || ''} ${x.role || ''}`.toLowerCase().includes(q)).slice(0, 8) : [];
      return `<section class="card memory-choose-contact">
        <div class="memory-choose-icon">✦</div>
        <h1 class="h3">AI Contact Memory</h1>
        <p class="muted">Choose a contact to explore previous meetings, commitments, preferences and stored history.</p>
        <label class="fl">Select a contact<input class="inp contact-search-input" data-bind="contactSearch" value="${esc(S.contactSearch)}" placeholder="Search by name, designation, company or email" autocomplete="off" spellcheck="false"></label>
        <div class="contact-results compact" role="listbox" aria-label="Choose a contact">${matches.map((x) => `<button type="button" class="contact-result" data-action="pickScope" data-id="${x.id}" role="option"><span class="av sm">${esc(x.init || initials(x.name))}</span><span class="contact-result-copy"><strong>${esc(x.name)}</strong><span class="muted small">${esc(x.role || 'Designation not provided')}${x.co ? ` · ${esc(x.co)}` : ''}</span></span><span class="contact-picked">Select ↗</span></button>`).join('') || (q ? '<div class="muted small contact-no-results">No matching contacts.</div>' : '<div class="memory-picker-hint">Start typing to find a contact. Your previous selection will not be reused automatically.</div>')}</div>
        <div class="memory-choose-footer"><span class="muted small">${S.contacts.length} contact(s) available</span><button class="btn2" data-action="goContacts">Manage contacts</button></div>
      </section>`;
    }
    const msgs = S.chat[c.id] || [];
    const open = tasks.filter((t) => t.cid === c.id && t.status !== 'Completed').length;
    const q = S.contactSearch.trim().toLowerCase();
    const matches = q ? S.contacts.filter((x) => `${x.name} ${x.co} ${x.email}`.toLowerCase().includes(q)).slice(0, 8) : S.contacts.slice(0, 8);
    return `<div class="assistant-layout">
      <section class="card chatbox ${msgs.length ? 'chatbox-has-messages' : 'chatbox-empty'}" aria-label="AI contact memory">
        <div class="row-between"><div><h1 class="h3" style="font-size:20px">AI Contact Memory</h1><div class="muted small" style="margin-top:4px">Ask about previous meetings, commitments, preferences and stored history for the selected person.</div></div>${S.mode === 'live' ? chip('Completed', 'AI connected') : ''}</div>
        <div class="contact-memory-picker">
          <label class="fl">Search and select a contact<input class="inp contact-search-input" data-bind="contactSearch" value="${esc(S.contactSearch)}" placeholder="Search by name, designation, company or email" autocomplete="off" spellcheck="false"></label>
          <div class="contact-results compact" role="listbox" aria-label="AI contact search results">${matches.map((x) => `<button type="button" class="contact-result ${x.id === c.id ? 'selected' : ''}" data-action="pickScope" data-id="${x.id}" role="option" aria-selected="${x.id === c.id ? 'true' : 'false'}"><span class="av sm">${esc(x.init || initials(x.name))}</span><span class="contact-result-copy"><strong>${esc(x.name)}</strong><span class="muted small">${esc(x.role || 'Designation not provided')}${x.co ? ` · ${esc(x.co)}` : ''}</span></span>${x.id === c.id ? '<span class="contact-picked">Selected</span>' : ''}</button>`).join('') || '<div class="muted small contact-no-results">No matching contacts.</div>'}</div>
          <div class="selected-contact memory-selected"><div><div class="lbl">Selected contact</div><h2 class="h3" style="font-size:18px;margin-top:3px">${esc(c.name)}</h2><div class="muted small">${esc(c.role || 'Designation not provided')}${c.co ? ` · ${esc(c.co)}` : ''}</div><div class="muted small" style="margin-top:4px">${c.history.length} interaction(s) · ${open} open commitment(s)</div></div><button class="btn2 sm" data-action="editContact" data-id="${c.id}">Edit</button></div>
        </div>
        ${msgs.length ? `<div class="msgs" aria-live="polite">${msgs.map((x) => `<div class="bu">${esc(x.q)}</div>${x.pending ? '<div class="ba typing">Searching previous meetings and memory…</div>' : `<div class="ba">${esc(x.a)}<div class="src">Source · ${esc(x.src)}</div></div>`}`).join('')}</div>` : `<div class="memory-empty-state"><span class="memory-empty-icon">✦</span><strong>What would you like to remember?</strong><p>Ask about ${esc(c.name)}’s past meetings, promises, preferences or next steps.</p><span class="muted small">${c.history.length} interactions · ${ms.filter((m) => m.cid === c.id).length} meetings · ${open} open commitments</span></div>`}
        <div class="wrap">${D.SUGGESTED_QUESTIONS.map((x, i) => `<button class="pill" data-action="suggest" data-i="${i}" ${S.asking ? 'disabled' : ''}>${esc(x)}</button>`).join('')}</div>
        <form class="wrap" data-form="ask" style="flex-wrap:nowrap"><input id="chat-in" class="inp" data-bind="chatText" value="${esc(S.chatText)}" placeholder="Ask about this contact’s history…" autocomplete="off"><button class="btn2 icon" type="button" data-action="voice" aria-label="Ask by voice">${MIC}</button><button class="btn" type="submit" ${S.asking ? 'disabled' : ''}>Ask</button></form>
      </section>
      <div class="assistant-below"><div class="card"><div class="lbl">Stored contact context</div><p class="bp">${esc(c.style || 'No communication style stored.')}</p>${c.points?.length ? `<ul class="l" style="margin-top:10px">${c.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</div><div class="card previous-meetings"><div class="lbl">Previous meetings</div>${c.history.length ? `<ul class="l" style="margin-top:10px">${c.history.slice(0, 8).map((h) => `<li><strong>${esc(h.date || '')}</strong> — ${esc(h.title || 'Interaction')}: ${esc(h.text || '')}</li>`).join('')}</ul>` : '<p class="bp muted">No previous meetings stored.</p>'}</div></div>
    </div>`;
  }

  /* Live meeting intelligence: browser capture + chunked transcription + incremental analysis. */
  let liveRecorder = null;
  let liveStreams = [];
  let liveAudioContext = null;
  let liveTimer = null;
  let liveChunkTimer = null;
  let liveScreenTimer = null;
  let liveScreenVideo = null;
  let liveQueue = Promise.resolve();

  function livePanel(m) {
    const L = S.live;
    const running = L.status === 'recording' || L.status === 'paused' || L.status === 'stopping';
    const fmtElapsed = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
    return `<section class="card live-meeting stack" aria-label="Live Meeting Intelligence">
      <div class="row-between"><div><h2 class="h3" style="font-size:18px">Live Meeting Intelligence</h2><div class="muted small">Transcribe and analyse while the conversation is happening.</div></div><span class="live-status ${running ? 'is-live' : ''}"><span></span>${L.status === 'recording' ? 'Recording' : L.status === 'paused' ? 'Paused' : L.status === 'stopping' ? 'Finishing' : L.status === 'done' ? 'Ready to save' : 'Not started'}</span></div>
      <div class="grid2 live-controls"><label class="fl">What should Schedly analyse?<select class="inp" data-bind="live.mode" ${running ? 'disabled' : ''}><option value="both" ${L.mode === 'both' ? 'selected' : ''}>Both screen and audio</option><option value="screen" ${L.mode === 'screen' ? 'selected' : ''}>Screen only (read visible content)</option><option value="audio" ${L.mode === 'audio' ? 'selected' : ''}>Audio only</option></select></label>${L.mode !== 'screen' ? `<label class="fl">Audio source<select class="inp" data-bind="live.source" ${running ? 'disabled' : ''}><option value="microphone" ${L.source === 'microphone' ? 'selected' : ''}>Laptop / room microphone</option><option value="tab" ${L.source === 'tab' ? 'selected' : ''}>Shared browser tab audio</option><option value="mixed" ${L.source === 'mixed' ? 'selected' : ''}>Microphone + shared tab audio</option></select></label>` : `<label class="fl">Screen analysis<span class="inp" style="display:block">Reads visible text and slide content every few seconds</span></label>`}<label class="fl">Transcription language<select class="inp" data-bind="live.language" ${running ? 'disabled' : ''}><option value="auto" ${L.language === 'auto' ? 'selected' : ''}>Auto-detect language</option><option value="en" ${L.language === 'en' ? 'selected' : ''}>English</option><option value="hi" ${L.language === 'hi' ? 'selected' : ''}>Hindi</option><option value="ta" ${L.language === 'ta' ? 'selected' : ''}>Tamil</option><option value="te" ${L.language === 'te' ? 'selected' : ''}>Telugu</option><option value="kn" ${L.language === 'kn' ? 'selected' : ''}>Kannada</option><option value="ml" ${L.language === 'ml' ? 'selected' : ''}>Malayalam</option><option value="bn" ${L.language === 'bn' ? 'selected' : ''}>Bengali</option><option value="mr" ${L.language === 'mr' ? 'selected' : ''}>Marathi</option><option value="es" ${L.language === 'es' ? 'selected' : ''}>Spanish</option><option value="fr" ${L.language === 'fr' ? 'selected' : ''}>French</option><option value="de" ${L.language === 'de' ? 'selected' : ''}>German</option></select></label><div class="live-timer-wrap"><span class="lbl">Session duration</span><strong class="live-timer">${fmtElapsed(L.elapsed || 0)}</strong><span class="muted small">Audio is processed in short chunks.</span></div></div>
      <div class="wrap live-buttons">${!running && L.status !== 'done' ? `<button type="button" class="btn" data-action="startLive" ${!m ? 'disabled' : ''}>Start live analysis</button>` : ''}${L.status === 'recording' ? '<button type="button" class="btn2" data-action="pauseLive">Pause</button><button type="button" class="btn terra" data-action="stopLive">Stop & prepare notes</button>' : ''}${L.status === 'paused' ? '<button type="button" class="btn" data-action="pauseLive">Resume</button><button type="button" class="btn terra" data-action="stopLive">Stop & prepare notes</button>' : ''}${L.status === 'done' ? '<button type="button" class="btn" data-action="saveLiveNotes">Extract final notes & save memory</button><button type="button" class="btn2" data-action="resetLive">New live session</button>' : ''}</div>
      ${!running && L.status === 'idle' ? '<p class="muted small">Choose screen/audio input before starting. Screen mode reads visible text; audio mode transcribes speech. Browser sharing/microphone permission is required. Confirm everyone has consented using the recording-consent checkbox below.</p>' : ''}
      ${L.error ? `<div class="error" role="alert">${esc(L.error)}</div>` : ''}
      <div class="live-analysis-grid"><div class="live-transcript"><div class="row-between"><h3 class="h4">Live transcript</h3><span class="muted small">${L.processing ? 'Processing latest audio…' : `${L.transcript ? L.transcript.trim().split(/\s+/).filter(Boolean).length : 0} words`}</span></div><div class="live-transcript-body" aria-live="polite">${L.transcript ? esc(L.transcript) : '<span class="muted">Transcript will appear here as audio chunks are processed.</span>'}</div></div><div class="live-insights"><h3 class="h4">AI key points</h3>${L.summary ? `<p class="bp live-summary">${esc(L.summary)}</p>` : '<p class="muted small">Summary will update as the conversation progresses.</p>'}<div class="lbl">Discussion points</div>${L.points.length ? `<ul class="l">${L.points.slice(-8).map((v) => `<li>${esc(v)}</li>`).join('')}</ul>` : '<p class="muted small">No points detected yet.</p>'}<div class="lbl" style="margin-top:12px">Decisions</div>${L.decisions.length ? `<ul class="l">${L.decisions.slice(-5).map((v) => `<li>${esc(v)}</li>`).join('')}</ul>` : '<p class="muted small">None detected yet.</p>'}<div class="lbl" style="margin-top:12px">Action items</div>${L.actions.length ? `<ul class="l">${L.actions.slice(-6).map((v) => `<li>${esc(typeof v === 'string' ? v : `${v.owner ? `${v.owner}: ` : ''}${v.task || v.text || ''}${v.due ? ` (due ${v.due})` : ''}`)}</li>`).join('')}</ul>` : '<p class="muted small">None detected yet.</p>'}${L.questions.length ? `<div class="lbl" style="margin-top:12px">Open questions</div><ul class="l">${L.questions.slice(-5).map((v) => `<li>${esc(v)}</li>`).join('')}</ul>` : ''}</div></div>
    </section>`;
  }

  async function startLiveMeeting() {
    const L = S.live; L.error = '';
    const m = meetingsView().find((x) => x.id === S.notesMid);
    if (!m) { L.error = 'Select or add meeting details before starting live analysis.'; render(); return; }
    if (!S.consent) { L.error = 'Please confirm that everyone has consented to live capture before starting.'; render(); return; }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { L.error = 'Live capture is not supported. Try the latest Chrome or Edge over localhost/HTTPS.'; render(); return; }
    try {
      liveStreams = [];
      const needsScreen = L.mode === 'screen' || L.mode === 'both';
      const needsAudio = L.mode === 'audio' || L.mode === 'both';
      let display = null, mic = null, recordingStream = null;
      if (needsScreen || (needsAudio && ['tab', 'mixed'].includes(L.source))) {
        if (!navigator.mediaDevices.getDisplayMedia) throw new Error('Screen/tab sharing is not supported by this browser. Try current Chrome or Edge.');
        display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: needsAudio && ['tab', 'mixed'].includes(L.source) });
        liveStreams.push(display);
      }
      if (needsAudio) {
        if (L.source === 'microphone' || L.source === 'mixed') {
          mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
          liveStreams.push(mic);
        }
        if (L.source === 'microphone') recordingStream = mic;
        else if (L.source === 'tab') {
          if (!display?.getAudioTracks().length) throw new Error('No shared-tab audio was captured. In the share picker, choose a browser tab and enable “Share tab audio”, or choose the microphone.');
          recordingStream = new MediaStream(display.getAudioTracks());
        } else {
          if (!display?.getAudioTracks().length) throw new Error('No shared-tab audio was captured. Choose a tab with “Share tab audio” enabled, or select microphone-only audio.');
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) throw new Error('Audio mixing is not supported by this browser. Choose a single audio source.');
          liveAudioContext = new AudioCtx();
          const dest = liveAudioContext.createMediaStreamDestination();
          for (const stream of [display, mic]) {
            if (stream?.getAudioTracks().length) liveAudioContext.createMediaStreamSource(new MediaStream(stream.getAudioTracks())).connect(dest);
          }
          recordingStream = dest.stream;
        }
      }

      L.transcript = ''; L.summary = ''; L.points = []; L.decisions = []; L.actions = []; L.questions = [];
      L.lastScreenText = ''; L.elapsed = 0; L.startedAt = Date.now(); L.status = 'recording'; L.processing = false;
      liveQueue = Promise.resolve();
      if (needsScreen && display?.getVideoTracks().length) {
        liveScreenVideo = document.createElement('video');
        liveScreenVideo.muted = true; liveScreenVideo.playsInline = true; liveScreenVideo.srcObject = new MediaStream(display.getVideoTracks());
        await liveScreenVideo.play();
        liveScreenTimer = setInterval(() => {
          if (L.status === 'recording' && liveScreenVideo?.readyState >= 2) {
            liveQueue = liveQueue.then(() => processScreenFrame()).catch((err) => { L.error = err.message || 'Could not analyse the shared screen.'; render(); });
          }
        }, 8000);
        // Analyse the first screen as soon as capture starts.
        liveQueue = liveQueue.then(() => processScreenFrame()).catch((err) => { L.error = err.message || 'Could not analyse the shared screen.'; render(); });
      }

      if (recordingStream) {
        const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
        const startSegment = () => {
          if (!recordingStream || !['recording', 'paused'].includes(L.status)) return;
          const recorder = new MediaRecorder(recordingStream, mime ? { mimeType: mime } : undefined);
          liveRecorder = recorder;
          let segmentBlob = null;
          recorder.ondataavailable = (event) => { if (event.data && event.data.size > 500) segmentBlob = event.data; };
          recorder.onerror = () => { L.error = 'The browser recording stream encountered an error.'; render(); };
          recorder.onstop = () => {
            if (segmentBlob) {
              L.processing = true; render();
              liveQueue = liveQueue.then(() => processLiveChunk(segmentBlob)).catch((err) => {
                L.error = err.message || 'A live audio segment could not be processed.';
              }).finally(() => { L.processing = false; if (L.status !== 'stopping') render(); });
            }
            if (L.status === 'recording') {
              startSegment();
              if (liveChunkTimer) clearInterval(liveChunkTimer);
              liveChunkTimer = setInterval(() => { if (L.status === 'recording' && liveRecorder?.state === 'recording') { try { liveRecorder.stop(); } catch (_) {} } }, 12000);
            } else if (L.status === 'stopping') {
              liveQueue.finally(() => finishLiveMeeting());
            }
          };
          recorder.start();
        };
        startSegment();
        liveChunkTimer = setInterval(() => { if (L.status === 'recording' && liveRecorder?.state === 'recording') { try { liveRecorder.stop(); } catch (_) {} } }, 12000);
      }
      liveStreams.forEach((stream) => stream.getTracks().forEach((track) => {
        track.onended = () => { if (L.status === 'recording') stopLiveMeeting(); };
      }));
      liveTimer = setInterval(() => { if (L.status === 'recording' && L.startedAt) { L.elapsed = Math.floor((Date.now() - L.startedAt) / 1000); render(); } }, 1000);
      render();
    } catch (err) {
      liveStreams.forEach((stream) => stream.getTracks().forEach((t) => t.stop())); liveStreams = [];
      if (liveScreenTimer) clearInterval(liveScreenTimer); liveScreenTimer = null; liveScreenVideo = null;
      if (liveAudioContext) { await liveAudioContext.close().catch(() => {}); liveAudioContext = null; }
      L.status = 'idle'; L.error = err.name === 'NotAllowedError' ? 'Capture permission was denied. Allow screen/microphone access in your browser and try again.' : (err.message || 'Could not start live capture.'); render();
    }
  }

  async function processLiveChunk(blob) {
    const L = S.live;
    if (!blob || blob.size < 500) return;
    const transcript = await API.transcribeChunk(blob, blob.type || 'audio/webm', L.language);
    const delta = String(transcript || '').trim();
    if (!delta) return;
    L.transcript = `${L.transcript}${L.transcript ? '\n' : ''}${delta}`.slice(-60000);
    const analysis = await API.analyzeLiveChunk(delta, { summary: L.summary, points: L.points.slice(-12), decisions: L.decisions.slice(-8), actions: L.actions.slice(-10), questions: L.questions.slice(-8) });
    applyLiveAnalysis(analysis);
    render();
  }

  async function processScreenFrame() {
    const L = S.live;
    if (!liveScreenVideo || liveScreenVideo.readyState < 2 || L.status !== 'recording') return;
    const vw = liveScreenVideo.videoWidth || 1280, vh = liveScreenVideo.videoHeight || 720;
    const scale = Math.min(1, 1280 / vw);
    const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(vw * scale)); canvas.height = Math.max(1, Math.round(vh * scale));
    const ctx = canvas.getContext('2d'); ctx.drawImage(liveScreenVideo, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.78));
    if (!blob || blob.size < 1000) return;
    L.processing = true; render();
    try {
      const result = await API.analyzeScreenFrame(blob, { summary: L.summary, points: L.points.slice(-10), decisions: L.decisions.slice(-6), actions: L.actions.slice(-8), questions: L.questions.slice(-6) });
      const text = String(result.text || '').trim();
      if (text && text !== L.lastScreenText && text.length > 2) {
        L.lastScreenText = text;
        L.transcript = `${L.transcript}${L.transcript ? '\n' : ''}[Visible screen content] ${text}`.slice(-60000);
      }
      applyLiveAnalysis(result);
    } finally {
      L.processing = false;
      if (L.status !== 'stopping') render();
    }
  }

  function applyLiveAnalysis(analysis) {
    const L = S.live;
    if (analysis.summary) L.summary = analysis.summary;
    const merge = (old, incoming) => [...new Set([...(old || []).map((v) => typeof v === 'string' ? v : JSON.stringify(v)), ...(incoming || []).map((v) => typeof v === 'string' ? v : JSON.stringify(v))])].map((v) => { try { return JSON.parse(v); } catch (_) { return v; } });
    L.points = merge(L.points, analysis.points || []).slice(-20);
    L.decisions = merge(L.decisions, analysis.decisions || []).slice(-15);
    L.actions = merge(L.actions, analysis.actions || []).slice(-20);
    L.questions = merge(L.questions, analysis.questions || []).slice(-15);
  }

  function pauseLiveMeeting() {
    const L = S.live;
    if (!['recording', 'paused'].includes(L.status)) return;
    if (L.status === 'recording') {
      if (liveChunkTimer) clearInterval(liveChunkTimer); liveChunkTimer = null;
      if (liveScreenTimer) clearInterval(liveScreenTimer); liveScreenTimer = null;
      if (liveRecorder?.state === 'recording') { try { liveRecorder.pause(); } catch (_) {} }
      L.status = 'paused'; if (liveTimer) clearInterval(liveTimer); liveTimer = null;
    } else {
      if (liveRecorder?.state === 'paused') { try { liveRecorder.resume(); } catch (_) {} }
      L.status = 'recording';
      if (liveRecorder?.state === 'recording') liveChunkTimer = setInterval(() => { if (L.status === 'recording' && liveRecorder?.state === 'recording') { try { liveRecorder.stop(); } catch (_) {} } }, 12000);
      if (liveScreenVideo) liveScreenTimer = setInterval(() => {
        if (L.status === 'recording' && liveScreenVideo?.readyState >= 2) liveQueue = liveQueue.then(() => processScreenFrame()).catch((err) => { L.error = err.message; render(); });
      }, 8000);
      L.startedAt = Date.now() - L.elapsed * 1000;
      liveTimer = setInterval(() => { if (L.status === 'recording') { L.elapsed = Math.floor((Date.now() - L.startedAt) / 1000); render(); } }, 1000);
    }
    render();
  }

  function stopLiveMeeting() {
    const L = S.live;
    if (!['recording', 'paused'].includes(L.status)) return;
    L.status = 'stopping';
    if (liveTimer) clearInterval(liveTimer); liveTimer = null;
    if (liveChunkTimer) clearInterval(liveChunkTimer); liveChunkTimer = null;
    if (liveScreenTimer) clearInterval(liveScreenTimer); liveScreenTimer = null;
    if (liveRecorder && ['recording', 'paused'].includes(liveRecorder.state)) {
      try { liveRecorder.stop(); } catch (_) { liveQueue.finally(() => finishLiveMeeting()); }
    } else {
      liveQueue.finally(() => finishLiveMeeting());
    }
    render();
  }

  async function finishLiveMeeting() {
    const L = S.live;
    await liveQueue.catch(() => {});
    liveStreams.forEach((stream) => stream.getTracks().forEach((t) => t.stop())); liveStreams = [];
    if (liveScreenTimer) clearInterval(liveScreenTimer); liveScreenTimer = null; liveScreenVideo = null;
    if (liveAudioContext) { await liveAudioContext.close().catch(() => {}); liveAudioContext = null; }
    liveRecorder = null; if (liveTimer) clearInterval(liveTimer); liveTimer = null; if (liveChunkTimer) clearInterval(liveChunkTimer); liveChunkTimer = null;
    L.status = 'done'; L.processing = false;
    if (!L.transcript.trim()) L.error = L.error || 'No speech was transcribed. Check that the chosen source includes audio, then try again.';
    else { S.notesText = L.transcript; S.notesSource = 'live'; S.notesMsg = 'Live transcript is ready. Review the live analysis, then save final notes and memory.'; }
    render();
  }

  async function saveLiveNotes() {
    if (!S.live.transcript.trim()) { S.live.error = 'There is no transcript to save yet.'; render(); return; }
    S.notesText = S.live.transcript; S.notesSource = 'live';
    await extract();
  }

  function resetLiveMeeting() {
    if (['recording', 'paused', 'stopping'].includes(S.live.status)) return;
    S.live = { status: 'idle', mode: 'audio', source: 'microphone', language: 'auto', transcript: '', summary: '', points: [], decisions: [], actions: [], questions: [], error: '', startedAt: 0, elapsed: 0, processing: false };
    render();
  }

  /* ----- 6. Meeting notes ----- */
  function notes({ ms }) {
    const m = ms.find((x) => x.id === S.notesMid) || ms[0] || null;
    if (m && !S.notesMid) S.notesMid = m.id;
    const x = S.extracted;
    const addMeeting = S.meetingForm;
    return `<div class="stack">
      <div class="notes-layout">
        <form class="card stack" style="gap:14px" data-form="extract">
          <div class="row-between"><div><h1 class="h3" style="font-size:18px">Post-meeting memory update</h1><div class="muted small">Add notes or upload source material; the agent will read it, summarize it and extract discussion points.</div></div><button type="button" class="btn2 sm" data-action="toggleMeetingForm">${S.meetingFormOpen ? 'Hide meeting details' : '+ Add meeting details'}</button></div>
          ${ms.length ? `<div class="contact-picker meeting-picker"><label class="fl">Search meeting details<input class="inp" data-bind="notesMeetingSearch" value="${esc(S.notesMeetingSearch || '')}" placeholder="Search by contact, designation, company or agenda…" autocomplete="off"></label><div class="contact-results meeting-results" role="listbox" aria-label="Meeting search results">${ms.filter((y) => `${y.who} ${y.role || ''} ${y.co || ''} ${y.agenda || ''} ${y.date || ''}`.toLowerCase().includes((S.notesMeetingSearch || '').trim().toLowerCase())).slice(0, 10).map((y) => `<button type="button" class="contact-result ${y.id === m?.id ? 'selected' : ''}" data-action="pickNotesMeeting" data-id="${y.id}" role="option" aria-selected="${y.id === m?.id ? 'true' : 'false'}"><span class="av sm">${esc(y.init || initials(y.who))}</span><span class="contact-result-copy"><strong>${esc(y.who)}${y.role ? ` · ${esc(y.role)}` : ''}</strong><span class="muted small">${esc(y.co || '')}${y.co ? ' · ' : ''}${esc(y.date)} · ${esc(y.agenda || 'Meeting')}</span></span>${y.id === m?.id ? '<span class="contact-picked">Selected</span>' : ''}</button>`).join('') || '<div class="muted small contact-no-results">No matching meetings.</div>'}</div>${m ? `<div class="selected-contact"><div><div class="lbl">Selected meeting</div><strong>${esc(m.who)}${m.role ? ` · ${m.role}` : ''}</strong><div class="muted small">${esc(m.co || '')}${m.co ? ' · ' : ''}${esc(m.date)} · ${esc(m.agenda || 'Meeting')}</div></div></div>` : '<div class="muted small">Select a meeting above to enable extraction. No previous meeting is preselected.</div>'}</div></div>` : '<div class="banner"><span>No meeting exists yet. Add meeting details below before saving notes.</span></div>'}
          ${S.meetingFormOpen ? `<div class="card meeting-details-form" style="padding:14px;background:var(--soft);border-color:transparent">${contactPicker({ label: 'Contact', searchKey: 'meetingContactSearch', searchValue: S.meetingContactSearch, selectedId: addMeeting.cid, action: 'pickMeetingContact', bindKey: 'meetingForm.cid' })}<div class="grid2" style="margin-top:12px"><label class="fl">Date & time<input class="inp" type="datetime-local" data-bind="meetingForm.dateTime" value="${esc(addMeeting.dateTime || isoLocal(new Date()))}"></label><label class="fl">Meeting agenda<input class="inp" data-bind="meetingForm.agenda" value="${esc(addMeeting.agenda)}" placeholder="e.g. Project review and next steps"></label></div>${S.meetingFormErr ? `<div class="error" role="alert" style="margin-top:10px">${esc(S.meetingFormErr)}</div>` : ''}<button type="button" class="btn2" style="margin-top:10px" data-action="addMeetingFromNotes">Add meeting</button></div>` : ''}
          <div class="notes-stepper" aria-label="Meeting notes workflow">${[['Upload','Add source material'],['Extract','Choose information'],['Review','Check the results'],['Save','Update memory']].map((st,i)=>`<button type="button" class="notes-step ${S.extractStep===i+1?'current':S.extractStep>i+1?'complete':''}" data-action="notesStep" data-step="${i+1}"><span>${S.extractStep>i+1?'✓':i+1}</span><b>${st[0]}</b><small>${st[1]}</small></button>`).join('')}</div>
          <label class="fl">Notes or transcript</label><textarea class="inp" rows="7" data-bind="notesText" placeholder="Paste meeting notes here, or upload a PDF/Word transcript or MP4 recording.">${esc(S.notesText)}</textarea>
          <div class="wrap">
            <label class="btn2" style="cursor:pointer">Upload transcript (PDF/Word)<input type="file" class="sr-only" data-file="document" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label>
            <label class="btn2" style="cursor:pointer">Upload recording / video (MP4)<input type="file" class="sr-only" data-file="recording" accept="video/mp4,.mp4"></label>
          </div>
          <section class="extract-options"><div><h3>Choose what to extract</h3><p class="muted small">Only the selected information types will be added to the saved meeting memory.</p></div><div class="extract-option-grid">${[['summary','Meeting summary'],['discussion','Discussion points'],['commitments','Commitments & follow-ups'],['decisions','Decisions'],['questions','Open questions']].map(([k,l])=>`<label class="extract-option"><input type="checkbox" data-option="${k}" ${S.extractOptions[k]?'checked':''}><span>${l}</span></label>`).join('')}</div></section>
          <label class="check"><input type="checkbox" data-bind="consent" ${S.consent ? 'checked' : ''}><span>Everyone on the call has consented to audio capture/transcription. Required for live analysis and MP4 processing.</span></label>
          <div class="muted small" role="status">AI connection: ${API.mode === 'live' ? 'server connected' : 'not connected — start the Schedly server and verify the AI key is loaded from .env'}.</div>${S.notesErr ? `<div class="error" role="alert">Extraction error: ${esc(S.notesErr)}</div>` : ''}${S.notesMsg ? `<div class="muted small" role="status">${esc(S.notesMsg)}</div>` : ''}
          ${S.pendingExtract ? `<button class="btn" type="button" data-action="saveExtracted">Save notes & create tasks</button>` : `<button class="btn" type="button" data-action="extract" ${S.extracting || !m ? 'disabled' : ''}>${S.extracting ? 'Analysing with AI…' : 'Extract & Review'}</button>`}
        </form>
        <section class="card stack" style="min-width:0">
          <div class="row-between"><div><h2 class="h3" style="font-size:18px">Extracted by the agent</h2><div class="muted small">Discussion points and important meeting outcomes appear here after extraction.</div></div>${x ? chip(S.pendingExtract ? 'Pending' : 'Completed', S.pendingExtract ? 'Ready to review' : 'Saved') : ''}</div>
          ${!x ? '<p class="bp muted" style="margin:0">Upload a PDF/Word transcript or MP4 recording, or paste notes. Schedly will read the source content and turn the important points into meeting notes.</p>' : `<div class="card" style="padding:14px;background:var(--soft);border-color:transparent"><div class="lbl">Meeting summary</div><p class="bp" style="margin-top:6px">${esc(x.summary || 'No separate summary was returned; see the discussion points below.')}</p></div><div><div class="h4">Discussion points</div>${x.disc?.length ? `<ul class="l">${x.disc.map((d) => `<li>${esc(d.t)}</li>`).join('')}</ul>` : '<div class="muted small">None found.</div>'}</div>${x.decisions?.length ? `<div><div class="h4">Decisions</div><ul class="l">${x.decisions.map(d=>`<li>${esc(typeof d==='string'?d:(d.t||d.text||''))}</li>`).join('')}</ul></div>` : ''}${x.questions?.length ? `<div><div class="h4">Open questions</div><ul class="l">${x.questions.map(d=>`<li>${esc(typeof d==='string'?d:(d.t||d.text||''))}</li>`).join('')}</ul></div>` : ''}<div><div class="h4">Commitments & deadlines</div><div class="stack" style="gap:8px">${x.commit?.map((d) => `<div class="exr"><span>${esc(d.t)}</span><span class="muted">${esc(d.who)} · due ${esc(d.due || 'TBD')}</span></div>`).join('') || '<div class="muted small">None found.</div>'}</div></div><div><div class="h4">Follow-up tasks</div>${x.follow?.length ? `<ul class="l">${x.follow.map((d) => `<li>${esc(d.t)}</li>`).join('')}</ul>` : '<div class="muted small">None found.</div>'}</div><div class="banner ${S.pendingExtract ? '' : 'ok'}">${chip(S.pendingExtract ? 'Pending' : 'Completed', S.pendingExtract ? 'Review before saving' : 'Saved')}<span>${S.pendingExtract ? 'Review these results and select Save to Memory to update the contact record.' : `Added to ${esc(S.savedFor)}’s history and local workspace${S.mode === 'live' ? ' and sent to Hindsight memory' : ''}.`}</span></div>`}
        </section>
      </div>
      ${livePanel(m)}
    </div>`;
  }

  /* ----- overlays ----- */
  function voiceBar() {
    if (!S.voice) return '';
    return `<div class="voicebar" role="status"><span class="vdot"></span><span style="font-size:14px">${esc(S.voiceMsg || 'Listening…')}</span><button class="btn terra" style="border-radius:99px" data-action="voice">Stop</button></div>`;
  }
  function feedback() {
    if (!S.fb) return '';
    return `<div class="scrim" data-action="scrim"><div class="card modal" role="dialog" aria-modal="true"><div class="row-between" style="align-items:flex-start"><div><h2 class="h3" style="font-size:22px">Suggestions & feedback</h2></div><button class="btn2 icon" data-action="closeFb">${CLOSE}</button></div>
      ${S.fbSent ? `<div class="stack"><p class="bp">Thanks! Your feedback reached the developer.</p><button class="btn" data-action="closeFb">Back to dashboard</button></div>` : `<form class="stack" data-form="feedback"><div><div class="lbl">How useful is this dashboard?</div><div class="wrap" style="gap:2px;margin-top:6px">${[1,2,3,4,5].map((n) => `<button type="button" class="star ${n <= S.rating ? 'on' : ''}" data-action="rate" data-n="${n}">★</button>`).join('')}</div></div><div><div class="lbl">Type</div><div class="wrap" style="margin-top:8px">${['Idea','Bug','UI / UX','Other'].map((c) => `<button type="button" class="pill ${S.cat === c ? 'on' : ''}" data-action="cat" data-c="${c}">${c}</button>`).join('')}</div></div><label class="fl">Your suggestion<textarea class="inp" rows="4" data-bind="fbText" required>${esc(S.fbText)}</textarea></label><label class="fl">Email for a reply (optional)<input class="inp" type="email" data-bind="fbEmail" value="${esc(S.fbEmail)}"></label>${S.fbErr ? `<div class="error">${esc(S.fbErr)}</div>` : ''}<button class="btn" type="submit" ${S.fbSending ? 'disabled' : ''}>${S.fbSending ? 'Sending…' : 'Send to developer'}</button></form>`}
    </div></div>`;
  }

  /* ---------------- actions ---------------- */
  async function ensureBrief(id, force) {
    if (!id) return;
    if (S.briefs[id] && !force) { render(); return; }
    const ms = meetingsView(), m = ms.find((x) => x.id === id);
    if (!m) return;
    const c = contactById(m.cid);
    S.briefLoading = true; S.briefErr = ''; if (force) delete S.briefs[id]; render();
    try {
      S.briefs[id] = await API.generateBrief(m, c, { tasks: tasksView(), meetings: ms });
      S.briefAt[id] = new Date();
    } catch (e) { S.briefErr = e.message; }
    S.briefLoading = false; render();
  }

  async function ask(question) {
    const q = (question || '').trim();
    if (!q || S.asking || !S.scopeCid) return;
    const c = contactById(S.scopeCid), list = (S.chat[c.id] = S.chat[c.id] || []);
    const item = { q, pending: true }; list.push(item); S.chatText = ''; S.asking = true; render();
    try {
      const r = await API.askHistory(q, c, { tasks: tasksView(), meetings: meetingsView() });
      item.a = r.a; item.src = r.src;
    } catch (e) {
      item.a = `I couldn’t reach the AI service just now. Your stored contact history is still safe. ${e.message}`;
      item.src = 'Service error';
    }
    item.pending = false; S.asking = false; render();
  }

  function speakBrief() {
    if (!('speechSynthesis' in window)) { alertInline('Text-to-speech is not supported in this browser.'); return; }
    if (S.speaking) { speechSynthesis.cancel(); S.speaking = false; render(); return; }
    const m = meetingsView().find((x) => x.id === S.mid), b = S.briefs[S.mid];
    if (!m || !b) return;
    const text = [`Brief for your meeting with ${m.who} of ${m.co || ''}, ${m.date} at ${m.time}.`, b.who, `Previous meeting: ${b.prev}`, b.you?.length ? `You promised: ${b.you.join('. ')}.` : '', b.pending?.length ? `Pending: ${b.pending.join('. ')}.` : '', `Discuss: ${(b.discuss || []).join('. ')}.`, `Questions: ${(b.qs || []).join(' ')}`].join(' ');
    const u = new SpeechSynthesisUtterance(text); u.lang = 'en-IN'; u.rate = 1.02;
    u.onend = u.onerror = () => { S.speaking = false; render(); };
    S.speaking = true; render(); speechSynthesis.cancel(); speechSynthesis.speak(u);
  }

  function alertInline(msg) {
    S.voice = true; S.voiceMsg = msg; render();
    setTimeout(() => { if (S.voiceMsg === msg) { S.voice = false; render(); } }, 3500);
  }

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  function toggleVoice() {
    if (S.voice) { try { rec?.stop(); } catch (_) {} S.voice = false; render(); return; }
    if (!SR) { alertInline('Voice input is not supported here. Use Chrome or Edge with microphone permission enabled.'); return; }
    rec = new SR(); rec.lang = 'en-IN'; rec.interimResults = true; rec.maxAlternatives = 1;
    let finalText = '';
    rec.onresult = (e) => {
      const txt = Array.from(e.results).map((r) => r[0].transcript).join('');
      S.voiceMsg = `“${txt}”`; if (e.results[e.results.length - 1].isFinal) finalText = txt; render();
    };
    rec.onerror = (e) => { S.voiceMsg = `Microphone error: ${e.error}. Check browser microphone permission.`; render(); };
    rec.onend = async () => {
      S.voice = false; render();
      const t = finalText.trim(); if (!t) return;
      if (/\b(brief|prepare|prep|next meeting)\b/i.test(t)) {
        const next = nextMeeting(meetingsView());
        if (!next) { alertInline('There is no meeting to prepare for yet. Add meeting details first.'); return; }
        S.view = 'prep'; S.mid = next.id; await ensureBrief(next.id); speakBrief();
      } else { S.view = 'assistant'; render(); await ask(t); }
    };
    S.voice = true; S.voiceMsg = 'Listening… try “Brief me on my next meeting”'; render();
    try { rec.start(); } catch (_) { S.voice = false; alertInline('Could not start the microphone. Check browser permission.'); }
  }

  async function extract() {
    if (S.extracting) return;
    S.notesErr = ''; S.notesMsg = '';
    const text = S.notesText.trim();
    if (!text) { S.notesErr = 'Add notes or upload a PDF/Word transcript or MP4 recording first.'; render(); return; }
    if (!Object.values(S.extractOptions).some(Boolean)) { S.notesErr = 'Choose at least one information type to extract.'; render(); return; }
    const m = meetingsView().find((x) => x.id === S.notesMid);
    if (!m) { S.notesErr = 'Add meeting details first so the notes can be linked to a contact.'; render(); return; }
    const c = contactById(m.cid);
    if (!c) { S.notesErr = 'The contact linked to this meeting could not be found. Edit the meeting and select a valid contact.'; render(); return; }
    S.extracting = true; S.extracted = null; S.pendingExtract = null; S.extractStep = 2;
    S.notesMsg = `Analysis started — preparing ${text.length.toLocaleString()} characters for AI…`;
    render();
    try {
      S.notesMsg = `AI is analysing your transcript now (${API.mode === 'live' ? 'server connected' : 'server unavailable'}). Please wait…`;
      render();
      let x = await API.extractFromNotes(text, m, c, { consent: S.consent, source: S.notesSource || 'notes' });
      if (!x || typeof x !== 'object') throw new Error('The AI service did not return meeting notes. Please try again.');
      x = { ...x, summary: S.extractOptions.summary ? (x.summary || '') : '', disc: S.extractOptions.discussion ? (x.disc || []) : [], commit: S.extractOptions.commitments ? (x.commit || []) : [], decisions: S.extractOptions.decisions ? (x.decisions || []) : [], questions: S.extractOptions.questions ? (x.questions || []) : [], follow: S.extractOptions.commitments ? (x.follow || []) : [] };
      S.extracted = { summary: x.summary || '', disc: x.disc || [], commit: x.commit || [], follow: x.follow || [], decisions: x.decisions || [], questions: x.questions || [] };
      if (!S.extracted.summary && !S.extracted.disc.length && !S.extracted.commit.length && !S.extracted.follow.length && !S.extracted.decisions.length && !S.extracted.questions.length) {
        throw new Error('The AI did not find usable meeting details. Check that the transcript contains meeting content, then try again.');
      }
      S.pendingExtract = { x, mid: m.id, cid: c.id, text };
      S.extractStep = 3;
      S.notesMsg = 'Analysis complete. Review the summary, discussion points and commitments below, then click “Save notes & create tasks” to add them to contact memory.';
    } catch (e) {
      console.error('[Schedly meeting extraction]', e);
      S.notesErr = String(e?.message || e || 'Meeting analysis failed. Check the AI server configuration and try again.').slice(0, 700);
      S.notesMsg = 'Analysis did not complete. Your transcript is still available above; correct the issue and try again.';
      S.extracted = null; S.pendingExtract = null;
    } finally {
      S.extracting = false;
      render();
    }
  }

  function normalizeTaskDate(value) {
    const raw = String(value || '').trim();
    if (!raw) return '';
    let match = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    let year, month, day;
    if (match) [, year, month, day] = match;
    else {
      match = raw.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
      if (!match) return null;
      [, day, month, year] = match;
    }
    year = Number(year); month = Number(month); day = Number(day);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    return `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  }

  function saveManualTask() {
    S.addErr = '';
    const title = String(S.add?.t || '').trim();
    if (!title) { S.addErr = 'Enter a task or commitment.'; render(); return; }
    const contact = S.add?.cid ? contactById(S.add.cid) : null;
    if (S.add?.cid && !contact) { S.addErr = 'The selected contact is no longer available. Please select it again.'; render(); return; }
    const rawDue = String(S.add?.due || '');
    const due = normalizeTaskDate(rawDue);
    if (rawDue && due === null) { S.addErr = 'Choose a valid due date.'; render(); return; }
    const task = {
      id: `t${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
      t: title,
      who: S.add.who === 'Contact' ? (contact?.name || 'Contact') : 'You',
      cid: contact?.id || '',
      contactName: contact?.name || '—',
      due, dueDate: due, dueLabel: due || 'No date',
      priority: ['High','Medium','Low'].includes(S.add.priority) ? S.add.priority : 'Medium',
      done: false, remind: true, archived: false, source: 'manual'
    };
    S.tasks.unshift(task);
    S.add = { t: '', who: 'You', cid: '', due: '', priority: '' };
    S.addContactSearch = '';
    S.addErr = '';
    S.addOpen = false;
    persist();
    render();
  }

  function saveExtracted() {
    const pending = S.pendingExtract;
    if (!pending || !S.extracted) { S.notesErr = 'There are no reviewed meeting notes to save. Click Extract & Review first.'; render(); return; }
    const m = meetingsView().find((x) => x.id === pending.mid);
    const c = contactById(pending.cid);
    if (!m || !c) { S.notesErr = 'The selected meeting or contact is no longer available.'; render(); return; }
    const x = pending.x || {};
    // Saving the reviewed extraction is the explicit approval step for creating tasks.
    let created = 0;
    (x.commit || []).forEach((k) => {
      const title = String(k.t || '').trim();
      if (!title) return;
      const duplicate = S.tasks.some(t => t.cid === c.id && String(t.t || '').trim().toLowerCase() === title.toLowerCase() && !t.done);
      if (duplicate) return;
      S.tasks.push({
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2,8)}`,
        t: title, who: k.who === 'You' ? 'You' : (k.who || c.name),
        cid: c.id, due: parseDue(k.due), done: false, remind: true,
        source: 'ai-meeting-notes', sourceMeetingId: m.id,
      });
      created++;
    });
    if (S.extractOptions.summary || S.extractOptions.discussion || S.extractOptions.commitments || S.extractOptions.decisions || S.extractOptions.questions) {
      c.history.unshift({ date: fmtDay(new Date()), title: `Meeting notes: ${m.agenda}`, text: x.summary || (x.disc || []).map((d) => d.t).join('. ') || (x.commit || []).map(d=>d.t).join('. ') || 'No summary was generated.' });
    }
    if (x.disc?.length) c.points = [...new Set([...(c.points || []), ...x.disc.map((d) => d.t)])].slice(0, 20);
    delete S.briefs[m.id];
    S.savedFor = c.name;
    S.pendingExtract = null; S.extractStep = 4;
    S.notesErr = '';
    persist();
    S.notesMsg = `Saved the reviewed meeting notes to ${c.name}’s contact history. ${created} new task${created === 1 ? '' : 's'} created from approved commitments${created ? '' : ' (existing open tasks were not duplicated)'}. Syncing AI memory…`;
    render();
    API.syncContact(c, S.meetings, S.tasks)
      .then(result => {
        S.notesMsg = result?.memorySaved
          ? `Saved the reviewed meeting notes to ${c.name}’s contact history and AI memory. ${created} task${created === 1 ? '' : 's'} created.`
          : `Saved the reviewed meeting notes to ${c.name}’s contact history and this workspace. AI memory sync is not configured or unavailable. ${created} task${created === 1 ? '' : 's'} created.`;
      })
      .catch(() => { S.notesMsg = `Saved to ${c.name}’s contact history and this workspace. AI memory sync failed; check the server logs. ${created} task${created === 1 ? '' : 's'} created.`; })
      .finally(render);
  }

  async function handleFile(input) {
    const file = input.files?.[0]; if (!file) return;
    S.notesErr = ''; S.notesMsg = '';
    const kind = input.dataset.file;
    const lower = file.name.toLowerCase();
    try {
      if (kind === 'document') {
        if (!/\.(pdf|doc|docx)$/i.test(lower)) throw new Error('Please upload a PDF or Word document (.pdf, .doc, .docx).');
        S.notesMsg = `Reading ${file.name}…`; render();
        S.notesText = await API.readDocument(file);
        S.notesSource = 'document';
        S.notesMsg = `Read ${file.name}. Review the text, then click Extract & Review.`;
      } else if (kind === 'recording') {
        if (!/\.mp4$/i.test(lower)) throw new Error('Please upload an MP4 video recording.');
        if (!S.consent) throw new Error('Tick the consent box before uploading an MP4 recording.');
        S.notesMsg = `Transcribing ${file.name}…`; render();
        S.notesText = await API.transcribe(file, S.consent);
        S.notesSource = 'recording';
        S.notesMsg = `Transcribed ${file.name}. Review the transcript, then click Extract & Review.`;
      }
    } catch (e) { S.notesErr = e.message; S.notesMsg = ''; }
    render();
    input.value = '';
  }

  function startNewContact() {
    S.contactEditing = null; S.contactFormErr = ''; S.contactFormOpen = true; S.view = 'contacts'; render();
  }

  function editContact(id) {
    const c = contactById(id); if (!c) return;
    S.contactFormErr = ''; S.cid = id; S.contactEditing = JSON.parse(JSON.stringify(c)); S.contactFormOpen = true; S.view = 'contacts'; render();
  }

  function deleteContact(id) {
    const c = contactById(id); if (!c) return;
    if (!confirm(`Delete ${c.name} and their local contact history, meetings and commitments?`)) return;
    S.contacts = S.contacts.filter((x) => x.id !== id);
    S.meetings = S.meetings.filter((m) => m.cid !== id);
    S.tasks = S.tasks.filter((t) => t.cid !== id);
    S.cid = S.contacts[0]?.id || null; S.scopeCid = S.cid; S.notesMid = null; S.mid = null;
    persist(); render();
  }

  function saveContactFromForm() {
    const c = S.contactEditing || {};
    const name = String(c.name || '').trim();
    if (!name) { S.contactFormErr = 'Full name is required.'; render(); return; }
    c.name = name; c.co = String(c.co || '').trim(); c.role = String(c.role || '').trim();
    c.email = String(c.email || '').trim(); c.phone = String(c.phone || '').replace(/\D/g, ''); c.style = String(c.style || '').trim();
    if (c.phone && !/^\d{10}$/.test(c.phone)) { S.contactFormErr = 'Phone number must contain exactly 10 digits.'; render(); return; }
    c.points = String(c.points || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
    c.init = initials(c.name);
    if (!c.id) {
      c.id = `c_${Date.now()}`; c.history = [];
      S.contacts.push(c); S.cid = c.id; S.scopeCid = c.id;
    } else {
      const i = S.contacts.findIndex((x) => x.id === c.id); if (i >= 0) S.contacts[i] = { ...S.contacts[i], ...c };
      S.scopeCid = c.id;
    }
    persist(); S.contactFormOpen = false; S.contactEditing = null; S.contactFormErr = '';
    API.syncContact(contactById(c.id), S.meetings, S.tasks).catch(() => {});
    render();
  }

  function addMeetingFromNotes() {
    if (!S.meetingForm.cid) { S.meetingFormErr = 'Select a contact before adding the meeting.'; render(); return; }
    if (!S.meetingForm.dateTime || !S.meetingForm.agenda.trim()) { S.meetingFormErr = 'Enter the meeting date and time, and add an agenda.'; render(); return; }
    if (Number.isNaN(new Date(S.meetingForm.dateTime).getTime())) { S.meetingFormErr = 'Enter a valid meeting date and time.'; render(); return; }
    const m = { id: `m_${Date.now()}`, cid: S.meetingForm.cid, at: new Date(S.meetingForm.dateTime).toISOString(), agenda: S.meetingForm.agenda.trim(), outcome: '' };
    S.meetings.push(m); S.notesMid = m.id; S.mid = m.id; S.meetingFormOpen = false; S.meetingFormErr = ''; S.notesErr = '';
    if (S.meetingFormReturnView === 'prep') S.view = 'prep';
    persist(); render();
  }

  /* ---------------- events ---------------- */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && S.mobileMenuOpen) { S.mobileMenuOpen = false; render(); }
  });

<<<<<<< HEAD
  window.addEventListener('schedly:data-error', (event) => {
    S.dataSyncError = event.detail?.message || 'Could not save to Supabase.';
    if (S.authenticated && !S.demoMode) render();
  });

=======
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]'); if (!el || el.disabled) return;
    const a = el.dataset.action, id = el.dataset.id;
    if (a === 'scrim' && e.target !== el) return;
    switch (a) {
      case 'authMode': S.authMode = el.dataset.mode; S.authError = ''; S.authMessage = ''; render(); break;
      case 'demoLogin': activateDemo(); break;
      case 'logout': logout(); break;
      case 'googleAuth': if (supabaseReady()) { const c = authConfig(); location.href = `${c.supabaseUrl.replace(/\/$/, '')}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(location.origin + location.pathname)}`; } else { S.authError = 'Add your Supabase project URL and anon key, then enable Google in Supabase Authentication → Providers.'; render(); } break;
      case 'go': S.mobileMenuOpen = false; S.view = el.dataset.view; if (S.view === 'prep') S.mid = S.mid || meetingsView()[0]?.id || null; if (S.view === 'notes') { S.notesMid = meetingsView().some(x => x.id === S.notesMid) ? S.notesMid : (meetingsView()[0]?.id || null); S.extracted = null; S.pendingExtract = null; S.notesMeetingSearch = ''; S.notesErr = ''; S.notesMsg = ''; if (!meetingsView().length) { S.meetingFormOpen = true; S.meetingFormReturnView = 'notes'; } } if (S.view === 'assistant') { S.scopeCid = null; S.contactSearch = ''; S.chatText = ''; } if (S.view === 'prep' && S.mid) ensureBrief(S.mid); else render(); window.scrollTo(0, 0); break;
      case 'goContacts': S.view = 'contacts'; render(); break;
      case 'newContact': startNewContact(); break;
      case 'cancelContact': S.contactFormOpen = false; S.contactEditing = null; render(); break;
      case 'editContact': editContact(id); break;
      case 'deleteContact': deleteContact(id); break;
      case 'openContact': S.cid = id; S.view = 'contacts'; render(); break;
      case 'pickContact': S.cid = id; S.intelligence = null; S.intelligenceError = ''; S.contactTab = 'Overview'; S.contactsSearch = ''; render(); break;
      case 'pickAddContact': S.add.cid = id; S.addContactSearch = ''; render(); break;
      case 'pickMeetingContact': S.meetingForm.cid = id; S.meetingContactSearch = ''; render(); break;
      case 'addMeetingForContact': S.meetingForm.cid = id; S.meetingFormOpen = true; S.meetingContactSearch = contactById(id)?.name || ''; S.view = 'notes'; render(); break;
      case 'generateIntelligence': {
        const contact = contactById(id);
        if (!contact) break;
        S.intelligenceLoading = true; S.intelligenceError = ''; render();
        const meetings = meetingsView().filter(x => x.cid === id);
        const tasks = S.tasks.filter(x => x.cid === id);
        API.generateIntelligence(contact, contact.history || [], meetings, tasks)
          .then(result => {
            const data = result?.intelligence;
            S.intelligence = data || null;
            if (!data || (!data.relationship_summary && !data.changes?.length && !data.risks?.length && !data.next_meeting_agenda?.length && !data.questions?.length && !data.follow_up_email)) {
              S.intelligenceError = 'The AI returned no usable insights for this contact yet. Add meeting notes or contact history, then try again.';
            }
          })
          .catch(e => { S.intelligenceError = e.message || 'AI analysis failed.'; S.intelligence = null; })
          .finally(() => { S.intelligenceLoading = false; render(); });
        break;
      }
      case 'askAbout': S.scopeCid = id; S.view = 'assistant'; S.contactSearch = ''; render(); break;
      case 'pickScope': S.scopeCid = id; S.contactSearch = ''; S.chatText = ''; render(); break;
      case 'prep': S.mid = id; S.view = 'prep'; ensureBrief(id); window.scrollTo(0, 0); break;
      case 'pickMeeting': S.mid = id; S.notesMid = S.notesMid || id; if ('speechSynthesis' in window) speechSynthesis.cancel(); S.speaking = false; ensureBrief(id); break;
      case 'regen': ensureBrief(S.mid, true); break;
      case 'listen': speakBrief(); break;
      case 'voice': toggleVoice(); break;
      case 'suggest': if (el.dataset.go) S.view = 'assistant'; ask(D.SUGGESTED_QUESTIONS[+el.dataset.i]); break;
      case 'toggleSidebar': if (window.matchMedia('(max-width: 760px)').matches) { S.sidebarHidden = false; S.mobileMenuOpen = !S.mobileMenuOpen; } else { S.sidebarHidden = !S.sidebarHidden; } render(); break;
      case 'closeMobileMenu': S.mobileMenuOpen = false; render(); break;
      case 'notesStep': if (+el.dataset.step <= S.extractStep) { S.extractStep = +el.dataset.step; render(); } break;
      case 'saveExtracted': saveExtracted(); break;
      case 'contactTab': S.contactTab = el.dataset.tab || 'Overview'; render(); break;
      case 'prepTab': S.prepTab = el.dataset.tab || 'brief'; render(); break;
      case 'usePrepQuestion': S.scopeCid = S.mid ? meetingsView().find(m=>m.id===S.mid)?.cid || S.scopeCid : S.scopeCid; S.view='assistant'; S.chatText=el.dataset.question || ''; render(); break;
      case 'taskView': S.taskView = el.dataset.viewmode || 'list'; render(); break;
      case 'calendarPrev': S.calendarMonth = new Date(S.calendarMonth.getFullYear(), S.calendarMonth.getMonth()-1, 1); S.calendarSelectedDate = null; render(); break;
      case 'calendarNext': S.calendarMonth = new Date(S.calendarMonth.getFullYear(), S.calendarMonth.getMonth()+1, 1); S.calendarSelectedDate = null; render(); break;
      case 'calendarToday': S.calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1); S.calendarSelectedDate = null; render(); break;
      case 'calendarDay': S.calendarSelectedDate = el.dataset.date; render(); break;
      case 'filter': S.filter = el.dataset.f; render(); break;
      case 'toggleArchiveView': S.showArchive = !S.showArchive; render(); break;
      case 'archiveTask': { const t = S.tasks.find((x) => x.id === id); if (t && t.done) t.archived = true; persist(); render(); break; }
      case 'restoreTask': { const t = S.tasks.find((x) => x.id === id); if (t) t.archived = false; persist(); render(); break; }
      case 'pickNotesMeeting': S.notesMid = id; S.mid = id; S.extracted = null; S.pendingExtract = null; S.extractStep = 1; S.notesErr = ''; S.notesMeetingSearch = ''; render(); break;
      case 'extract': extract(); break;
      case 'toggleAdd': S.addOpen = !S.addOpen; S.addErr = ''; if (S.addOpen) S.add = { t: '', who: 'You', cid: '', due: '', priority: '' }; render(); break;
      case 'saveManualTask': saveManualTask(); break;
      case 'toggleDone': { const t = S.tasks.find((x) => x.id === id); if (t && t.done) { const nextDue = prompt('Choose a new due date for this reopened task (YYYY-MM-DD):', t.due || new Date().toISOString().slice(0,10)); if (nextDue === null) break; if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDue) || Number.isNaN(new Date(nextDue + 'T00:00:00').getTime())) { alert('Enter the date in YYYY-MM-DD format. The task was not reopened.'); break; } t.due = nextDue; t.dueDate = nextDue; t.dueLabel = nextDue; t.done = false; } else if (t) t.done = true; persist(); render(); break; }
      case 'toggleRemind': { const t = S.tasks.find((x) => x.id === id); if (t) t.remind = !t.remind; persist(); render(); break; }
      case 'toggleMeetingForm': S.meetingFormReturnView = 'notes'; S.meetingFormOpen = !S.meetingFormOpen; S.meetingFormErr = ''; if (S.meetingFormOpen) { S.meetingForm.cid = ''; S.meetingContactSearch = ''; S.meetingForm.dateTime = ''; S.meetingForm.agenda = ''; } render(); break;
      case 'openPrepMeetingForm': S.meetingFormReturnView = 'prep'; S.meetingFormOpen = true; S.meetingFormErr = ''; S.meetingForm = { cid: S.cid || S.contacts[0]?.id || '', dateTime: isoLocal(new Date()), agenda: '' }; S.meetingContactSearch = ''; render(); break;
      case 'cancelMeetingForm': S.meetingFormOpen = false; S.meetingFormErr = ''; render(); break;
      case 'addMeetingFromNotes': addMeetingFromNotes(); break;
      case 'startLive': startLiveMeeting(); break;
      case 'pauseLive': pauseLiveMeeting(); break;
      case 'stopLive': stopLiveMeeting(); break;
      case 'saveLiveNotes': saveLiveNotes(); break;
      case 'resetLive': resetLiveMeeting(); break;
      case 'openFb': S.fb = true; S.fbSent = false; S.fbErr = ''; render(); break;
      case 'closeFb': case 'scrim': S.fb = false; render(); break;
      case 'rate': S.rating = +el.dataset.n; render(); break;
      case 'cat': S.cat = el.dataset.c; render(); break;
    }
  });

  root.addEventListener('submit', async (e) => {
    const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
    if (f.dataset.form === 'auth') { await submitAuth(f); return; }
    try {
    switch (f.dataset.form) {
      case 'ask': await ask(S.chatText); break;
      case 'askDash': S.view = 'assistant'; await ask(S.chatText); break;
      case 'extract': await extract(); break;
      case 'contact': saveContactFromForm(); break;
      case 'add': saveManualTask(); break;
      case 'feedback': {
        if (!S.fbText.trim()) { S.fbErr = 'Please write a suggestion first.'; render(); return; }
        S.fbSending = true; S.fbErr = ''; render();
        try { await API.sendFeedback({ rating: S.rating, category: S.cat, message: S.fbText.trim(), email: S.fbEmail.trim() || null, view: S.view, at: new Date().toISOString() }); S.fbSent = true; S.fbText = ''; S.fbEmail = ''; }
        catch (err) { S.fbErr = err.message; }
        S.fbSending = false; render(); break;
      }
    }
    } catch (error) {
      console.error('[Schedly form submit]', error);
      if (f.dataset.form === 'extract') {
        S.extracting = false;
        S.notesErr = String(error?.message || error || 'Meeting extraction could not start.').slice(0, 700);
        S.notesMsg = 'The request failed before completion. Your transcript is still available; please try again.';
        render();
      }
    }
  });

  function setNested(key, value) {
    const [rootKey, child] = key.split('.');
    if (rootKey === 'contact') { if (!S.contactEditing) S.contactEditing = {}; S.contactEditing[child] = value; }
    else if (rootKey === 'meetingForm') S.meetingForm[child] = value;
    else if (rootKey === 'add') S.add[child] = value;
    else if (rootKey === 'live') { if (!S.live) S.live = {}; S.live[child] = value; }
    else S[key] = value;
  }
  function bind(el) {
    const key = el.dataset.bind; if (!key) return;
    const val = el.type === 'checkbox' ? el.checked : el.value;
    setNested(key, val); return true;
  }
  root.addEventListener('input', (e) => {
    if (e.target.dataset.bind === 'globalSearch') { S.globalSearch = e.target.value; return; }
    if (e.target.type === 'checkbox' || e.target.tagName === 'SELECT') return;
    bind(e.target);
    const key = e.target.dataset.bind;
    if (['contactSearch', 'contactsSearch', 'addContactSearch', 'meetingContactSearch', 'notesMeetingSearch'].includes(key)) {
      clearTimeout(contactSearchTimer);
      contactSearchTimer = setTimeout(() => render(key), 120);
    }
  });
  root.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.file) { handleFile(el); return; }
    if (el.dataset.option) { S.extractOptions[el.dataset.option] = el.checked; return; }
    if (bind(el) && (el.dataset.rerender || el.dataset.bind === 'notesMid' || el.dataset.bind === 'live.source' || el.dataset.bind === 'live.mode' || el.dataset.bind === 'live.language' || el.type === 'checkbox')) { if (el.dataset.bind === 'notesMid') S.extracted = null; render(); }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); root.querySelector('[data-bind="globalSearch"]')?.focus(); }
    if (e.key === 'Escape' && S.fb) { S.fb = false; render(); }
    if (e.key === 'Enter' && e.target?.dataset?.bind === 'globalSearch') { const q = String(e.target.value || '').trim(); if (q) { S.contactsSearch = q; S.view = 'contacts'; render('contactsSearch'); } }
  });

  (async function boot() {
    // Remove legacy Schedly records left by earlier localStorage-based builds.
    try {
      localStorage.removeItem('schedly-user-data-v2');
      localStorage.removeItem('schedly-auth-session-v1');
      localStorage.removeItem('schedly-feedback');
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && key.startsWith('schedly-user-data-v2:')) localStorage.removeItem(key);
      }
    } catch (_) {}
    // Expire tab-scoped demo data when the local server has restarted.
    try {
      const info = await fetch('/api/session-info', { cache: 'no-store' }).then((r) => r.ok ? r.json() : null);
      if (info?.bootId) {
        const previousBootId = sessionStorage.getItem('schedly-server-boot-id');
        if (previousBootId && previousBootId !== info.bootId) {
          sessionStorage.removeItem('schedly-user-data-v2');
          sessionStorage.removeItem('schedly-feedback');
        }
        sessionStorage.setItem('schedly-server-boot-id', info.bootId);
      }
    } catch (_) {}
    loadData();
    const hashParams = new URLSearchParams(location.hash.slice(1));
    const hashToken = hashParams.get('access_token');
    if (hashParams.get('type') === 'recovery' && hashToken) S.authMode = 'update';
    try {
      if (hashToken && supabaseReady() && S.authMode !== 'update') {
        const c = authConfig();
        const oauthSession = { access_token: hashToken, refresh_token: hashParams.get('refresh_token'), expires_in: Number(hashParams.get('expires_in') || 3600), token_type: hashParams.get('token_type') || 'bearer' };
        const r = await fetch(`${c.supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, { headers: { apikey: c.supabaseAnonKey, Authorization: `Bearer ${hashToken}` } });
<<<<<<< HEAD
        if (r.ok) { const user = await r.json(); history.replaceState(null, '', location.pathname); await activateUser(user, oauthSession); }
      }
      const session = JSON.parse(sessionStorage.getItem(AUTH_STORE) || 'null');
      if (!S.authenticated && session?.access_token && supabaseReady()) { const c = authConfig(); const r = await fetch(`${c.supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, { headers: { apikey: c.supabaseAnonKey, Authorization: `Bearer ${session.access_token}` } }); if (r.ok) { const user = await r.json(); await activateUser(user, session); } else sessionStorage.removeItem(AUTH_STORE); }
=======
        if (r.ok) { const user = await r.json(); history.replaceState(null, '', location.pathname); activateUser(user, oauthSession); }
      }
      const session = JSON.parse(sessionStorage.getItem(AUTH_STORE) || 'null');
      if (!S.authenticated && session?.access_token && supabaseReady()) { const c = authConfig(); const r = await fetch(`${c.supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, { headers: { apikey: c.supabaseAnonKey, Authorization: `Bearer ${session.access_token}` } }); if (r.ok) { const user = await r.json(); activateUser(user, session); } else sessionStorage.removeItem(AUTH_STORE); }
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
    } catch (_) {}
    render();
    API.init().then((mode) => { S.mode = mode; if (S.authenticated) { render(); if (mode === 'live') { const n = nextMeeting(meetingsView()); if (n) ensureBrief(n.id); } } });
  })();
})();
