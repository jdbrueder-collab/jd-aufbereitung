/* JD Aufbereitung – Lackmessung: Fahrzeugskizze mit Messpunkten je Bauteil, Farbstufen, Bluetooth-Messgerät (NexPTG u. a.) */

/* ---------- Stufen (µm) ---------- */
const LACK_STUFEN = [
  { bis: 80, name: "dünn", lang: "dünner Lack – vorsichtig polieren", farbe: "#f2e14c", cls: "lk-duenn" },
  { bis: 200, name: "Original", lang: "Originallack ab Werk", farbe: "#4caf7a", cls: "lk-ok" },
  { bis: 350, name: "nachlackiert", lang: "zweite Lackschicht – nachlackiert", farbe: "#e0a63a", cls: "lk-nach" },
  { bis: 1000, name: "Spachtel", lang: "dünne Spachtelschicht", farbe: "#e9772f", cls: "lk-sp" },
  { bis: Infinity, name: "viel Spachtel", lang: "dicke Spachtelschicht", farbe: "#e05a4f", cls: "lk-sp2" },
];
const lackStufe = v => v > 0 ? LACK_STUFEN.find(s => v < s.bis) : null;
const LACK_AUFFAELLIG = 80; // so viel dicker als das Dach = auffällig

/* ---------- Fahrzeugtypen und Bauteile ---------- */
const LACK_TYPEN = [
  ["4t", "Limousine / Kombi / SUV"], ["2t", "Coupé / 3-Türer"], ["cab", "Cabrio"], ["van", "Van / Transporter"], ["pick", "Pickup"],
];
const LACK_GEO = {
  "Stoßstange vorn": "M110 26 h80 q8 0 8 8 v10 h-96 v-10 q0-8 8-8z", "Motorhaube": "M102 44 h96 v66 h-96z", "Dach": "M106 138 h88 v82 h-88z",
  "Heckklappe": "M102 244 h96 v52 h-96z", "Stoßstange hinten": "M102 296 h96 v10 q0 8-8 8 h-80 q-8 0-8-8z",
  "Kotflügel VL": "M40 44 h50 v62 h-50z", "Tür VL": "M40 108 h50 v72 h-50z", "Tür HL": "M40 182 h50 v64 h-50z", "Seitenwand HL": "M40 248 h50 v48 h-50z",
  "Kotflügel VR": "M210 44 h50 v62 h-50z", "Tür VR": "M210 108 h50 v72 h-50z", "Tür HR": "M210 182 h50 v64 h-50z", "Seitenwand HR": "M210 248 h50 v48 h-50z",
  "Schweller L": "M30 108 h8 v138 h-8z", "Schweller R": "M262 108 h8 v138 h-8z",
};
const LACK_GEO_2T = { "Tür VL": "M40 108 h50 v104 h-50z", "Seitenwand HL": "M40 214 h50 v82 h-50z", "Tür VR": "M210 108 h50 v104 h-50z", "Seitenwand HR": "M210 214 h50 v82 h-50z", "Schweller L": "M30 108 h8 v104 h-8z", "Schweller R": "M262 108 h8 v104 h-8z" };
// Messreihenfolge: Dach zuerst (fast immer Original = Vergleichswert), dann einmal ums Auto
const LACK_REIHE = ["Dach", "Motorhaube", "Kotflügel VL", "Tür VL", "Tür HL", "Seitenwand HL", "Schweller L", "Heckklappe", "Stoßstange hinten", "Seitenwand HR", "Schweller R", "Tür HR", "Tür VR", "Kotflügel VR", "Stoßstange vorn"];
function lackZonenFuer(typ) {
  let z = LACK_REIHE.slice();
  if (typ === "2t" || typ === "cab") z = z.filter(x => x !== "Tür HL" && x !== "Tür HR");
  if (typ === "cab") z = z.filter(x => x !== "Dach");
  return z;
}
const lackGeo = (typ, z) => ((typ === "2t" || typ === "cab") && LACK_GEO_2T[z]) || LACK_GEO[z];
const lackName = (typ, z) => typ === "pick" && z === "Heckklappe" ? "Ladeklappe" : typ === "van" && z === "Tür HR" ? "Schiebetür R" : z;

