/* 3C-Solo-Card-Showcase/admin/builder.js */
/**
 * 3C Card Showcase — Admin Builder
 * ─────────────────────────────────────────────────────────────
 * Built with ❤️ by Claude (Anthropic) × Chef Anica · 3C Thread To Success Cooking Lab 🧪👨‍🍳
 *
 * State:
 *   cards[]       — array of card objects (local + saved)
 *   currentIndex  — which card is active in left navigator
 *   currentSlug   — slug being edited
 *   pendingFiles  — map of cardId → File (awaiting upload on save)
 */

import {
  authHeaders,
  fetchAllShowcases,
  generateNextSlug,
  saveShowcase,
  deleteShowcase,
  loadShowcase,
} from './supabaseAPI.js';

/* ── STATE ──────────────────────────────────────── */
let cards        = [];   // { id, shape, media_type, image_url, media_url, r2_key, localPreview }
let currentIndex = 0;
let currentSlug  = null;
let archive      = [];
let isEditing    = false;  // true once the showcase on screen exists in the database

let pendingCardFiles  = {};   // cardId → File
let pendingCoverFile  = null;
let pendingMusicFile  = null;
let _savedCoverUrl    = '';   // existing R2 URL preserved on edit
let _savedMusicUrl    = '';   // existing R2 URL preserved on edit

const WORKER_URL = window.APP_CONFIG.WORKER_URL;
const BASE_URL   = window.APP_CONFIG.SHOWCASE_BASE_URL;

/* Symbols from 3c-content-record-centre/js/icons.js */
const ICONS = {
  edit: `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:5px;" viewBox="0 0 24 24"><path d="M4 16.5V20h3.5L18 9.5l-3.5-3.5L4 16.5Z"/><path d="M13 7l3.5 3.5"/></svg>`,
  copy: `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:5px;" viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>`,
  delete: `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:5px;" viewBox="0 0 24 24"><path d="M5 7h14M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M7 7l1 13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-13"/></svg>`,
};

/* ── INIT ───────────────────────────────────────── */
const LOAD_FAILED = 'Could not load the archive. Check your connection and refresh the page before saving.';

// Reloads the archive. Keeps the last good list if it cannot be loaded.
async function refreshArchive() {
  const list = await fetchAllShowcases();
  if (list) archive = list;
  return list !== null;
}

export async function init() {
  const loaded = await refreshArchive();
  currentSlug = loaded ? generateNextSlug(archive) : null;
  updateSlugDisplay();
  renderArchive();
  if (!loaded) showStatus(LOAD_FAILED, 'error');
  renderLeft();
  renderGrid();
  bindMetaInputs();
}

function bindMetaInputs() {
  // Cover upload — file
  document.getElementById('upload-cover').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    pendingCoverFile = file;
    _savedCoverUrl   = '';  // file takes priority — clear any pasted URL
    document.getElementById('cover-name').textContent = file.name;
    // Clear URL input
    const urlInput = document.getElementById('cover-r2-url');
    if (urlInput) urlInput.value = '';
    const reader = new FileReader();
    reader.onload = ev => {
      const prev = document.getElementById('cover-preview');
      if (prev) prev.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  // Cover R2 URL input
  const coverR2 = document.getElementById('cover-r2-url');
  if (coverR2) {
    coverR2.addEventListener('input', () => {
      const url = coverR2.value.trim();
      _savedCoverUrl   = url;
      pendingCoverFile = null;  // URL takes priority — clear any selected file
      const nameEl = document.getElementById('cover-name');
      if (nameEl) nameEl.textContent = url ? `✅ ${url.split('/').pop()}` : 'No file';
      // Update cover preview from URL
      const prev = document.getElementById('cover-preview');
      if (prev) prev.src = url || '';
    });
  }

  // Music upload — file
  document.getElementById('upload-music').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    pendingMusicFile = file;
    _savedMusicUrl   = '';  // file takes priority — clear any pasted URL
    document.getElementById('music-name').textContent = file.name;
    // Clear URL input
    const urlInput = document.getElementById('music-r2-url');
    if (urlInput) urlInput.value = '';
  });

  // Music R2 URL input
  const musicR2 = document.getElementById('music-r2-url');
  if (musicR2) {
    musicR2.addEventListener('input', () => {
      const url = musicR2.value.trim();
      _savedMusicUrl   = url;
      pendingMusicFile = null;  // URL takes priority — clear any selected file
      const nameEl = document.getElementById('music-name');
      if (nameEl) nameEl.textContent = url ? `✅ ${url.split('/').pop()}` : 'No file';
    });
  }
}

