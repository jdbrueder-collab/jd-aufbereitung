/* JD Aufbereitung – Auftragsseite: Beratung/Angebot, Termin, Annahme, Arbeit, Abschluss, Medien, Kalkulation */
"use strict";
const ACT = {};
const TABS = [["beratung", "Beratung"], ["termin", "Termin"], ["annahme", "Annahme"], ["arbeit", "Arbeit"], ["abschluss", "Abschluss"], ["medien", "Medien"], ["kalkulation", "Kalkulation"]];
const getPfad = (o, p) => p.split(".").reduce((x, k) => x == null ? x : x[k], o);
function setPfad(o, p, v) { const ks = p.split("."); let x = o; ks.slice(0, -1).forEach(k => { if (x[k] == null || typeof x[k] !== "object") x[k] = {}; x = x[k]; }); x[ks[ks.length - 1]] = v; return o; }
const offen = (k, std = false) => (S.offen?.[k] ?? std) ? "open" : "";
const fotoDef = id => [...K.fotos, ...K.videos].find(f => f.id === id) || { id, name: id, gr: "Weitere" };
const istChef = () => !S.cloud.an || S.cloud.chef || Cloud.lokalTest;

function wahlFeld(label, f, opts, wert, { toggle = true } = {}) {
  return `${label ? `<label class="f">${label}</label>` : ""}<div class="wahl" data-wahl="${f}" ${toggle ? "data-toggle" : ""}>${opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<button type="button" data-act="wahl" data-v="${esc(v)}" class="${String(wert) === String(v) ? "an" : ""}">${esc(t)}</button>`; }).join("")}</div>`;
}
ACT.wahl = el => {
  const box = el.closest("[data-wahl]"); const [key, id, pfad] = box.dataset.wahl.split(":");
  let v = el.dataset.v; if (v === "true") v = true; else if (v === "false") v = false;
  const obj = structuredClone(S[key][id] || {}); const alt = getPfad(obj, pfad);
  setPfad(obj, pfad, box.hasAttribute("data-toggle") && String(alt) === String(v) ? null : v); speichern(key, id, obj);
};

/* ---------- Seite ---------- */
function seiteAuftrag(id, tab) {
  const a = S.auftraege[id]; if (!a) return { html: `<div class="leer">Auftrag nicht gefunden.<br><br><a href="#/">Zur Übersicht</a></div>` };
  const nx = naechster(a);
  tab = tab || nx.tab || "beratung";
  const k = kundeVon(a), f = fzVon(a), p = preis(a);
  const titelBild = medium1(a.id, "std", "a_fl", "nachher") || medium1(a.id, "std", "a_fl", "vorher") || medium1(a.id, "erst", "a_fl");
  const idx = PHASE_IDX[a.status] ?? 0;
  let h = `<div class="card gold">
    <div class="row nowrap" style="align-items:flex-start">
      <div class="ava" style="width:76px;height:57px">${titelBild ? `<img data-mid="${titelBild.id}">` : ic("cam", 'style="width:26px;height:26px;color:#666"')}</div>
      <div class="grow"><h2 style="margin:0">${esc(fzName(f))}</h2>
        <div class="small">${f.kennzeichen ? `<b>${esc(f.kennzeichen)}</b> · ` : ""}${esc(kundeName(k))}</div>
        <div class="chips" style="margin-top:5px"><span class="chip">${esc(a.nr || "")}</span><span class="chip ${a.status === "abgelehnt" ? "bad" : "gold"}">${phaseName(a.status)}</span>${istChef() && p.summe ? `<span class="chip">${euro(p.summe)}</span>` : ""}</div></div>
      <div class="row" style="flex-direction:column;gap:6px">${k.tel ? `<a class="btn sm" href="tel:${esc(telLink(k.tel))}">Anrufen</a><a class="btn sm" target="_blank" href="https://wa.me/${esc(telLink(k.tel).replace("+", ""))}">WhatsApp</a>` : ""}</div>
    </div>
    <div class="stepper">${PHASEN.map((_, i) => `<i class="${i < idx ? "an" : i === idx && a.status !== "abgelehnt" ? "jetzt" : ""}"></i>`).join("")}</div>
    ${a.status !== "abgelehnt" ? `<button class="btn pri block" style="margin-top:10px" data-go="#/a/${id}/${nx.tab}${nx.anker ? "/" + nx.anker : ""}">→ ${esc(nx.t)}</button>` : ""}
  </div>
  <div class="tabs-zeile"><div class="wahl" style="flex-wrap:nowrap;min-width:max-content">${TABS.filter(([t]) => t !== "kalkulation" || istChef()).map(([t, n]) => `<button data-go="#/a/${id}/${t}" class="${t === tab ? "an" : ""}" style="min-width:auto;flex:none;padding:6px 13px">${n}</button>`).join("")}</div></div>`;
  const fn = { beratung: tabBeratung, termin: tabTermin, annahme: tabAnnahme, arbeit: tabArbeit, abschluss: tabAbschluss, medien: tabMedien, kalkulation: tabKalkulation }[tab] || tabBeratung;
  h += fn(a);
  return { html: h };
}

/* ---------- Beratung, Leistungen, Preis, Angebot, Zusage ---------- */
function tabBeratung(a) {
  const id = a.id, b = a.beratung || {}, k = kundeVon(a), f = fzVon(a), p = preis(a), e = einst();
  const fb = `auftraege:${id}:beratung.`;
  const kl = e.klassen.find(x => x.k === f.klasse);
  let h = `<div class="card"><div class="row between"><h3 style="margin:0">Kunde & Fahrzeug</h3><div class="row"><button class="btn sm" data-go="#/k/${a.kundeId}">Kunde</button><button class="btn sm" data-act="fzBearb" data-id="${a.fahrzeugId}">Fahrzeug</button></div></div>
    <div class="small" style="margin-top:6px">${esc(kundeName(k))}${k.tel ? " · " + esc(k.tel) : ""}${k.email ? " · " + esc(k.email) : ""}<br>${esc(fzName(f))}${f.kennzeichen ? " · " + esc(f.kennzeichen) : ""}${f.farbe ? " · " + esc(f.farbe) : ""} · <span class="${kl ? "" : "warn-t"}">${kl ? esc(kl.name) : "Fahrzeugklasse fehlt"}</span></div></div>`;

  // Zustand
  const tipps = [];
  const hat = nr => (a.pos || []).some(x => x.nr === String(nr));
  const hatPaket = () => (a.pos || []).find(x => x.gruppe === "pakete");
  if (b.tierhaare && !hat(215)) tipps.push([215, "Tierhaare: Zusatz Hundehaare entfernen"]);
  if ((b.flecken || ["stark", "extrem"].includes(b.innen)) && !hat(214) && !hat(211) && !hat(210)) tipps.push([214, "Flecken / starke Verschmutzung: Polsterreinigung"]);
  if (b.leder && !hat(213) && !hat(209) && !["105", "106", "107"].includes(hatPaket()?.nr)) tipps.push([213, "Ledersitze: Lederreinigung"]);
  if (b.ziel === "Leasingrückgabe" && !hat(103)) tipps.push([103, "Leasingrückgabe: Paket Leasingrückläufer"]);
  if (b.ziel === "Verkauf" && !hatPaket()) tipps.push([104, "Verkauf: Basic (Glanz und Innenraum für bessere Fotos)"]);
  const swirls = ["starke Swirls", "Kratzer/Defekte"].includes(b.lack);
  h += `<div class="card"><details class="klapp" data-k="zust${id}" ${offen("zust" + id, !(a.pos || []).length)}><summary><h3 style="margin:0">Zustand beim Erstgespräch</h3><span class="small mute">${[b.aussen && "außen " + b.aussen, b.innen && "innen " + b.innen, b.lack].filter(Boolean).join(" · ")}</span></summary>
    ${wahlFeld("Verschmutzung außen", fb + "aussen", ["leicht", "normal", "stark"], b.aussen)}
    ${wahlFeld("Verschmutzung innen", fb + "innen", ["leicht", "normal", "stark", "extrem"], b.innen)}
    ${wahlFeld("Lack", fb + "lack", ["gut", "leichte Swirls", "starke Swirls", "Kratzer/Defekte"], b.lack)}
    <label class="f">Besonderheiten</label><div class="chips">${[["tierhaare", "Tierhaare"], ["raucher", "Raucher"], ["flecken", "Flecken auf Sitzen"], ["leder", "Ledersitze"], ["geruch", "Geruch"], ["folie", "Folie / PPF drauf"], ["keramik", "schon versiegelt"]].map(([kk, t]) => `<button class="chip ${b[kk] ? "gold" : ""}" data-act="wahl" data-v="true" style="cursor:pointer;min-height:34px" data-wrap>${t}</button>`.replace("data-act=\"wahl\"", `data-act="flag" data-f2="${fb + kk}"`)).join("")}</div>
    ${wahlFeld("Ziel des Kunden", fb + "ziel", ["Werterhalt", "Verkauf", "Leasingrückgabe", "Glanz / Show", "Pflege"], b.ziel)}
    <label class="f">Notizen aus dem Gespräch</label><textarea class="i" data-f="${fb}notiz" placeholder="Wünsche, Problemstellen, Budget …">${esc(b.notiz || "")}</textarea>
    ${tipps.length || swirls ? `<div style="margin-top:10px">${tipps.map(([nr, t]) => { const l = e.leistungen.find(x => x.nr === String(nr)); return l ? `<div class="hinweis row between"><span>💡 ${esc(t)}</span><button class="btn sm" data-act="posPlus" data-nr="${nr}">+ ${euro0(l.preis)}</button></div>` : ""; }).join("")}${swirls && ["103", "104", "101"].includes(hatPaket()?.nr) ? `<div class="hinweis warn">💡 Starke Swirls/Kratzer: One-Step reicht meist nicht – Premium (zweistufige Politur) oder Polierstunden anbieten.</div>` : ""}</div>` : ""}
  </details></div>`;

  // Leistungen
  h += `<div class="card"><div class="row between"><h3 style="margin:0">Leistungen</h3><div class="row"><button class="btn sm" data-act="posFrei">+ Freie Position</button><button class="btn sm pri" data-act="katalog">+ Leistung</button></div></div>
    ${(a.pos || []).length ? `<div style="margin-top:6px">${p.pos.map((x, i) => `<div class="pos"><div class="grow"><div style="font-weight:600">${esc(x.name)}</div><div class="tiny mute">${x.nr ? "Nr. " + esc(x.nr) + " · " : ""}${x.ab ? "ab-Preis · " : ""}${x.dauerH ? "ca. " + zahl(x.dauerH) + " h" : ""}${x.anfrage && !nn(x.preis) ? '<span class="warn-t">Preis eintragen</span>' : ""}</div></div>
      ${x.proStueck || x.einheit === "Stunde" || x.frei ? `<div class="menge"><button data-act="menge" data-i="${i}" data-d="-1">−</button><input class="i" value="${zahl(x.menge, 2)}" data-act-in="mengeSetzen" data-i="${i}" inputmode="decimal"><button data-act="menge" data-i="${i}" data-d="1">+</button></div>` : ""}
      <button class="btn sm ghost num" data-act="posPreis" data-i="${i}" title="Preis ändern">${euro(x.summe)}</button><button class="btn sm ghost" data-act="posWeg" data-i="${i}" aria-label="Entfernen">✕</button></div>`).join("")}</div>`
      : `<div class="leer" style="padding:16px">Noch keine Leistung. Tippe auf „+ Leistung“ und wähle ein Paket oder Einzelleistungen.</div>`}
  </div>`;

  // Preis
  if ((a.pos || []).length) {
    const erf = (a.pos || []).filter(x => x.gruppe === "pakete").map(x => ({ x, w: erfahrung(x.nr || x.name, f.klasse) || erfahrung(x.nr || x.name) })).filter(o => o.w);
    h += `<div class="card"><h3>Preis</h3><table class="t">
      <tr><td>Leistungen</td><td class="n">${euro(p.zw)}</td></tr>
      <tr><td>Zuschlag Fahrzeuggröße${kl && p.zuschlagAuto ? ` <span class="mute small">(${esc(kl.name)})</span>` : ""} <button class="btn sm ghost" data-act="zuschlag">ändern</button></td><td class="n">${euro(p.zuschlag)}</td></tr>
      ${p.rabattP ? `<tr><td>Rabatt ${zahl(p.rabattP)} %${a.referenz ? " (Referenzauto)" : ""}</td><td class="n">− ${euro(p.rabatt)}</td></tr>` : ""}
      <tr><td><b>Gesamt inkl. ${e.mwst} % MwSt.</b></td><td class="n"><b class="gold-t" style="font-size:18px">${euro(p.summe)}</b></td></tr>
      <tr><td class="mute small">netto / MwSt.</td><td class="n mute small">${euro(p.netto)} / ${euro(p.mwst)}</td></tr></table>
      <div class="row" style="margin-top:10px"><label class="row grow" style="gap:8px"><input type="checkbox" data-f="auftraege:${a.id}:referenz" ${a.referenz ? "checked" : ""}> Referenzauto-Aktion (− ${e.referenzProzent} %, Fotos/Videos dürfen gezeigt werden)</label></div>
      <div class="row" style="margin-top:6px"><span class="small mute">weiterer Rabatt %</span><input class="i" style="width:90px" inputmode="decimal" data-f="auftraege:${a.id}:rabattProzent" data-typ="zahl" value="${a.rabattProzent ?? ""}"></div>
      ${p.ab ? `<div class="hinweis">Enthält ab-Preise: Endpreis hängt von Verschmutzung, Lackzustand und Fahrzeuggröße ab.</div>` : ""}
      ${p.anfrage ? `<div class="hinweis warn">Bei „auf Anfrage“-Leistungen bitte den Preis in der Position eintragen.</div>` : ""}
      ${istChef() && erf.length ? erf.map(({ x, w }) => `<div class="hinweis ${w.satz < e.zielSatz ? "warn" : ""}"><b>Erfahrung ${esc(x.name)}</b> (${w.n} Auftr.): Ø ${zahl(w.h)} h Arbeit · Ø ${euro0(Math.round(w.mat))} Material · Ø ${euro0(Math.round(w.satz))}/h${w.satz < e.zielSatz ? ` – unter Ziel ${euro0(e.zielSatz)}/h` : ""}</div>`).join("") : ""}
    </div>`;
  }

  // Angebot
  const ang = a.angebot;
  h += `<div class="card" id="angebot"><h3>Angebot</h3>${!ang ? `<div class="small mute">Fasst die Leistungen oben als Angebot zusammen. Zum Ausdrucken, als PDF, per WhatsApp/Mail oder direkt in Lexware.</div><button class="btn pri block" style="margin-top:10px" data-act="angebotErstellen" ${(a.pos || []).length ? "" : "disabled"}>Angebot erstellen</button>`
    : `<div class="chips"><span class="chip gold">${esc(ang.nr)}</span><span class="chip">vom ${fmtD(ang.am)}</span><span class="chip">gültig bis ${fmtD(ang.gueltig)}</span>${ang.lexId ? `<span class="chip ok">in Lexware</span>` : ""}</div>
      <div class="grid2" style="margin-top:10px"><button class="btn" data-go="#/bericht/${a.id}/angebot">Ansehen / PDF</button>
      ${ang.lexId ? `<a class="btn" target="_blank" href="${esc(ang.lexLink)}">In Lexware öffnen</a>` : `<button class="btn" data-act="lexAngebot">In Lexware anlegen</button>`}
      <button class="btn" data-act="angebotSenden" data-wie="wa">Per WhatsApp</button><button class="btn" data-act="angebotSenden" data-wie="mail">Per E-Mail</button></div>
      ${ang.lexId && ang.lexSumme != null && Math.abs(ang.lexSumme - p.summe) > 0.009 ? `<div class="hinweis warn">Preis wurde seit dem Lexware-Angebot geändert (${euro(ang.lexSumme)} → ${euro(p.summe)}). <button class="btn sm" data-act="lexAngebot" data-neu="1">Neu in Lexware anlegen</button></div>` : ""}`}
  </div>`;

  // Entscheidung
  h += `<div class="card" id="entscheidung"><h3>Entscheidung des Kunden</h3>${a.status === "abgelehnt" ? `<div class="bad-t">Abgelehnt am ${fmtD(a.abgelehnt?.am)}${a.abgelehnt?.grund ? ": " + esc(a.abgelehnt.grund) : ""}</div><button class="btn sm" style="margin-top:8px" data-act="wiederOeffnen">Wieder öffnen</button>`
    : PHASE_IDX[a.status] >= PHASE_IDX.zugesagt ? `<div class="ok-t">✓ Zugesagt am ${fmtD(a.zusage?.am)}</div>`
    : `<div class="grid2"><button class="btn ok big" data-act="zusage" ${(a.pos || []).length ? "" : "disabled"}>✓ Kunde sagt Ja</button><button class="btn bad big" data-act="absage">✗ Nein / später</button></div>`}</div>`;

  // Erstaufnahme
  if (PHASE_IDX[a.status] >= PHASE_IDX.zugesagt && a.status !== "abgelehnt") {
    h += `<div class="card" id="erst"><h3>Erstaufnahme-Fotos</h3><div class="small mute" style="margin-bottom:8px">Kurz den Zustand bei der Zusage festhalten. Die ausführlichen Vorher-Fotos kommen bei der Annahme.</div>${shotGrid(a, "erst", e.erstSatz)}
      ${a.status === "zugesagt" ? `<button class="btn pri block" style="margin-top:12px" data-go="#/a/${a.id}/termin">Weiter: Termin vereinbaren</button>` : ""}</div>`;
  }
  if (PHASE_IDX[a.status] < PHASE_IDX.zugesagt && (a.pos || []).length) h += `<div class="preisleiste row between"><div><div class="tiny mute">Gesamt inkl. MwSt.${p.ab ? " · ab" : ""}</div><div class="summe num">${euro(p.summe)}</div></div><div class="right small">${p.dauerH ? `ca. ${zahl(p.dauerH)} h<br>` : ""}<span class="mute">${(a.pos || []).length} Position${a.pos.length > 1 ? "en" : ""}</span></div></div>`;
  return h;
}
ACT.flag = el => { const [key, id, pfad] = el.dataset.f2.split(":"); const o = structuredClone(S[key][id]); setPfad(o, pfad, !getPfad(o, pfad)); speichern(key, id, o); };

const aktA = () => S.auftraege[S.route?.id];
function posAendern(fn) { const a = aktA(); const pos = structuredClone(a.pos || []); fn(pos); aendern("auftraege", a.id, { pos }); }
function posAusLeistung(l) { return { id: neuId(), nr: l.nr, name: l.name, preis: l.preis, menge: 1, einheit: l.einheit, gruppe: l.gruppe, ab: !!l.ab, anfrage: !!l.anfrage, gross: !!l.gross, proStueck: !!l.proStueck, dauerH: l.dauerH || 0, schritte: l.schritte || [] }; }
function leistungDazu(l) {
  posAendern(pos => {
    if (l.gruppe === "pakete") { const i = pos.findIndex(x => x.gruppe === "pakete"); if (i >= 0) { pos.splice(i, 1, posAusLeistung(l)); toast(`Paket getauscht: ${l.name}`); return; } }
    const da = pos.find(x => x.nr && x.nr === l.nr); if (da && (l.proStueck || l.einheit === "Stunde")) { da.menge = nn(da.menge) + 1; return; }
    if (da) return toast("Ist schon drin");
    pos.push(posAusLeistung(l));
  });
}
ACT.posPlus = el => { const l = einst().leistungen.find(x => x.nr === el.dataset.nr); if (l) leistungDazu(l); };
ACT.katalog = () => {
  const e = einst(); let such = "";
  const d = dialog(`<h2>Leistung hinzufügen</h2><div class="such"><input class="i" id="kts" placeholder="Suchen …"></div><div id="ktl" style="margin-top:10px"></div><button class="btn pri block" data-fertig style="margin-top:10px">Fertig</button>`, { breit: true });
  const zeig = () => {
    const a = aktA(); const drin = new Set((a.pos || []).map(x => x.nr || x.name)); const q = such.toLowerCase();
    d.querySelector("#ktl").innerHTML = K.gruppen.map(([g, gn]) => {
      const l = e.leistungen.filter(x => x.gruppe === g && (!q || (x.name + " " + x.nr).toLowerCase().includes(q))); if (!l.length) return "";
      return `<details class="klapp" ${g === "pakete" || q ? "open" : ""} style="margin-bottom:8px"><summary><h3 style="margin:0">${gn}</h3><span class="small mute">${l.length}</span></summary><div style="margin-top:6px">${l.map(x => `<div class="lk ${drin.has(x.nr || x.name) ? "an" : ""}" data-lk="${esc(x.nr || x.name)}"><div class="grow"><div style="font-weight:600">${esc(x.name)}</div><div class="tiny mute">${x.nr ? "Nr. " + x.nr + " · " : ""}${x.dauerH ? "ca. " + zahl(x.dauerH) + " h · " : ""}${esc(x.info || x.einheit)}</div></div><div class="p">${x.anfrage ? "auf Anfrage" : (x.ab ? "ab " : "") + euro0(x.preis)}${x.proStueck ? `<div class="tiny mute right">je ${x.einheit === "Stunde" ? "Std." : "Stk."}</div>` : ""}</div></div>`).join("")}</div></details>`;
    }).join("") || `<div class="leer">Nichts gefunden.</div>`;
  };
  zeig();
  d.querySelector("#kts").oninput = ev => { such = ev.target.value; zeig(); };
  d.querySelector("#ktl").onclick = ev => { const c = ev.target.closest("[data-lk]"); if (!c) return; const l = e.leistungen.find(x => (x.nr || x.name) === c.dataset.lk); if (l) { leistungDazu(l); setTimeout(zeig, 30); } };
  d.querySelector("[data-fertig]").onclick = () => d.zu();
};
ACT.posFrei = async () => {
  const name = await eingabe("Freie Position", "", { hinweis: "z. B. Mehraufwand Insektenentfernung, Harzentfernung …" }); if (!name) return;
  const pr = await eingabe("Preis brutto (€)", "", { typ: "number" }); if (pr == null) return;
  posAendern(pos => pos.push({ id: neuId(), nr: "", name, preis: nn(pr), menge: 1, einheit: "Stück", gruppe: "frei", frei: true, schritte: [] }));
};
ACT.menge = el => posAendern(pos => { const x = pos[+el.dataset.i]; x.menge = Math.max(0.5, nn(x.menge) + +el.dataset.d); });
ACT.posPreis = async el => { const a = aktA(); const x = a.pos[+el.dataset.i]; const v = await eingabe(`Preis je ${x.einheit === "Stunde" ? "Stunde" : "Einheit"} (brutto) – ${x.name}`, String(x.preis).replace(".", ","), { typ: "text" }); if (v == null) return; posAendern(pos => { pos[+el.dataset.i].preis = nn(v); }); };
ACT.posWeg = el => posAendern(pos => pos.splice(+el.dataset.i, 1));
ACT.zuschlag = async () => { const a = aktA(); const p = preis(a); const v = await eingabe("Zuschlag Fahrzeuggröße (€)", String(p.zuschlag), { hinweis: `Automatisch: ${euro(p.zuschlagAuto)} (Website: Bus, SUV, Transporter + 50 bis 100 €). Leer lassen = automatisch.` }); if (v == null) return; aendern("auftraege", a.id, { zuschlag: v.trim() === "" ? null : nn(v) }); };
document.addEventListener("change", e => { const el = e.target.closest("[data-act-in='mengeSetzen']"); if (el) posAendern(pos => { pos[+el.dataset.i].menge = Math.max(0.5, nn(el.value)); }); });

ACT.angebotErstellen = () => { const a = aktA(); const j = Date.now(); aendern("auftraege", a.id, { angebot: { nr: a.nr, am: j, gueltig: j + einst().angebotTage * 864e5 }, status: a.status === "beratung" ? "angebot" : a.status }); toast("Angebot erstellt"); };
function angebotText(a) {
  const k = kundeVon(a), f = fzVon(a), p = preis(a);
  const anrede = k.nachname ? `Guten Tag ${k.anrede ? k.anrede + " " : ""}${k.nachname}` : "Guten Tag";
  return `${anrede},\n\nvielen Dank für das nette Gespräch. Hier unser Angebot ${a.angebot?.nr || a.nr} für Ihren ${fzName(f)}${f.kennzeichen ? " (" + f.kennzeichen + ")" : ""}:\n\n${p.pos.map(x => `• ${x.name}${x.menge !== 1 ? " × " + zahl(x.menge, 2) : ""}: ${euro(x.summe)}`).join("\n")}${p.zuschlag ? `\n• Zuschlag Fahrzeuggröße: ${euro(p.zuschlag)}` : ""}${p.rabattP ? `\n• Rabatt ${zahl(p.rabattP)} %${a.referenz ? " (Aktion Referenzauto)" : ""}: − ${euro(p.rabatt)}` : ""}\n\nGesamt: ${euro(p.summe)} inkl. MwSt.${p.dauerH ? `\nDauer: ca. ${zahl(p.dauerH)} Std.` : ""}${p.ab ? "\nDer Endpreis hängt vom Zustand des Fahrzeugs ab." : ""}\n\nGültig bis ${fmtD(a.angebot?.gueltig)}. Sagen Sie einfach Bescheid, dann machen wir einen Termin aus.\n\nViele Grüße\nJD Brüder · ${K.firma.tel} · ${K.firma.web}`;
}
ACT.angebotSenden = el => {
  const a = aktA(), k = kundeVon(a), t = angebotText(a);
  if (el.dataset.wie === "wa") { if (!k.tel) return toast("Beim Kunden fehlt die Telefonnummer"); open(`https://wa.me/${telLink(k.tel).replace("+", "")}?text=${encodeURIComponent(t)}`, "_blank"); }
  else location.href = `mailto:${encodeURIComponent(k.email || "")}?subject=${encodeURIComponent("Ihr Angebot " + (a.angebot?.nr || a.nr) + " – JD Brüder")}&body=${encodeURIComponent(t)}`;
};
ACT.zusage = async () => {
  const a = aktA(); if (!a.angebot) ACT.angebotErstellen();
  const b = S.auftraege[a.id];
  S.offen = { ...(S.offen || {}), ["zust" + a.id]: false };
  aendern("auftraege", a.id, { status: "zugesagt", zusage: { am: Date.now(), von: S.ich }, schritte: schritteAusPositionen(b, b.schritte || []) });
  toast("✓ Zugesagt – jetzt kurz die Erstaufnahme-Fotos"); location.hash = `#/a/${a.id}/beratung/erst`;
};
ACT.absage = async () => { const g = await eingabe("Warum nicht?", "", { hinweis: "z. B. zu teuer, später, woanders – hilft beim Kalkulieren.", knopf: "Als abgelehnt speichern" }); if (g == null) return; aendern("auftraege", aktA().id, { status: "abgelehnt", abgelehnt: { am: Date.now(), grund: g } }); };
ACT.wiederOeffnen = () => { const a = aktA(); aendern("auftraege", a.id, { status: a.angebot ? "angebot" : "beratung", abgelehnt: null }); };