/* ---------- Daten ---------- */
// a.annahme.lackMess = { typ, proTeil, punkte: { Bauteil: [{ w, t }] } }; a.annahme.lack = { Bauteil: Ø } bleibt für Bericht/Altbestand
function lackDaten(a) {
  const n = a.annahme || {}; const m = structuredClone(n.lackMess || {});
  m.typ = m.typ || "4t"; m.proTeil = m.proTeil || 3; m.punkte = m.punkte || {};
  if (!n.lackMess && n.lack) Object.entries(n.lack).forEach(([z, v]) => { if (nn(v) > 0) m.punkte[z] = [{ w: nn(v), t: n.am || Date.now() }]; });
  return m;
}
function lackWerte(m, z) { return (m.punkte[z] || []).map(p => p.w).filter(v => v > 0); }
function lackZone(m, z) {
  const w = lackWerte(m, z); if (!w.length) return null;
  const sum = w.reduce((s, v) => s + v, 0);
  return { n: w.length, avg: Math.round(sum / w.length), min: Math.min(...w), max: Math.max(...w) };
}
function lackRef(m) { const d = lackZone(m, "Dach"); return d ? d.avg : null; }
function lackSichern(a, m) {
  const avg = {}; Object.keys(m.punkte).forEach(z => { const s = lackZone(m, z); if (s) avg[z] = s.avg; else delete m.punkte[z]; });
  const n = { ...(a.annahme || {}), lackMess: m, lack: avg };
  speichern("auftraege", a.id, { ...S.auftraege[a.id], annahme: n }, { still: true });
}

/* ---------- Skizze ---------- */
function lackSkizze(m, { aktiv = "", hell = false, klickbar = false } = {}) {
  const ref = lackRef(m);
  const kurz = z => z.replace("Stoßstange", "Stoßst.").replace("Seitenwand", "Seitenw.").replace("Kotflügel", "Kotfl.");
  const mitte = d => { const x = d.match(/M([\d.]+) ([\d.]+) h([\d.-]+)/), v = d.match(/v([\d.-]+)/); return [+x[1] + +x[3] / 2, +x[2] + (v ? +v[1] / 2 : 9)]; };
  const zonen = lackZonenFuer(m.typ);
  return `<svg class="lk-skizze${hell ? " hell" : ""}" viewBox="0 0 300 322" ${klickbar ? 'data-lk-skizze="1"' : ""}>
    <text x="150" y="14" class="lk-b">▲ vorn</text><text x="65" y="318" class="lk-b">links (Fahrer)</text><text x="235" y="318" class="lk-b">rechts</text>
    ${["M106 110 h88 v28 h-88z", ...(m.typ === "cab" ? ["M106 138 h88 v82 h-88z"] : []), "M106 220 h88 v24 h-88z"].map(d => `<path class="lk-glas" d="${d}"/>`).join("")}
    ${m.typ === "cab" ? `<text x="150" y="182" class="lk-b">Verdeck</text>` : ""}
    ${["M4 60 h22 v34 h-22z", "M4 252 h22 v34 h-22z", "M274 60 h22 v34 h-22z", "M274 252 h22 v34 h-22z"].map(d => `<path class="lk-rad" d="${d}"/>`).join("")}
    ${zonen.map(z => {
      const d = lackGeo(m.typ, z), s = lackZone(m, z), st = s && lackStufe(s.max), [x, y] = mitte(d);
      const schmal = z.startsWith("Schweller"), auff = s && ref && z !== "Dach" && s.max - ref >= LACK_AUFFAELLIG;
      const fill = st ? st.farbe : "";
      return `<g class="lk-z${z === aktiv ? " an" : ""}${auff ? " auff" : ""}" data-lkz="${esc(z)}"><path d="${d}" ${fill ? `style="fill:${fill}"` : ""}><title>${esc(lackName(m.typ, z))}</title></path>
        ${schmal ? (s ? `<text x="${x}" y="${y}" class="lk-v s" transform="rotate(-90 ${x} ${y})">${s.max}</text>` : "")
          : `<text x="${x}" y="${y - (s ? 6 : 0)}" class="lk-n${st ? " d" : ""}">${esc(kurz(lackName(m.typ, z)))}</text>${s ? `<text x="${x}" y="${y + 8}" class="lk-v">${s.n > 1 ? `Ø ${s.avg}` : s.avg}</text>${s.n > 1 ? `<text x="${x}" y="${y + 18}" class="lk-m">max ${s.max}</text>` : ""}` : ""}`}</g>`;
    }).join("")}
  </svg>`;
}
const lackLegende = () => `<div class="lk-leg">${LACK_STUFEN.map((s, i) => `<span><i style="background:${s.farbe}"></i>${i === 0 ? "unter 80" : i === LACK_STUFEN.length - 1 ? "über 1000" : `${LACK_STUFEN[i - 1].bis}–${s.bis}`} µm · ${s.name}</span>`).join("")}</div>`;

