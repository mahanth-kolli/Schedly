# Schedly

Schedly is a meeting-memory workspace for contacts, meeting preparation, post-meeting notes, commitments and grounded AI contact history.

## What changed in this build

- **No demo/sample data ships with the app.** New workspaces start empty.
- Contacts can be **created, edited and deleted**. All fields entered during contact creation remain editable.
- Contacts, meetings and commitments are persisted in the browser so user-entered data remains available after reloads.
- **AI Contact Memory** uses a searchable contact picker instead of a contact dropdown.
- AI questions and meeting briefs receive the selected contact's stored profile, previous interaction history, meetings and commitments in addition to Hindsight recall.
- Temporary Hindsight outages no longer block the AI completely when the browser has the contact's stored history.
- Meeting Notes accepts **PDF / Word (.pdf, .doc, .docx)** transcripts and **MP4** recordings.
- PDF/Word content is converted to text before AI extraction.
- MP4 recordings are converted to speech with FFmpeg and transcribed with **Groq Whisper**.
- The extraction result includes a **meeting summary, discussion points, commitments/deadlines and follow-ups**.
- A meeting can be added directly from the **Post-meeting memory update** box.
- The extraction panel sits beside the post-meeting form on desktop, matching the supplied reference layout.
- **Voice Prep** uses browser speech recognition for voice commands and browser speech synthesis for reading the meeting brief.

## Run it

```bash
npm install
cp .env.example .env
# add GROQ_API_KEY and HINDSIGHT_BASE_URL
# add HINDSIGHT_API_KEY when using Hindsight Cloud
npm start
```

Open `http://localhost:3000`.

### Environment

- `GROQ_API_KEY` — required for AI briefs, AI Contact Memory, document extraction and MP4 transcription.
- `GROQ_MODEL` — optional, defaults to `openai/gpt-oss-120b`.
- `GROQ_FALLBACK_MODEL` — optional, defaults to `qwen/qwen3-32b`.
- `GROQ_WHISPER_MODEL` — optional, defaults to `whisper-large-v3-turbo`.
- `HINDSIGHT_BASE_URL` — use `https://api.hindsight.vectorize.io` for Hindsight Cloud or the base URL of a local Hindsight server.
- `HINDSIGHT_API_KEY` — required for Hindsight Cloud.
- `HINDSIGHT_BANK_PREFIX` — optional, defaults to `schedly`.
- `MAX_UPLOAD_MB` — optional, defaults to 100.

The server keeps API keys out of the browser.

## File processing

For Word and PDF files, the server uses system document converters (`pdftotext`, `antiword`, and `unzip`). For MP4 files it uses `ffmpeg` to extract mono 16 kHz audio before sending the audio to Groq Whisper.

On a Linux/macOS server, install the corresponding command-line tools if they are not already present. On Windows, use equivalent installations and make sure `pdftotext`, `antiword`, `unzip` and `ffmpeg` are available on `PATH`.

The browser only stores the user's contact/meeting/task workspace locally. Meeting memory is also mirrored to Hindsight when the live server is configured.

## Privacy / recording

The app requires an explicit consent checkbox before an MP4 recording is uploaded for transcription. The recording is processed on the configured server and is not stored as a permanent uploaded file by Schedly; the temporary server file is removed after transcription.

## Notes

`npm run seed` is intentionally a no-op because this release does not include sample/demo people or meetings.


## Troubleshooting: `ERR_MODULE_NOT_FOUND` for `dotenv`

If Node reports `Cannot find package 'dotenv'`, install the project dependencies from the folder containing `package.json`:

```powershell
npm install
npm start
```

The server now also loads `.env` using Node's built-in file APIs, so the `dotenv` import itself is no longer required. The other packages (Express, Multer and Groq SDK) still must be installed with `npm install`. Make sure you run commands from the project folder that contains `package.json`, not its parent folder.


## Live Meeting Intelligence

Meeting Notes includes a **Live Meeting Intelligence** panel for near-real-time transcription and incremental analysis while a meeting is in progress.

1. Create/select the meeting and contact in Meeting Notes.
2. Confirm that everyone has consented to audio capture using the consent checkbox.
3. Choose an audio source: **Laptop / room microphone**, **Shared browser tab audio**, or **Microphone + shared tab audio**.
4. Click **Start live analysis**. Schedly records short chunks, transcribes them with Groq Whisper, and incrementally identifies discussion points, decisions, action items and open questions.
5. Pause/resume as needed. Click **Stop & prepare notes**, review the transcript and analysis, then choose **Extract final notes & save memory** to consolidate the notes and persist the final meeting memory.

