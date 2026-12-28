# 🃏 3C Card Showcase

> ⚖️ This repository is protected under a binding [Legal Disclaimer](./LEGAL_DISCLAIMER.md) that governs all use, cloning, and forking from the date of inception. Please read before use.

> A cinematic card viewer — floating, immersive, and designed for the 3C ecosystem.
> Each showcase is a curated collection of cards (quotes, affirmations, storytelling) displayed one at a time inside a TV-screen experience. Showcases open at [anica-blip.github.io/3C-Solo-Card-Showcase/landing.html](https://anica-blip.github.io/3C-Solo-Card-Showcase/landing.html)`?showcase=` followed by the showcase name.

---

**⚠️ Intellectual Property Notice**
This repository is open source under the MIT License — the code skeleton is free to clone and adapt.
The 3C Thread To Success™ brand, including its name, structure, characters (Caelum, Aurion, Jan, Casey, Anica), persona system (Falcon, Panther, Wolf, Lion), philosophy, and overall ecosystem identity remains the intellectual property of the creator and is **not** included in this license.
Commercial use of the brand or replication of the ecosystem identity is not permitted without permission.

---

## 🎭 The 3C Ecosystem

This project is part of a larger system built around five core identities:

**Aurion** → Engagement & Experience — 3C Mascot, community voice, diamond-energy guide
**Caelum** → Structure & Direction — Chief Advisor, PR Manager, Brand Integrity Officer
**Jan** → Clarity & Support — Writing Director, Lifeline Mentor & Anchor
**Casey** → Story & Play — Creative Director, Lifeline Playmaker & Ace Maven
**Anica (Founder)** → Authority & Vision — Systems Strategist, Project Architect, the Chef

Together, they create a balanced environment for growth, learning, and progression.

---

## Architecture

| Layer | Tool | Purpose |
|---|---|---|
| Hosting | GitHub Pages | Serves all HTML/CSS/JS |
| Storage | Cloudflare R2 (`3c-library-files`) | Card images, cover, ambient audio, showcase JSON |
| API | Cloudflare Worker (`3c-card-showcase`) | Routes between admin and R2; saves, deletes and uploads are owner-only |
| Sign-in | GitHub through Supabase (owner only) | Protects the admin pages and the Worker's write routes |
| Database | Supabase (`card_showcases`) | Showcase registry and metadata; public read, owner-only write |

Anyone can view a showcase; only the owner can change one. No secrets are stored in this repository.

**R2 folder:** `CardShowcase/{slug}/`

---

## File Structure

```
3C-Solo-Card-Showcase/
├── admin/
│   ├── index.html            ← Admin builder (two-panel card navigator)
│   ├── landing-upload.html   ← Cover image uploader
│   ├── admin.css
│   ├── builder.js
│   ├── config.js             ← WORKER_URL, Supabase address + public key
│   └── supabaseAPI.js        ← Supabase calls + sign-in token for the Worker
├── public/
│   ├── index.html            ← TV screen card viewer
│   └── consent.html          ← Pass-through to index.html (keeps old links working)
├── login.html                ← Sign in with GitHub
├── auth-guard.js             ← Owner check for the admin pages
├── index.html                ← Redirects to the admin
├── landing.html              ← Landing gate (cover image + ENTER)
├── worker.js                 ← Cloudflare Worker
├── wrangler.toml             ← Record of the Worker's live settings (not used to deploy)
├── favicon.png
├── LEGAL_DISCLAIMER.md
├── LICENSE
├── README.md
└── SETUP.md
```

---

## User Flow

```
landing.html?showcase=showcase.01
  → fetches JSON from R2 via Worker
  → shows cover image + title + ENTER button
  → user taps ENTER
public/index.html?showcase=showcase.01
  → TV screen loads
  → cards float one by one
  → ↓ download any card as PNG
  → ✕ exit at any time (highlights at end)
  → ♪ toggle ambient music
```

---

## Card Shapes Supported

- **Rectangle** — portrait 3:4 (default, for quote / affirmation cards)
- **Square** — 1:1 (for graphic cards)
- **Circle** — circular crop (for profile / avatar cards e.g. Aurion)

---

## Watermark

The admin pages, the sign-in page and the public BEGIN screen carry the watermark below. The ENTER landing page does not.

> Designed and Built with ❤️ by Claude (Anthropic) × Chef Anica · 3C Thread To Success™ Cooking Lab

---

## License

MIT — see `LICENSE`

---

## 🎨 Credits

*Designed and Built with ❤️ by Claude (Anthropic) × Chef Anica · 3C Thread To Success™ Cooking Lab* 🧪👨‍🍳

*"Think Smarter, Not Harder — Zero Shortcuts"*

---

## 👤 Creator

**Anica-blip ("Chef")**
Founder of 3C Thread To Success™ ("Cooking Lab")
Independent Creator | Community Builder

---

## 🧠 Philosophy

*"Think it. Do it. Own it."*

This project was built from vision, persistence, and a commitment to creating meaningful and structured experiences — even with minimal resources. The Card Showcase exists so that a quote, an affirmation or a story can be given the room to be read slowly.