/* Karte im Reiter Annahme */
function lackKarte(a) {
  const m = lackDaten(a); const st = Object.keys(m.punkte).map(z => lackZone(m, z)).filter(Boolean);
  const zahlP = st.reduce((s, x) => s + x.n, 0), ref = lackRef(m);
  const auff = lackZonenFuer(m.typ).filter(z => { const s = lackZone(m, z); return s && (s.max >= 200 || (ref && z !== "Dach" && s.max - ref >= LACK_AUFFAELLIG)); });
  return `<div class="row" style="margin-top:12px;justify-content:space-between"><b>Lackschichtdicke</b><button class="btn sm pri" data-act="lackMessen">📏 ${zahlP ? "weiter messen" : "Lack messen"}</button></div>
    ${zahlP ? `<div class="small mute" style="margin:4px 0 8px">${zahlP} Messpunkte an ${st.length} Teilen${ref ? ` · Dach Ø ${ref} µm` : ""}${auff.length ? ` · <span class="warn-t">auffällig: ${auff.map(z => esc(lackName(m.typ, z))).join(", ")}</span>` : ""}</div>
      <div class="lk-klein" data-act="lackMessen">${lackSkizze(m)}</div>` : `<div class="tiny mute" style="margin-top:4px">Mit Messgerät per Bluetooth oder von Hand: Bauteil antippen, messen, fertig. Das Ergebnis kommt in den Zustandsbericht.</div>`}`;
}

