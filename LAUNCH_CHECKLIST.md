# Schedly production launch checklist

**Status: not production-ready for real multi-user/private data yet.** The UI and Supabase Auth entry points exist, but the current application does not persist application records in a database or enforce authenticated ownership on its Express API routes. Treat this build as a demo until the blockers below are completed and tested.

## 1. Current architecture audit

| Area | Current state | Production action |
|---|---|---|
| Email/password UI | Supabase Auth REST endpoints are called when `public/js/config.js` is configured. Sign-up, sign-in and password reset flows are present. | Configure Supabase Auth, SMTP, redirect allowlists, password policy and rate limits; test email confirmation and recovery. |
| Google sign-in | Button redirects to Supabase Auth's Google provider when Supabase config exists. | Configure Google OAuth in Google Cloud and enable the provider in Supabase. |
| Browser session | Supabase access/refresh tokens are stored in `sessionStorage`. | Prefer a reviewed server-managed, HttpOnly, Secure, SameSite cookie/session architecture for production; current JS-readable tokens are exposed to any successful same-origin XSS. |
| Application data | Contacts, meetings and tasks are stored in `sessionStorage`; they are not persisted across devices or browsers. | Add Postgres tables and migrate CRUD to authenticated database/API operations. |
| API authorization | Express endpoints such as `/api/ask`, `/api/brief`, `/api/intelligence`, `/api/extract`, `/api/live/*` and `/api/contact-sync` do not currently verify a user's Supabase token or ownership. | Verify bearer JWTs server-side and scope every record, Hindsight bank and query to the authenticated `user.id`. |
| Database isolation | No app database schema or RLS policies are present in this project. | Use Supabase Postgres with `user_id` ownership, foreign keys, constraints and Row Level Security on every private table. |
| API secrets | Groq/Gemini/Hindsight keys are read by the Node server from environment variables. | Keep them only in the hosting provider's secret environment settings. Never add them to `public/js/config.js`. |
| HTTP security | Express currently has no Helmet/security-header middleware, explicit origin policy, or authentication/API rate-limit middleware. | Add and test security headers, rate limits, upload limits and origin controls before launch. |
| Analytics/monitoring | No product analytics or error-monitoring SDK is integrated. | Add privacy-conscious analytics and server/client error monitoring with transcript/contact content redacted. |
| SEO/social preview | Basic title and description plus Open Graph title/description and Twitter card metadata are present. | Add canonical URL, a real 1200x630 `og:image`, favicon/app icons, `robots.txt` and `sitemap.xml`; test share previews after deploying. |

## 2. Recommended deployment shape

For this Node/Express application, use one Node **Web Service** (for example Render) serving both the frontend and `/api/*` routes, plus Supabase for Auth and Postgres. Do not deploy this as a static-only site because the server routes are required for AI and document processing.

Suggested Render settings:
- Runtime: Node
- Build command: `npm ci`
- Start command: `npm start`
- Health check path: `/api/health`
- Add the `.env` values individually in the provider's Environment/Secrets page. Do not commit or upload `.env` to Git.
- Add a custom domain and enable the host's managed TLS/HTTPS. Redirect HTTP to HTTPS.
- Use the `PORT` provided by the host.

## 3. Supabase email/password setup

1. Create a Supabase project and keep its project URL and publishable/anon key.
2. In Authentication → URL Configuration, set the production Site URL to the final HTTPS domain. Add exact local/staging/production callback URLs to the Redirect URLs allowlist while testing.
3. In Authentication → Providers → Email, enable email/password. Decide whether email confirmation is mandatory.
4. Configure a production SMTP provider and sender domain before inviting real users; verify SPF/DKIM/DMARC for the sending domain.
5. Set password policy, email OTP/confirmation expiry and Auth rate limits appropriate to the product.
6. In `public/js/config.js`, set only:
   - `supabaseUrl`: the project URL
   - `supabaseAnonKey`: the public publishable/anon key
7. Never place a Supabase `service_role` key, database password, Google client secret, Groq/Gemini key or Hindsight key in `public/` or any browser bundle.

## 4. Google sign-in setup

1. In Google Cloud Console, create/select a project and configure the OAuth consent screen.
2. Create an OAuth Client ID of type **Web application**.
3. Add the deployed origin (for example `https://your-domain.example`) under Authorized JavaScript origins. Add localhost only for development.
4. In Supabase → Authentication → Providers → Google, enable Google and copy the exact Supabase callback URL shown there.
5. Add that exact callback URL under Google Authorized redirect URIs. It normally resembles `https://<project-ref>.supabase.co/auth/v1/callback`; copy the value shown by your own Supabase project rather than typing a guessed one.
6. Paste the Google Client ID and Client Secret into the Supabase Google provider settings, not into the Schedly frontend or `.env` unless your server itself directly needs them.
7. In Supabase URL Configuration, allow the exact final app URL as a post-login redirect.
8. Test sign-in, sign-out, expired sessions and an account that has not previously registered.