/* ── SLUG DISPLAY ───────────────────────────────── */
function updateSlugDisplay() {
  document.getElementById('slug-display').textContent = currentSlug || '—';
}

/* ── LEFT PANEL ─────────────────────────────────── */
function renderLeft() {
  const card = cards[currentIndex];

  // Large preview — supports both image and video cards
  const wrap = document.getElementById('card-preview-large');
  wrap.className = 'card-preview-large' + (card ? ` shape-${card.shape}` : '');

  if (card) {
    const isVideo  = card.media_type === 'video';
    const videoSrc = card.localPreview || card.media_url || '';
    const imgSrc   = card.localPreview || card.image_url || '';

    if (isVideo && videoSrc) {
      wrap.innerHTML = `
        <video src="${videoSrc}" preload="metadata" muted playsinline
          style="max-width:100%;max-height:100%;object-fit:contain;
                 border-radius:8px;display:block;"></video>`;
    } else if (!isVideo && imgSrc) {
      wrap.innerHTML = `<img src="${imgSrc}" alt="Card ${currentIndex + 1}" />`;
    } else {
      wrap.innerHTML = `
        <div class="card-preview-empty">
          No ${isVideo ? 'video' : 'image'}<br/>Upload below
        </div>`;
    }
  } else {
    wrap.innerHTML = `<div class="card-preview-empty">No cards yet<br/>Click + Add</div>`;
  }

  // Counter
  document.getElementById('nav-counter').textContent =
    cards.length > 0 ? `${currentIndex + 1} of ${cards.length}` : '0 of 0';

  // Arrows
  document.getElementById('nav-prev').disabled = currentIndex <= 0;
  document.getElementById('nav-next').disabled = currentIndex >= cards.length - 1;

  // Card detail area
  const detail = document.getElementById('card-details');
  if (!card) {
    detail.innerHTML = '';
    return;
  }

  detail.innerHTML = `
    <div class="card-detail-row">
      <label class="field-label">Shape</label>
      <div class="shape-selector">
        <button class="shape-btn ${card.shape === 'rectangle' ? 'active' : ''}"
          onclick="window._builder.setShape('rectangle')">Rect</button>
        <button class="shape-btn ${card.shape === 'square' ? 'active' : ''}"
          onclick="window._builder.setShape('square')">Sq</button>
        <button class="shape-btn ${card.shape === 'circle' ? 'active' : ''}"
          onclick="window._builder.setShape('circle')">Circle</button>
      </div>
    </div>
    <div class="card-detail-row" style="margin-top:8px;">
      <label class="field-label">Media Type</label>
      <div class="shape-selector">
        <button class="shape-btn ${(card.media_type || 'image') === 'image' ? 'active' : ''}"
          onclick="window._builder.setMediaType('image')">Image</button>
        <button class="shape-btn ${card.media_type === 'video' ? 'active' : ''}"
          onclick="window._builder.setMediaType('video')">Video</button>
      </div>
    </div>
    <div class="card-detail-row" style="margin-top:8px;">
      <label class="field-label">Display Time (seconds)</label>
      <input type="number" id="card-duration"
        min="3" max="300" step="1"
        value="${card.duration_ms ? Math.round(card.duration_ms / 1000) : 9}"
        style="width:100%;background:var(--surface-2);border:1px solid var(--border-light);
               color:var(--text);border-radius:8px;padding:7px 10px;
               font-family:'Open Sauce Sans',sans-serif;font-size:13px;outline:none;" />
      <div class="field-hint" style="margin-top:4px;">
        ${card.media_type === 'video'
          ? 'Auto-set from video length — override if needed'
          : 'Default: 9s — increase for text-heavy cards'}
      </div>
    </div>
    <div class="card-detail-row" style="margin-top:8px;">
      <label class="field-label">${card.media_type === 'video' ? 'Video File' : 'Image File'}</label>
      <label class="upload-btn-green" for="upload-card-img">
        &#8679; ${card.media_type === 'video' ? 'Upload Video' : 'Upload Image'}
      </label>
      <input type="file" id="upload-card-img"
        accept="${card.media_type === 'video' ? 'video/*' : 'image/*'}"
        style="display:none;" />
      <div class="r2-url-row" style="margin-top:8px;">
        <span class="r2-or">or paste R2 URL</span>
        <input
          type="text"
          id="card-r2-url"
          class="r2-url-input"
          placeholder="https://files.3c-public-library.org/…"
          value="${card.media_type === 'video' ? (card.media_url || '') : (card.image_url || '')}"
        />
      </div>
    </div>
  `;

  document.getElementById('upload-card-img').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file || !card) return;
    pendingCardFiles[card.id] = file;

    if (card.media_type === 'video') {
      // Auto-detect video duration
      const tempUrl = URL.createObjectURL(file);
      const tempVid = document.createElement('video');
      tempVid.preload = 'metadata';
      tempVid.src = tempUrl;
      tempVid.onloadedmetadata = () => {
        const durationMs = Math.ceil(tempVid.duration * 1000);
        card.duration_ms = durationMs;
        card.localPreview = tempUrl;
        // Update the duration input
        const durInput = document.getElementById('card-duration');
        if (durInput) durInput.value = Math.round(durationMs / 1000);
        renderLeft();
        renderGrid();
      };
      tempVid.onerror = () => {
        card.localPreview = '';
        renderLeft();
        renderGrid();
      };
    } else {
      // Image — preview via FileReader
      const reader = new FileReader();
      reader.onload = ev => {
        card.localPreview = ev.target.result;
        renderLeft();
        renderGrid();
      };
      reader.readAsDataURL(file);
    }
  });

  // Card R2 URL input — paste existing R2 URL instead of uploading a file
  const cardR2 = document.getElementById('card-r2-url');
  if (cardR2) {
    cardR2.addEventListener('input', () => {
      const url = cardR2.value.trim();
      if (card.media_type === 'video') {
        card.media_url = url;
        card.image_url = '';
      } else {
        card.image_url = url;
        card.media_url = '';
      }
      card.localPreview = '';           // clear any local file preview
      delete pendingCardFiles[card.id]; // URL takes priority — discard any pending file
      // Update large preview directly — avoids re-rendering and disrupting typing
      const wrap = document.getElementById('card-preview-large');
      if (wrap && url) {
        if (card.media_type === 'video') {
          wrap.innerHTML = `<video src="${url}" preload="metadata" muted playsinline
            style="max-width:100%;max-height:100%;object-fit:contain;
                   border-radius:8px;display:block;"></video>`;
        } else {
          wrap.innerHTML = `<img src="${url}" alt="Card preview" />`;
        }
      }
      renderGrid(); // refresh thumbnail in right panel
    });
  }

  // Save duration when changed manually
  document.getElementById('card-duration').addEventListener('change', e => {
    const secs = parseInt(e.target.value) || 9;
    card.duration_ms = Math.max(3, Math.min(300, secs)) * 1000;
  });
}

