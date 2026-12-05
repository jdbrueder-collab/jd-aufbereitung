/* JD Aufbereitung – Kern: Hilfen, Speicher (Gerät + Team-Datenbank), Medien, Kamera, Dialoge, ZIP */
"use strict";
const K = window.JD_KATALOG;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nn = x => { const v = parseFloat(String(x ?? "").replace(",", ".")); return isFinite(v) ? v : 0; };
const neuId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const euro = (x, d = 2) => (Number(x) || 0).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }) + " €";
const euro0 = x => euro(x, Math.round(x) === x ? 0 : 2);
const zahl = (x, d = 1) => (Number(x) || 0).toLocaleString("de-DE", { maximumFractionDigits: d });
const pad = n => String(n).padStart(2, "0");
const fmtDur = ms => { ms = Math.max(0, ms || 0); const s = Math.floor(ms / 1000); return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
const fmtStd = ms => { const m = Math.round((ms || 0) / 60000); return `${Math.floor(m / 60)}:${pad(m % 60)} h`; };
const stdDez = ms => (ms || 0) / 3600000;
const TAGE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const fmtD = t => t ? new Date(t).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }) : "";
const fmtDK = t => t ? `${TAGE[new Date(t).getDay()]} ${new Date(t).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}` : "";
const fmtT = t => t ? new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "";
const fmtDT = t => t ? `${fmtD(t)} ${fmtT(t)}` : "";
const isoLokal = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const tagKey = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const groesse = b => b > 1e9 ? zahl(b / 1e9, 2) + " GB" : b > 1e6 ? zahl(b / 1e6, 1) + " MB" : zahl(b / 1e3, 0) + " KB";
const telLink = t => String(t || "").replace(/[^\d+]/g, "").replace(/^0/, "+49");
const dateiName = s => String(s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss").replace(/[^\w\-]+/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");

let toastT;
function toast(t, ms = 2400) { const e = $("#toast"); e.textContent = t; e.classList.add("an"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("an"), ms); }
async function busy(btn, fn) { if (btn) btn.disabled = true; try { return await fn(); } catch (e) { console.error(e); toast(e.message || String(e), 4000); } finally { if (btn) btn.disabled = false; } }

/* ---------- Dialoge ---------- */
function dialog(html, { breit = false, onClose } = {}) {
  const ov = document.createElement("div"); ov.className = "ov";
  ov.innerHTML = `<div class="dlg"${breit ? ' style="max-width:860px"' : ""}><button class="zu" aria-label="Schließen">×</button>${html}</div>`;
  const zu = () => { ov.remove(); onClose && onClose(); };
  ov.addEventListener("click", e => { if (e.target === ov) zu(); });
  ov.querySelector(".zu").onclick = zu;
  document.body.appendChild(ov);
  ov.zu = zu; return ov;
}
function frage(titel, text, ja = "Ja", art = "pri") {
  return new Promise(res => {
    const d = dialog(`<h2>${titel}</h2><p class="mute">${text}</p><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-n>Abbrechen</button><button class="btn ${art}" data-j>${ja}</button></div>`, { onClose: () => res(false) });
    d.querySelector("[data-n]").onclick = () => { d.remove(); res(false); };
    d.querySelector("[data-j]").onclick = () => { d.remove(); res(true); };
  });
}
function eingabe(titel, wert = "", { typ = "text", hinweis = "", knopf = "Übernehmen" } = {}) {
  return new Promise(res => {
    const d = dialog(`<h2>${titel}</h2>${hinweis ? `<div class="small mute">${hinweis}</div>` : ""}<input class="i" id="egw" type="${typ}" value="${esc(wert)}" ${typ === "number" ? 'inputmode="decimal" step="any"' : ""} style="margin-top:10px"><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-n>Abbrechen</button><button class="btn pri" data-j>${knopf}</button></div>`, { onClose: () => res(null) });
    const i = d.querySelector("#egw"); setTimeout(() => { i.focus(); i.select?.(); }, 50);
    const ok = () => { const v = i.value; d.remove(); res(v); };
    d.querySelector("[data-j]").onclick = ok; i.onkeydown = e => { if (e.key === "Enter") ok(); };
    d.querySelector("[data-n]").onclick = () => { d.remove(); res(null); };
  });
}