### Live audio requirements and limitations

- Run Schedly through its Node server (`npm install`, then `npm start`) and open `http://localhost:3000`. Microphone and screen/tab capture generally require HTTPS or localhost; opening `public/index.html` as a `file://` URL is not supported for live capture.
- Configure `GROQ_API_KEY` in `.env`. `GROQ_WHISPER_MODEL` controls transcription; `GROQ_MODEL` and `GROQ_FALLBACK_MODEL` control incremental analysis. Configure `HINDSIGHT_BASE_URL` and `HINDSIGHT_API_KEY` to retain final memories in Hindsight.
- Chrome/Edge are recommended. Microphone capture requires browser microphone permission. Shared-tab capture uses the browser's share picker; choose a tab and enable **Share tab audio**. Desktop/system audio capture depends on browser, operating system and what the user chooses to share. If no shared audio track is offered, use the microphone source.
- Mixed mode asks for tab/screen sharing and microphone permission separately and mixes their audio tracks locally in the browser.
- Audio is sent in short chunks to the configured Schedly server and Groq for transcription. This is near-real-time, not zero-latency; each chunk may take several seconds to transcribe and analyse. Very short/silent chunks may produce no text.
- Consent must be obtained from all participants where required by law or policy. Schedly does not silently start recording. Stop sharing or revoke browser permission to end capture.
- The live transcript remains in the current browser session until the user saves final notes. The final save uses the existing `/api/extract` flow and can retain a consolidated meeting memory in Hindsight. Do not rely on live AI extraction as a verbatim or legally authoritative transcript; review names, owners and deadlines before saving.

Live API endpoints:

- `POST /api/live/transcribe-chunk` — transcribes one short browser audio chunk with Groq Whisper.
- `POST /api/live/analyze` — incrementally extracts key points, decisions, action items and open questions from the latest transcript segment.
- `POST /api/extract` — consolidates the final transcript and saves the final memory when configured.


## Troubleshooting: API keys show as MISSING

The `.env` loader parses one `KEY=value` assignment per line. After editing `.env`, stop and restart the server (`Ctrl+C`, then `npm run dev`). Never paste API keys into chat or screenshots.

Required for Groq-powered features:

```env
GROQ_API_KEY=your_new_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
GROQ_FALLBACK_MODEL=qwen/qwen3-32b
GROQ_WHISPER_MODEL=whisper-large-v3-turbo
```

For Hindsight memory, also set a valid service URL. For Hindsight Cloud, use the base URL from your Hindsight dashboard and its API key:

```env
HINDSIGHT_BASE_URL=https://api.hindsight.vectorize.io
HINDSIGHT_API_KEY=your_hindsight_api_key
```

Do not include surrounding placeholder brackets. If you only configure Groq, AI generation/transcription can work, but persistent Hindsight memory remains unavailable.


## Live transcription chunk handling

Live audio is segmented by rotating `MediaRecorder` every 12 seconds. Each segment is finalized as its own media file before it is sent to Groq Whisper. This avoids sending arbitrary `dataavailable` fragments that may lack a WebM/MP4 container header and can trigger Groq's `invalid_media_file` response. Analysis is queued after each successfully transcribed segment. Short silence segments may return an empty transcript and are skipped.


## Live Meeting Intelligence: screen analysis and transcription language

Live Meeting Intelligence now asks what to capture before starting:

- **Both screen and audio**: share a screen/tab and capture the selected audio source.
- **Screen only**: periodically sends JPEG snapshots of the shared screen to Groq's vision model to read visible slide/document/code text and extract meeting-relevant points.
- **Audio only**: transcribes the selected microphone or shared-tab audio source.

The screen is sampled about every 8 seconds while live capture is running. Frames are sent to the configured Groq vision model for analysis; the app does not save a screen-video recording. Do not share passwords, private messages, confidential information, or screens you are not authorized to share. Use the browser share picker to select the intended screen/tab and stop sharing when finished.

Set `GROQ_VISION_MODEL` in `.env` if your Groq account uses a different available vision-capable model. The default is `meta-llama/llama-4-scout-17b-16e-instruct`.

Transcription language defaults to **Auto-detect**. If the audio contains multiple languages, strong background noise, or short utterances, automatic detection may be imperfect; choose a specific language (for example, English) in the language selector to force that language for Whisper transcription. Chunk transcription is near-real-time and may take several seconds.