/* ── RIGHT PANEL (Card Grid) ────────────────────── */
function renderGrid() {
  const grid = document.getElementById('card-grid');

  // Update count badge
  document.getElementById('card-count').textContent = `${cards.length} cards`;

  if (cards.length === 0) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:40px;
        font-size:13px;color:var(--text-muted);">
        No cards added yet. Click + Add to start.
      </div>`;
    return;
  }

  grid.innerHTML = '';
  cards.forEach((card, idx) => {
    const isVideo  = card.media_type === 'video';
    const videoSrc = card.localPreview || card.media_url || '';
    const imgSrc   = card.localPreview || card.image_url || '';
    const isSelected = idx === currentIndex;

    const div = document.createElement('div');
    div.className = `grid-card${isSelected ? ' selected' : ''}`;
    div.title = `Card ${idx + 1}${isVideo ? ' · VIDEO' : ''} — click to select`;

    // Build the thumbnail section based on media type
    let thumbHtml;
    if (isVideo) {
      if (videoSrc) {
        thumbHtml = `
          <div style="position:relative;width:100%;height:100%;overflow:hidden;border-radius:6px;">
            <video src="${videoSrc}" preload="metadata" muted playsinline
              style="width:100%;height:100%;object-fit:cover;display:block;
                     pointer-events:none;border-radius:6px;"></video>
            <span style="position:absolute;bottom:4px;left:4px;
              background:rgba(0,0,0,0.72);color:#E2C98A;
              font-size:8px;font-weight:700;letter-spacing:0.07em;
              padding:2px 5px;border-radius:3px;text-transform:uppercase;
              line-height:1.4;">▶ VIDEO</span>
          </div>`;
      } else {
        thumbHtml = `
          <div class="grid-card-empty shape-${card.shape}"
            style="display:flex;flex-direction:column;align-items:center;
                   justify-content:center;gap:3px;height:100%;">
            <span style="font-size:18px;opacity:0.6;">▶</span>
            <span style="font-size:8px;opacity:0.4;letter-spacing:0.05em;
                         text-transform:uppercase;">No video</span>
          </div>`;
      }
    } else {
      thumbHtml = imgSrc
        ? `<img class="grid-card-thumb shape-${card.shape}" src="${imgSrc}" alt="Card ${idx + 1}" />`
        : `<div class="grid-card-empty shape-${card.shape}">&#9635;</div>`;
    }

    div.innerHTML = `
      <span class="card-number">${idx + 1}</span>
      ${thumbHtml}
      <div class="card-reorder">
        <button class="reorder-btn" title="Move up"
          onclick="event.stopPropagation();window._builder.moveCard(${idx},'up')">&#8679;</button>
        <button class="reorder-btn" title="Move down"
          onclick="event.stopPropagation();window._builder.moveCard(${idx},'down')">&#8681;</button>
      </div>
      <button class="card-remove" title="Remove card"
        onclick="event.stopPropagation();window._builder.removeCardAt(${idx})">&#10005;</button>
    `;

    div.addEventListener('click', () => {
      currentIndex = idx;
      renderLeft();
      renderGrid();
    });

    grid.appendChild(div);
  });
}