/* ---------- Gerätespeicher (IndexedDB) ---------- */
const IDB = (() => {
  let dbP;
  const open = () => dbP || (dbP = new Promise((res, rej) => {
    const r = indexedDB.open("jd-aufbereitung", 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      db.createObjectStore("docs", { keyPath: ["col", "id"] }).createIndex("col", "col");
      db.createObjectStore("orig"); db.createObjectStore("thumb"); db.createObjectStore("queue", { keyPath: "k" });
    };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (store, mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(store, mode); const s = t.objectStore(store); let out; const r = fn(s); if (r) r.onsuccess = () => { out = r.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error("Speichern abgebrochen – ist der Gerätespeicher voll?")); }); };
  return {
    alle: () => tx("docs", "readonly", s => s.getAll()),
    put: (col, id, data) => tx("docs", "readwrite", s => s.put({ col, id, data })),
    del: (col, id) => tx("docs", "readwrite", s => s.delete([col, id])),
    blobPut: (store, id, blob) => tx(store, "readwrite", s => s.put(blob, id)),
    blobGet: (store, id) => tx(store, "readonly", s => s.get(id)),
    blobDel: (store, id) => tx(store, "readwrite", s => s.delete(id)),
    blobKeys: store => tx(store, "readonly", s => s.getAllKeys()),
    qPut: e => tx("queue", "readwrite", s => s.put(e)),
    qAlle: () => tx("queue", "readonly", s => s.getAll()),
    qDel: k => tx("queue", "readwrite", s => s.delete(k)),
  };
})();

/* ---------- Daten im Speicher ---------- */
const COLS = { kunden: "af_kunden", fahrzeuge: "af_fahrzeuge", auftraege: "af_auftraege", zeiten: "af_zeiten", medien: "af_medien", material: "af_material", schaeden: "af_schaeden", einst: "af_einstellungen" };
const COL_KEY = Object.fromEntries(Object.entries(COLS).map(([k, v]) => [v, k]));
const S = { kunden: {}, fahrzeuge: {}, auftraege: {}, zeiten: {}, medien: {}, material: {}, schaeden: {}, einst: {}, cloud: { an: false, user: null, status: "aus", offen: 0 }, ich: "" };
const geloescht = {}; // col:id → geändert (gelöschte Einträge, damit der Abgleich sie nicht zurückholt)

let renderPlan = 0;
function spaeterRendern() { if (renderPlan) return; renderPlan = setTimeout(() => { renderPlan = 0; window.render && window.render(true); }, 16); }

function speichern(key, id, data, { still = false } = {}) {
  const col = COLS[key];
  data = { ...data, id, geaendert: Date.now(), vonName: S.ich || "" };
  if (data.geloescht) { delete S[key][id]; geloescht[col + ":" + id] = data.geaendert; } else S[key][id] = data;
  IDB.put(col, id, data).catch(e => toast("Speichern auf dem Gerät ging nicht: " + e.message, 5000));
  Cloud.schieben(col, id, data);
  if (!still) spaeterRendern();
  return data;
}
const aendern = (key, id, patch, opt) => speichern(key, id, { ...(S[key][id] || {}), ...patch }, opt);
const loeschen = (key, id) => speichern(key, id, { ...(S[key][id] || {}), geloescht: true });

function einst() {
  const e = S.einst.allgemein || {};
  return {
    personen: e.personen || K.personen, stundensatzIntern: e.stundensatzIntern ?? K.stundensatzIntern, zielSatz: e.zielSatz ?? 65.45,
    mwst: e.mwst ?? K.mwst, referenzProzent: e.referenzProzent ?? 20, angebotTage: e.angebotTage ?? K.angebotTage,
    klassen: K.klassen.map(k => ({ ...k, zuschlag: e.zuschlaege?.[k.k] ?? k.zuschlag })),
    leistungen: [...K.leistungen.map(l => { const p = e.preise?.[l.nr || l.name]; return p != null ? { ...l, preis: p } : l; }).filter(l => !(e.aus || []).includes(l.nr || l.name)), ...(e.eigene || [])],
    material: [...K.material.map(m => ({ ...m, preis: e.matPreise?.[m.id] ?? m.preis })), ...(e.eigenesMaterial || [])],
    vorherSatz: e.vorherSatz || K.saetze.vorher, erstSatz: e.erstSatz || K.saetze.erst,
    endkontrolle: e.endkontrolle || K.endkontrolle, pflege: e.pflege ?? K.pflege, roh: e,
  };
}
const einstSetzen = patch => speichern("einst", "allgemein", { ...(S.einst.allgemein || {}), ...patch });

async function ladenVomGeraet() {
  const alle = await IDB.alle();
  for (const r of alle) { const k = COL_KEY[r.col]; if (!k) continue; if (r.data?.geloescht) { geloescht[r.col + ":" + r.id] = r.data.geaendert || 0; continue; } S[k][r.id] = r.data; }
}

/* ---------- Team-Datenbank (Supabase, dieselbe wie die Montage-App) ---------- */
const Cloud = (() => {
  const cfg = window.JD_CONFIG; let sb = null, kanal = null, laeuft = false;
  const lokalTest = /^(localhost|127\.|\[::1\])/.test(location.hostname) && !/[?&]cloud/.test(location.search);
  function client() { if (!sb && window.supabase && cfg?.url) sb = supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: true, autoRefreshToken: true } }); return sb; }
  async function start() {
    if (lokalTest || !client()) { S.cloud.status = lokalTest ? "test" : "aus"; return; }
    const { data } = await sb.auth.getSession();
    if (!data.session) { S.cloud.status = "abgemeldet"; return; }
    S.cloud.user = data.session.user; S.cloud.an = true; S.cloud.status = "verbinde";
    try {
      const { data: prof } = await sb.from("profiles").select("name").eq("id", S.cloud.user.id).maybeSingle();
      if (prof?.name && !localStorage.getItem("jdaIch")) S.ich = prof.name.split(" ")[0];
      const { data: own } = await sb.from("app_owner").select("id").eq("id", S.cloud.user.id).maybeSingle();
      S.cloud.chef = !!own;
      if (!own) { const { data: r } = await sb.from("docs").select("data").eq("col", "einstellungen").eq("id", "rollen").maybeSingle(); const rolle = r?.data?.map?.[S.cloud.user.id]; S.cloud.rolle = rolle || ""; S.cloud.chef = rolle === "chef"; }
    } catch (e) { /* Rolle egal */ }
    await holen(); abonnieren(); abarbeiten();
    setInterval(() => { holen().catch(() => {}); abarbeiten(); }, 60000);
    addEventListener("online", () => abarbeiten());
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { holen().catch(() => {}); abarbeiten(); } });
  }
  function uebernehmen(col, id, data) {
    const k = COL_KEY[col]; if (!k) return false;
    const lokal = S[k][id], gel = geloescht[col + ":" + id];
    const t = data?.geaendert || 0;
    if (lokal && (lokal.geaendert || 0) >= t) return false;
    if (gel && gel >= t) return false;
    if (data.geloescht) { delete S[k][id]; geloescht[col + ":" + id] = t; } else S[k][id] = data;
    IDB.put(col, id, data); return true;
  }
  async function holen() {
    let von = 0, neu = 0;
    for (;;) {
      const { data, error } = await sb.from("docs").select("col,id,data").in("col", Object.values(COLS)).range(von, von + 999);
      if (error) { S.cloud.status = "fehler"; S.cloud.fehler = error.message; throw error; }
      for (const r of data) if (uebernehmen(r.col, r.id, r.data)) neu++;
      if (data.length < 1000) break; von += 1000;
    }
    S.cloud.status = "ok"; S.cloud.zuletzt = Date.now(); if (neu) spaeterRendern(); else window.kopfZeigen && kopfZeigen();
  }
  function abonnieren() {
    kanal = sb.channel("af-docs").on("postgres_changes", { event: "*", schema: "public", table: "docs", filter: `col=in.(${Object.values(COLS).join(",")})` }, p => {
      const r = p.new && p.new.col ? p.new : null; if (r && uebernehmen(r.col, r.id, r.data)) spaeterRendern();
    }).subscribe();
  }
  // Warteschlange: Einträge und Dateien, die noch hoch müssen (überlebt Neustart und Funkloch)
  function schieben(col, id, data) { if (!S.cloud.an) return; IDB.qPut({ k: "d:" + col + ":" + id, art: "doc", col, id, data }).then(abarbeiten); }
  function dateiHoch(mid) { if (!S.cloud.an) return; IDB.qPut({ k: "m:" + mid, art: "medium", id: mid }).then(abarbeiten); }
  async function abarbeiten() {
    if (!S.cloud.an || laeuft || !navigator.onLine) return; laeuft = true;
    try {
      let q = await IDB.qAlle(); S.cloud.offen = q.length; kopfZeigen?.();
      for (const e of q.sort((a, b) => (a.art === "doc" ? 0 : 1) - (b.art === "doc" ? 0 : 1))) {
        try {
          if (e.art === "doc") {
            const { error } = await sb.from("docs").upsert({ col: e.col, id: e.id, data: e.data, updated_at: new Date().toISOString() });
            if (error) throw error;
          } else {
            const m = S.medien[e.id]; const blob = await IDB.blobGet("orig", e.id);
            if (!m || !blob) { await IDB.qDel(e.k); continue; }
            const { error } = await sb.storage.from("assets").upload("af/" + e.id, blob, { upsert: true, contentType: blob.type || m.typ || "application/octet-stream" });
            if (error) { const zuGross = /size|large|413|maximum/i.test(error.message || ""); aendern("medien", e.id, { cloud: zuGross ? "zu_gross" : "fehler", cloudFehler: error.message }, { still: true }); if (!zuGross) throw error; }
            else aendern("medien", e.id, { cloud: "ok" }, { still: true });
          }
          await IDB.qDel(e.k); S.cloud.offen = Math.max(0, S.cloud.offen - 1); kopfZeigen?.();
        } catch (err) { console.warn("Abgleich", err); S.cloud.status = "fehler"; S.cloud.fehler = err.message; break; }
      }
      if (S.cloud.status === "fehler" && !(await IDB.qAlle()).length) S.cloud.status = "ok";
    } finally { laeuft = false; kopfZeigen?.(); }
  }
  async function dateiHolen(mid) {
    if (!S.cloud.an) return null;
    const { data, error } = await sb.storage.from("assets").download("af/" + mid);
    if (error) return null; await IDB.blobPut("orig", mid, data); return data;
  }
  async function anmelden(email) { client(); const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } }); if (error) throw new Error(/signups|not allowed|not found/i.test(error.message) ? "Diese E-Mail ist noch nicht freigeschaltet. Zugang in der Montage-App anfragen." : error.message); }
  async function code(email, token) { const { error } = await sb.auth.verifyOtp({ email, token, type: "email" }); if (error) throw new Error("Code stimmt nicht oder ist abgelaufen."); location.reload(); }
  async function abmelden() { await sb.auth.signOut(); location.reload(); }
  async function funktion(body) {
    if (!S.cloud.an) throw new Error("Dafür bitte zuerst anmelden (Mehr → Team & Anmeldung).");
    const { data, error } = await sb.functions.invoke("aufbereitung", { body });
    if (error) { let t = ""; try { t = (await error.context?.json?.())?.fehler; } catch (e) {} throw new Error(t || (/404|not found|Failed to send/i.test(error.message) ? "Die Lexware-Verbindung ist noch nicht eingerichtet." : error.message)); }
    if (data?.fehler) throw new Error(data.fehler);
    return data;
  }
  return { start, schieben, dateiHoch, abarbeiten, dateiHolen, anmelden, code, abmelden, funktion, holen, get lokalTest() { return lokalTest; } };
})();

