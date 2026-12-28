/* 3C-Solo-Card-Showcase/admin/supabaseAPI.js */
/**
 * 3C Card Showcase — Supabase API
 * ─────────────────────────────────────────────────────
 * Built by Claude (Anthropic) × Chef Anica · 3C Thread To Success
 *
 * Table: card_showcases
 * Columns:
 *   id, showcase_slug, title, cards (jsonb),
 *   cover_url, ambient_music_url, ambient_volume_level,
 *   showcase_url, r2_key (the JSON file's path in R2), created_at, updated_at
 *
 * The database holds text and addresses only. Images, videos and audio are
 * stored in Cloudflare R2 through the Worker.
 */

/* ── CONNECTION ─────────────────────────────────────── */
const SUPABASE_URL = window.APP_CONFIG.SUPABASE_URL;
const SUPABASE_KEY = window.APP_CONFIG.SUPABASE_ANON_KEY;

// This app keeps its own session name (storageKey): all of Chef's GitHub Pages
// apps share one address (anica-blip.github.io). auth-guard.js and login.html
// use the same name.
// window.supabase comes from js/supabase.min.js, loaded by each admin page.
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: 'sb-3c-card-showcase-login',
  },
});

/* ── Headers for owner-only Worker calls ────────────── */
/*
  The Worker only saves, deletes and uploads for the owner. Every such call
  sends the current sign-in token. Reading a showcase needs no token.
*/
export async function authHeaders(extra = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data && data.session && data.session.access_token;
  return token ? { ...extra, Authorization: `Bearer ${token}` } : { ...extra };
}

/* ── Fetch all showcases ────────────────────────────── */
export async function fetchAllShowcases() {
  const { data, error } = await supabase
    .from('card_showcases')
    .select('showcase_slug, title, showcase_url, created_at')
    .order('id', { ascending: false });

  // null means "could not load", which is not the same as "no showcases"
  if (error) { console.error('supabaseAPI.fetchAllShowcases:', error.message); return null; }
  return data || [];
}

/* ── Generate next slug ─────────────────────────────── */
export function generateNextSlug(archive) {
  const used = archive.map(s => {
    const m = s.showcase_slug.match(/^showcase\.(\d+)$/);
    return m ? parseInt(m[1]) : null;
  }).filter(n => n !== null);

  let n = 1;
  while (used.includes(n)) n++;
  return `showcase.${String(n).padStart(2, '0')}`;
}

/* ── Save showcase ──────────────────────────────────── */
/*
  A new showcase is inserted, so the database refuses a number that is already
  taken. Only an edit may overwrite.
*/
/*
  row shape:
  {
    showcase_slug:    'showcase.01',
    title:            'Quote Cards',
    cards:            [...],
    cover_url:        'https://...',
    ambient_music_url:'https://...',
    showcase_url:     'https://anica-blip.github.io/3C-Solo-Card-Showcase/landing.html?showcase=showcase.01',
    r2_key:           'CardShowcase/showcase.01/showcase.json',
  }
*/
export async function saveShowcase(row, isNew) {
  const values = [{ ...row, updated_at: new Date().toISOString() }];
  const table  = supabase.from('card_showcases');
  const query  = isNew
    ? table.insert(values)
    : table.upsert(values, { onConflict: 'showcase_slug' });
  const { data, error } = await query.select();

  if (error) console.error('supabaseAPI.saveShowcase:', error.message);
  return { data, error };
}

/* ── Update cover URL only (used by landing-upload) ─── */
// Keeps Supabase in sync when the cover is replaced via the landing upload tool
// without going through the full builder save flow.
export async function updateShowcaseCoverUrl(slug, coverUrl) {
  const { error } = await supabase
    .from('card_showcases')
    .update({ cover_url: coverUrl, updated_at: new Date().toISOString() })
    .eq('showcase_slug', slug);

  if (error) console.error('supabaseAPI.updateShowcaseCoverUrl:', error.message);
  return { error };
}

/* ── Delete showcase ────────────────────────────────── */
export async function deleteShowcase(slug) {
  const { data, error } = await supabase
    .from('card_showcases')
    .delete()
    .eq('showcase_slug', slug)
    .select('showcase_slug');

  // The database can refuse without an error, so check a row really went
  const failure = error || (data && data.length ? null : new Error('Nothing was removed'));
  if (failure) console.error('supabaseAPI.deleteShowcase:', failure.message);
  return { error: failure };
}

/* ── Load single showcase for editing ──────────────── */
export async function loadShowcase(slug) {
  const { data, error } = await supabase
    .from('card_showcases')
    .select('*')
    .eq('showcase_slug', slug)
    .single();

  if (error) console.error('supabaseAPI.loadShowcase:', error.message);
  return { data, error };
}