/* ── ADD CARD ────────────────────────────────────── */
export function addCard() {
  const id = Date.now();
  cards.push({ id, shape: 'rectangle', media_type: 'image', image_url: '', media_url: '', r2_key: '', localPreview: '' });
  currentIndex = cards.length - 1;
  renderLeft();
  renderGrid();
}

/* ── REMOVE CARD (current) ───────────────────────── */
export function removeCard() {
  if (cards.length === 0) return;
  removeCardAt(currentIndex);
}

export function removeCardAt(idx) {
  const card = cards[idx];
  if (card) delete pendingCardFiles[card.id];
  cards.splice(idx, 1);
  if (currentIndex >= cards.length) currentIndex = Math.max(0, cards.length - 1);
  renderLeft();
  renderGrid();
}

/* ── MOVE CARD ───────────────────────────────────── */
export function moveCard(idx, dir) {
  const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= cards.length) return;
  [cards[idx], cards[targetIdx]] = [cards[targetIdx], cards[idx]];
  currentIndex = targetIdx;
  renderLeft();
  renderGrid();
}

/* ── SET SHAPE (for current card) ────────────────── */
export function setShape(shape) {
  if (!cards[currentIndex]) return;
  cards[currentIndex].shape = shape;
  renderLeft();
  renderGrid();
}

/* ── SET MEDIA TYPE (for current card) ───────────── */
export function setMediaType(type) {
  if (!cards[currentIndex]) return;
  cards[currentIndex].media_type = type;
  cards[currentIndex].localPreview = '';
  delete pendingCardFiles[cards[currentIndex].id];
  renderLeft();
  renderGrid();
}

/* ── NAV ─────────────────────────────────────────── */
export function navPrev() {
  if (currentIndex > 0) { currentIndex--; renderLeft(); renderGrid(); }
}
export function navNext() {
  if (currentIndex < cards.length - 1) { currentIndex++; renderLeft(); renderGrid(); }
}