## 5. Database and authorization work required

Create tables such as `profiles`, `contacts`, `meetings`, `meeting_notes` and `tasks`. Each user-owned table should include:
- `id` UUID primary key
- `user_id` UUID not null referencing `auth.users(id)`
- created/updated timestamps
- appropriate foreign keys (for example meeting/task contact IDs)
- constraints and indexes for `user_id`, contact IDs and dates

Enable RLS on every private table. A basic ownership policy pattern is:

```sql
alter table public.contacts enable row level security;

create policy "Users can read their own contacts"
on public.contacts for select
to authenticated
using (auth.uid() = user_id);

create policy "Users can insert their own contacts"
on public.contacts for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update their own contacts"
on public.contacts for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own contacts"
on public.contacts for delete
to authenticated
using (auth.uid() = user_id);
```

Repeat equivalent policies for meetings, notes and tasks, and enforce contact ownership when linking records. These example policies are a starting pattern, not a complete schema.

The Express API must validate the Supabase access token on every private route and derive `user_id` from the verified token—not from a user ID supplied by the browser. Apply the same tenant boundary to Hindsight bank IDs (for example include the verified user ID in the bank namespace). Until this is done, do not use this app for confidential customer or meeting data.

## 6. Security checklist

- Add Helmet and configure a Content Security Policy that explicitly permits only required origins (the app currently loads Google Fonts and calls Supabase Auth).
- Set `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`/frame protection, a restrictive `Permissions-Policy`, and HSTS only when served through HTTPS.
- Configure CORS with exact trusted origins if frontend and API are on different origins. If same-origin, avoid enabling broad `*` CORS.
- Add per-IP and per-user rate limits to login-related and expensive AI/upload endpoints.
- Validate/sanitize request bodies, enforce file type/size limits and inspect uploads before processing.
- Use parameterized database operations and RLS; do not construct SQL from user strings.
- Add CSRF protection if cookie-based sessions are introduced. Use `Secure`, `HttpOnly`, `SameSite` cookies.
- Redact secrets, tokens, transcript text, email addresses and contact details from logs and monitoring.
- Configure backups, retention/deletion workflows and incident-response contacts.

## 7. Analytics and error monitoring

Recommended approach:
- Product analytics: PostHog or an equivalent privacy-configured analytics service. Track only product events such as `meeting_note_extracted`, `task_created`, `contact_created` and feature usage. Do **not** send transcripts, contact names, emails, phone numbers or AI prompts as event properties.
- Error monitoring: Sentry (browser + Node). Enable source maps for private releases, scrub request bodies/headers, and disable recording/replay on pages containing contact or meeting data unless you have explicit consent and a reviewed data-processing agreement.
- Add uptime checks against `/api/health`, alert on elevated 5xx rates, failed AI requests and exhausted provider quotas.

## 8. Legal and public website pages

Publish and link from the footer:
- Terms of Service: legal entity/operator, eligibility, acceptable use, subscriptions/billing if any, user responsibilities, IP, warranty/liability limits, suspension/termination, governing law and contact.
- Privacy Policy: data collected, meeting audio/video/transcripts, contact data, AI processors (Groq/Gemini/Hindsight), purposes, legal basis, retention/deletion, international transfers, security, user rights and contact.
- Cookie/Tracking Notice: only if analytics/advertising or other non-essential cookies are used; implement consent where required.
- Data Processing Agreement / subprocessors list if selling to businesses.
- Contact/support and account/data deletion instructions.

Do not publish generic legal boilerplate unchanged. The correct text depends on the operating legal entity, countries served, whether recordings are captured, retention periods, AI providers and actual data flows. Have the final documents reviewed by qualified counsel for the jurisdictions you target.

## 9. Performance and release verification

- Enable compression and long-lived caching for versioned static assets; use short/no-cache for HTML and API responses.
- Resize/compress the share preview and other images; lazy-load below-the-fold imagery.
- Avoid sending meeting transcript contents to analytics.
- Test with mobile throttling, Lighthouse, keyboard navigation and screen readers.
- Test email signup/confirmation, login, Google login, reset, logout, expired token, cross-user access denial, RLS, API rate limits, large/invalid uploads, server restart and backups.
- Test link previews using the deployed URL after `og:image` is hosted publicly and returns 200.

**Go-live gate:** do not announce this as a secure multi-user production app until persistent storage, RLS, API authorization, session lifecycle, security headers/rate limits, legal pages and monitoring have been implemented and verified.