/* ---------- Medien: Original in voller Qualität auf dem Gerät, Vorschaubild extra ---------- */
const urlCache = new Map();
async function thumbUrl(mid) {
  if (urlCache.has("t" + mid)) return urlCache.get("t" + mid);
  let b = await IDB.blobGet("thumb", mid);
  if (!b) { const o = await origBlob(mid); if (o) { try { b = await vorschauBauen(o, S.medien[mid]?.video); if (b) await IDB.blobPut("thumb", mid, b); } catch (e) {} } }
  const u = b ? URL.createObjectURL(b) : ""; urlCache.set("t" + mid, u); return u;
}
async function origBlob(mid) { return (await IDB.blobGet("orig", mid)) || (await Cloud.dateiHolen(mid)); }
async function origUrl(mid) { if (urlCache.has("o" + mid)) return urlCache.get("o" + mid); const b = await origBlob(mid); const u = b ? URL.createObjectURL(b) : ""; if (u) urlCache.set("o" + mid, u); return u; }
// Bilder in Vorschauen nachladen: <img data-mid="…">
async function bilderNachladen(root = document) {
  for (const el of $$("[data-mid]:not([data-geladen])", root)) {
    el.dataset.geladen = "1"; const mid = el.dataset.mid;
    thumbUrl(mid).then(u => { if (u) el.src = u; else el.alt = "nicht auf diesem Gerät"; });
  }
}
function bildLaden(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("Bild lässt sich nicht öffnen")); i.src = src; }); }
async function bitmap(blob) { try { return await createImageBitmap(blob, { imageOrientation: "from-image" }); } catch (e) { const u = URL.createObjectURL(blob); try { return await bildLaden(u); } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); } } }
function canvasBlob(c, q = .85) { return new Promise(r => c.toBlob(r, "image/jpeg", q)); }
async function verkleinert(blob, max = 1600, q = .86) {
  const b = await bitmap(blob); const s = Math.min(1, max / Math.max(b.width, b.height));
  const c = document.createElement("canvas"); c.width = Math.round(b.width * s); c.height = Math.round(b.height * s);
  c.getContext("2d").drawImage(b, 0, 0, c.width, c.height); return { blob: await canvasBlob(c, q), w: b.width, h: b.height };
}
function videoFrame(blob) {
  return new Promise((res, rej) => {
    const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "metadata";
    const u = URL.createObjectURL(blob); v.src = u;
    const fertig = () => { const c = document.createElement("canvas"); const s = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * s || 480; c.height = v.videoHeight * s || 360; c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res({ c, w: v.videoWidth, h: v.videoHeight, dauer: v.duration }); };
    v.onloadeddata = () => { try { v.currentTime = Math.min(0.6, (v.duration || 1) / 2); } catch (e) { fertig(); } };
    v.onseeked = fertig; v.onerror = () => { URL.revokeObjectURL(u); rej(new Error("Video lässt sich nicht lesen")); };
    setTimeout(() => rej(new Error("Video-Vorschau dauert zu lange")), 15000);
  });
}
async function vorschauBauen(blob, video) {
  if (video) { const f = await videoFrame(blob); return canvasBlob(f.c, .8); }
  return (await verkleinert(blob, 480, .8)).blob;
}
// Aufnahmezeit aus EXIF (JPEG) – für Beweisfotos aus der Galerie
async function exifZeit(blob) {
  try {
    const buf = new DataView(await blob.slice(0, 131072).arrayBuffer()); if (buf.getUint16(0) !== 0xFFD8) return null;
    let o = 2; while (o < buf.byteLength - 4) { const m = buf.getUint16(o), l = buf.getUint16(o + 2); if (m === 0xFFE1) { const s = String.fromCharCode(...new Uint8Array(buf.buffer, o + 4, 4)); if (s === "Exif") { const t = new TextDecoder().decode(new Uint8Array(buf.buffer, o + 10, Math.min(l, buf.byteLength - o - 10))); const r = t.match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/); if (r) return new Date(+r[1], r[2] - 1, +r[3], +r[4], +r[5], +r[6]).getTime(); } } o += 2 + l; }
  } catch (e) {} return null;
}
async function sha256(blob) {
  if (!crypto.subtle || blob.size > 400e6) return "";
  const h = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}