/* ── NEW SHOWCASE ────────────────────────────────── */
export function newShowcase() {
  cards            = [];
  currentIndex     = 0;
  pendingCardFiles = {};
  pendingCoverFile = null;
  pendingMusicFile = null;
  _savedCoverUrl   = '';
  _savedMusicUrl   = '';

  document.getElementById('showcase-title').value = '';
  document.getElementById('cover-name').textContent  = 'No file';
  document.getElementById('music-name').textContent  = 'No file';
  document.getElementById('ambient-volume-level').value = 5;
  document.getElementById('showcase-url-wrap').classList.remove('visible');

  // Clear R2 URL inputs
  const coverR2 = document.getElementById('cover-r2-url');
  const musicR2 = document.getElementById('music-r2-url');
  if (coverR2) coverR2.value = '';
  if (musicR2) musicR2.value = '';

  // Clear cover preview
  const prev = document.getElementById('cover-preview');
  if (prev) { prev.src = ''; prev.style.display = 'none'; }

  isEditing   = false;
  currentSlug = generateNextSlug(archive);
  updateSlugDisplay();
  renderLeft();
  renderGrid();
  showStatus('New showcase ready.', 'info');
}

/* ── SAVE HANDLER ────────────────────────────────── */
export async function saveShowcaseHandler() {
  const title = document.getElementById('showcase-title').value.trim();
  if (!title) { showStatus('Please enter a showcase title.', 'warning'); return; }
  if (cards.length === 0) { showStatus('Add at least one card before saving.', 'warning'); return; }

  // Ambient Volume Level — integer 0-5, defaults to 5 (full volume) if
  // blank or out of range. Matches the DB check constraint on
  // card_showcases.ambient_volume_level.
  let ambientVolumeLevel = parseInt(document.getElementById('ambient-volume-level').value, 10);
  if (isNaN(ambientVolumeLevel)) ambientVolumeLevel = 5;
  if (ambientVolumeLevel < 0) ambientVolumeLevel = 0;
  if (ambientVolumeLevel > 5) ambientVolumeLevel = 5;

  // A new showcase takes the lowest free number, checked against the database
  // just before anything is uploaded, so it can never overwrite another one
  if (!isEditing) {
    if (!(await refreshArchive())) { showStatus(LOAD_FAILED, 'error'); return; }
    currentSlug = generateNextSlug(archive);
    updateSlugDisplay();
  }

  showStatus('Uploading cards...', 'info');

  try {
    /* 1. Upload new card media (image or video) */
    for (let i = 0; i < cards.length; i++) {
      const card    = cards[i];
      const file    = pendingCardFiles[card.id];
      if (!file) continue;

      const ext      = file.name.split('.').pop().toLowerCase();
      const filename = `card-${String(i + 1).padStart(3, '0')}-${Date.now()}.${ext}`;
      const isVideo  = card.media_type === 'video';

      const res = await fetch(`${WORKER_URL}/card/${currentSlug}/${filename}`, {
        method: 'PUT',
        headers: await authHeaders({ 'Content-Type': file.type }),
        body: file,
      });
      if (!res.ok) throw new Error(`Card ${i + 1} upload failed`);
      const { public_url } = await res.json();

      if (isVideo) {
        card.media_url = public_url;
        card.image_url = '';
      } else {
        card.image_url = public_url;
        card.media_url = '';
      }
      card.r2_key = `CardShowcase/${currentSlug}/${filename}`;
      delete pendingCardFiles[card.id];
    }

    /* 2. Upload cover image — or use pasted R2 URL */
    let coverUrl = _savedCoverUrl || '';
    if (pendingCoverFile) {
      showStatus('Uploading cover image...', 'info');
      const ext = pendingCoverFile.name.split('.').pop().toLowerCase();
      const res = await fetch(`${WORKER_URL}/cover/${currentSlug}`, {
        method: 'PUT',
        headers: await authHeaders({
          'Content-Type': pendingCoverFile.type,
          'X-File-Extension': ext,
        }),
        body: pendingCoverFile,
      });
      if (!res.ok) throw new Error('Cover upload failed');
      const { public_url } = await res.json();
      coverUrl = `${public_url}?v=${Date.now()}`;
      _savedCoverUrl = coverUrl;
      pendingCoverFile = null;
    }

    /* 3. Upload ambient music — or use pasted R2 URL */
    let musicUrl = _savedMusicUrl || '';
    if (pendingMusicFile) {
      showStatus('Uploading ambient music...', 'info');
      const ext = pendingMusicFile.name.split('.').pop().toLowerCase();
      const res = await fetch(`${WORKER_URL}/music/${currentSlug}`, {
        method: 'PUT',
        headers: await authHeaders({
          'Content-Type': pendingMusicFile.type,
          'X-File-Extension': ext,
        }),
        body: pendingMusicFile,
      });
      if (!res.ok) throw new Error('Music upload failed');
      const { public_url } = await res.json();
      // The file name stays the same, so ?v= makes browsers fetch the new one
      musicUrl = `${public_url}?v=${Date.now()}`;
      _savedMusicUrl = musicUrl;
      pendingMusicFile = null;
    }

    /* 4. Build showcase JSON and PUT to R2 */
    showStatus('Saving showcase JSON...', 'info');
    const showcaseData = {
      title,
      cover_url:            coverUrl,
      ambient_music_url:    musicUrl,
      ambient_volume_level: ambientVolumeLevel,
      cards: cards.map((c, i) => ({
        id:          i + 1,
        shape:       c.shape,
        media_type:  c.media_type || 'image',
        image_url:   c.image_url  || '',
        media_url:   c.media_url  || '',
        r2_key:      c.r2_key,
        duration_ms: c.duration_ms || 9000,
      })),
    };

    const r2Res = await fetch(`${WORKER_URL}/showcase/${currentSlug}`, {
      method: 'PUT',
      headers: await authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(showcaseData),
    });
    if (!r2Res.ok) throw new Error('R2 showcase save failed');

    /* 5. Upsert to Supabase */
    const showcaseUrl = `${BASE_URL}?showcase=${currentSlug}`;
    const r2Key       = `CardShowcase/${currentSlug}/showcase.json`;

    const { error } = await saveShowcase({
      showcase_slug:        currentSlug,
      title,
      cards:                showcaseData.cards,
      cover_url:            coverUrl,
      ambient_music_url:    musicUrl,
      ambient_volume_level: ambientVolumeLevel,
      showcase_url:         showcaseUrl,
      r2_key:               r2Key,
    }, !isEditing);

    if (error) throw new Error(error.message);
    isEditing = true;

    /* 6. Show URL */
    const urlField = document.getElementById('showcase-url-display');
    const openBtn  = document.getElementById('open-url-btn');
    urlField.value = showcaseUrl;
    openBtn.href   = showcaseUrl;
    document.getElementById('showcase-url-wrap').classList.add('visible');

    // Refresh archive
    await refreshArchive();
    renderArchive();

    cards.forEach(c => { c.localPreview = ''; });
    renderGrid();

    showStatus(`Showcase "${title}" saved successfully!`, 'success');

  } catch (err) {
    console.error(err);
    showStatus(`Save failed: ${err.message}`, 'error');
  }
}