Browser capture requires a current Chrome/Edge browser and localhost or HTTPS. Screen capture always requires an explicit browser share-picker action. For screen+audio, choose the desired audio source too; shared-tab audio requires enabling the browser's “Share tab audio” option. In-person audio uses the microphone permission. Follow applicable recording and screen-sharing consent requirements.


## Fix: Live Meeting Intelligence selectors

The live mode, audio source, and transcription language controls now write to `S.live` correctly. Previously the generic form binder stored dotted keys such as `S['live.mode']` instead of updating `S.live.mode`, so rerendering reset the dropdown to its old value. Select a value before starting; the selected mode/language should remain visible and be used by the capture/transcription flow.


## Fix: screen analysis API exposure

The browser API now exposes `analyzeScreenFrame()` to the Live Meeting Intelligence UI. Previously the server-side API helper existed but was not exported on `window.SchedlyAPI`, so screen capture failed with `API.analyzeScreenFrame is not a function`. Screen analysis requires the server to be reachable and `GROQ_API_KEY` configured.


## Screen analysis model update (October 2026)

Groq retired `meta-llama/llama-4-scout-17b-16e-instruct` in July 2026. Screen analysis now defaults to `qwen/qwen3.8-27b`. If your existing `.env` still has the retired model ID, the server automatically substitutes the current default. You can also set:

```env
GROQ_VISION_MODEL=qwen/qwen3.8-27b
```

