<!-- 3C-Solo-Card-Showcase/SETUP.md -->
# SETUP — 3C Card Showcase

**Designed and Built with ❤️ by Claude (Anthropic) × Chef Anica · 3C Thread To Success™ Cooking Lab** 🧪👨‍🍳

> Living document. It must match the code.

---

## 1. What it is

Repository: `Anica-blip/3C-Solo-Card-Showcase` (`main` branch).

A cinematic card viewer. Each showcase is a set of cards (images or short videos), an optional cover image and optional ambient music, shown one card at a time. The owner builds a showcase; the public only views it.

| Layer | Tool | Purpose |
|---|---|---|
| Hosting | GitHub Pages | Serves the admin, the landing page and the viewer |
| Files | Cloudflare R2 (`3c-library-files`, folder `CardShowcase/`) | Every image, video and audio file, and the showcase JSON |
| API | Cloudflare Worker `3c-card-showcase` | Reads and writes R2 |
| Sign-in | Supabase Auth, GitHub provider (PKCE) | Owner-only admin |
| Database | Supabase table `card_showcases` | Text and addresses only: no files are stored in the database |

---

## 2. Addresses

```
Admin login:    https://anica-blip.github.io/3C-Solo-Card-Showcase/login.html
Admin builder:  https://anica-blip.github.io/3C-Solo-Card-Showcase/admin/index.html
Cover upload:   https://anica-blip.github.io/3C-Solo-Card-Showcase/admin/landing-upload.html
Shared URL:     https://anica-blip.github.io/3C-Solo-Card-Showcase/landing.html?showcase={slug}
Worker:         https://3c-card-showcase.3c-innertherapy.workers.dev
Public files:   https://files.3c-public-library.org/CardShowcase/{slug}/…
```

`admin/config.js` holds the public addresses the admin uses (Supabase address and anon key, Worker address, shared URL).

---

## 3. External services

| Service | Used for |
|---|---|
| GitHub | Repository, GitHub Pages hosting, sign-in |
| Supabase | Sign-in and the `card_showcases` table |
| Cloudflare | Worker and R2 bucket |

Nothing is loaded from public code or font networks. The Supabase browser library is `js/supabase.min.js` (version 2.121.0, MIT licence). The fonts are Open Sans and Open Sauce Sans in `fonts/` (SIL Open Font License).

### R2 folders

```
3c-library-files/
└── CardShowcase/
    └── showcase.01/
        ├── showcase.json        ← saved by the Worker on Save Showcase
        ├── cover.{ext}          ← PUT /cover
        ├── ambient.{ext}        ← PUT /music
        ├── card-001-{time}.{ext}← PUT /card (one file per card)
        └── ...
```

Public files are served from `https://files.3c-public-library.org/CardShowcase/{slug}/…`.

---

## 4. Supabase

**Project:** "Aurion 3C Mascot" — `cgxjqsbrditbteqhdyus.supabase.co` (shared with other 3C apps).

```sql
create table card_showcases (
  id                   bigint generated always as identity primary key,
  showcase_slug        text unique not null,
  title                text not null,
  cards                jsonb default '[]'::jsonb,
  cover_url            text,
  ambient_music_url    text,
  ambient_volume_level smallint not null default 5 check (ambient_volume_level between 0 and 5),
  showcase_url         text,
  r2_key               text,
  created_at           timestamptz default now(),
  updated_at           timestamptz default now()
);
```

`r2_key` holds the path of the showcase's JSON file in R2 (`CardShowcase/{slug}/showcase.json`). It is a record: the app and the Worker work the path out from the slug. Kept by Chef's decision (28 Dec 2026).

**Row level security is ON.**

| Policy | Applies to | Rule |
|---|---|---|
| `card_showcases_select_anon_authenticated` | visitors and signed-in users, SELECT | everyone can read |
| `card_showcases_owner_write` | signed-in users, ALL (insert, update, delete) | `public.is_owner()` |

**Never disable row level security on this table.**

Changes to the table are saved in `supabase/migrations/`, each with its rollback in `supabase/migrations/rollback/`. Where a file shows `<owner email>`, the address is deliberately left out of this repository.