// Datei speichern: Original unverändert (volle Qualität), Prüfsumme, Vorschau
async function mediumSpeichern(file, meta) {
  const id = neuId(); const video = /^video/.test(file.type) || /\.(mov|mp4|m4v|webm)$/i.test(file.name || "");
  await IDB.blobPut("orig", id, file);
  let thumb = null, w = 0, h = 0, dauer = 0;
  try { if (video) { const f = await videoFrame(file); thumb = await canvasBlob(f.c, .8); w = f.w; h = f.h; dauer = f.dauer; } else { const r = await verkleinert(file, 480, .8); thumb = r.blob; w = r.w; h = r.h; } } catch (e) { console.warn(e); }
  if (thumb) await IDB.blobPut("thumb", id, thumb);
  const exif = video ? null : await exifZeit(file);
  const m = speichern("medien", id, { ...meta, typ: file.type || (video ? "video/quicktime" : "image/jpeg"), video, name: file.name || "", groesse: file.size, w, h, dauer: dauer || 0, aufgenommen: exif || file.lastModified || Date.now(), am: Date.now(), sha: "", cloud: S.cloud.an ? "offen" : "lokal" });
  Cloud.dateiHoch(id);
  sha256(file).then(sha => sha && aendern("medien", id, { sha }, { still: true })).catch(() => {});
  return m;
}
const aktiveMedien = () => Object.values(S.medien).filter(m => !m.geloescht);
const medienVon = (aid, filter = {}) => aktiveMedien().filter(m => m.auftragId === aid && Object.entries(filter).every(([k, v]) => m[k] === v)).sort((a, b) => a.am - b.am);
const medium1 = (aid, satz, slot, seite) => medienVon(aid, { satz, slot, ...(seite ? { seite } : {}) }).pop();