/* ---------- Termin ---------- */
function tabTermin(a) {
  const t = a.termin || {}, p = preis(a), dauer = t.dauerH ?? (p.dauerH || null);
  const tag = t.start ? tagKey(t.start) : ""; const andere = tag ? auftragListe().filter(x => x.id !== a.id && x.termin?.start && x.status !== "abgelehnt" && tagKey(x.termin.start) === tag) : [];
  const k = kundeVon(a), f = fzVon(a);
  const best = t.start ? `Guten Tag${k.nachname ? " " + (k.anrede ? k.anrede + " " : "") + k.nachname : ""}, wir bestätigen Ihren Termin für Ihren ${fzName(f)} am ${fmtDK(t.start)} um ${fmtT(t.start)} Uhr bei JD Brüder, ${K.firma.zeile}.${t.hol ? " Wir holen das Fahrzeug bei Ihnen ab." : ""} Bitte persönliche Gegenstände vorher aus dem Fahrzeug nehmen. Bis dann! JD Brüder, ${K.firma.tel}` : "";
  return `<div class="card"><h3>Termin</h3>
    <label class="f">Beginn</label><input class="i" type="datetime-local" data-f="auftraege:${a.id}:termin.start" data-typ="zeit" value="${t.start ? isoLokal(t.start) : ""}">
    <div class="grid2 eng"><div><label class="f">Dauer (Std.)</label><input class="i" inputmode="decimal" data-f="auftraege:${a.id}:termin.dauerH" data-typ="zahl" value="${dauer ?? ""}" placeholder="${p.dauerH || ""}"></div>
    <div><label class="f">Abholung durch Kunde</label><input class="i" type="datetime-local" data-f="auftraege:${a.id}:termin.abholung" data-typ="zeit" value="${t.abholung ? isoLokal(t.abholung) : ""}"></div></div>
    ${dauer ? `<div class="small mute" style="margin-top:4px">≈ ${zahl(dauer / 8)} Arbeitstag${dauer > 8 ? "e" : ""} à 8 h</div>` : ""}
    ${wahlFeld("Hol- und Bringservice", `auftraege:${a.id}:termin.hol`, [[true, "Ja"], [false, "Nein"]], t.hol)}
    <label class="f">Notiz zum Termin</label><textarea class="i" data-f="auftraege:${a.id}:termin.notiz">${esc(t.notiz || "")}</textarea>
    ${andere.length ? `<div class="hinweis warn">Am selben Tag: ${andere.map(x => `<a href="#/a/${x.id}">${esc(auftragTitel(x))} ${fmtT(x.termin.start)}</a>`).join(", ")}</div>` : ""}
    ${t.start ? `<div class="grid2" style="margin-top:12px"><button class="btn" data-act="ics">In meinen Kalender</button><a class="btn" target="_blank" href="${k.tel ? `https://wa.me/${telLink(k.tel).replace("+", "")}?text=${encodeURIComponent(best)}` : "#"}">Bestätigung per WhatsApp</a></div>` : ""}
    ${t.start && PHASE_IDX[a.status] < PHASE_IDX.terminiert && a.status !== "abgelehnt" ? `<button class="btn pri block" style="margin-top:10px" data-act="terminFest">Termin fest eintragen</button>` : ""}
  </div>`;
}
ACT.terminFest = () => { const a = aktA(); aendern("auftraege", a.id, { status: "terminiert" }); toast("Termin steht ✓"); };
ACT.ics = () => {
  const a = aktA(), t = a.termin, k = kundeVon(a); const fm = x => new Date(x).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const ende = t.start + (nn(t.dauerH) || 2) * 3600000;
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//JD Brueder//Aufbereitung//DE", "BEGIN:VEVENT", `UID:${a.id}@jd-aufbereitung`, `DTSTAMP:${fm(Date.now())}`, `DTSTART:${fm(t.start)}`, `DTEND:${fm(ende)}`, `SUMMARY:${auftragTitel(a)} – ${kundeName(k)}`.replace(/,/g, "\\,"), `DESCRIPTION:${(a.pos || []).map(x => x.name).join(" + ")}${k.tel ? " · Tel. " + k.tel : ""}`.replace(/,/g, "\\,"), `LOCATION:${K.firma.zeile}`.replace(/,/g, "\\,"), "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  herunterladen(new Blob([ics], { type: "text/calendar" }), `Termin_${dateiName(auftragTitel(a))}.ics`);
};

/* ---------- Fotos: feste Positionen ---------- */
function shotGrid(a, satz, ids, seite) {
  const defs = ids.map(fotoDef); const gr = [...new Set(defs.map(d => d.gr))];
  const voll = defs.filter(d => medium1(a.id, satz, d.id, seite)).length;
  const quelle = localStorage.getItem("jdaQuelle") || "kamera";
  return `<div class="row between" style="margin-bottom:6px"><div class="small"><b class="gold-t">${voll}/${defs.length}</b> erledigt</div>
    <div class="wahl" style="gap:4px"><button class="${quelle === "kamera" ? "an" : ""}" data-act="quelle" data-v="kamera" style="min-width:0;min-height:32px;padding:3px 10px">Kamera</button><button class="${quelle === "galerie" ? "an" : ""}" data-act="quelle" data-v="galerie" style="min-width:0;min-height:32px;padding:3px 10px">Galerie</button></div></div>
    <div class="fortschritt" style="margin-bottom:10px"><i style="width:${defs.length ? voll / defs.length * 100 : 0}%"></i></div>
    ${gr.map(g => `<div class="tiny mute" style="margin:8px 0 5px;text-transform:uppercase;letter-spacing:1px">${esc(g)}</div><div class="shots">${defs.filter(d => d.gr === g).map(d => shotKachel(a, satz, d.id, seite, d)).join("")}</div>`).join("")}`;
}
function shotKachel(a, satz, slot, seite, d, label) {
  const m = medium1(a.id, satz, slot, seite);
  const v = seite === "nachher" ? medium1(a.id, satz, slot, "vorher") : null;
  d = d || { name: label || slot };
  return `<div class="shot ${m ? "voll" : ""}" data-act="shot" data-a="${a.id}" data-satz="${satz}" data-slot="${esc(slot)}" data-seite="${seite || ""}" data-label="${esc(label || d.name)}" ${d.video ? "data-video" : ""}>
    ${m ? `<img data-mid="${m.id}" alt="">${m.video ? '<span class="vid">▶ Video</span>' : ""}<div class="lbl">${esc(label || d.name)}</div>` : `${d.w != null || d.i ? skizzeFoto(d) : `<span style="font-size:22px;color:#666">${d.video ? "🎬" : "📷"}</span>`}<div class="leer-lbl">${esc(label || d.name)}</div>`}
    ${v ? `<div class="ecke"><img data-mid="${v.id}" alt=""></div>` : ""}</div>`;
}
ACT.quelle = el => { localStorage.setItem("jdaQuelle", el.dataset.v); render(true); };
ACT.shot = async el => {
  const { a: aid, satz, slot, seite, label } = el.dataset; const video = el.hasAttribute("data-video");
  const m = medium1(aid, satz, slot, seite || undefined);
  const meta = { auftragId: aid, satz, slot, seite: seite || null, label };
  const vorher = seite === "nachher" ? medium1(aid, satz, slot, "vorher") : null;
  if (m) return mediumAnsehen(m.id, { meta, vorher, video });
  const def = fotoDef(slot);
  const galerie = localStorage.getItem("jdaQuelle") === "galerie";
  if (!vorher && !def.tipp && !galerie) return aufnehmen(meta, { video, kamera: true });
  const d = dialog(`<h2>${esc(label)}</h2>${def.tipp ? `<div class="row nowrap" style="align-items:flex-start;gap:12px"><div style="width:90px;flex:none">${skizzeFoto(def).replace('class="skizze"', 'style="width:90px;height:80px"')}</div><div class="small">${esc(def.tipp)}</div></div>` : ""}
    ${vorher ? `<div class="small mute" style="margin:10px 0 6px">Vorher-Foto als Vorlage:</div><img data-mid="${vorher.id}" style="width:100%;max-height:200px;object-fit:contain;border-radius:10px;background:#000">` : ""}
    <div class="grid2" style="margin-top:12px">${vorher && !video ? `<button class="btn pri" data-k="vorlage">Mit Vorlage ausrichten</button>` : ""}
    <button class="btn ${vorher && !video ? "" : "pri"}" data-k="kamera">${video ? "🎬 Video aufnehmen" : "📷 Kamera"}</button><button class="btn" data-k="galerie">Aus Galerie</button></div>
    ${vorher && !video ? `<div class="tiny mute" style="margin-top:8px">„Kamera“ = volle Qualität der Handykamera. „Mit Vorlage“ legt das Vorher-Foto halbdurchsichtig über den Sucher, damit der Winkel genau gleich wird.</div>` : ""}`);
  bilderNachladen(d);
  d.onclick = async ev => { const b = ev.target.closest("[data-k]"); if (!b) return; d.zu(); const k = b.dataset.k;
    if (k === "vorlage") await kameraMitVorlage(vorher.id, meta, label); else await aufnehmen(meta, { video, kamera: k === "kamera" }); };
};
async function mediumAnsehen(mid, { meta, vorher, video, nachher } = {}) {
  const m = S.medien[mid]; if (!m) return;
  const ov = document.createElement("div"); ov.className = "voll-ov";
  const paar = vorher || nachher;
  ov.innerHTML = `<div class="leiste"><div><b>${esc(m.label || fotoDef(m.slot).name || "")}</b>${m.seite ? ` <span class="chip">${m.seite}</span>` : ""}<div class="tiny" style="opacity:.75">${fmtDT(m.aufgenommen || m.am)} · ${groesse(m.groesse || 0)}${m.w ? ` · ${m.w}×${m.h}` : ""}${m.sha ? ` · SHA ${m.sha.slice(0, 10)}…` : ""} · ${({ ok: "in der Cloud", offen: "wird hochgeladen", lokal: "nur auf diesem Gerät", zu_gross: "zu groß für die Cloud – nur auf dem Gerät", fehler: "Hochladen ging nicht" })[m.cloud] || ""}</div></div><button class="btn sm" data-zu style="background:rgba(255,255,255,.12);color:#fff">✕</button></div>
    <div class="bildbox"><span style="color:#888">Lädt Original …</span></div>
    <div class="unten"><button class="btn sm" data-x="teilen">Sichern / Teilen</button>${paar ? `<button class="btn sm pri" data-x="vgl">Vorher / Nachher</button>` : ""}${meta ? `<button class="btn sm" data-x="neu">Neu aufnehmen</button>` : ""}<button class="btn sm bad" data-x="weg">Löschen</button></div>`;
  document.body.appendChild(ov);
  const zu = () => ov.remove(); ov.querySelector("[data-zu]").onclick = zu;
  const u = await origUrl(mid); const box = ov.querySelector(".bildbox");
  box.innerHTML = u ? (m.video ? `<video src="${u}" controls playsinline autoplay></video>` : `<img src="${u}">`) : `<span style="color:#aaa;padding:20px;text-align:center">Das Original liegt nicht auf diesem Gerät${S.cloud.an ? " und nicht in der Cloud" : ""}.</span>`;
  ov.querySelector(".unten").onclick = async ev => {
    const b = ev.target.closest("[data-x]"); if (!b) return;
    if (b.dataset.x === "teilen") { const blob = await origBlob(mid); if (!blob) return toast("Original nicht vorhanden"); await teilenOderLaden([new File([blob], mediumDateiname(m), { type: blob.type || m.typ })]); }
    if (b.dataset.x === "vgl") { zu(); const vm = vorher ? vorher.id : mid, nm = vorher ? mid : nachher.id; vergleich(vm, nm, m.label || fotoDef(m.slot).name); }
    if (b.dataset.x === "neu") { zu(); const neu = await aufnehmen(meta, { video: m.video || video, kamera: localStorage.getItem("jdaQuelle") !== "galerie" }); if (neu.length) loeschen("medien", mid); }
    if (b.dataset.x === "weg") { if (await frage("Foto löschen?", m.satz === "schaden" || m.seite === "vorher" ? "Achtung: Das ist ein Beweisfoto. Wirklich löschen?" : "Das Original wird von diesem Gerät entfernt.", "Löschen", "bad")) { zu(); loeschen("medien", mid); IDB.blobDel("orig", mid); IDB.blobDel("thumb", mid); } }
  };
}
function mediumDateiname(m) {
  const a = S.auftraege[m.auftragId] || {}; const f = fzVon(a);
  const ext = (m.name || "").match(/\.\w+$/)?.[0] || (m.video ? ".mov" : /png/.test(m.typ) ? ".png" : ".jpg");
  const d = new Date(m.aufgenommen || m.am); const dt = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return dateiName(`${f.kennzeichen || a.nr || "JD"}_${m.seite || m.satz}_${m.label || fotoDef(m.slot).name || m.slot}_${dt}`) + ext;
}
async function vergleich(vMid, nMid, titel) {
  const ov = document.createElement("div"); ov.className = "voll-ov";
  const [vu, nu] = await Promise.all([origUrl(vMid), origUrl(nMid)]); const vm = S.medien[vMid];
  const ar = vm?.w && vm?.h ? `${vm.w}/${vm.h}` : "4/3";
  ov.innerHTML = `<div class="leiste"><b>${esc(titel || "Vorher / Nachher")}</b><button class="btn sm" data-zu style="background:rgba(255,255,255,.12);color:#fff">✕</button></div>
    <div class="bildbox" style="padding:0 6px"><div class="vgl" style="aspect-ratio:${ar};max-width:calc((var(--vh) - 170px - var(--safe-t) - var(--safe-b)) * ${ar})"><img src="${vu}"><img class="oben" src="${nu}"><div class="griff"></div><span class="tag" style="left:10px">VORHER</span><span class="tag" style="right:10px">NACHHER</span></div></div>
    <div class="unten"><button class="btn sm pri" data-b="neben">Vergleichsbild nebeneinander</button><button class="btn sm" data-b="ueber">übereinander</button></div>`;
  document.body.appendChild(ov); ov.querySelector("[data-zu]").onclick = () => ov.remove();
  const v = ov.querySelector(".vgl"), ob = v.querySelector(".oben"), gr = v.querySelector(".griff");
  const setz = x => { const r = v.getBoundingClientRect(); const p = Math.max(0, Math.min(100, (x - r.left) / r.width * 100)); ob.style.clipPath = `inset(0 0 0 ${p}%)`; gr.style.left = p + "%"; };
  v.onpointerdown = e => { v.setPointerCapture(e.pointerId); setz(e.clientX); v.onpointermove = ev => setz(ev.clientX); };
  v.onpointerup = () => { v.onpointermove = null; };
  ov.querySelector(".unten").onclick = async e => { const b = e.target.closest("[data-b]"); if (!b) return; await busy(b, async () => { const f = await vergleichsbild(vMid, nMid, b.dataset.b === "ueber"); await teilenOderLaden([f]); }); };
}
async function vergleichsbild(vMid, nMid, ueber) {
  const [vb, nb] = await Promise.all([origBlob(vMid), origBlob(nMid)]); const [v, n] = await Promise.all([bitmap(vb), bitmap(nb)]);
  const logo = await bildLaden("img/logo-quer.png").catch(() => null);
  const c = document.createElement("canvas"); const g = c.getContext("2d"); const gap = 12;
  if (!ueber) { const H = Math.min(v.height, n.height, 2400); const w1 = v.width * H / v.height, w2 = n.width * H / n.height; c.width = Math.round(w1 + w2 + gap); c.height = H; g.fillStyle = "#0b0b0c"; g.fillRect(0, 0, c.width, c.height); g.drawImage(v, 0, 0, w1, H); g.drawImage(n, w1 + gap, 0, w2, H); marke(g, 0, w1, H); marke(g, w1 + gap, w2, H, true); }
  else { const W = Math.min(v.width, n.width, 2400); const h1 = v.height * W / v.width, h2 = n.height * W / n.width; c.width = W; c.height = Math.round(h1 + h2 + gap); g.fillStyle = "#0b0b0c"; g.fillRect(0, 0, c.width, c.height); g.drawImage(v, 0, 0, W, h1); g.drawImage(n, 0, h1 + gap, W, h2); marke(g, 0, W, h1, false, 0); marke(g, 0, W, h2, true, h1 + gap); }
  function marke(g, x, w, h, nach, y = 0) { const s = Math.max(14, Math.round(Math.min(w, h) * 0.045)); g.font = `800 ${s}px Inter, Arial, sans-serif`; const t = nach ? "NACHHER" : "VORHER"; const tw = g.measureText(t).width; g.fillStyle = nach ? "rgba(180,151,89,.92)" : "rgba(0,0,0,.65)"; g.fillRect(x + s, y + s, tw + s * 1.2, s * 1.7); g.fillStyle = nach ? "#111" : "#fff"; g.fillText(t, x + s * 1.6, y + s * 2.2); if (nach && logo) { const lw = Math.min(w * 0.22, 420), lh = logo.height * lw / logo.width; const lx = x + w - lw - s, ly = y + h - lh - s * .6, pd = s * .35; g.fillStyle = "rgba(255,255,255,.92)"; g.beginPath(); g.roundRect ? g.roundRect(lx - pd, ly - pd, lw + 2 * pd, lh + 2 * pd, pd) : g.rect(lx - pd, ly - pd, lw + 2 * pd, lh + 2 * pd); g.fill(); g.drawImage(logo, lx, ly, lw, lh); } }
  const blob = await canvasBlob(c, .92); const m = S.medien[vMid];
  return new File([blob], dateiName(`${fzVon(S.auftraege[m.auftragId]).kennzeichen || "JD"}_${m.label || fotoDef(m.slot).name}_vorher-nachher`) + ".jpg", { type: "image/jpeg" });
}

/* ---------- Schadensbild ---------- */
const SCH_FARBE = { annahme: "", arbeit: "neu", abgabe: "neu" };
function schadenListe(aid) { return Object.values(S.schaeden).filter(s => s.auftragId === aid && !s.geloescht).sort((a, b) => a.nr - b.nr); }
function schadenKarte(a, phase) {
  const ans = S.ansicht?.[a.id] || "aussen"; const l = schadenListe(a.id);
  const pins = l.filter(s => s.ansicht === ans && s.x != null).map(s => ({ id: s.id, x: s.x, y: s.y, nr: s.nr, cls: SCH_FARBE[s.phase] || "" }));
  return `<div class="row between"><div class="wahl" style="gap:4px"><button class="${ans === "aussen" ? "an" : ""}" data-act="ansicht" data-v="aussen" style="min-height:34px">Außen</button><button class="${ans === "innen" ? "an" : ""}" data-act="ansicht" data-v="innen" style="min-height:34px">Innen</button></div>
    <span class="tiny mute"><span class="bad-t">●</span> bei Annahme · <span style="color:var(--blue)">●</span> später entdeckt</span></div>
    <div class="small mute" style="margin:8px 0">Tippe auf die Stelle am Auto, um einen Schaden einzutragen.</div>
    <div data-phase="${phase}" data-aid="${a.id}">${skizzeGross(ans, pins)}</div>
    ${l.length ? `<div class="liste" style="margin-top:10px">${l.map(s => { const ms = medienVon(a.id, { satz: "schaden", slot: s.id }); return `<div style="padding:9px 0"><div class="row nowrap"><span class="chip ${s.phase === "annahme" ? "bad" : "blue"}" style="min-width:30px;justify-content:center">${s.nr}</span><div class="grow"><b>${esc(s.zone || "")}</b> · ${esc(s.art || "")}${s.schwere ? ` · ${esc(s.schwere)}` : ""}<div class="tiny mute">${s.phase === "annahme" ? "bei Annahme vorhanden" : "während/nach der Arbeit entdeckt"} · ${fmtDT(s.am)}${s.notiz ? " · " + esc(s.notiz) : ""}</div></div>
      <button class="btn sm" data-act="schadenFoto" data-id="${s.id}">📷</button><button class="btn sm ghost" data-act="schadenBearb" data-id="${s.id}">✎</button></div>
      ${ms.length ? `<div class="shots" style="margin-top:6px;grid-template-columns:repeat(auto-fill,minmax(80px,1fr))">${ms.map(m => `<div class="shot voll" data-act="mAnsehen" data-id="${m.id}"><img data-mid="${m.id}">${m.video ? '<span class="vid">▶</span>' : ""}</div>`).join("")}</div>` : `<div class="tiny warn-t" style="margin-top:4px">Noch kein Beweisfoto</div>`}</div>`; }).join("")}</div>` : `<div class="tiny mute center" style="margin-top:8px">Keine Schäden eingetragen.</div>`}`;
}
ACT.ansicht = el => { S.ansicht = { ...(S.ansicht || {}), [S.route.id]: el.dataset.v }; render(true); };
document.addEventListener("click", e => {
  const svg = e.target.closest("[data-skizze]"); if (!svg) return;
  const wrap = svg.closest("[data-phase]"); if (!wrap) return;
  const pin = e.target.closest("[data-pin]"); if (pin) return schadenDialog(S.schaeden[pin.dataset.pin]);
  const pt = svgPunkt(svg, e); const zone = e.target.dataset?.zone || "";
  schadenDialog(null, { auftragId: wrap.dataset.aid, ansicht: svg.dataset.skizze, x: pt.x, y: pt.y, zone, phase: wrap.dataset.phase });
});
function schadenDialog(s, neu) {
  const istNeu = !s; s = s || { ...neu, art: "", schwere: "", notiz: "" };
  const zonen = s.ansicht === "innen" ? ZONEN_INNEN.map(z => z[0]) : ZONEN_AUSSEN.map(z => z[0]);
  let art = s.art, schwere = s.schwere;
  const d = dialog(`<h2>${istNeu ? "Schaden eintragen" : "Schaden " + s.nr}</h2>
    <label class="f">Stelle</label><select class="i" id="sz">${[...new Set([s.zone, ...zonen])].filter(Boolean).map(z => `<option ${z === s.zone ? "selected" : ""}>${esc(z)}</option>`).join("")}<option value="">andere Stelle …</option></select>
    <label class="f">Art</label><div class="wahl" id="sa">${K.schadenArten.map(x => `<button type="button" data-v="${esc(x)}" class="${x === art ? "an" : ""}" style="min-width:auto;flex:none;padding:6px 11px">${esc(x)}</button>`).join("")}</div>
    <label class="f">Stärke</label><div class="wahl" id="ss">${["leicht", "mittel", "stark"].map(x => `<button type="button" data-v="${x}" class="${x === schwere ? "an" : ""}">${x}</button>`).join("")}</div>
    <label class="f">Beschreibung</label><textarea class="i" id="sn" placeholder="z. B. 3 cm Kratzer bis auf die Grundierung">${esc(s.notiz || "")}</textarea>
    ${wahlInline("Wann entdeckt?", "sp", [["annahme", "bei Annahme"], ["arbeit", "während der Arbeit"], ["abgabe", "bei Abgabe"]], s.phase)}
    <div class="row between" style="margin-top:14px">${istNeu ? "<span></span>" : `<button class="btn bad sm" data-weg>Löschen</button>`}<div class="row"><button class="btn" data-ok>Speichern</button><button class="btn pri" data-ok data-foto>Speichern + Foto</button></div></div>`);
  const sel = (box, setter) => d.querySelector(box).onclick = ev => { const b = ev.target.closest("[data-v]"); if (!b) return; d.querySelectorAll(box + " button").forEach(x => x.classList.toggle("an", x === b)); setter(b.dataset.v); };
  let phase = s.phase || "annahme";
  sel("#sa", v => art = v); sel("#ss", v => schwere = v); sel("#sp", v => phase = v);
  d.querySelectorAll("[data-ok]").forEach(b => b.onclick = async () => {
    let zone = d.querySelector("#sz").value; if (!zone) zone = (await eingabe("Welche Stelle?")) || "";
    const id = s.id || neuId(); const nr = s.nr || (schadenListe(s.auftragId).reduce((m, x) => Math.max(m, x.nr || 0), 0) + 1);
    speichern("schaeden", id, { ...s, id, nr, zone, art, schwere, notiz: d.querySelector("#sn").value.trim(), phase, am: s.am || Date.now(), von: s.von || S.ich });
    d.zu(); if (b.hasAttribute("data-foto")) aufnehmen({ auftragId: s.auftragId, satz: "schaden", slot: id, label: `Schaden ${nr} ${zone}` }, { kamera: localStorage.getItem("jdaQuelle") !== "galerie" });
  });
  d.querySelector("[data-weg]")?.addEventListener("click", async () => { if (await frage("Schaden löschen?", "Die Fotos bleiben in den Medien erhalten.", "Löschen", "bad")) { loeschen("schaeden", s.id); d.zu(); } });
}
function wahlInline(label, id, opts, wert) { return `<label class="f">${label}</label><div class="wahl" id="${id}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" class="${v === wert ? "an" : ""}">${t}</button>`).join("")}</div>`; }
ACT.schadenFoto = el => { const s = S.schaeden[el.dataset.id]; aufnehmen({ auftragId: s.auftragId, satz: "schaden", slot: s.id, label: `Schaden ${s.nr} ${s.zone}` }, { kamera: localStorage.getItem("jdaQuelle") !== "galerie" }); };
ACT.schadenBearb = el => schadenDialog(S.schaeden[el.dataset.id]);
ACT.mAnsehen = el => mediumAnsehen(el.dataset.id);