/* ---------- Bluetooth-Messgerät ---------- */
// Web Bluetooth darf nur Dienste öffnen, die vorher genannt werden. NexPTG veröffentlicht seine Kennung nicht,
// deshalb: übliche Funk-Module + alle kurzen 16-Bit-Kennungen der Hersteller-Bereiche + selbst eingetragene.
const PTG_GESPERRT = new Set(["0000fffd", "00001812", "0000fffc"]);
function ptgDienste() {
  const l = ["6e400001-b5a3-f393-e0a9-e50e24dcca9e", "49535343-fe7d-4ae5-8fa9-9fafd205e455", "0000180a-0000-1000-8000-00805f9b34fb", "0000180f-0000-1000-8000-00805f9b34fb",
    "00010203-0405-0607-0809-0a0b0c0d1910", "0003cdd0-0000-1000-8000-00805f9b0131", "e7810a71-73ae-499d-8c15-faa9aef0c3f2", "0000ae00-0000-1000-8000-00805f9b34fb", "0000ae30-0000-1000-8000-00805f9b34fb",
    "000018f0-0000-1000-8000-00805f9b34fb", "0000ab00-0000-1000-8000-00805f9b34fb", "0000ae3a-0000-1000-8000-00805f9b34fb"];
  for (let i = 0; i < 256; i++) { const h = i.toString(16).padStart(2, "0"); ["ff", "fe"].forEach(p => { const k = `0000${p}${h}`; if (!PTG_GESPERRT.has(k)) l.push(`${k}-0000-1000-8000-00805f9b34fb`); }); }
  (JSON.parse(localStorage.getItem("jdaPtgDienste") || "[]")).forEach(u => l.push(u.toLowerCase()));
  return [...new Set(l)];
}
const PTG = {
  dev: null, verbunden: false, chars: [], log: [], live: null, regel: JSON.parse(localStorage.getItem("jdaPtgRegel") || "null"),
  hoerer: new Set(), lernen: null, sitzung: null, sitzT: 0, letzteDaten: 0,
  geht: () => !!navigator.bluetooth,
  protokoll(t) { this.log.push(`${new Date().toLocaleTimeString("de-DE")} ${t}`); if (this.log.length > 400) this.log.splice(0, 100); },
  melde(typ, x) { this.hoerer.forEach(f => { try { f(typ, x); } catch (e) { console.error(e); } }); },
  async verbinden() {
    if (!this.geht()) throw new Error("kein Bluetooth");
    const dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: ptgDienste() });
    this.dev = dev; this.protokoll(`Gerät gewählt: ${dev.name || "(ohne Namen)"} ${dev.id}`);
    localStorage.setItem("jdaPtgName", dev.name || "");
    dev.addEventListener("gattserverdisconnected", () => { this.verbunden = false; this.protokoll("Verbindung getrennt"); this.melde("status"); });
    await this.oeffnen();
  },
  async oeffnen() {
    const srv = await this.dev.gatt.connect(); this.chars = [];
    const dienste = await srv.getPrimaryServices().catch(e => { this.protokoll("Dienste: " + e.message); return []; });
    this.protokoll(`${dienste.length} Dienste freigegeben`);
    for (const d of dienste) {
      this.protokoll(`DIENST ${d.uuid}`);
      const cs = await d.getCharacteristics().catch(() => []);
      for (const c of cs) {
        const p = Object.entries(c.properties).filter(([, v]) => v === true).map(([k]) => k).join(",");
        this.protokoll(`  MERKMAL ${c.uuid} [${p}]`); this.chars.push(c);
        if (c.properties.read) { try { const v = await c.readValue(); this.protokoll(`    gelesen ${ptgHex(v)} "${ptgAscii(v)}"`); } catch (e) { /* manche sperren Lesen */ } }
        if (c.properties.notify || c.properties.indicate) {
          try { await c.startNotifications(); c.addEventListener("characteristicvaluechanged", e => this.daten(c.uuid, e.target.value)); this.protokoll(`    abonniert`); }
          catch (e) { this.protokoll(`    Abo fehlgeschlagen: ${e.message}`); }
        }
      }
    }
    this.verbunden = true; this.melde("status");
    if (!dienste.length) this.melde("fehler", "Das Gerät ist verbunden, gibt aber keine Daten frei. Bitte unter ⚙ das Protokoll an Claude schicken.");
  },
  trennen() { try { this.dev?.gatt?.disconnect(); } catch (e) { } this.verbunden = false; this.melde("status"); },
  daten(uuid, dv) {
    const b = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength); this.letzteDaten = Date.now();
    this.protokoll(`DATEN ${uuid.slice(4, 8)} ${ptgHex(dv)} "${ptgAscii(dv)}"`);
    if (this.lernen) this.lernen.pakete.push({ uuid, b: b.slice() });
    let v = null;
    if (this.regel) v = ptgLesen(this.regel, uuid, b);
    else if (b.length) { const t = ptgAscii(dv).match(/(\d+(?:[.,]\d+)?)/); if (t && /µm|um|mil/i.test(ptgAscii(dv))) v = nn(t[1]); }
    this.melde("roh", { uuid, b });
    if (v == null) return;
    this.live = v; this.melde("live", v);
    // Messung = zusammenhängende Werte > 0; fertig, wenn 0 kommt oder 0,7 s nichts mehr
    if (v > 0 && v < 5000) { (this.sitzung ||= []).push(v); clearTimeout(this.sitzT); this.sitzT = setTimeout(() => this.fertig(), 700); }
    else this.fertig();
  },
  fertig() {
    clearTimeout(this.sitzT); const s = this.sitzung; this.sitzung = null; if (!s || !s.length) return;
    const r = s.slice(-5).sort((x, y) => x - y); const w = Math.round(r[Math.floor(r.length / 2)]);
    this.melde("wert", w);
  },
};
const ptgHex = dv => [...new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength)].map(x => x.toString(16).padStart(2, "0")).join(" ");
const ptgAscii = dv => [...new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength)].map(c => c >= 32 && c < 127 ? String.fromCharCode(c) : ".").join("");
// Regel: { uuid, typ: u8|u16le|u16be|u32le|f32le|ascii, off, f (Faktor) }
function ptgLesen(r, uuid, b) {
  if (r.uuid && r.uuid !== uuid) return null;
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength); const o = r.off;
  try {
    let x;
    if (r.typ === "u8") x = dv.getUint8(o); else if (r.typ === "u16le") x = dv.getUint16(o, true); else if (r.typ === "u16be") x = dv.getUint16(o, false);
    else if (r.typ === "u32le") x = dv.getUint32(o, true); else if (r.typ === "f32le") x = dv.getFloat32(o, true);
    else if (r.typ === "ascii") { const m = String.fromCharCode(...b).match(/\d+(?:[.,]\d+)?/g); x = m && m[o] != null ? nn(m[o]) : null; }
    return x == null || !isFinite(x) ? null : Math.round(x * r.f);
  } catch (e) { return null; }
}
// Anlernen: alle Deutungen aller Pakete durchprobieren, die mit dem bekannten Wert passt, gewinnt
function ptgRegelFinden(pakete, ziel) {
  const tol = Math.max(8, ziel * .12), sc = new Map();
  const typen = [["u16le", 2], ["u16be", 2], ["u32le", 4], ["f32le", 4], ["u8", 1]];
  pakete.forEach(({ uuid, b }) => {
    const gesehen = new Set();
    const probe = r => { const v = ptgLesen(r, uuid, b); if (v != null && Math.abs(v - ziel) <= tol) { const k = JSON.stringify(r); if (!gesehen.has(k)) { gesehen.add(k); sc.set(k, (sc.get(k) || 0) + 1); } } };
    for (const [typ, n] of typen) for (let o = 0; o + n <= b.length; o++) for (const f of typ === "f32le" ? [1, 1000] : [1, .1, .01, 10]) probe({ uuid, typ, off: o, f });
    const m = String.fromCharCode(...b).match(/\d+(?:[.,]\d+)?/g) || []; m.forEach((_, i) => [1, .1, 10].forEach(f => probe({ uuid, typ: "ascii", off: i, f })));
  });
  const rang = r => ({ ascii: 0, u16le: 1, u16be: 2, u32le: 3, f32le: 4, u8: 5 }[r.typ] * 10 + (r.f === 1 ? 0 : 1));
  const best = [...sc.entries()].map(([k, n]) => ({ r: JSON.parse(k), n })).sort((x, y) => y.n - x.n || rang(x.r) - rang(y.r));
  return best.length ? best[0] : null;
}

