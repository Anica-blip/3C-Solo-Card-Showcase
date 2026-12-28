<!-- 3C-Solo-Card-Showcase/README.md -->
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

## 🗂️ What Is the 3C Card Showcase?

A place for a quote, an affirmation or a story to be read slowly. The owner builds each showcase; visitors open its link and watch, with no sign-in.

**Inside a showcase:**
- 🖼️ **Cards** — images or short videos, in rectangle, square or circle shape
- 📺 **TV screen viewer** — cards float one by one after the visitor presses BEGIN
- 🎵 **Ambient music** — optional, with a mute button
- ⬇️ **Download** — visitors can save an image card
- 🛠️ **Admin builder** — create, edit, copy the link of, and delete showcases; replace a cover image

---

## ⚙️ How It Is Built

| Part | What it is |
|---|---|
| Front end | Plain HTML, CSS and JavaScript — no framework |
| Database | Supabase table `card_showcases` with row-level security (text and addresses only) |
| Files | Cloudflare R2, served from `files.3c-public-library.org` |
| API | Cloudflare Worker `3c-card-showcase` (`worker.js`), deployed by dashboard paste |
| Hosting | GitHub Pages |
| Admin access | GitHub sign-in through Supabase, then an owner check |
| Fonts and libraries | Self-hosted in `fonts/` and `js/` |

---

## 🔐 Security and Privacy

- Anyone can view a showcase; only the owner can change one.
- The database and the Worker both check the owner with `is_owner()`.
- No fonts or code are loaded from public networks.
- No secrets are stored in this repository.

---

## 📖 Documentation

- [SETUP.md](SETUP.md) — addresses, database, Worker, sign-in, deployment, tests and change log
- [LEGAL_DISCLAIMER.md](LEGAL_DISCLAIMER.md) — legal protection notice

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