/* ---------- Annahme ---------- */
function tabAnnahme(a) {
  const n = a.annahme || {}, f = `auftraege:${a.id}:annahme.`, e = einst();
  const lack = n.lack || {}; const werte = Object.values(lack).map(nn).filter(Boolean);
  const sigM = medium1(a.id, "sig", "annahme");
  const vorherFehlen = e.vorherSatz.filter(s => !medium1(a.id, "std", s, "vorher")).length;
  return `${n.fertig ? `<div class="hinweis">✓ Fahrzeug angenommen am ${fmtDT(n.am)}${n.von ? " von " + esc(n.von) : ""}. Alles bleibt änderbar.</div>` : ""}
  <div class="card"><h3>Übergabeprotokoll Annahme</h3>
    <div class="grid2"><div><label class="f">Kilometerstand</label><input class="i" inputmode="numeric" data-f="${f}km" data-typ="zahl" value="${n.km ?? ""}"></div>
    <div><label class="f">Schlüssel (Anzahl)</label><input class="i" inputmode="numeric" data-f="${f}schluessel" data-typ="zahl" value="${n.schluessel ?? ""}"></div></div>
    <label class="f">Tank / Akku: <b>${tankText(n.tank)}</b></label><input type="range" min="0" max="8" step="1" data-f="${f}tank" data-typ="zahl" value="${n.tank ?? 4}">
    ${wahlFeld("Fahrzeugschein dabei", f + "schein", [[true, "Ja"], [false, "Nein"]], n.schein)}
    ${wahlFeld("Warnleuchten im Tacho", f + "warn", [["keine", "keine"], ["ja", "ja – siehe Foto"]], n.warn)}
    <label class="f">Wertsachen / Gegenstände im Fahrzeug</label><input class="i" data-f="${f}wertsachen" value="${esc(n.wertsachen || "")}" placeholder="z. B. Kindersitz, Ladekabel, Sonnenbrille">
    <label class="f">Hinweise des Kunden</label><textarea class="i" data-f="${f}hinweise" placeholder="z. B. Steinschlag schon bekannt, Sitzheizung defekt …">${esc(n.hinweise || "")}</textarea>
    <details class="klapp" data-k="lack${a.id}" ${offen("lack" + a.id)} style="margin-top:12px"><summary><b>Lackschichtdicke messen (µm, freiwillig)</b><span class="small mute">${werte.length ? `${werte.length} Werte · ${Math.min(...werte)}–${Math.max(...werte)} µm` : ""}</span></summary>
      <div class="grid3" style="margin-top:8px">${K.lackZonen.map(z => { const v = nn(lack[z]); const w = v > 220 ? "bad-t" : v && v < 80 ? "warn-t" : ""; return `<div><label class="f ${w}" style="margin-top:4px">${esc(z)}</label><input class="i" inputmode="numeric" data-f="${f}lack.${z}" data-typ="zahl" value="${lack[z] ?? ""}"></div>`; }).join("")}</div>
      <div class="tiny mute" style="margin-top:6px">Über 220 µm: wahrscheinlich nachlackiert/gespachtelt (rot). Unter 80 µm: dünn – vorsichtig polieren (gelb).</div></details>
  </div>
  <div class="card"><h3>Schadensbild (Beweisfotos)</h3>${schadenKarte(a, "annahme")}</div>
  <div class="card"><h3>Vorher-Fotos</h3><div class="small mute" style="margin-bottom:8px">Immer dieselben Positionen – dann passen später Vorher und Nachher genau zusammen. Tippe auf ein Feld: du siehst, wo du stehen sollst.</div>${shotGrid(a, "std", e.vorherSatz, "vorher")}</div>
  <div class="card"><h3>Unterschrift Kunde</h3>${sigM ? `<div class="row nowrap"><img data-mid="${sigM.id}" style="height:70px;background:#fff;border-radius:8px;padding:4px"><div class="small">${esc(n.sigName || "")}<br><span class="mute">${fmtDT(sigM.am)}</span></div><button class="btn sm ghost" data-act="sig" data-wo="annahme">neu</button></div>`
    : `<div class="small mute">Der Kunde bestätigt den Zustand bei Annahme mit den eingetragenen Vorschäden.</div><button class="btn block" style="margin-top:8px" data-act="sig" data-wo="annahme">Unterschreiben lassen</button>`}</div>
  ${!n.fertig ? `<button class="btn pri block big" data-act="annahmeFertig">Annahme abschließen${vorherFehlen ? ` (${vorherFehlen} Fotos offen)` : ""}</button>` : `<button class="btn pri block big" data-go="#/a/${a.id}/arbeit">Weiter zur Arbeit</button>`}`;
}
ACT.sig = async el => {
  const a = aktA(), wo = el.dataset.wo;
  const r = await unterschrift(wo === "annahme" ? "Annahme bestätigen" : "Übergabe bestätigen", wo === "annahme" ? "Ich übergebe das Fahrzeug im dokumentierten Zustand. Die eingetragenen Vorschäden waren bei der Annahme vorhanden." : "Ich habe das Fahrzeug nach den vereinbarten Arbeiten zurückerhalten und den Zustand geprüft.");
  if (!r) return;
  const alt = medium1(a.id, "sig", wo); await mediumSpeichern(new File([r.blob], `unterschrift_${wo}.png`, { type: "image/png", lastModified: Date.now() }), { auftragId: a.id, satz: "sig", slot: wo, label: "Unterschrift " + wo });
  if (alt) loeschen("medien", alt.id);
  const cur = S.auftraege[a.id]; aendern("auftraege", a.id, { [wo]: { ...(cur[wo] || {}), sigName: r.name, sigAm: Date.now() } });
};
ACT.annahmeFertig = async () => {
  const a = aktA(), n = a.annahme || {}; const fehlt = [];
  if (n.km == null) fehlt.push("Kilometerstand"); const offenF = einst().vorherSatz.filter(s => !medium1(a.id, "std", s, "vorher")).length; if (offenF) fehlt.push(`${offenF} Vorher-Fotos`);
  if (!medium1(a.id, "sig", "annahme")) fehlt.push("Unterschrift");
  if (fehlt.length && !(await frage("Trotzdem abschließen?", `Es fehlt noch: ${fehlt.join(", ")}.`, "Trotzdem abschließen", "warn"))) return;
  aendern("auftraege", a.id, { annahme: { ...n, fertig: true, am: n.am || Date.now(), von: S.ich }, status: PHASE_IDX[a.status] < PHASE_IDX.angenommen ? "angenommen" : a.status });
  if (!(a.schritte || []).length) aendern("auftraege", a.id, { schritte: schritteAusPositionen(S.auftraege[a.id], []) });
  location.hash = `#/a/${a.id}/arbeit`;
};