/* ---------- Messdialog ---------- */
ACT.lackMessen = () => lackDialog(aktA());
function lackDialog(a) {
  if (!a) return;
  let m = lackDaten(a), aktiv = lackZonenFuer(m.typ).find(z => !lackWerte(m, z).length) || "Dach";
  const d = dialog(`<div id="lkInhalt"></div>`, { breit: true, onClose: () => { PTG.hoerer.delete(hoer); render(true); } });
  const inh = $("#lkInhalt", d);
  const naechste = () => { const zs = lackZonenFuer(m.typ); const i = zs.indexOf(aktiv); return zs.slice(i + 1).find(z => lackWerte(m, z).length < m.proTeil) || zs.find(z => !lackWerte(m, z).length) || null; };
  const zeichne = () => {
    const s = lackZone(m, aktiv), ref = lackRef(m), w = lackWerte(m, aktiv), live = PTG.live, st = lackStufe(live || 0);
    const zs = lackZonenFuer(m.typ); const fertig = zs.filter(z => lackWerte(m, z).length).length;
    inh.innerHTML = `<h2 style="margin-bottom:6px">Lackschichtdicke messen</h2>
      <div class="lk-geraet">${PTG.verbunden ? `<span class="ok-t">● ${esc(PTG.dev?.name || "Messgerät")} verbunden</span>${PTG.regel ? "" : ` · <span class="warn-t">noch nicht angelernt</span>`}<button class="btn sm ghost" data-lk="trennen">trennen</button>`
        : `<button class="btn sm" data-lk="verbinden">🔵 Messgerät verbinden</button><span class="tiny mute">${PTG.geht() ? (localStorage.getItem("jdaPtgName") ? "zuletzt: " + esc(localStorage.getItem("jdaPtgName")) : "NexPTG oder anderes Bluetooth-Gerät") : "ohne Bluetooth: Werte eintippen"}</span>`}
        <button class="btn sm ghost" data-lk="diag" title="Einstellungen und Protokoll">⚙</button></div>
      <div class="wahl lk-typ">${LACK_TYPEN.map(([k, t]) => `<button type="button" data-lktyp="${k}" class="${m.typ === k ? "an" : ""}">${t}</button>`).join("")}</div>
      <div class="lk-haupt">
        <div class="lk-links">${lackSkizze(m, { aktiv, klickbar: true })}${lackLegende()}</div>
        <div class="lk-rechts">
          <div class="lk-anzeige" style="${st ? `border-color:${st.farbe}` : ""}"><div class="tiny mute">${PTG.verbunden ? "Live vom Messgerät" : "Letzter Wert"}</div>
            <div class="lk-zahl" style="${st ? `color:${st.farbe}` : ""}">${live ? live : "–"}<small> µm</small></div><div class="small">${st ? esc(st.lang) : PTG.verbunden ? "Messgerät aufsetzen" : "&nbsp;"}</div></div>
          <div class="lk-teil"><div class="tiny mute">Jetzt messen · ${fertig}/${zs.length} Teile</div><div class="lk-tname">${esc(lackName(m.typ, aktiv))}</div>
            ${s ? `<div class="small">Ø ${s.avg} µm · min ${s.min} · max ${s.max}${ref && aktiv !== "Dach" ? ` · <span class="${s.max - ref >= LACK_AUFFAELLIG ? "warn-t" : "mute"}">${s.max - ref >= 0 ? "+" : ""}${s.max - ref} zum Dach</span>` : ""}</div>` : `<div class="small mute">${aktiv === "Dach" ? "Dach zuerst: fast immer Originallack, dient als Vergleich." : "Noch keine Messung."}</div>`}
            <div class="lk-punkte">${w.map((v, i) => { const t = lackStufe(v); return `<button class="chip" data-lkdel="${i}" style="border-color:${t.farbe}" title="Punkt löschen">${v} <span class="mute">×</span></button>`; }).join("")}${Array.from({ length: Math.max(0, m.proTeil - w.length) }, () => `<span class="chip lk-leer">·</span>`).join("")}</div>
            <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm" data-lk="eintippen">＋ Wert eintippen</button><button class="btn sm ghost" data-lk="weiter">Nächstes Teil ›</button></div>
            <div class="row tiny mute" style="gap:6px;margin-top:8px">Punkte je Teil <span class="wahl lk-pt">${[1, 3, 5].map(k => `<button type="button" data-lkpt="${k}" class="${m.proTeil === k ? "an" : ""}">${k}</button>`).join("")}</span></div>
          </div>
        </div>
      </div>
      <div class="row" style="justify-content:flex-end;margin-top:12px;gap:8px">${Object.keys(m.punkte).length ? `<button class="btn sm ghost" data-lk="leeren">alles löschen</button>` : ""}<button class="btn pri" data-lk="fertig">Fertig</button></div>`;
  };
  const neuerWert = v => {
    v = Math.round(nn(v)); if (!(v > 0)) return;
    (m.punkte[aktiv] ||= []).push({ w: v, t: Date.now() }); PTG.live = v; lackSichern(S.auftraege[a.id], m);
    if (navigator.vibrate) navigator.vibrate(lackStufe(v).bis > 200 ? [60, 60, 60] : 30);
    if (lackWerte(m, aktiv).length >= m.proTeil) { const n = naechste(); if (n) { aktiv = n; toast(`✓ weiter: ${lackName(m.typ, n)}`, 1400); } }
    zeichne();
  };
  const hoer = (typ, x) => {
    if (!d.isConnected) return;
    if (typ === "wert") neuerWert(x);
    else if (typ === "live") { const z = $(".lk-zahl", inh), st = lackStufe(x); if (z) { z.innerHTML = `${x || "–"}<small> µm</small>`; z.style.color = st ? st.farbe : ""; } }
    else if (typ === "status") zeichne();
    else if (typ === "fehler") toast(x, 6000);
  };
  PTG.hoerer.add(hoer);
  inh.addEventListener("click", async e => {
    const t = e.target.closest("[data-lk],[data-lkz],[data-lktyp],[data-lkdel],[data-lkpt]"); if (!t) return;
    if (t.dataset.lkz) { aktiv = t.dataset.lkz; return zeichne(); }
    if (t.dataset.lktyp) { m.typ = t.dataset.lktyp; if (!lackZonenFuer(m.typ).includes(aktiv)) aktiv = lackZonenFuer(m.typ)[0]; lackSichern(S.auftraege[a.id], m); return zeichne(); }
    if (t.dataset.lkpt) { m.proTeil = +t.dataset.lkpt; lackSichern(S.auftraege[a.id], m); return zeichne(); }
    if (t.dataset.lkdel != null) { m.punkte[aktiv].splice(+t.dataset.lkdel, 1); lackSichern(S.auftraege[a.id], m); return zeichne(); }
    const k = t.dataset.lk;
    if (k === "verbinden") {
      if (!PTG.geht()) return ptgOhneBluetooth();
      busy(t, async () => { try { await PTG.verbinden(); toast(PTG.regel ? "✓ Messgerät verbunden" : "✓ Verbunden – jetzt einmal anlernen (⚙)", 3500); } catch (e) { if (e.name !== "NotFoundError") throw e; } zeichne(); });
    } else if (k === "trennen") { PTG.trennen(); zeichne(); }
    else if (k === "diag") ptgDiagnose();
    else if (k === "eintippen") { const v = await eingabe(`${lackName(m.typ, aktiv)}: Wert in µm`, "", { typ: "number", knopf: "Speichern" }); if (v != null && nn(v) > 0) neuerWert(v); }
    else if (k === "weiter") { const n = naechste(); if (n) { aktiv = n; zeichne(); } else toast("Alle Teile gemessen"); }
    else if (k === "leeren") { if (await frage("Alle Messwerte löschen?", "Die Lackmessung dieses Auftrags wird geleert.", "Löschen", "bad")) { m.punkte = {}; lackSichern(S.auftraege[a.id], m); zeichne(); } }
    else if (k === "fertig") d.zu();
  });
  zeichne();
}

