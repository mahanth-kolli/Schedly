/* Schedly front-end config.
   mode:
     'auto' – use the live backend (/api/*) when it answers /api/health, otherwise fall back to mock data.
     'mock' – always use the in-browser sample data (works by just opening index.html).
     'live' – always call the backend.
   Never put API keys here: Hindsight and Groq keys live in the server's .env file. */
window.SCHEDLY_CONFIG = {
  mode: 'auto',
  apiBase: '',            // '' = same origin as the page. e.g. 'http://localhost:3000' if hosted elsewhere
  userName: 'there',      // used in the greeting
<<<<<<< HEAD
  supabaseUrl: 'https://shycftlwwhytkucynnby.supabase.co',
  supabaseAnonKey: 'sb_publishable_AlyJ_UfVeHb7axyQWegbwg_jqjLHWcZ'
=======
  supabaseUrl: '',        // e.g. https://YOUR_PROJECT.supabase.co (public project URL only)
  supabaseAnonKey: '',    // Supabase publishable/anon key; never put service_role keys in the browser
>>>>>>> f3a9298b642c17349f807cc6897d231b1688c1b1
};