---

## 5. Worker

This Worker is deployed by **pasting `worker.js` into the Cloudflare dashboard editor**:
Workers & Pages → `3c-card-showcase` → **Edit code** → replace everything → **Deploy**.
Every version in its Deployments list carries the **Dashboard** badge. **Never deploy it with Wrangler**; the two methods are never mixed (a Wrangler deploy replaces what the dashboard holds). `wrangler.toml` in this repo only records the live settings.

- **R2 binding:** `SHOWCASE_BUCKET` → `3c-library-files` (set in the dashboard: Settings → Bindings).
- **Variables and secrets:** none. If any appear under Settings → Variables and Secrets, remove them.
- **workers.dev address:** Production on (the admin and the public pages call it); Preview off.
- **Observability:** off. `wrangler.toml` records `enabled = false`; the live switch is under the Worker's Settings → Observability.

### Worker routes

| Method | Route | Who | Purpose |
|---|---|---|---|
| GET | `/showcase/:slug` | Public | Fetch the showcase JSON from R2 |
| PUT | `/showcase/:slug` | Owner only | Save the showcase JSON to R2 |
| DELETE | `/showcase/:slug` | Owner only | Delete the showcase JSON from R2 |
| PUT | `/card/:slug/:filename` | Owner only | Save a card image or video |
| PUT | `/cover/:slug` | Owner only | Save the cover image (`X-File-Extension` header) |
| PUT | `/music/:slug` | Owner only | Save the ambient audio (`X-File-Extension` header) |

**Headers:** `Authorization: Bearer <token>` on every owner route; `Content-Type`; `X-File-Extension` on cover and music.

**Answers:** 401 no/invalid sign-in · 403 not the owner or wrong website · 404 unknown address or missing showcase · 405 wrong method · 413 too large · 415 file type not allowed · 503 owner check unavailable · generic "Server error" for anything unexpected (details go to the Worker log, never to the visitor).

**Limits (enforced by the Worker):**
- Showcase JSON: a JSON object, up to 1 MB.
- Cover: png, jpg, jpeg, gif, webp.
- Music: mp3, ogg, wav.
- Card: png, jpg, jpeg, gif, webp, mp4, webm, mov.
- Up to 90 MB per file; empty files are refused.
- Showcase slugs and file names must be safe names (letters, numbers, dot, dash, underscore).

---

## 6. Login

- **Providers:** GitHub enabled.
- **URL Configuration → Redirect URLs:** must include `https://anica-blip.github.io/3C-Solo-Card-Showcase/**` (capital letters as written: the repository name is part of the address).
- **Sessions:** "Time-box user sessions" and "Inactivity timeout" must stay **empty**, otherwise they bring back a fixed lock-out.