function ptgOhneBluetooth() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  dialog(`<h2>Bluetooth geht hier nicht</h2>${ios ? `<p>Apple lässt Bluetooth in Safari und in Apps vom Home-Bildschirm nicht zu.</p>
    <p><b>So geht es auf dem iPhone/iPad:</b></p><ol class="small"><li>Im App Store die kostenlose App <b>Bluefy – Web BLE Browser</b> laden.</li><li>Darin diese Adresse öffnen:<br><b>${esc(location.origin + location.pathname)}</b></li><li>Einmal anmelden (wie hier), dann unter Lack messen „Messgerät verbinden“.</li></ol>
    <p class="small mute">Vorher die NexPTG-App schließen: Das Messgerät verbindet sich nur mit einer App gleichzeitig.</p>`
    : `<p>Dieser Browser kann kein Bluetooth. Es geht mit Chrome oder Edge (Android, Windows, Mac).</p>`}
    <p class="small mute">Ohne Bluetooth: Wert vom Messgerät ablesen und mit „＋ Wert eintippen“ eintragen.</p>`);
}

function ptgDiagnose() {
  const d = dialog(`<div id="ptgD"></div>`, { breit: true, onClose: () => { PTG.hoerer.delete(h); PTG.lernen = null; } });
  const el = $("#ptgD", d);
  const zeichne = () => {
    const r = PTG.regel;
    el.innerHTML = `<h2>Messgerät</h2>
      <div class="small">${PTG.verbunden ? `<span class="ok-t">● verbunden:</span> ${esc(PTG.dev?.name || "")}` : "nicht verbunden"}</div>
      <div class="card" style="margin-top:10px"><h3>Anlernen</h3>
        <div class="small mute">Die App muss einmal lernen, wie das Gerät seine Werte schickt. Messgerät verbinden, dann auf die <b>blaue Kalibrierplatte</b> (ca. 90 µm) oder eine Stelle mit bekanntem Wert setzen und ein paar Sekunden ruhig halten bzw. mehrmals messen.</div>
        <div class="row" style="gap:8px;margin-top:8px"><input class="i" id="ptgZiel" inputmode="numeric" value="90" style="width:90px"><span class="small">µm bekannter Wert</span>
          <button class="btn sm pri" data-p="lernen" ${PTG.verbunden ? "" : "disabled"}>${PTG.lernen ? "lernt … " + Math.max(0, Math.ceil((PTG.lernen.ende - Date.now()) / 1000)) + " s" : "Anlernen starten"}</button></div>
        <div class="small" style="margin-top:8px">${r ? `✓ angelernt: ${esc(r.typ)} ab Byte ${r.off}${r.f !== 1 ? ` × ${r.f}` : ""} <button class="btn sm ghost" data-p="vergessen">vergessen</button>` : `<span class="warn-t">noch nicht angelernt</span>`}</div></div>
      <div class="card"><h3>Protokoll</h3><div class="small mute">Wenn etwas nicht klappt: Protokoll teilen und an Claude schicken.</div>
        <div class="row" style="gap:6px;margin:8px 0"><button class="btn sm" data-p="teilen">Teilen</button><button class="btn sm ghost" data-p="kopieren">Kopieren</button></div>
        <pre class="ptg-log">${esc(PTG.log.slice(-80).join("\n")) || "noch leer"}</pre></div>
      <div class="card"><h3>Zusätzliche Dienst-Kennung</h3><div class="small mute">Nur nötig, wenn Claude dir eine Kennung nennt.</div>
        <div class="row" style="gap:6px;margin-top:6px"><input class="i" id="ptgUuid" placeholder="z. B. 0000xxxx-0000-1000-8000-00805f9b34fb" value="${esc((JSON.parse(localStorage.getItem("jdaPtgDienste") || "[]"))[0] || "")}"><button class="btn sm" data-p="uuid">Speichern</button></div></div>`;
  };
  const h = typ => { if (d.isConnected && (typ === "status" || typ === "roh")) { const p = $(".ptg-log", el); if (p) p.textContent = PTG.log.slice(-80).join("\n"); if (typ === "status") zeichne(); } };
  PTG.hoerer.add(h);
  el.addEventListener("click", async e => {
    const t = e.target.closest("[data-p]"); if (!t) return; const k = t.dataset.p;
    if (k === "lernen") {
      const ziel = nn($("#ptgZiel", el).value); if (!(ziel > 0)) return toast("Bekannten Wert eintragen");
      PTG.lernen = { pakete: [], ende: Date.now() + 8000 }; const tick = setInterval(() => { if (!d.isConnected) return clearInterval(tick); zeichne(); }, 1000);
      setTimeout(() => {
        clearInterval(tick); const L = PTG.lernen; PTG.lernen = null; if (!L) return;
        if (!L.pakete.length) { toast("Es kamen keine Daten vom Gerät. Messgerät aufsetzen bzw. Messknopf drücken und nochmal.", 6000); return zeichne(); }
        const b = ptgRegelFinden(L.pakete, ziel);
        if (!b) { PTG.protokoll(`Anlernen: ${L.pakete.length} Pakete, kein Wert passt zu ${ziel}`); toast("Kein passender Wert gefunden. Bitte Protokoll an Claude schicken.", 6000); return zeichne(); }
        PTG.regel = b.r; localStorage.setItem("jdaPtgRegel", JSON.stringify(b.r)); PTG.protokoll(`Angelernt: ${JSON.stringify(b.r)} (${b.n} von ${L.pakete.length} Paketen)`);
        toast("✓ Angelernt – Werte kommen jetzt direkt", 3500); PTG.melde("status");
      }, 8000);
      zeichne();
    } else if (k === "vergessen") { PTG.regel = null; localStorage.removeItem("jdaPtgRegel"); zeichne(); }
    else if (k === "teilen" || k === "kopieren") {
      const txt = `JD Aufbereitung – Messgerät-Protokoll\n${navigator.userAgent}\nRegel: ${JSON.stringify(PTG.regel)}\n\n${PTG.log.join("\n")}`;
      if (k === "teilen" && navigator.share) navigator.share({ title: "Messgerät-Protokoll", text: txt }).catch(() => { });
      else navigator.clipboard.writeText(txt).then(() => toast("✓ kopiert"), () => toast("Kopieren ging nicht"));
    } else if (k === "uuid") {
      const u = $("#ptgUuid", el).value.trim().toLowerCase();
      localStorage.setItem("jdaPtgDienste", JSON.stringify(u ? [u] : [])); toast(u ? "✓ gespeichert – Gerät neu verbinden" : "entfernt");
    }
  });
  zeichne();
}