// Kamera/Galerie über das System (liefert die Originaldatei in voller Qualität)
function dateiWaehlen({ video = false, kamera = true, mehrere = false, beides = false } = {}) {
  return new Promise(res => {
    const i = document.createElement("input"); i.type = "file";
    i.accept = beides ? "image/*,video/*" : video ? "video/*" : "image/*";
    if (kamera) i.setAttribute("capture", "environment");
    if (mehrere) i.multiple = true;
    i.style.display = "none"; document.body.appendChild(i);
    i.onchange = () => { res([...i.files]); i.remove(); };
    addEventListener("focus", () => setTimeout(() => { if (!i.files?.length) { i.remove(); } }, 1500), { once: true });
    i.click();
  });
}
async function aufnehmen(meta, opt = {}) {
  const files = await dateiWaehlen(opt); if (!files.length) return [];
  const out = []; for (const f of files) { toast(opt.mehrere && files.length > 1 ? `Speichere ${out.length + 1}/${files.length} …` : "Speichere in voller Qualität …", 1500); out.push(await mediumSpeichern(f, meta)); }
  toast(files.length > 1 ? `✓ ${files.length} Dateien gespeichert` : "✓ Gespeichert"); return out;
}

/* ---------- Kamera mit Vorlage: altes Foto halbdurchsichtig über dem Sucher ---------- */
async function kameraMitVorlage(vorlageMid, meta, titel = "") {
  if (!navigator.mediaDevices?.getUserMedia) { toast("Diese Kamera-Ansicht geht hier nicht – nimm die normale Kamera."); return aufnehmen(meta); }
  const vorlage = vorlageMid ? await origUrl(vorlageMid) || await thumbUrl(vorlageMid) : "";
  const ov = document.createElement("div"); ov.className = "kam";
  ov.innerHTML = `<div class="sucher"><video autoplay playsinline muted></video>${vorlage ? `<img class="geist" src="${vorlage}">` : ""}<div class="raster"></div>
    <div style="position:absolute;top:calc(10px + var(--safe-t));left:max(10px,var(--safe-l));right:max(10px,var(--safe-r));display:flex;justify-content:space-between;gap:8px;align-items:flex-start">
      <span class="chip" style="background:rgba(0,0,0,.6);color:#fff">${esc(titel)}</span><button class="btn sm" data-zu style="background:rgba(0,0,0,.6);color:#fff">✕</button></div></div>
    <div class="bedien"><div style="width:110px">${vorlage ? `<div class="tiny">Vorlage</div><input type="range" min="0" max="80" value="38" data-op>` : ""}</div>
    <button class="ausloeser" data-foto aria-label="Foto"></button><div style="width:110px" class="tiny right" data-res></div></div>`;
  document.body.appendChild(ov);
  const v = ov.querySelector("video"); let stream;
  const zu = () => { stream?.getTracks().forEach(t => t.stop()); ov.remove(); };
  ov.querySelector("[data-zu]").onclick = zu;
  ov.querySelector("[data-op]")?.addEventListener("input", e => { ov.querySelector(".geist").style.opacity = e.target.value / 100; });
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 4096 }, height: { ideal: 3072 } }, audio: false }); v.srcObject = stream; }
  catch (e) { zu(); toast("Kamera nicht erlaubt – nimm die normale Kamera."); return aufnehmen(meta); }
  v.onloadedmetadata = () => { ov.querySelector("[data-res]").textContent = `${v.videoWidth}×${v.videoHeight}`; };
  return new Promise(res => {
    ov.querySelector("[data-foto]").onclick = async () => {
      let blob = null; const track = stream.getVideoTracks()[0];
      try { if (window.ImageCapture) blob = await new ImageCapture(track).takePhoto(); } catch (e) { blob = null; }
      if (!blob) { const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d").drawImage(v, 0, 0); blob = await canvasBlob(c, .95); }
      zu(); const f = new File([blob], `foto_${Date.now()}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
      res([await mediumSpeichern(f, { ...meta, mitVorlage: true })]); toast("✓ Gespeichert");
    };
  });
}

/* ---------- Unterschrift ---------- */
function unterschrift(titel, text = "") {
  return new Promise(res => {
    const d = dialog(`<h2>${titel}</h2>${text ? `<div class="small mute" style="margin-bottom:8px">${text}</div>` : ""}<canvas class="sig"></canvas>
      <label class="f">Name in Druckbuchstaben</label><input class="i" id="sgn">
      <div class="row between" style="margin-top:12px"><button class="btn" data-l>Löschen</button><button class="btn pri" data-ok>Unterschrift speichern</button></div>`, { onClose: () => res(null) });
    const c = d.querySelector("canvas"); const r = c.getBoundingClientRect(); const dpr = devicePixelRatio || 1;
    c.width = r.width * dpr; c.height = r.height * dpr; const g = c.getContext("2d"); g.scale(dpr, dpr); g.lineWidth = 2.4; g.lineCap = "round"; g.strokeStyle = "#111";
    let ziehen = false, leer = true;
    const p = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.onpointerdown = e => { ziehen = true; leer = false; c.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...p(e)); };
    c.onpointermove = e => { if (!ziehen) return; g.lineTo(...p(e)); g.stroke(); };
    c.onpointerup = () => { ziehen = false; };
    d.querySelector("[data-l]").onclick = () => { g.clearRect(0, 0, c.width, c.height); leer = true; };
    d.querySelector("[data-ok]").onclick = async () => {
      if (leer) return toast("Bitte unterschreiben");
      const name = d.querySelector("#sgn").value.trim(); const blob = await new Promise(r2 => c.toBlob(r2, "image/png"));
      d.remove(); res({ blob, name });
    };
  });
}

/* ---------- Teilen / Herunterladen ---------- */
function herunterladen(blob, name) { const u = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); }
async function teilenOderLaden(files) {
  if (navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); return true; } catch (e) { if (e.name === "AbortError") return false; } }
  for (const f of files) herunterladen(f, f.name); return true;
}

/* ---------- ZIP (ohne Komprimierung, Originale bleiben unverändert) ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
async function crc32(blob) { let c = 0xFFFFFFFF; const CH = 8 << 20; for (let o = 0; o < blob.size; o += CH) { const u = new Uint8Array(await blob.slice(o, o + CH).arrayBuffer()); for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 0xFF] ^ (c >>> 8); } return (c ^ 0xFFFFFFFF) >>> 0; }
async function zipBauen(eintraege, fortschritt) {
  const teile = [], zentral = []; let off = 0; const enc = new TextEncoder();
  const d = new Date(); const zeit = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1); const datum = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  let i = 0;
  for (const { name, blob } of eintraege) {
    fortschritt && fortschritt(++i, eintraege.length);
    const n = enc.encode(name), crc = await crc32(blob), gr = blob.size;
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, zeit, true); h.setUint16(12, datum, true); h.setUint32(14, crc, true); h.setUint32(18, gr, true); h.setUint32(22, gr, true); h.setUint16(26, n.length, true); h.setUint16(28, 0, true);
    teile.push(h.buffer, n, blob);
    const z = new DataView(new ArrayBuffer(46)); z.setUint32(0, 0x02014b50, true); z.setUint16(4, 20, true); z.setUint16(6, 20, true); z.setUint16(8, 0x0800, true); z.setUint16(10, 0, true); z.setUint16(12, zeit, true); z.setUint16(14, datum, true); z.setUint32(16, crc, true); z.setUint32(20, gr, true); z.setUint32(24, gr, true); z.setUint16(28, n.length, true); z.setUint32(42, off, true);
    zentral.push(z.buffer, n); off += 30 + n.length + gr;
  }
  const zl = zentral.reduce((s, x) => s + (x.byteLength ?? x.length), 0);
  const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, eintraege.length, true); e.setUint16(10, eintraege.length, true); e.setUint32(12, zl, true); e.setUint32(16, off, true);
  return new Blob([...teile, ...zentral, e.buffer], { type: "application/zip" });
}

/* ---------- Skizzen ---------- */
// Kleines Auto von oben mit Kamera-Position (für die Foto-Positionen)
function skizzeFoto(f) {
  if (f.i) {
    const pos = { cockpit: [40, 48, 40, 22], fahrer: [16, 22, 30, 22], beifahrer: [64, 22, 50, 22], fond_l: [16, 38, 30, 38], fond_r: [64, 38, 50, 38], mitte: [40, 30, 40, 30], koffer: [40, 70, 40, 52] }[f.i] || [40, 40, 40, 30];
    return `<svg class="skizze" viewBox="0 0 80 74"><rect x="24" y="4" width="32" height="62" rx="10" fill="#26262b" stroke="#55555c"/><rect x="28" y="16" width="10" height="12" rx="2" fill="#3a3a40"/><rect x="42" y="16" width="10" height="12" rx="2" fill="#3a3a40"/><rect x="28" y="34" width="24" height="10" rx="2" fill="#3a3a40"/><circle cx="${pos[0]}" cy="${pos[1]}" r="4.5" fill="#d4bb82"/><line x1="${pos[0]}" y1="${pos[1]}" x2="${pos[2]}" y2="${pos[3]}" stroke="#d4bb82" stroke-width="1.6" stroke-dasharray="2 2"/></svg>`;
  }
  const w = (f.w || 0) * Math.PI / 180, r = f.nah ? 26 : 33, cx = 40 + Math.sin(-w) * r * -1, cy = 37 - Math.cos(w) * r;
  const x = 40 - Math.sin(w) * r, y = 37 - Math.cos(w) * r;
  return `<svg class="skizze" viewBox="0 0 80 74"><rect x="29" y="14" width="22" height="46" rx="8" fill="#26262b" stroke="#55555c"/><rect x="31.5" y="22" width="17" height="8" rx="2" fill="#3a4654"/><path d="M40 8 l-3 4 h6z" fill="#7a776f"/><circle cx="${x}" cy="${y}" r="4.5" fill="#d4bb82"/><line x1="${x}" y1="${y}" x2="40" y2="37" stroke="#d4bb82" stroke-width="1.6" stroke-dasharray="2 2"/></svg>`;
}
// Große Schadensskizze: Auto von oben, Seiten aufgeklappt
const ZONEN_AUSSEN = [
  ["Stoßstange vorn", "M110 26 h80 q8 0 8 8 v10 h-96 v-10 q0-8 8-8z"], ["Motorhaube", "M102 44 h96 v66 h-96z"], ["Windschutzscheibe", "M106 110 h88 v28 h-88z", 1],
  ["Dach", "M106 138 h88 v82 h-88z"], ["Heckscheibe", "M106 220 h88 v24 h-88z", 1], ["Heckklappe / Kofferraum", "M102 244 h96 v52 h-96z"], ["Stoßstange hinten", "M102 296 h96 v10 q0 8-8 8 h-80 q-8 0-8-8z"],
  ["Kotflügel VL", "M40 44 h50 v62 h-50z"], ["Tür VL", "M40 108 h50 v72 h-50z"], ["Tür HL", "M40 182 h50 v64 h-50z"], ["Seitenwand HL", "M40 248 h50 v48 h-50z"],
  ["Kotflügel VR", "M210 44 h50 v62 h-50z"], ["Tür VR", "M210 108 h50 v72 h-50z"], ["Tür HR", "M210 182 h50 v64 h-50z"], ["Seitenwand HR", "M210 248 h50 v48 h-50z"],
  ["Spiegel links", "M24 112 h14 v16 h-14z"], ["Spiegel rechts", "M262 112 h14 v16 h-14z"],
  ["Rad / Felge VL", "M4 60 h26 v34 h-26z"], ["Rad / Felge HL", "M4 252 h26 v34 h-26z"], ["Rad / Felge VR", "M270 60 h26 v34 h-26z"], ["Rad / Felge HR", "M270 252 h26 v34 h-26z"],
];
const ZONEN_INNEN = [
  ["Armaturenbrett", "M60 20 h180 v34 h-180z"], ["Lenkrad", "M76 58 h52 v20 h-52z"], ["Fahrersitz", "M70 82 h62 v70 h-62z"], ["Beifahrersitz", "M168 82 h62 v70 h-62z"],
  ["Mittelkonsole", "M136 58 h28 v94 h-28z"], ["Teppich / Fußmatten", "M60 156 h180 v16 h-180z"], ["Rückbank", "M64 176 h172 v62 h-172z"], ["Kofferraum", "M70 244 h160 v56 h-160z"],
  ["Türverkleidung links", "M40 70 h18 v170 h-18z"], ["Türverkleidung rechts", "M242 70 h18 v170 h-18z"], ["Dachhimmel", "M100 4 h100 v12 h-100z"],
];
function skizzeGross(ansicht, pins = []) {
  const z = ansicht === "innen" ? ZONEN_INNEN : ZONEN_AUSSEN;
  const kurz = n => n.replace("Rad / Felge ", "").replace("Stoßstange", "Stoßst.").replace("Heckklappe / Kofferraum", "Heckklappe").replace("Windschutzscheibe", "Scheibe").replace("Türverkleidung links", "").replace("Türverkleidung rechts", "").replace("Spiegel links", "").replace("Spiegel rechts", "").replace("Teppich / Fußmatten", "Teppich").replace("Seitenwand", "Seitenw.");
  const mitte = d => { const m = d.match(/M([\d.]+) ([\d.]+) h([\d.-]+) v([\d.-]+)/); if (m) return [+m[1] + +m[3] / 2, +m[2] + +m[4] / 2]; const n = d.match(/M([\d.]+) ([\d.]+) h([\d.-]+)/); return n ? [+n[1] + +n[3] / 2, +n[2] + 9] : [150, 150]; };
  return `<svg class="skizze-gross" viewBox="0 0 300 ${ansicht === "innen" ? 304 : 320}" data-skizze="${ansicht}">
    ${ansicht === "innen" ? "" : `<text x="150" y="16" class="beschr" style="font-size:9px">▲ vorn</text><text x="65" y="316" class="beschr">links (Fahrer)</text><text x="235" y="316" class="beschr">rechts</text>`}
    ${z.map(([n, d, glas]) => { const [x, y] = mitte(d); return `<path class="zone${glas ? " glas" : ""}" d="${d}" data-zone="${esc(n)}"><title>${esc(n)}</title></path>${kurz(n) ? `<text x="${x}" y="${y}" class="beschr">${esc(kurz(n))}</text>` : ""}`; }).join("")}
    ${pins.map(p => `<g class="pin ${p.cls || ""}" data-pin="${esc(p.id)}" style="cursor:pointer"><circle cx="${p.x}" cy="${p.y}" r="8"/><text x="${p.x}" y="${p.y}">${p.nr}</text></g>`).join("")}
  </svg>`;
}
function svgPunkt(svg, e) { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); return { x: Math.round(p.x), y: Math.round(p.y) }; }

/* ---------- Symbole ---------- */
const IC = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7M17 4a4 4 0 0 1 0 8M22 21c0-3-2-6-5-7"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
const ic = (n, s = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${s}>${IC[n] || ""}</svg>`;