After editing `.env`, stop the server with Ctrl+C and restart it. See the current [Groq vision documentation](https://console.groq.com/docs/vision) for supported models.

## Authentication UI (Supabase)

The browser app now starts at a branded sign-in screen with sign-up, password recovery, Google OAuth, and an explicit demo-workspace option. To use real authentication:

1. Create/open a project at https://supabase.com and open **Project Settings → API**.
2. Copy the Project URL and the publishable/anon key (never use a `service_role` key in frontend code).
3. Set `supabaseUrl` and `supabaseAnonKey` in `public/js/config.js`.
4. In **Authentication → URL Configuration**, set the app's deployed URL as the Site URL and add local/deployed callback URLs to Redirect URLs.
5. For Google login, enable Google under **Authentication → Providers** and configure the OAuth client credentials and callback URL shown by Supabase.
6. Test sign-up, email confirmation, sign-in, sign-out, password reset, and Google sign-in on the deployed URL as well as localhost.

**Important data-isolation note:** this UI scopes the browser's local workspace cache by authenticated user ID, but the existing Schedly contact/meeting/task APIs and localStorage data model are not thereby made securely multi-tenant. Before using real customer data, enforce Supabase Auth and Row-Level Security for all private database tables and authorize backend API requests using verified user tokens. Demo mode is for exploring sample data only; it is not authentication.

## UI refresh (October 2026)

The workspace shell now uses a persistent left sidebar on desktop, with Dashboard, Contacts, Meeting Prep, Task Tracker, AI Contact Memory, and Meeting Notes navigation. On smaller screens, navigation becomes a compact bottom bar. The workspace header includes global contact search (type a query and press Enter, or use Ctrl/Cmd+K to focus it), task alerts, voice prep, and account controls. The dashboard adds clickable KPI cards for upcoming meetings, pending work, overdue commitments, and contacts.

The UI is intentionally kept on Schedly's existing cream, ink, and terracotta palette. Existing view and action handlers are reused so the refreshed navigation continues to call the same application functionality.

## UI/UX refresh (October 2026)

The latest UI pass keeps the Schedly cream, espresso, and terracotta visual identity and applies a consistent card system across the workspace. It includes the persistent sidebar navigation, workspace search header, responsive mobile navigation, upgraded dashboard statistic cards, a recent-activity panel, clearer card hierarchy, and a lightweight workspace footer. Existing contact, meeting preparation, task tracking, AI contact memory, meeting notes, and authentication flows remain in the application.

To run locally, install dependencies with `npm install`, then start the server with `npm start`. Configure the values in `public/js/config.js` and/or environment variables as described above before testing live authentication or AI integrations. Demo mode is intended for UI exploration; it is not a substitute for verifying server-side authorization and database row-level security before handling real user data.


## AI meeting-note summarization

Meeting Notes uses the server-side AI provider to summarize and extract structured outcomes; it no longer falls back to sentence-splitting the transcript when no API is configured. Add either `GEMINI_API_KEY` (Google AI Studio) or `GROQ_API_KEY` to `.env`, then restart with `npm start`. Set `AI_PROVIDER=gemini` to use Gemini for text tasks, `AI_PROVIDER=groq` to use Groq, or `AI_PROVIDER=auto` to prefer Groq and fall back to Gemini. Groq remains required for the current audio transcription and screen-analysis endpoints. Check `/api/health` to see which providers are configured. Free-tier model access and quotas can change; do not put API keys in frontend files.


## Recent UI and workflow fixes
- Contact profile headers show the name, role and company only; email and phone remain in Contact Details under Overview.
- New contact phone fields use an instructional placeholder and validate exactly 10 digits.
- Contact commitments use stable description, due-date and status columns.
- Manual tasks can be saved with only a task description; contact, priority and due date are optional (priority defaults to Medium). Tasks without a linked contact remain visible in the tracker.
- Meeting Notes opens without a previously selected meeting. Choose a meeting manually each time before extracting notes.


## AI relationship intelligence
The Contacts → Overview screen includes **Analyse contact**. With `GEMINI_API_KEY` or `GROQ_API_KEY` configured on the server, it can generate a grounded relationship summary, changes and risks, next-meeting agenda, suggested questions, conversation insights, follow-up email draft, knowledge links, and explicit commitments from the contact's stored history. AI output is advisory: review dates, owners and commitments before acting on them. No AI feature can infer facts that were not present in the saved meeting context.

Live Meeting Intelligence layout now uses responsive two-column controls and transcript/insight panels, collapsing to one column on smaller screens. Contact overview panels size to their content, and the separate duplicate preferences card has been removed.


## Latest reliability fixes
- Contact overview uses content-first masonry columns so short cards do not leave large empty grid cells.
- Contact AI Relationship Intelligence now calls the implemented `/api/intelligence` server method and displays actionable errors/empty-history guidance.
- Saving reviewed Meeting Notes creates deduplicated Task Tracker items from the extracted commitments. The Save notes & create tasks button is the user approval step.
- PDF reading and MP4 transcription can use Gemini multimodal processing directly, avoiding Windows-only `pdftotext`/`ffmpeg` command dependencies. DOCX text is extracted with Node's built-in ZIP support. Files processed inline must be 18 MB or smaller.
- The API client now recognises a running backend independently of whether an AI key is configured, so upload routes can return their specific setup errors instead of silently falling back to mock mode.

For PDF/MP4 Gemini processing, configure `GEMINI_API_KEY` in `.env`. For live microphone transcription and live screen analysis, configure `GROQ_API_KEY` as well. Restart with `npm start` after changing `.env`.


### Demo workspace data lifetime

Demo workspace contacts, meetings, tasks, and feedback are stored in `sessionStorage`, not `localStorage`. They are isolated to the current browser tab, survive reloads during the same server run, and are cleared when the tab is closed. The server exposes a per-start boot ID; when the app is reloaded after the local server restarts, demo data from the previous run is cleared. No demo workspace records are written to the server database or disk by this change.


## Meeting Notes extraction reliability patch

- The browser now treats the AI service as ready only when `/api/health` confirms a configured text-AI provider; a reachable server without an AI key is no longer mistaken for a ready AI service.
- Meeting extraction validates contact, meeting and source text, enforces a 60,000-character limit, validates the AI response, and displays a safe actionable error if extraction fails.
- The health endpoint reports separate capability flags. PDF and legacy `.doc` reading require `GEMINI_API_KEY`; `.docx` is parsed by the server. MP4 transcription requires Groq or Gemini. Live audio/screen analysis requires Groq.
- After changing `.env`, restart the server and reload the page. Confirm `/api/health` reports `ok: true` and `capabilities.meetingExtraction: true`.

### Manual Meeting Notes smoke test

1. Configure `GROQ_API_KEY` or `GEMINI_API_KEY`, restart the server, and open the app from the same server origin.
2. Create a contact and a meeting linked to that contact.
3. Paste a short transcript, keep at least one extraction category selected, and click **Extract & Review**.
4. Confirm summary/discussion/commitments appear in the review panel. Review before saving.
5. Repeat with `.docx`. For PDF, configure `GEMINI_API_KEY`. For MP4, tick the consent checkbox and configure Groq or Gemini.
6. Test with AI keys absent; the app should now identify that AI extraction is not configured rather than silently treating the server as AI-ready.

## Authentication and multi-user deployment status

The existing app includes a Supabase Auth browser integration for registration, login, password recovery and logout. However, application API routes do not yet verify authenticated identities or enforce Admin/Manager/User roles. Contacts, meetings and tasks remain in browser `sessionStorage`, not a shared database. Therefore this build is **not yet a production multi-user system** and must not be represented as one.

Before production deployment, configure a Supabase project and implement server-side access-token verification on protected routes, trusted server-managed roles (for example in Supabase `app_metadata`), Postgres tables and row-level security for user-owned data, migration of contacts/meetings/tasks from browser storage, authentication rate limits, explicit CORS origins, HTTPS and secure session handling. Keep any Supabase service-role key exclusively in server environment variables; never put it in `public/js/config.js`. The final SQL schema and RLS policies must be reviewed against the intended tenant and role model before real users are onboarded.


## Task Tracker, Meeting Notes and screen-analysis fixes

- Manual task creation now has an explicit delegated **Save task** action and a shared validation/save routine. Keyboard form submission uses the same routine.
- Manual tasks are inserted into the active workspace state, persisted to the current tab's `sessionStorage`, and immediately re-rendered.
- Meeting Notes extraction remains a review-first workflow: paste text or upload/read a supported document / transcribe an MP4, click **Extract & Review**, review the AI result, then click **Save notes & create tasks**. The save step adds a contact-history entry, updates contact discussion points, creates non-duplicate approved commitment tasks, and syncs the contact to Hindsight when configured.
- Groq screen analysis now requests at most 800 completion tokens instead of 1,200. The attached 429 error reported a 1,000 output-tokens-per-minute cap and a request estimated at 1,097 tokens; the request budget exceeded that service-tier limit. This is a Groq quota/rate-limit response, not a JavaScript syntax error. The UI now receives a clearer rate-limit message.
- Restart the server after replacing the project files. If Groq still returns 429, wait for the quota window to reset or use a service tier with a higher output-token allowance.


## Follow-up fixes: date validation and review-first extraction

- Fixed the manual task due-date validator. The earlier regular expression had an extra escaped backslash, so valid browser date values such as `2026-12-18` were rejected. The validator now accepts the native `YYYY-MM-DD` value and verifies it is a real calendar date.
- The date input's minimum date now uses the user's local calendar date rather than UTC, avoiding timezone rollover.
- **Extract & Review** now has a direct delegated click handler instead of relying only on form submission. The notes textarea label markup was also corrected.
- Extraction verifies that the selected meeting has a valid contact and that at least one usable AI result exists. Errors are shown in the Meeting Notes panel.
- AI extraction no longer writes to Hindsight before review. The approved content is synced after the user clicks **Save notes & create tasks**, through the existing contact-sync route. If Hindsight is not configured or unavailable, the app explicitly reports that the notes remain in the local workspace/contact history.


## December 2026 follow-up: Meeting Prep, task dates and manual transcript

- Meeting Prep's **Add meeting details** control now opens an inline form on the Meeting Prep screen. Saving a meeting keeps the user in Meeting Prep and selects the newly created meeting; it no longer navigates to Meeting Notes.
- Meeting Notes now selects the first available meeting automatically when entering the page (or falls back to the first meeting if the previously selected ID is stale). If no meeting exists, the meeting-details form is opened so a transcript can be linked before extraction.
- Manual task date parsing now accepts both native ISO values (`YYYY-MM-DD`) and day-first displayed values (`DD-MM-YYYY`), then stores a normalized ISO date. It validates the actual calendar date without UTC timezone conversion.
- Manual transcript text is retained in the bound notes field and sent to `/api/extract` after selecting a meeting/contact. AI analysis still requires `GROQ_API_KEY` or `GEMINI_API_KEY`; when the server health endpoint says AI is not configured, extraction returns a clear setup error rather than silently doing nothing.
- PDF and Word uploads are read first; after text is populated, click **Extract & Review** to run AI analysis. MP4 uploads require the consent checkbox and a configured transcription provider.


## Meeting Notes extraction reliability follow-up

- Extract & Review now uses exactly one submission path: the form submit listener. The delegated click action was removed to prevent duplicate/concurrent requests.
- Extraction has an in-flight guard to prevent repeated submissions.
- Groq extraction completion budget is capped at 800 tokens to fit accounts with a 1,000 output-token/minute limit.
- Provider failures (including HTTP 429) are returned as a visible, bounded error in Meeting Notes; server logs retain diagnostic status/code/message. Key-like strings are redacted from returned errors.
- API requests use `cache: no-store`, and frontend script URLs are versioned to prevent stale cached JavaScript.


## Critical Meeting Notes submit-handler correction

The last packaged build had a regression: the Extract & Review button submitted the `data-form="extract"` form, but the delegated `submit` switch did not contain a `case 'extract'`. Therefore the extraction function was never invoked. This release restores `case 'extract': await extract(); break;`, adds a defensive submit-level error display, and bumps frontend asset versions to prevent stale browser code.


## December 17, 2026: direct Meeting Notes click action

The latest recording showed the Extract & Review button being clicked while the page remained unchanged. The previous release still depended on the delegated form-submit event. This release switches the control to a direct delegated click action (`data-action="extract"`) and routes that action to `extract()` in the click handler. The submit handler remains for other forms. The extraction function immediately renders an analysis-started status, then calls `/api/extract`. After the AI response, it displays a review panel and waits for the user to explicitly click **Save notes & create tasks**.


## December 17, 2026: responsive layout and AI output readability

- Mobile bottom navigation now uses a six-column grid with consistent icon/label alignment, safe-area padding, bounded labels and a fixed height. The workspace content reserves room for the bottom navigation.
- Dashboard commitment counts use a dedicated two-column metrics layout, keeping Pending and Overdue side by side on phones and desktop.
- AI Relationship Intelligence Changes & risks entries now render object-shaped model responses as their human-readable description/text/title rather than displaying JavaScript object serialization.
- Contact Important discussion points and Interaction history now occupy separate full-width sections stacked vertically on desktop and mobile; the discussion list no longer shares a narrow column.
- Frontend stylesheet and app script URLs are cache-busted.


## December 17, 2026: navigation and launch-readiness notes

### Navigation refresh
- Desktop retains a persistent left navigation panel.
- Mobile uses an off-canvas left drawer opened by the header menu control; it closes from a navigation choice, backdrop tap, or Escape.
- The Schedly logo/wordmark is visible in the mobile header.
- The mobile bottom navigation has been removed.

### Before public production launch
This repository is not yet production-ready for private multi-user data. Supabase Auth UI calls Supabase Auth directly, but application records are still held in browser sessionStorage and the Express API routes do not enforce authenticated user ownership. Configure a persistent database (for example Supabase Postgres), add per-user ownership columns and Row Level Security policies, and verify every API request's bearer token and user ownership before exposing real user data. Do not rely on hiding UI elements for authorization.

The browser config may contain only the Supabase project URL and publishable/anon key. Keep Groq, Gemini, Hindsight and feedback admin secrets in server environment variables. Deploy the Express server behind HTTPS, add security headers, explicit CORS/origin policy if cross-origin, authentication/API rate limits, upload validation and monitoring before production.


See [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) for the production readiness audit, Supabase email/Google setup, deployment steps and security go-live checklist.
<<<<<<< HEAD


## Supabase production integration (December 2026)

### Database migration
After the original RLS schema migration has been applied, run `Schedly_Workspace_Persistence_Migration.sql` in Supabase SQL Editor. This adds an RLS-protected `workspace_snapshots` table for the current app data model. Existing demo/sessionStorage data is not imported.

### Environment
Set these variables in Render (and in local `.env` for development):
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` (the publishable/anon key, never the service-role key)

Set the same public project URL and publishable/anon key in `public/js/config.js`: `supabaseUrl` and `supabaseAnonKey`. The browser key is intentionally public. All privileged AI/Hindsight credentials remain server-side.

### Authenticated persistence
Registered-user data is loaded from and saved to `/api/workspace-data`. The Express server verifies the Supabase access token using Supabase Auth, then uses the user's token against PostgREST. The `workspace_snapshots` RLS policy limits reads and writes to `auth.uid() = user_id`. Demo workspace data remains tab-scoped sessionStorage and is never uploaded.

### Deployment
Push the changed files to the GitHub `main` branch. Render should redeploy automatically. Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` to Render Environment. Confirm `/api/health` returns healthy, then test with two different accounts before real customer use.

### Scope and limitations
This update adds authenticated snapshot persistence and user-scoped Hindsight bank IDs. The existing normalized `profiles`, `contacts`, `meetings`, `meeting_notes`, `tasks`, and `contact_interactions` tables remain available for a later normalized migration; the current frontend's full state is stored in the RLS-protected JSONB workspace snapshot to preserve its existing object model. Admin/Manager team sharing is not implemented; user data is private per account. Do not grant admin role until an operator identity has been verified.
=======
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