/* ---------- Bericht ---------- */
function lackBericht(a) {
  const m = lackDaten(a); const zs = lackZonenFuer(m.typ).filter(z => lackZone(m, z)); if (!zs.length) return "";
  const ref = lackRef(m);
  return `<h2>Lackschichtdicke</h2><div class="lk-ber"><div>${lackSkizze(m, { hell: true })}</div><div>
    <table><tr><th>Bauteil</th><th class="n">Punkte</th><th class="n">Ø µm</th><th class="n">max µm</th><th>Befund</th></tr>
    ${zs.map(z => { const s = lackZone(m, z), st = lackStufe(s.max), auff = ref && z !== "Dach" && s.max - ref >= LACK_AUFFAELLIG; return `<tr><td>${esc(lackName(m.typ, z))}</td><td class="n">${s.n}</td><td class="n">${s.avg}</td><td class="n">${s.max}</td><td><i class="lk-pkt" style="background:${st.farbe}"></i>${esc(st.name)}${auff ? " ⚠" : ""}</td></tr>`; }).join("")}</table>
    ${lackLegende()}<div class="klein">${ref ? `Vergleichswert Dach: Ø ${ref} µm. ⚠ = mindestens ${LACK_AUFFAELLIG} µm dicker als das Dach. ` : ""}Gemessen mit Schichtdickenmessgerät, Richtwerte; je nach Hersteller weicht der Originallack ab.</div></div></div>`;
}
