/* ---------- SETTINGS: change these ---------- */
const CONFIG = {
  // Google Sheet > File > Share > Publish to web > pick the form responses sheet > CSV > Publish.
  // Paste the link here. It ends in output=csv
  csvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vTxRhD5UgqZEQLBn6OKgZBOyo0WLiIoWOMpt4yFUTVHVM43xFYI318dHUIUwk-M8eah4tRADs0dDtkw/pub?gid=1365537357&single=true&output=csv",
  // Google Form > Send > link icon. Used for the small "+ new note" link. Leave "" to hide it.
  formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSeaq_mvmW0aTdnbLWHlQPTYZI6BXo_zWtP44fWqo6tfUW6KuA/viewform?usp=publish-editor",
  // Column names in your sheet (not case sensitive)
  columns: { time: "timestamp", note: "note", link: "link", topic: "topic" }
};
/* -------------------------------------------- */

const DEMO_CSV = [
  'Timestamp,note,link,topic',
  '11/27/2026 18:20:00,"jokerman font",,look',
  '11/26/2026 12:02:10,"marinate tofu in baking soda (15-20min) before air frying",,food',
  '11/24/2026 09:05:12,"how to crochet a rosary (youtube tutorial)",https://example.com,"watch, think"',
  '11/21/2026 20:41:00,"public domain image libraries",https://example.com,reference',
  '11/18/2026 08:15:30,"a handmade web by J.R. Carpenter (about handmade web pages as artform, diy aesthetics, web 1.0, distance from web)",https://example.com,read',
  '11/13/2026 17:13:27,"test note",,'
].join('\n');

const $ = (id) => document.getElementById(id);
const state = { notes: [], topic: "" };
let cards = [];

function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ""; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim() !== ""));
}

function parseDate(s) {
  s = (s || "").trim();
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) return new Date(+m[3], +m[1] - 1, +m[2], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  const d = new Date(s);
  return isNaN(d) ? null : d;
}

function toNotes(csv) {
  const rows = parseCSV(csv);
  if (rows.length < 2) return [];
  const head = rows[0].map(h => h.trim().toLowerCase());
  const idx = (name, fallback) => {
    let i = head.indexOf(String(name).toLowerCase());
    return i >= 0 ? i : fallback;
  };
  const iTime = idx(CONFIG.columns.time, 0);
  const iNote = idx(CONFIG.columns.note, 1);
  const iLink = idx(CONFIG.columns.link, 2);
  const iTopic = idx(CONFIG.columns.topic, 3);
  return rows.slice(1).map((r, n) => ({
    order: n,
    date: parseDate(r[iTime]),
    note: (r[iNote] || "").trim(),
    link: (r[iLink] || "").trim(),
    topics: (r[iTopic] || "").split(",").map(t => t.trim().toLowerCase()).filter(Boolean)
  })).filter(n => n.note || n.link)
     // newest first; rows with no date fall back to sheet order (later row = newer)
     .sort((a, b) => (b.date ? +b.date : 0) - (a.date ? +a.date : 0) || b.order - a.order);
}

function safeUrl(u) {
  try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? x.href : ""; }
  catch (e) { return ""; }
}

// Opens in a new tab and says so to screen readers.
function openInNewTab(a) {
  a.target = "_blank"; a.rel = "noopener noreferrer";
  const hint = document.createElement("span");
  hint.className = "sr-only"; hint.textContent = " (opens in a new tab)";
  a.appendChild(hint);
}

function addText(el, text) {
  text.split(/(https?:\/\/[^\s<>"']+)/g).forEach(part => {
    if (!part) return;
    if (/^https?:\/\//.test(part)) {
      const trail = part.match(/[.,;:!?)]+$/);
      const clean = trail ? part.slice(0, -trail[0].length) : part;
      const a = document.createElement("a");
      a.href = safeUrl(clean) || "#"; a.textContent = clean;
      openInNewTab(a);
      el.appendChild(a);
      if (trail) el.appendChild(document.createTextNode(trail[0]));
    } else el.appendChild(document.createTextNode(part));
  });
}

function buildCard(n) {
  const card = document.createElement("article"); card.className = "note";
  if (n.note) { const p = document.createElement("p"); addText(p, n.note); card.appendChild(p); }
  const href = safeUrl(n.link);
  if (href) {
    const a = document.createElement("a"); a.className = "go"; a.href = href; a.textContent = "link";
    openInNewTab(a); card.appendChild(a);
  }
  if (n.date) {
    const t = document.createElement("time"); t.className = "date";
    t.dateTime = n.date.toISOString();
    t.textContent = n.date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }).toLowerCase();
    card.appendChild(t);
  }
  return card;
}

function columnCount() {
  const w = $("board").clientWidth;
  return w >= 840 ? 3 : w >= 520 ? 2 : 1;
}

/* Place each note, newest first, into the shortest column. */
function layout() {
  const board = $("board"); board.textContent = "";
  if (!cards.length) {
    const p = document.createElement("p"); p.className = "msg";
    p.textContent = state.notes.length ? "no notes in this topic." : "no notes yet.";
    board.appendChild(p); return;
  }
  const cols = Array.from({ length: columnCount() }, () => {
    const c = document.createElement("div"); c.className = "col"; board.appendChild(c); return c;
  });
  cards.forEach(card => {
    let best = cols[0];
    cols.forEach(c => { if (c.offsetHeight < best.offsetHeight) best = c; });
    best.appendChild(card);
  });
}

function render() {
  const shown = state.notes.filter(n => !state.topic || n.topics.includes(state.topic));
  cards = shown.map(buildCard);
  layout();
}

function renderMenu() {
  const topics = [...new Set(state.notes.flatMap(n => n.topics))].sort((a, b) => a.localeCompare(b));
  if (state.topic && !topics.includes(state.topic)) state.topic = "";
  const menu = $("menu"); menu.textContent = "";
  ["", ...topics].forEach(t => {
    const b = document.createElement("button"); b.type = "button";
    b.textContent = t || "ALL";
    b.setAttribute("aria-current", String(state.topic === t));
    b.addEventListener("click", () => { state.topic = t; renderMenu(); render(); });
    menu.appendChild(b);
  });
  if (CONFIG.formUrl) {
    const a = document.createElement("a"); a.className = "new"; a.href = CONFIG.formUrl; a.textContent = "+ new note";
    openInNewTab(a); menu.appendChild(a);
  }
}

async function load() {
  const KEY = "notes-cache-v2";
  let banner = "";
  if (!CONFIG.csvUrl) {
    state.notes = toNotes(DEMO_CSV);
    banner = "these are sample notes. put your sheet link in CONFIG.csvUrl to show your own.";
  } else {
    try {
      const sep = CONFIG.csvUrl.includes("?") ? "&" : "?";
      const res = await fetch(CONFIG.csvUrl + sep + "t=" + Math.floor(Date.now() / 60000));
      if (!res.ok) throw new Error("HTTP " + res.status);
      const text = await res.text();
      state.notes = toNotes(text);
      try { localStorage.setItem(KEY, text); } catch (e) {}
    } catch (err) {
      let cached = null;
      try { cached = localStorage.getItem(KEY); } catch (e) {}
      if (cached) { state.notes = toNotes(cached); banner = "offline. showing the notes from your last visit."; }
      else banner = "the notes didn’t load. check that the sheet is published as csv, then reload.";
    }
  }
  $("banner").textContent = banner;
  renderMenu(); render();
}

let resizeTimer, lastCols = 0;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { const n = columnCount(); if (n !== lastCols) { lastCols = n; layout(); } }, 120);
});
lastCols = columnCount();
load();