/* ── COPY URL ────────────────────────────────────── */
export function copyShowcaseUrl(val = document.getElementById('showcase-url-display').value) {
  if (!val) return;
  navigator.clipboard.writeText(val).then(() => {
    showStatus('URL copied to clipboard!', 'success');
  });
}

/* ── LOAD SHOWCASE FOR EDIT ──────────────────────── */
export async function editShowcase(slug) {
  showStatus('Loading showcase...', 'info');
  const { data, error } = await loadShowcase(slug);
  if (error || !data) { showStatus('Could not load showcase.', 'error'); return; }

  currentSlug  = slug;
  isEditing    = true;
  cards        = (data.cards || []).map(c => ({
    id:           c.id || Date.now() + Math.random(),
    shape:        c.shape        || 'rectangle',
    media_type:   c.media_type   || 'image',
    image_url:    c.image_url    || '',
    media_url:    c.media_url    || '',
    r2_key:       c.r2_key       || '',
    duration_ms:  c.duration_ms  || 9000,
    localPreview: '',
  }));
  currentIndex     = 0;
  pendingCardFiles = {};
  pendingCoverFile = null;
  pendingMusicFile = null;
  _savedCoverUrl   = data.cover_url || '';
  _savedMusicUrl   = data.ambient_music_url || '';

  document.getElementById('showcase-title').value = data.title || '';
  document.getElementById('cover-name').textContent = data.cover_url
    ? `✅ ${data.cover_url.split('/').pop().split('?')[0]}`
    : 'No file';
  document.getElementById('music-name').textContent = data.ambient_music_url
    ? `✅ ${data.ambient_music_url.split('/').pop().split('?')[0]}`
    : 'No file';
  document.getElementById('ambient-volume-level').value =
    (data.ambient_volume_level ?? 5);

  // Populate R2 URL inputs with existing asset URLs
  const coverR2 = document.getElementById('cover-r2-url');
  const musicR2 = document.getElementById('music-r2-url');
  if (coverR2) coverR2.value = data.cover_url || '';
  if (musicR2) musicR2.value = data.ambient_music_url || '';

  const prev = document.getElementById('cover-preview');
  if (prev && data.cover_url) prev.src = data.cover_url;

  updateSlugDisplay();
  renderLeft();
  renderGrid();

  const urlField = document.getElementById('showcase-url-display');
  const openBtn  = document.getElementById('open-url-btn');
  if (data.showcase_url) {
    urlField.value = data.showcase_url;
    openBtn.href   = data.showcase_url;
    document.getElementById('showcase-url-wrap').classList.add('visible');
  }

  showStatus(`Showcase "${data.title}" loaded for editing.`, 'info');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ── DELETE SHOWCASE ─────────────────────────────── */
export async function deleteShowcaseHandler(slug) {
  if (!confirm(`Delete showcase "${slug}"? This cannot be undone.`)) return;

  // The database row goes first: if that fails, nothing else is touched
  const { error } = await deleteShowcase(slug);
  if (error) {
    showStatus(`Showcase ${slug} could not be deleted: ${error.message}`, 'error');
    return;
  }

  let r2DeleteFailed = false;
  try {
    const delRes = await fetch(`${WORKER_URL}/showcase/${slug}`, {
      method: 'DELETE',
      headers: await authHeaders(),
    });
    if (!delRes.ok) r2DeleteFailed = true;
  } catch (e) {
    r2DeleteFailed = true;
  }

  archive = archive.filter(s => s.showcase_slug !== slug);
  await refreshArchive();
  renderArchive();

  // The number is free again. If the deleted showcase is still on screen,
  // saving it now creates it as a new one.
  if (slug === currentSlug) {
    isEditing = false;
    document.getElementById('showcase-url-wrap').classList.remove('visible');
  }
  if (!isEditing) {
    currentSlug = generateNextSlug(archive);
    updateSlugDisplay();
  }

  if (r2DeleteFailed) {
    showStatus(`Showcase ${slug} was removed from the list, but its stored file could not be deleted.`, 'warning');
  } else {
    showStatus(`Showcase ${slug} deleted.`, 'warning');
  }
}

/* ── RENDER ARCHIVE TABLE ────────────────────────── */
function renderArchive() {
  const wrap = document.getElementById('showcase-archive');
  if (!archive || archive.length === 0) {
    wrap.innerHTML = `
      <p style="color:var(--text-muted);font-size:13px;">No showcases saved yet.</p>`;
    return;
  }

  const rows = archive.map(s => `
    <tr>
      <td><span class="slug-badge">${s.showcase_slug}</span></td>
      <td>${s.title || '—'}</td>
      <td>${new Date(s.created_at).toLocaleDateString()}</td>
      <td style="display:flex;gap:6px;flex-wrap:wrap;">
        <button class="btn-toolbar" onclick="window._builder.editShowcase('${s.showcase_slug}')">${ICONS.edit}Edit</button>
        <button class="btn-toolbar" onclick="window._builder.copyShowcaseUrl('${s.showcase_url || ''}')">${ICONS.copy}Copy Link</button>
        <a class="btn-toolbar" href="${s.showcase_url || '#'}" target="_blank" rel="noopener">Open ↗</a>
        <button class="btn-toolbar btn-danger"
          onclick="window._builder.deleteShowcaseHandler('${s.showcase_slug}')">${ICONS.delete}Delete</button>
      </td>
    </tr>
  `).join('');

  wrap.innerHTML = `
    <h2>Showcase Archive</h2>
    <table>
      <thead>
        <tr>
          <th>Slug</th>
          <th>Title</th>
          <th>Created</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

/* ── STATUS MESSAGES ─────────────────────────────── */
function showStatus(msg, type = 'info') {
  const el = document.getElementById('status-msg');
  el.textContent = msg;
  el.className = `show ${type}`;
  if (type === 'success') {
    setTimeout(() => { el.className = ''; }, 4000);
  }
}