**How the admin signs in:**
- `login.html` → GitHub through Supabase (PKCE). Own session name `sb-3c-card-showcase-login` (all of Chef's GitHub Pages apps share one address, so each app needs its own name). `auth-guard.js` and `admin/supabaseAPI.js` use the same name.
- `auth-guard.js` hides every admin page until the owner check (`is_owner`) passes. No session → sent to `login.html`. Signed in but not the owner → signed out with a notice. If the owner check cannot be made (for example no network), nobody is signed out.
- After sign-in, the page you came from is opened again, but only if it is inside this app; any other address falls back to the admin page.
- GitHub returns to `https://anica-blip.github.io/3C-Solo-Card-Showcase/login.html`.

### Who can do what

| Part | Who can do what |
|---|---|
| Public pages (`landing.html`, `public/index.html`) | Anyone can view. They only read `GET /showcase/:slug`. |
| Admin pages | Hidden until the owner is signed in with GitHub through Supabase. A signed-in account that is not the owner is signed out with a notice. |
| Worker write routes (save, delete, upload) | Owner only. Every call must carry the sign-in token; the Worker asks Supabase's `is_owner()` function and refuses anything but `true` (401 no/invalid sign-in, 403 not the owner, 503 if the check cannot be made). |
| Worker origin | Owner routes are refused for any website other than `https://anica-blip.github.io`. |
| Supabase table `card_showcases` | Row level security on; public read; writes only by the owner. |
| Secrets | None. The Worker has no variables and no secrets; the Supabase address and anon key are public by design. |

Sessions refresh themselves. There is no fixed-length session and no lock-out after a set number of days.

---

## 7. Deploy and live check

- **Pages:** `main` branch, root `/`. A push publishes the site.
- **Worker:** only when `worker.js` changes, by dashboard paste (section 5).

- To check how a Worker was deployed, open its **Deployments** tab and read the coloured badge (**Dashboard** or **Wrangler**). The italic words "Manually deployed" appear for both and say nothing about the method.
- After a deploy, an unsigned `DELETE` on a name that does not exist must answer **401**:
  in the browser Console, `fetch('https://3c-card-showcase.3c-innertherapy.workers.dev/showcase/zz-check',{method:'DELETE'}).then(r=>console.log(r.status))`

### Admin workflow

1. Open the admin builder → sign in with GitHub if asked.
2. New showcase → the lowest free number (`showcase.01`, `showcase.02` …) is chosen automatically. It is checked again against the database at the moment of saving, and a new showcase is **inserted**, so it can never overwrite an existing one. Only **Edit** then **Save** overwrites. A number becomes free only when its showcase is deleted. If the archive cannot be loaded, saving is refused.
3. Enter a title; add cards (image or video; shape rectangle, square or circle); optionally a cover image, ambient music and a volume level.
4. **Save Showcase**. In this order the admin sends, with the sign-in token:
   card files → cover → music → the showcase JSON to R2 through the Worker, then the registry row to Supabase. The shareable URL is shown at the end.
5. `admin/landing-upload.html` replaces the cover image of a saved showcase on its own (it updates the JSON in R2 and the Supabase row).
6. **Delete** removes the database row first, then the showcase JSON. If the row cannot be removed, nothing else is touched and the admin says so. The cards, cover and audio files stay in R2 (delete them in the R2 dashboard if wanted). If the JSON file could not be removed, the admin says so.
7. **Copy Link** in the archive copies the showcase's shareable URL.

### Public flow

```
landing.html?showcase=showcase.01
  → GET /showcase/showcase.01 (Worker → R2)
  → cover image + title + ENTER
public/consent.html?showcase=…   (hands the visitor on to the viewer; kept for video playback in browsers)
public/index.html?showcase=showcase.01
  → BEGIN screen, then the TV screen
  → cards float one by one; ambient music; exit at any time
```

---

## 8. Tests

| # | Test | Expected |
|---|---|---|
| 1 | Unsigned `DELETE` on a name that does not exist | 401 |
| 2 | Signed in with an account that is not the owner | 403 from the Worker; no database change |
| 3 | Owner saves, edits and deletes a showcase | success |
| 4 | Visitor opens a shared showcase | loads without sign-in |
| 5 | Worker call from another website | refused |
| Live | Owner saves a new showcase, opens it, edits it, deletes it | numbers and files behave as in section 7 |

Database rules tested on 28 Dec 2026 in a rolled-back transaction: visitors can read and cannot write; another signed-in account cannot add or delete; the owner can add and delete; a taken number is refused.

---

## 9. Open points

None. Deleting a showcase leaves its cards, cover and audio files in R2 by choice: Chef removes them by hand in the R2 dashboard when wanted (28 Dec 2026). Observability was checked off in the dashboard by Chef the same day.

---

## 10. Change log

| Date | Change | By |
|---|---|---|
| 28 Dec 2026 | Watermark added to the BEGIN screen (commit `7aee244`). | Champ |
| 28 Dec 2026 | Copy Link replaced the active toggle; symbol buttons; `is_active` column removed (commit `f0ac97d`). | Champ |
| 28 Dec 2026 | Documents matched to the code (commit `c42741e`). | Champ |
| 28 Dec 2026 | A new showcase can no longer overwrite another; delete reports failures; replaced music is fetched fresh; fonts and Supabase library self-hosted; Outfit replaced by Open Sauce Sans; write rule uses `is_owner()`; `r2_key` column kept; migrations saved in the repo; unused code and files removed; Observability recorded as off; documents rewritten to the Lab Standard. | Champ |