/* ---------- Arbeit: Stoppuhr je Schritt und Person ---------- */
function tabArbeit(a) {
  const e = einst(), fuer = S.fuer || S.ich || e.personen[0];
  const z = zeitenVon(a.id), lauf = z.filter(x => !x.bis), gesamt = summeZ(z), p = preis(a);
  const soll = nn(a.termin?.dauerH) || p.dauerH;
  let h = "";
  if (PHASE_IDX[a.status] < PHASE_IDX.angenommen) h += `<div class="hinweis warn">Fahrzeug ist noch nicht angenommen. Erst <a href="#/a/${a.id}/annahme">Annahme mit Vorher-Fotos und Schäden</a> machen – das schützt euch.</div>`;
  if (!(a.schritte || []).length) h += `<div class="card center"><div class="mute">Noch keine Arbeitsschritte.</div><button class="btn pri" style="margin-top:10px" data-act="schritteAnlegen">Schritte aus den Leistungen anlegen</button></div>`;
  h += `<div class="card"><div class="row between"><div><div class="tiny mute">Arbeitszeit gesamt</div><div class="timer uhr" data-uhr-a="${a.id}">${fmtDur(gesamt)}</div></div><div class="right small">${soll ? `geplant ${zahl(soll)} h<br><span class="${stdDez(gesamt) > soll ? "bad-t" : "mute"}">${zahl(stdDez(gesamt) / soll * 100, 0)} %</span>` : ""}</div></div>
    ${soll ? `<div class="fortschritt" style="margin-top:6px"><i style="width:${Math.min(100, stdDez(gesamt) / soll * 100)}%;${stdDez(gesamt) > soll ? "background:var(--bad)" : ""}"></i></div>` : ""}
    <label class="f">Wer arbeitet?</label><div class="wahl">${e.personen.map(x => `<button data-act="fuer" data-v="${esc(x)}" class="${x === fuer ? "an" : ""}">${esc(x)}${lauf.some(l => l.person === x) ? " ●" : ""}</button>`).join("")}</div>
    ${lauf.map(l => { const s = schrittVon(a, l.schrittId); return `<div class="row nowrap" style="margin-top:10px;background:rgba(76,175,122,.1);border:1px solid #2f6b4b;border-radius:12px;padding:8px 10px"><span class="punkt laeuft"></span><div class="grow"><b>${esc(l.person)}</b> · ${esc(s?.name || "?")}<div class="timer" data-uhr-z="${l.id}">${fmtDur(dauerZ(l))}</div></div><button class="btn warn" data-act="pause" data-p="${esc(l.person)}" title="Pause" style="min-width:46px">⏸</button><button class="btn ok" data-act="sFertig" data-id="${l.schrittId}" title="Schritt fertig" style="min-width:46px">✓</button></div>`; }).join("")}
    ${!lauf.length && z.length ? `<div class="small warn-t" style="margin-top:8px">⏸ Pause – tippe bei einem Schritt auf ▶, um weiterzumachen.</div>` : ""}
  </div>`;
  h += (a.schritte || []).map((s, i) => {
    const zs = z.filter(x => x.schrittId === s.id), l = zs.filter(x => !x.bis), ms = summeZ(zs), mat = materialVon(a.id).filter(x => x.schrittId === s.id);
    const meinLauf = l.find(x => x.person === fuer);
    const st = s.status === "fertig" ? "ok" : l.length ? "laeuft" : zs.length ? "pause" : "";
    const fotosZahl = medienVon(a.id, { satz: "schritt" }).filter(m => m.slot.startsWith(s.id + "#")).length;
    return `<div class="schritt ${l.length ? "laeuft" : ""} ${s.status === "fertig" ? "fertig" : ""}">
      <div class="kopf"><span class="punkt ${st}"></span><div class="grow" style="min-width:0"><b>${esc(s.name)}</b><div class="tiny mute">${s.status === "fertig" ? "✓ fertig" + (s.fertigVon ? " · " + esc(s.fertigVon) : "") + " · " : ""}<span class="timer" data-uhr-s="${s.id}">${fmtStd(ms)}</span>${l.length ? " · " + l.map(x => esc(x.person)).join(", ") : ""}${mat.length ? ` · ${mat.length} Material` : ""}${fotosZahl ? ` · 📷 ${fotosZahl}` : ""}</div></div>
      ${s.status === "fertig" ? `<button class="btn sm ghost" data-act="sWieder" data-id="${s.id}">↺</button>` : meinLauf ? `<button class="btn warn sm" data-act="pause" data-p="${esc(fuer)}">⏸</button>` : `<button class="btn ok sm" data-act="sStart" data-id="${s.id}" style="min-width:52px">▶</button>`}</div>
      <details class="klapp" data-k="s${s.id}" ${offen("s" + s.id, !!meinLauf)} style="margin-top:6px"><summary class="small mute">Fotos, Material, Notiz</summary>
        ${(s.shots || []).length ? `<div class="tiny mute" style="margin:8px 0 4px">Vorher / Nachher dieses Schritts</div>${s.shots.map((sh, j) => `<div class="grid2" style="margin-bottom:6px">${shotKachel(a, "schritt", `${s.id}#${j}`, "vorher", null, `${sh} – vorher`)}${shotKachel(a, "schritt", `${s.id}#${j}`, "nachher", null, `${sh} – nachher`)}</div>`).join("")}` : ""}
        <div class="row between" style="margin-top:8px"><span class="tiny mute">Weitere Fotos / Videos</span><div class="row"><button class="btn sm" data-act="sFoto" data-id="${s.id}">📷 Foto</button><button class="btn sm" data-act="sFoto" data-id="${s.id}" data-video>🎬 Video</button><button class="btn sm ghost" data-act="sShot" data-id="${s.id}">+ Position</button></div></div>
        ${(() => { const fr = medienVon(a.id, { satz: "schritt", slot: s.id + "#frei" }); return fr.length ? `<div class="shots" style="margin-top:6px;grid-template-columns:repeat(auto-fill,minmax(80px,1fr))">${fr.map(m => `<div class="shot voll" data-act="mAnsehen" data-id="${m.id}"><img data-mid="${m.id}">${m.video ? '<span class="vid">▶</span>' : ""}</div>`).join("")}</div>` : ""; })()}
        <div class="row between" style="margin-top:10px"><span class="tiny mute">Material</span><button class="btn sm" data-act="matPlus" data-id="${s.id}">+ Material</button></div>
        ${mat.map(m => `<div class="row small" style="padding:4px 0;border-bottom:1px solid var(--line)"><span class="grow">${esc(m.name)}</span><span class="num">${zahl(m.menge, 2)} ${esc(m.einheit)}</span>${istChef() && m.preis ? `<span class="mute num">${euro(nn(m.menge) * nn(m.preis))}</span>` : ""}<button class="btn sm ghost" data-act="matWeg" data-id="${m.id}">✕</button></div>`).join("")}
        <label class="f">Notiz</label><textarea class="i" data-f="auftraege:${a.id}:schritte.${i}.notiz" style="min-height:50px">${esc(s.notiz || "")}</textarea>
        <div class="row between" style="margin-top:8px">${s.status !== "fertig" ? `<button class="btn sm ok" data-act="sFertig" data-id="${s.id}">✓ Schritt fertig</button>` : "<span></span>"}${!zs.length ? `<button class="btn sm ghost bad-t" data-act="sWeg" data-id="${s.id}">Schritt entfernen</button>` : ""}</div>
      </details></div>`;
  }).join("");
  h += `<div class="row" style="margin:8px 0 14px"><button class="btn sm" data-act="schrittPlus">+ Schritt</button><button class="btn sm" data-act="zeitPlus">+ Zeit nachtragen</button>${lauf.length ? `<button class="btn sm warn" data-act="pause" data-p="">⏸ Alle pausieren</button>` : ""}</div>`;
  if (z.length) h += `<div class="card"><details class="klapp" data-k="zl${a.id}" ${offen("zl" + a.id)}><summary><h3 style="margin:0">Zeiten (${z.length})</h3><span class="small mute">korrigieren</span></summary><div class="liste" style="margin-top:6px">${z.slice().reverse().map(x => `<div class="row small" style="padding:7px 0"><span class="grow"><b>${esc(x.person)}</b> · ${esc(schrittVon(a, x.schrittId)?.name || "?")}<br><span class="mute">${fmtDK(x.von)} ${fmtT(x.von)}–${x.bis ? fmtT(x.bis) : "läuft"}${x.bis && dauerZ(x) > 12 * 3600000 ? ' <span class="bad-t">sehr lang – vergessen?</span>' : ""}</span></span><span class="num">${fmtStd(dauerZ(x))}</span><button class="btn sm ghost" data-act="zeitBearb" data-id="${x.id}">✎</button></div>`).join("")}</div></details></div>`;
  if ((a.schritte || []).length && (a.schritte || []).every(s => s.status === "fertig") && PHASE_IDX[a.status] < PHASE_IDX.fertig) h += `<button class="btn pri block big" data-go="#/a/${a.id}/abschluss">Alle Schritte fertig → Endkontrolle & Nachher-Fotos</button>`;
  return h;
}
ACT.fuer = el => { S.fuer = el.dataset.v; render(true); };
ACT.sStart = el => { const a = aktA(); const e = einst(); zeitStarten(a.id, el.dataset.id, S.fuer || S.ich || e.personen[0]); S.offen = { ...(S.offen || {}), ["s" + el.dataset.id]: true }; };
ACT.pause = el => zeitPause(el.dataset.p || null);
ACT.sFertig = el => { schrittFertig(aktA().id, el.dataset.id, true); toast("✓ Schritt fertig"); };
ACT.sWieder = el => schrittFertig(aktA().id, el.dataset.id, false);
ACT.sWeg = el => { const a = aktA(); aendern("auftraege", a.id, { schritte: a.schritte.filter(s => s.id !== el.dataset.id) }); };
ACT.schritteAnlegen = () => { const a = aktA(); aendern("auftraege", a.id, { schritte: schritteAusPositionen(a, a.schritte || []) }); };
ACT.sFoto = el => aufnehmen({ auftragId: aktA().id, satz: "schritt", slot: el.dataset.id + "#frei", label: (schrittVon(aktA(), el.dataset.id)?.name || "") }, { video: el.hasAttribute("data-video"), kamera: localStorage.getItem("jdaQuelle") !== "galerie" });
ACT.sShot = async el => { const a = aktA(); const n = await eingabe("Neue Foto-Position für diesen Schritt", "", { hinweis: "z. B. „Kofferraumkante“ – bekommt ein Vorher- und ein Nachher-Feld." }); if (!n) return; aendern("auftraege", a.id, { schritte: a.schritte.map(s => s.id === el.dataset.id ? { ...s, shots: [...(s.shots || []), n] } : s) }); };
ACT.schrittPlus = () => {
  const a = aktA(); const da = new Set((a.schritte || []).map(s => s.k));
  const d = dialog(`<h2>Schritt hinzufügen</h2><div class="liste">${K.schritte.filter(s => !da.has(s.k)).map(s => `<div class="eintrag" data-k="${s.k}"><div class="grow"><div class="t">${esc(s.name)}</div><div class="s">${esc(s.ber)}</div></div><span class="pfeil">+</span></div>`).join("")}</div><button class="btn block" data-eigen style="margin-top:10px">Eigener Schritt …</button>`);
  d.onclick = async ev => { const r = ev.target.closest("[data-k]"); const cur = S.auftraege[a.id];
    if (r) { const s = K.schritte.find(x => x.k === r.dataset.k); aendern("auftraege", a.id, { schritte: schritteAusPositionen({ pos: [] }, [...(cur.schritte || []), { id: neuId(), k: s.k, name: s.name, ber: s.ber, shots: [...s.shots], messung: !!s.messung, status: "offen" }]) }); d.zu(); }
    if (ev.target.closest("[data-eigen]")) { d.zu(); const n = await eingabe("Name des Schritts"); if (n) aendern("auftraege", a.id, { schritte: [...(cur.schritte || []), { id: neuId(), k: "eigen_" + dateiName(n).toLowerCase(), name: n, ber: "Eigen", shots: [], status: "offen" }] }); } };
};
ACT.zeitBearb = el => zeitDialog(S.zeiten[el.dataset.id]);
ACT.zeitPlus = () => { const a = aktA(); zeitDialog({ auftragId: a.id, schrittId: a.schritte?.[0]?.id, person: S.fuer || S.ich, von: Date.now() - 3600000, bis: Date.now() }, true); };
function zeitDialog(z, neu) {
  const a = S.auftraege[z.auftragId]; const e = einst();
  const d = dialog(`<h2>${neu ? "Zeit nachtragen" : "Zeit korrigieren"}</h2>
    <label class="f">Person</label><select class="i" id="zp">${[...new Set([...e.personen, z.person])].filter(Boolean).map(p => `<option ${p === z.person ? "selected" : ""}>${esc(p)}</option>`).join("")}</select>
    <label class="f">Schritt</label><select class="i" id="zs">${(a.schritte || []).map(s => `<option value="${s.id}" ${s.id === z.schrittId ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select>
    <div class="grid2 eng"><div><label class="f">von</label><input class="i" type="datetime-local" id="zv" value="${isoLokal(z.von)}"></div><div><label class="f">bis</label><input class="i" type="datetime-local" id="zb" value="${z.bis ? isoLokal(z.bis) : ""}"></div></div>
    <div class="row between" style="margin-top:14px">${neu ? "<span></span>" : `<button class="btn bad sm" data-weg>Löschen</button>`}<button class="btn pri" data-ok>Speichern</button></div>`);
  d.querySelector("[data-ok]").onclick = () => { const von = new Date(d.querySelector("#zv").value).getTime(), bisV = d.querySelector("#zb").value, bis = bisV ? new Date(bisV).getTime() : null; if (!von || (bis && bis < von)) return toast("Zeiten prüfen"); speichern("zeiten", z.id || neuId(), { ...z, person: d.querySelector("#zp").value, schrittId: d.querySelector("#zs").value, von, bis, korrigiert: !neu, nachgetragen: !!neu }); d.zu(); };
  d.querySelector("[data-weg]")?.addEventListener("click", () => { loeschen("zeiten", z.id); d.zu(); });
}
ACT.matPlus = el => {
  const a = aktA(), e = einst(); let wahl = null;
  const zuletzt = JSON.parse(localStorage.getItem("jdaMatZuletzt") || "[]");
  const liste = [...e.material].sort((x, y) => (zuletzt.indexOf(y.id) + 1 || -1) - (zuletzt.indexOf(x.id) + 1 || -1));
  const d = dialog(`<h2>Material verbraucht</h2><div class="such"><input class="i" id="ms" placeholder="Suchen …"></div><div class="chips" id="ml" style="margin-top:8px;max-height:200px;overflow:auto"></div>
    <div id="mm" class="hide"><label class="f">Menge <span id="me"></span></label><input class="i" id="mn" inputmode="decimal"><div class="chips" id="mq" style="margin-top:6px"></div>
    <button class="btn pri block" style="margin-top:12px" data-ok>Eintragen</button></div>
    <button class="btn sm ghost" data-neu style="margin-top:10px">Neues Material anlegen …</button>`);
  const zeig = q => { d.querySelector("#ml").innerHTML = liste.filter(m => !q || m.name.toLowerCase().includes(q.toLowerCase())).map(m => `<button class="chip ${wahl?.id === m.id ? "gold" : ""}" data-m="${m.id}" style="cursor:pointer;min-height:34px">${esc(m.name)}</button>`).join(""); };
  zeig(""); d.querySelector("#ms").oninput = ev => zeig(ev.target.value);
  d.querySelector("#ml").onclick = ev => { const b = ev.target.closest("[data-m]"); if (!b) return; wahl = liste.find(m => m.id === b.dataset.m); zeig(d.querySelector("#ms").value); d.querySelector("#mm").classList.remove("hide"); d.querySelector("#me").textContent = "(" + wahl.einheit + ")";
    const q = { ml: [10, 25, 50, 100, 250], "Stück": [1, 2, 3, 5], g: [10, 50, 100], kg: [1, 2, 5, 10], m: [5, 10, 25], "m²": [1, 2, 5] }[wahl.einheit] || [1, 2, 5];
    d.querySelector("#mq").innerHTML = q.map(x => `<button class="chip" data-q="${x}" style="cursor:pointer;min-height:34px">${x} ${esc(wahl.einheit)}</button>`).join(""); d.querySelector("#mn").focus(); };
  d.querySelector("#mm").onclick = ev => { const b = ev.target.closest("[data-q]"); if (b) d.querySelector("#mn").value = b.dataset.q; };
  d.querySelector("[data-ok]").onclick = () => { const menge = nn(d.querySelector("#mn").value); if (!wahl || !menge) return toast("Material und Menge wählen");
    speichern("material", neuId(), { auftragId: a.id, schrittId: el.dataset.id, matId: wahl.id, name: wahl.name, einheit: wahl.einheit, preis: nn(wahl.preis), menge, am: Date.now(), person: S.fuer || S.ich });
    localStorage.setItem("jdaMatZuletzt", JSON.stringify([wahl.id, ...zuletzt.filter(x => x !== wahl.id)].slice(0, 12))); d.zu(); toast("✓ Material eingetragen"); };
  d.querySelector("[data-neu]").onclick = async () => { d.zu(); const name = await eingabe("Name des Materials"); if (!name) return; const einheit = (await eingabe("Einheit", "ml", { hinweis: "ml, Stück, g, kg, m, m²" })) || "Stück"; const pr = await eingabe(`Einkaufspreis netto je ${einheit} (€)`, "0", { hinweis: "z. B. 1 Liter für 25 € → 0,025 je ml" });
    const r = einst().roh; einstSetzen({ eigenesMaterial: [...(r.eigenesMaterial || []), { id: "e_" + neuId(), name, einheit, preis: nn(pr) }] }); setTimeout(() => ACT.matPlus(el), 50); };
};
ACT.matWeg = el => loeschen("material", el.dataset.id);

/* ---------- Abschluss: Endkontrolle, Nachher, Übergabe, Bericht, Rechnung ---------- */
function tabAbschluss(a) {
  const e = einst(), ek = a.endkontrolle || {}, ab = a.abgabe || {}, f = `auftraege:${a.id}:`;
  const checks = ek.checks || {}; const nCheck = e.endkontrolle.filter((_, i) => checks[i]).length;
  const paare = vergleichsPaare(a); const sigM = medium1(a.id, "sig", "abgabe");
  return `<div class="card"><h3>Endkontrolle <span class="small mute">${nCheck}/${e.endkontrolle.length}</span></h3>
    ${e.endkontrolle.map((t, i) => `<label class="row nowrap" style="padding:7px 0;border-bottom:1px solid var(--line);gap:10px"><input type="checkbox" data-f="${f}endkontrolle.checks.${i}" ${checks[i] ? "checked" : ""}><span class="small">${esc(t)}</span></label>`).join("")}
    <label class="f">Anmerkung</label><input class="i" data-f="${f}endkontrolle.notiz" value="${esc(ek.notiz || "")}">
    ${ek.am ? `<div class="small ok-t" style="margin-top:8px">✓ Endkontrolle am ${fmtDT(ek.am)} von ${esc(ek.von || "")}</div>` : `<button class="btn ok block" style="margin-top:10px" data-act="ekFertig">Endkontrolle erledigt</button>`}</div>
  <div class="card"><h3>Nachher-Fotos</h3><div class="small mute" style="margin-bottom:8px">Gleiche Positionen wie vorher. Oben rechts im Feld siehst du das Vorher-Foto. „Mit Vorlage ausrichten“ legt es über den Sucher.</div>${shotGrid(a, "std", e.vorherSatz, "nachher")}
    ${paare.length ? `<button class="btn pri block" style="margin-top:12px" data-act="paare">Vorher / Nachher ansehen (${paare.length})</button>` : ""}</div>
  <div class="card"><details class="klapp" data-k="neuS${a.id}" ${offen("neuS" + a.id)}><summary><h3 style="margin:0">Schadensbild prüfen</h3><span class="small mute">${schadenListe(a.id).length} Einträge</span></summary><div style="margin-top:8px">${schadenKarte(a, "abgabe")}</div></details></div>
  <div class="card" id="uebergabe"><h3>Übergabe an den Kunden</h3>
    <div class="grid2"><div><label class="f">Kilometerstand bei Abgabe</label><input class="i" inputmode="numeric" data-f="${f}abgabe.km" data-typ="zahl" value="${ab.km ?? ""}"></div><div><label class="f">Abgeholt von</label><input class="i" data-f="${f}abgabe.wer" value="${esc(ab.wer || "")}"></div></div>
    <label class="row nowrap" style="gap:10px;margin-top:10px"><input type="checkbox" data-f="${f}abgabe.pflege" ${ab.pflege ? "checked" : ""}><span class="small">Pflegehinweise erklärt (stehen im Bericht)</span></label>
    <label class="f">Anmerkung zur Übergabe</label><input class="i" data-f="${f}abgabe.notiz" value="${esc(ab.notiz || "")}">
    <div style="margin-top:10px">${sigM ? `<div class="row nowrap"><img data-mid="${sigM.id}" style="height:70px;background:#fff;border-radius:8px;padding:4px"><div class="small grow">${esc(ab.sigName || "")}<br><span class="mute">${fmtDT(sigM.am)}</span></div><button class="btn sm ghost" data-act="sig" data-wo="abgabe">neu</button></div>` : `<button class="btn block" data-act="sig" data-wo="abgabe">Kunde unterschreiben lassen</button>`}</div>
    ${a.status !== "uebergeben" ? `<button class="btn pri block big" style="margin-top:12px" data-act="uebergeben">Fahrzeug übergeben</button>` : `<div class="ok-t" style="margin-top:10px">✓ Übergeben am ${fmtDT(ab.am)}</div>`}</div>
  <div class="card"><h3>Bericht</h3><div class="small mute">Zustandsbericht wie beim TÜV: Annahme, Schäden mit Beweisfotos und Prüfsumme, Arbeiten, Vorher/Nachher, Übergabe.</div>
    <div class="grid2" style="margin-top:10px"><button class="btn pri" data-go="#/bericht/${a.id}/kunde">Kundenbericht / PDF</button>${istChef() ? `<button class="btn" data-go="#/bericht/${a.id}/intern">Interner Bericht</button>` : ""}</div></div>
  <div class="card" id="rechnung"><h3>Rechnung</h3>${a.rechnung?.lexId ? `<div class="chips"><span class="chip ok">Entwurf in Lexware</span></div><a class="btn block" style="margin-top:8px" target="_blank" href="${esc(a.rechnung.lexLink)}">In Lexware öffnen</a>`
    : `<div class="small mute">Legt die Rechnung mit den Positionen aus dem Angebot als Entwurf in Lexware an – dort prüfen und abschließen.</div><button class="btn block" style="margin-top:8px" data-act="lexRechnung">Rechnung in Lexware anlegen</button>`}
    <label class="row nowrap" style="gap:10px;margin-top:10px"><input type="checkbox" data-f="${f}rechnung.bezahlt" ${a.rechnung?.bezahlt ? "checked" : ""}><span class="small">Bezahlt</span></label></div>`;
}
function vergleichsPaare(a) {
  const out = [];
  for (const id of einst().vorherSatz) { const v = medium1(a.id, "std", id, "vorher"), n = medium1(a.id, "std", id, "nachher"); if (v && n && !v.video && !n.video) out.push({ v, n, t: fotoDef(id).name, gr: "Fahrzeug" }); }
  for (const s of a.schritte || []) (s.shots || []).forEach((sh, j) => { const v = medium1(a.id, "schritt", `${s.id}#${j}`, "vorher"), n = medium1(a.id, "schritt", `${s.id}#${j}`, "nachher"); if (v && n && !v.video && !n.video) out.push({ v, n, t: sh, gr: s.name }); });
  return out;
}
ACT.paare = () => {
  const a = aktA(); const l = vergleichsPaare(a);
  const d = dialog(`<h2>Vorher / Nachher</h2><div class="small mute" style="margin-bottom:8px">Antippen für den Regler und das Vergleichsbild (für Kunde, Website, Instagram).</div>${l.map((p, i) => `<div class="row nowrap" style="padding:8px 0;border-bottom:1px solid var(--line);cursor:pointer" data-i="${i}"><div class="ava" style="width:70px;height:52px"><img data-mid="${p.v.id}"></div><div class="ava" style="width:70px;height:52px"><img data-mid="${p.n.id}"></div><div class="grow small"><b>${esc(p.t)}</b><div class="mute">${esc(p.gr)}</div></div></div>`).join("")}`, { breit: true });
  bilderNachladen(d); d.onclick = ev => { const r = ev.target.closest("[data-i]"); if (!r) return; const p = l[+r.dataset.i]; vergleich(p.v.id, p.n.id, p.t); };
};
ACT.ekFertig = async () => { const a = aktA(); const e = einst(); const fehlt = e.endkontrolle.filter((_, i) => !(a.endkontrolle?.checks || {})[i]).length;
  if (fehlt && !(await frage("Endkontrolle", `${fehlt} Punkt${fehlt > 1 ? "e sind" : " ist"} nicht abgehakt. Trotzdem fertig?`, "Ja, fertig", "warn"))) return;
  zeitPause(null); aendern("auftraege", a.id, { endkontrolle: { ...(a.endkontrolle || {}), am: Date.now(), von: S.ich }, status: PHASE_IDX[a.status] < PHASE_IDX.fertig ? "fertig" : a.status }); };
ACT.uebergeben = async () => { const a = aktA(); const fehlt = []; if (!a.endkontrolle?.am) fehlt.push("Endkontrolle"); const nf = einst().vorherSatz.filter(s => medium1(a.id, "std", s, "vorher") && !medium1(a.id, "std", s, "nachher")).length; if (nf) fehlt.push(`${nf} Nachher-Fotos`); if (!medium1(a.id, "sig", "abgabe")) fehlt.push("Unterschrift");
  if (fehlt.length && !(await frage("Trotzdem übergeben?", `Es fehlt noch: ${fehlt.join(", ")}.`, "Trotzdem übergeben", "warn"))) return;
  laufende().filter(z => z.auftragId === a.id).forEach(z => aendern("zeiten", z.id, { bis: Date.now() }, { still: true }));
  aendern("auftraege", a.id, { status: "uebergeben", abgabe: { ...(a.abgabe || {}), am: Date.now(), von: S.ich } }); toast("✓ Übergeben"); };

/* ---------- Lexware ---------- */
function lexDaten(a) {
  const k = kundeVon(a), f = fzVon(a), p = preis(a), e = einst();
  return { kunde: { id: k.lexId || null, firma: k.firma || "", vorname: k.vorname || "", nachname: k.nachname || "", anrede: k.anrede || "", email: k.email || "", tel: k.tel || "", strasse: k.strasse || "", plz: k.plz || "", ort: k.ort || "" },
    titel: `Angebot ${a.angebot?.nr || a.nr}`, fahrzeug: `${fzName(f)}${f.kennzeichen ? " · " + f.kennzeichen : ""}${f.fin ? " · FIN " + f.fin : ""}`,
    positionen: [...p.pos.map(x => ({ name: x.name, menge: x.menge, einheit: x.einheit === "Stunde" ? "Stunde" : x.einheit === "Aufwand" ? "Aufwand" : "Stück", preis: nn(x.preis), nr: x.nr || "", text: x.info || "" })), ...(p.zuschlag ? [{ name: `Zuschlag Fahrzeuggröße${p.klasse ? " (" + p.klasse.name + ")" : ""}`, menge: 1, einheit: "Stück", preis: p.zuschlag }] : [])],
    rabattProzent: p.rabattP, rabattText: a.referenz ? `Aktion Referenzauto (${e.referenzProzent} %): Wir dürfen Fotos und Videos Ihres Fahrzeugs vorher/nachher zeigen, Kennzeichen unkenntlich.` : "",
    abHinweis: p.ab, mwst: e.mwst, summe: p.summe, gueltigTage: e.angebotTage };
}
ACT.lexAngebot = async el => busy(el, async () => {
  const a = aktA(); const r = await Cloud.funktion({ aktion: "angebot", daten: lexDaten(a) });
  if (r.kontaktId && !kundeVon(a).lexId) aendern("kunden", a.kundeId, { lexId: r.kontaktId });
  aendern("auftraege", a.id, { angebot: { ...(a.angebot || {}), lexId: r.id, lexLink: r.link, lexNr: r.nr || "", lexSumme: preis(a).summe } }); toast("✓ Angebot liegt als Entwurf in Lexware"); open(r.link, "_blank");
});
ACT.lexRechnung = async el => busy(el, async () => {
  const a = aktA(); const r = await Cloud.funktion({ aktion: "rechnung", daten: { ...lexDaten(a), titel: `Rechnung zu ${a.nr}`, leistungsdatum: a.abgabe?.am || Date.now() } });
  if (r.kontaktId && !kundeVon(a).lexId) aendern("kunden", a.kundeId, { lexId: r.kontaktId });
  aendern("auftraege", a.id, { rechnung: { ...(a.rechnung || {}), lexId: r.id, lexLink: r.link } }); toast("✓ Rechnungsentwurf in Lexware"); open(r.link, "_blank");
});

/* ---------- Medien des Auftrags ---------- */
const SATZ_NAME = { reel: "Instagram-Reels", erst: "Erstaufnahme", std: "Fahrzeug", schritt: "Arbeitsschritte", schaden: "Schäden", sig: "Unterschriften", frei: "Weitere" };
function tabMedien(a) {
  const l = medienVon(a.id); const gr = l.reduce((s, m) => s + (m.groesse || 0), 0);
  const nichtOben = l.filter(m => m.cloud && m.cloud !== "ok").length;
  const satzListe = ["reel", "erst", "std", "schritt", "schaden", "frei", "sig"];
  return `<div class="card"><div class="row between"><div><b>${l.length}</b> Dateien · ${groesse(gr)}<div class="tiny mute">${l.filter(m => m.video).length} Videos · Originale in voller Qualität${S.cloud.an ? nichtOben ? ` · <span class="warn-t">${nichtOben} noch nicht in der Cloud</span>` : " · alles in der Cloud" : " · nur auf diesem Gerät"}</div></div></div>
    <div class="grid2" style="margin-top:10px"><button class="btn pri" data-act="zip">Alles als ZIP sichern</button><button class="btn" data-act="freiFoto">+ Foto / Video</button></div>
    <div class="tiny mute" style="margin-top:8px">Die ZIP enthält die unveränderten Originale, sortiert nach Ordnern (Erstaufnahme, Vorher, Nachher, Schritte, Schäden). Einzelne Dateien: antippen → „Sichern / Teilen“ (iPhone: „Bild sichern“ legt es in die Fotos).</div></div>
    <div class="card"><div class="row between nowrap" style="gap:12px"><div><b>Reel für Instagram</b><div class="tiny mute">Die App schneidet aus den Videos und Fotos dieses Auftrags ein Hochformat-Video mit Beschriftung und Logo.</div></div><button class="btn pri" data-act="reel" style="flex:none">🎬 Reel schneiden</button></div></div>
    ${satzListe.map(s => { const ms = l.filter(m => m.satz === s); if (!ms.length) return ""; return `<div class="card"><h3>${SATZ_NAME[s]} <span class="small mute">${ms.length}</span></h3><div class="shots">${ms.map(m => `<div class="shot voll" data-act="mAnsehen" data-id="${m.id}"><img data-mid="${m.id}">${m.video ? '<span class="vid">▶ Video</span>' : m.seite ? `<span class="badge">${m.seite}</span>` : ""}<div class="lbl">${esc(m.label || fotoDef(m.slot).name || "")}</div></div>`).join("")}</div></div>`; }).join("")}`;
}
ACT.freiFoto = () => aufnehmen({ auftragId: aktA().id, satz: "frei", slot: "frei", label: "Weiteres" }, { beides: true, kamera: false, mehrere: true });
ACT.zip = async el => busy(el, async () => {
  const a = aktA(), f = fzVon(a); const l = medienVon(a.id); const ord = m => ({ reel: "00_Instagram", erst: "01_Erstaufnahme", std: m.seite === "nachher" ? "03_Nachher" : "02_Vorher", schritt: "04_Arbeitsschritte", schaden: "05_Schaeden", frei: "06_Weitere", sig: "07_Unterschriften" })[m.satz] || "06_Weitere";
  const eintraege = []; let fehlt = 0;
  for (const m of l) { const b = await origBlob(m.id); if (!b) { fehlt++; continue; } eintraege.push({ name: `${ord(m)}/${mediumDateiname(m)}`, blob: b }); }
  if (!eintraege.length) throw new Error("Keine Originale auf diesem Gerät.");
  el.textContent = "Packe …";
  const zip = await zipBauen(eintraege, (i, n) => { el.textContent = `Packe ${i}/${n} …`; });
  herunterladen(zip, dateiName(`${f.kennzeichen || a.nr}_${fzName(f)}_${tagKey(Date.now())}`) + ".zip");
  el.textContent = "Alles als ZIP sichern"; toast(fehlt ? `ZIP fertig – ${fehlt} Dateien lagen nicht auf diesem Gerät` : "✓ ZIP fertig", 4000);
});

/* ---------- Nachkalkulation ---------- */
function tabKalkulation(a) {
  const e = einst(), n = nachkalk(a);
  const max = Math.max(1, ...n.proSchritt.map(s => s.ms));
  return `<div class="kpis"><div class="kpi"><div class="w">${euro0(Math.round(n.p.netto))}</div><div class="l">Umsatz netto</div></div><div class="kpi"><div class="w">${zahl(n.h)} h</div><div class="l">Arbeitszeit${n.sollH ? ` (geplant ${zahl(n.sollH)} h)` : ""}</div></div>
    <div class="kpi"><div class="w">${euro0(Math.round(n.mat))}</div><div class="l">Material</div></div><div class="kpi"><div class="w ${n.satz && n.satz < e.zielSatz ? "bad-t" : ""}">${n.h ? euro0(Math.round(n.satz)) : "–"}</div><div class="l">erwirtschaftet je Std.<br>(Ziel ${euro0(e.zielSatz)})</div></div></div>
  <div class="card"><h3>Ergebnis</h3><table class="t"><tr><td>Umsatz netto</td><td class="n">${euro(n.p.netto)}</td></tr><tr><td>− Material</td><td class="n">${euro(n.mat)}</td></tr><tr><td>− Arbeit intern (${zahl(n.h)} h × ${euro(e.stundensatzIntern)})</td><td class="n">${euro(n.lohn)}</td></tr><tr><td><b>Deckungsbeitrag</b></td><td class="n"><b class="${n.db < 0 ? "bad-t" : "ok-t"}">${euro(n.db)}</b></td></tr></table>
    ${n.sollH && n.h ? `<div class="hinweis ${n.abw > .15 ? "warn" : ""}">Ist ${zahl(n.h)} h statt geplant ${zahl(n.sollH)} h (${n.abw > 0 ? "+" : ""}${zahl(n.abw * 100, 0)} %).${n.abw > .15 ? " Preis oder Zeitansatz für diese Leistung prüfen." : ""}</div>` : ""}
    ${!e.material.some(m => m.preis) ? `<div class="hinweis warn">Bei den Materialien sind noch keine Einkaufspreise hinterlegt (Mehr → Einstellungen → Material). Dann rechnet die App die Materialkosten.</div>` : ""}</div>
  <div class="card"><h3>Zeit je Arbeitsschritt</h3>${n.proSchritt.map(s => `<div class="bal"><span>${esc(s.name)}${s.mat ? `<div class="tiny mute">Material ${euro(s.mat)}</div>` : ""}</span><div class="spur"><i style="width:${s.ms / max * 100}%"></i></div><span class="num small">${fmtStd(s.ms)}</span></div>`).join("") || `<div class="mute small">Noch keine Zeiten.</div>`}</div>
  <div class="card"><h3>Zeit je Person</h3>${Object.entries(n.proPerson).map(([p, ms]) => `<div class="row between small" style="padding:4px 0"><span>${esc(p)}</span><span class="num">${fmtStd(ms)}</span></div>`).join("") || `<div class="mute small">–</div>`}</div>
  <div class="card"><h3>Material</h3>${materialVon(a.id).map(m => `<div class="row between small" style="padding:4px 0;border-bottom:1px solid var(--line)"><span class="grow">${esc(m.name)} <span class="mute">· ${esc(schrittVon(a, m.schrittId)?.name || "")}</span></span><span class="num">${zahl(m.menge, 2)} ${esc(m.einheit)}</span><span class="num" style="min-width:70px;text-align:right">${euro(nn(m.menge) * nn(m.preis))}</span></div>`).join("") || `<div class="mute small">Noch kein Material eingetragen.</div>`}</div>`;
}
