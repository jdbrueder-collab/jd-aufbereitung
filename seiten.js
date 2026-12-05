/* JD Aufbereitung – Seiten: Übersicht, Erstgespräch, Kunden, Kalender, Mehr/Einstellungen, Router */
"use strict";

/* ---------- Übersicht ---------- */
function seiteStart() {
  const alle = auftragListe(); const q = (S.suche || "").toLowerCase();
  const passt = a => !q || [a.nr, auftragTitel(a), kundeName(kundeVon(a)), kundeVon(a).tel].join(" ").toLowerCase().includes(q);
  const heute = tagKey(Date.now());
  const heuteL = alle.filter(a => a.termin?.start && tagKey(a.termin.start) === heute && !["uebergeben", "abgelehnt"].includes(a.status));
  let h = `<button class="btn pri block big" data-act="neuGespraech">${ic("plus")} Neues Erstgespräch</button>
    <div class="such" style="margin:12px 0"><input class="i" id="suche" placeholder="Suchen: Kennzeichen, Name, Auftrag …" value="${esc(S.suche || "")}"></div>`;
  if (heuteL.length && !q) h += `<div class="card gold"><h3>Heute</h3>${heuteL.map(a => `<div class="row between small" style="padding:4px 0;cursor:pointer" data-go="#/a/${a.id}"><span><b>${fmtT(a.termin.start)}</b> ${esc(auftragTitel(a))}</span><span class="chip">${phaseName(a.status)}</span></div>`).join("")}</div>`;
  const gruppen = [["arbeit", "In Arbeit"], ["angenommen", "Fahrzeug da"], ["fertig", "Fertig – Übergabe offen"], ["terminiert", "Termin steht"], ["zugesagt", "Zugesagt – Termin fehlt"], ["angebot", "Angebot raus"], ["beratung", "Erstgespräch"]];
  let irgend = false;
  for (const [st, name] of gruppen) {
    const l = alle.filter(a => a.status === st && passt(a)).sort((x, y) => (x.termin?.start || x.erstellt) - (y.termin?.start || y.erstellt));
    if (!l.length) continue; irgend = true;
    h += `<div class="phase-kopf"><span>${name}</span><b>${l.length}</b></div>${l.map(auftragKarte).join("")}`;
  }
  const fertig = alle.filter(a => a.status === "uebergeben" && passt(a)).sort((x, y) => (y.abgabe?.am || 0) - (x.abgabe?.am || 0));
  const ab = alle.filter(a => a.status === "abgelehnt" && passt(a));
  if (fertig.length) { irgend = true; h += `<details class="klapp" data-k="fertigListe" ${offen("fertigListe", !!q)}><summary class="phase-kopf"><span>Übergeben</span><b>${fertig.length}</b></summary>${fertig.slice(0, q ? 99 : 30).map(auftragKarte).join("")}</details>`; }
  if (ab.length) h += `<details class="klapp" data-k="abListe" ${offen("abListe")}><summary class="phase-kopf"><span>Abgelehnt</span><b>${ab.length}</b></summary>${ab.map(auftragKarte).join("")}</details>`;
  if (!irgend) h += `<div class="leer">${q ? "Nichts gefunden." : "Noch keine Aufträge.<br>Fang mit einem Erstgespräch an – Kunde, Fahrzeug, Leistungen, und du siehst sofort den Preis."}</div>`;
  return { html: h, nach: r => { const i = $("#suche", r); i.oninput = () => { S.suche = i.value; clearTimeout(i._t); i._t = setTimeout(() => { render(true); const n = $("#suche"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); }; } };
}
function auftragKarte(a) {
  const b = medium1(a.id, "std", "a_fl", "nachher") || medium1(a.id, "std", "a_fl", "vorher") || medium1(a.id, "erst", "a_fl");
  const lauf = laufende().filter(z => z.auftragId === a.id); const p = preis(a);
  const unter = a.status === "terminiert" || a.status === "zugesagt" ? (a.termin?.start ? `${fmtDK(a.termin.start)} ${fmtT(a.termin.start)}` : "Termin fehlt") : a.status === "arbeit" ? `${(a.schritte || []).filter(s => s.status === "fertig").length}/${(a.schritte || []).length} Schritte` : fmtD(a.erstellt);
  return `<div class="ak ${lauf.length ? "laeuft" : ""}" data-go="#/a/${a.id}"><div class="bild">${b ? `<img data-mid="${b.id}">` : ic("cam", 'style="width:20px;height:20px"')}</div>
    <div class="grow" style="min-width:0"><div style="font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(auftragTitel(a))}</div><div class="small mute" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(kundeName(kundeVon(a)))} · ${esc(unter)}</div>
    ${lauf.length ? `<div class="small ok-t">● ${lauf.map(z => esc(z.person) + ": " + esc(schrittVon(a, z.schrittId)?.name || "")).join(" · ")}</div>` : ""}</div>
    <div class="right small">${istChef() && p.summe ? `<div class="num">${euro0(Math.round(p.summe))}</div>` : ""}<div class="tiny mute">${esc(a.nr || "")}</div></div></div>`;
}

/* ---------- Erstgespräch: Kunde + Fahrzeug ---------- */
ACT.neuGespraech = () => { S.neu = { kundeId: S.neu?.kundeIdVorgabe || null }; location.hash = "#/neu"; };
function seiteNeu() {
  const n = S.neu || (S.neu = {}); const e = einst();
  const k = n.kundeId ? S.kunden[n.kundeId] : null;
  let h = `<h1>Neues Erstgespräch</h1><div class="card"><h3>1 · Kunde</h3>`;
  if (k) h += `<div class="row between"><div><b>${esc(kundeName(k))}</b><div class="small mute">${esc([k.tel, k.email, k.ort].filter(Boolean).join(" · "))}</div></div><button class="btn sm" data-act="neuKundeWeg">ändern</button></div>`;
  else {
    const q = (n.such || "").toLowerCase(); const treffer = q.length > 1 ? Object.values(S.kunden).filter(x => !x.geloescht && (kundeName(x) + " " + (x.tel || "") + " " + Object.values(S.fahrzeuge).filter(f => f.kundeId === x.id).map(f => f.kennzeichen).join(" ")).toLowerCase().includes(q)).slice(0, 6) : [];
    h += `<div class="such"><input class="i" id="nks" placeholder="Bestehenden Kunden suchen (Name, Telefon, Kennzeichen)" value="${esc(n.such || "")}"></div>
      ${treffer.length ? `<div class="liste" style="margin-top:6px">${treffer.map(x => `<div class="eintrag" data-act="neuKundeWahl" data-id="${x.id}"><div class="grow"><div class="t">${esc(kundeName(x))}</div><div class="s">${esc([x.tel, x.ort].filter(Boolean).join(" · "))}</div></div><span class="pfeil">›</span></div>`).join("")}</div>` : ""}
      <div class="tiny mute" style="margin:12px 0 0">oder neu anlegen:</div>
      ${wahlInline("", "nkan", [["Herr", "Herr"], ["Frau", "Frau"], ["Firma", "Firma"]], n.anrede || "")}
      <div class="grid2"><div><label class="f">Vorname</label><input class="i" id="nkv" value="${esc(n.vorname || "")}" autocomplete="off"></div><div><label class="f">Nachname *</label><input class="i" id="nkn" value="${esc(n.nachname || "")}" autocomplete="off"></div></div>
      ${n.anrede === "Firma" ? `<label class="f">Firma</label><input class="i" id="nkf" value="${esc(n.firma || "")}">` : ""}
      <div class="grid2"><div><label class="f">Telefon / Handy</label><input class="i" id="nkt" inputmode="tel" value="${esc(n.tel || "")}"></div><div><label class="f">E-Mail</label><input class="i" id="nke" inputmode="email" value="${esc(n.email || "")}"></div></div>
      <label class="f">Straße</label><input class="i" id="nkst" value="${esc(n.strasse || "")}"><div class="grid2"><div><label class="f">PLZ</label><input class="i" id="nkp" inputmode="numeric" value="${esc(n.plz || "")}"></div><div><label class="f">Ort</label><input class="i" id="nko" value="${esc(n.ort || "")}"></div></div>
      <label class="f">Wie auf uns gekommen?</label><select class="i" id="nkq">${["", "Empfehlung", "Instagram", "Facebook", "Google", "Website", "Vorbeigefahren", "Stammkunde", "Sonstiges"].map(x => `<option ${x === n.quelle ? "selected" : ""}>${x}</option>`).join("")}</select>`;
  }
  h += `</div><div class="card"><h3>2 · Fahrzeug</h3>`;
  const fzs = k ? Object.values(S.fahrzeuge).filter(f => f.kundeId === k.id && !f.geloescht) : [];
  if (fzs.length) h += `<div class="wahl" style="margin-bottom:10px">${fzs.map(f => `<button data-act="neuFzWahl" data-id="${f.id}" class="${n.fahrzeugId === f.id ? "an" : ""}">${esc(fzName(f))}${f.kennzeichen ? "<br><small>" + esc(f.kennzeichen) + "</small>" : ""}</button>`).join("")}<button data-act="neuFzWahl" data-id="" class="${!n.fahrzeugId ? "an" : ""}">+ anderes Fahrzeug</button></div>`;
  if (!n.fahrzeugId) h += `<div class="grid2"><div><label class="f">Marke *</label><input class="i" id="nfm" list="marken" value="${esc(n.marke || "")}"></div><div><label class="f">Modell</label><input class="i" id="nfo" value="${esc(n.modell || "")}"></div></div>
      <datalist id="marken">${["Audi", "BMW", "Mercedes-Benz", "VW", "Porsche", "Skoda", "Seat", "Cupra", "Opel", "Ford", "Tesla", "Toyota", "Hyundai", "Kia", "Mazda", "Volvo", "Renault", "Peugeot", "Fiat", "Mini", "Land Rover", "Jeep", "Dacia", "Nissan", "Mitsubishi", "Suzuki", "Citroën"].map(x => `<option>${x}</option>`).join("")}</datalist>
      <div class="grid2"><div><label class="f">Kennzeichen</label><input class="i" id="nfk" value="${esc(n.kennzeichen || "")}" style="text-transform:uppercase"></div><div><label class="f">Farbe</label><input class="i" id="nff" value="${esc(n.farbe || "")}"></div></div>
      <div class="grid2"><div><label class="f">Baujahr</label><input class="i" id="nfb" inputmode="numeric" value="${esc(n.baujahr || "")}"></div><div><label class="f">FIN (freiwillig)</label><input class="i" id="nfi" value="${esc(n.fin || "")}" style="text-transform:uppercase"></div></div>
      ${wahlInline("Fahrzeugklasse * (für den Preis)", "nfc", e.klassen.map(x => [x.k, x.name + (x.zuschlag ? ` +${x.zuschlag} €` : "")]), n.klasse || "")}`;
  h += `</div><button class="btn pri block big" data-act="neuLos">Weiter zu Zustand & Leistungen →</button>`;
  return { html: h, nach: r => {
    const merk = () => { const v = id => $("#" + id, r)?.value; Object.assign(n, { vorname: v("nkv") ?? n.vorname, nachname: v("nkn") ?? n.nachname, firma: v("nkf") ?? n.firma, tel: v("nkt") ?? n.tel, email: v("nke") ?? n.email, strasse: v("nkst") ?? n.strasse, plz: v("nkp") ?? n.plz, ort: v("nko") ?? n.ort, quelle: v("nkq") ?? n.quelle, marke: v("nfm") ?? n.marke, modell: v("nfo") ?? n.modell, kennzeichen: (v("nfk") ?? n.kennzeichen ?? "").toUpperCase(), farbe: v("nff") ?? n.farbe, baujahr: v("nfb") ?? n.baujahr, fin: (v("nfi") ?? n.fin ?? "").toUpperCase() }); };
    r.addEventListener("input", merk);
    const s = $("#nks", r); if (s) s.oninput = () => { n.such = s.value; clearTimeout(s._t); s._t = setTimeout(() => { render(true); const x = $("#nks"); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 250); };
    for (const [box, feld] of [["#nkan", "anrede"], ["#nfc", "klasse"]]) { const b = $(box, r); if (b) b.onclick = ev => { const t = ev.target.closest("[data-v]"); if (!t) return; merk(); n[feld] = t.dataset.v; render(true); }; }
  } };
}
ACT.neuKundeWahl = el => { S.neu.kundeId = el.dataset.id; const f = Object.values(S.fahrzeuge).filter(x => x.kundeId === el.dataset.id && !x.geloescht); S.neu.fahrzeugId = f.length === 1 ? f[0].id : f[0]?.id || null; render(true); };
ACT.neuKundeWeg = () => { S.neu = {}; render(true); };
ACT.neuFzWahl = el => { S.neu.fahrzeugId = el.dataset.id || null; render(true); };
ACT.neuLos = () => {
  const n = S.neu; let kid = n.kundeId, fid = n.fahrzeugId;
  if (!kid) { if (!(n.nachname || n.firma || "").trim()) return toast("Bitte Nachname (oder Firma) eintragen"); kid = neuId(); speichern("kunden", kid, { anrede: n.anrede === "Firma" ? "" : n.anrede || "", vorname: n.vorname?.trim() || "", nachname: n.nachname?.trim() || "", firma: n.firma?.trim() || "", tel: n.tel?.trim() || "", email: n.email?.trim() || "", strasse: n.strasse || "", plz: n.plz || "", ort: n.ort || "", quelle: n.quelle || "", angelegt: Date.now() }, { still: true }); }
  if (!fid) { if (!(n.marke || "").trim()) return toast("Bitte die Marke eintragen"); if (!n.klasse) return toast("Bitte die Fahrzeugklasse wählen"); fid = neuId(); speichern("fahrzeuge", fid, { kundeId: kid, marke: n.marke.trim(), modell: n.modell?.trim() || "", kennzeichen: n.kennzeichen || "", farbe: n.farbe || "", baujahr: n.baujahr || "", fin: n.fin || "", klasse: n.klasse, angelegt: Date.now() }, { still: true }); }
  const id = neuId(); speichern("auftraege", id, { nr: neueNr(), kundeId: kid, fahrzeugId: fid, status: "beratung", erstellt: Date.now(), von: S.ich, pos: [], beratung: {} });
  S.neu = null; S.offen = { ...(S.offen || {}), ["zust" + id]: true }; location.hash = `#/a/${id}/beratung`;
};

/* ---------- Kunden ---------- */
function seiteKunden() {
  const q = (S.ksuche || "").toLowerCase();
  const l = Object.values(S.kunden).filter(k => !k.geloescht).filter(k => !q || (kundeName(k) + " " + (k.tel || "") + " " + (k.ort || "") + " " + Object.values(S.fahrzeuge).filter(f => f.kundeId === k.id).map(f => f.kennzeichen + " " + fzName(f)).join(" ")).toLowerCase().includes(q)).sort((a, b) => kundeName(a).localeCompare(kundeName(b), "de"));
  return { html: `<div class="row between"><h1>Kunden</h1><span class="small mute">${l.length}</span></div><div class="such" style="margin-bottom:10px"><input class="i" id="ks" placeholder="Name, Telefon, Kennzeichen …" value="${esc(S.ksuche || "")}"></div>
    <div class="card" style="padding:4px 14px"><div class="liste">${l.map(k => { const fz = Object.values(S.fahrzeuge).filter(f => f.kundeId === k.id && !f.geloescht); const n = auftragListe().filter(a => a.kundeId === k.id).length; return `<a class="eintrag" href="#/k/${k.id}"><div class="ava">${esc((k.nachname || k.firma || "?")[0])}</div><div class="grow"><div class="t">${esc(kundeName(k))}</div><div class="s">${esc(fz.map(f => fzName(f) + (f.kennzeichen ? " " + f.kennzeichen : "")).join(", ") || "kein Fahrzeug")} · ${n} Auftr.</div></div><span class="pfeil">›</span></a>`; }).join("") || `<div class="leer">Keine Kunden.</div>`}</div></div>`,
    nach: r => { const i = $("#ks", r); i.oninput = () => { S.ksuche = i.value; clearTimeout(i._t); i._t = setTimeout(() => { render(true); const n = $("#ks"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); }; } };
}
function seiteKunde(id) {
  const k = S.kunden[id]; if (!k) return { html: `<div class="leer">Kunde nicht gefunden.</div>` };
  const f = `kunden:${id}:`; const fz = Object.values(S.fahrzeuge).filter(x => x.kundeId === id && !x.geloescht);
  const af = auftragListe().filter(a => a.kundeId === id).sort((a, b) => b.erstellt - a.erstellt);
  const umsatz = af.filter(a => a.status === "uebergeben").reduce((s, a) => s + preis(a).summe, 0);
  return { html: `<h1>${esc(kundeName(k))}</h1><div class="row" style="margin-bottom:12px">${k.tel ? `<a class="btn sm" href="tel:${esc(telLink(k.tel))}">Anrufen</a><a class="btn sm" target="_blank" href="https://wa.me/${esc(telLink(k.tel).replace("+", ""))}">WhatsApp</a>` : ""}${k.email ? `<a class="btn sm" href="mailto:${esc(k.email)}">E-Mail</a>` : ""}<button class="btn sm pri" data-act="neuFuerKunde" data-id="${id}">+ Erstgespräch</button></div>
    <div class="card"><h3>Kontakt</h3><div class="grid2"><div><label class="f">Anrede</label><select class="i" data-f="${f}anrede">${["", "Herr", "Frau"].map(x => `<option ${x === (k.anrede || "") ? "selected" : ""}>${x}</option>`).join("")}</select></div><div><label class="f">Firma</label><input class="i" data-f="${f}firma" value="${esc(k.firma || "")}"></div></div>
      <div class="grid2"><div><label class="f">Vorname</label><input class="i" data-f="${f}vorname" value="${esc(k.vorname || "")}"></div><div><label class="f">Nachname</label><input class="i" data-f="${f}nachname" value="${esc(k.nachname || "")}"></div></div>
      <div class="grid2"><div><label class="f">Telefon</label><input class="i" inputmode="tel" data-f="${f}tel" value="${esc(k.tel || "")}"></div><div><label class="f">E-Mail</label><input class="i" inputmode="email" data-f="${f}email" value="${esc(k.email || "")}"></div></div>
      <label class="f">Straße</label><input class="i" data-f="${f}strasse" value="${esc(k.strasse || "")}"><div class="grid2"><div><label class="f">PLZ</label><input class="i" data-f="${f}plz" value="${esc(k.plz || "")}"></div><div><label class="f">Ort</label><input class="i" data-f="${f}ort" value="${esc(k.ort || "")}"></div></div>
      <label class="f">Notiz</label><textarea class="i" data-f="${f}notiz">${esc(k.notiz || "")}</textarea>
      <div class="tiny mute" style="margin-top:8px">${k.quelle ? "Quelle: " + esc(k.quelle) + " · " : ""}${k.lexId ? "in Lexware verknüpft · " : ""}${istChef() && umsatz ? "Umsatz " + euro(umsatz) : ""}</div></div>
    <div class="card"><div class="row between"><h3 style="margin:0">Fahrzeuge</h3><button class="btn sm" data-act="fzNeu" data-k="${id}">+ Fahrzeug</button></div>${fz.map(x => `<div class="eintrag" data-act="fzBearb" data-id="${x.id}"><div class="grow"><div class="t">${esc(fzName(x))}</div><div class="s">${esc([x.kennzeichen, x.farbe, x.baujahr, (einst().klassen.find(c => c.k === x.klasse) || {}).name].filter(Boolean).join(" · "))}</div></div><span class="pfeil">✎</span></div>`).join("") || `<div class="small mute" style="margin-top:6px">Noch kein Fahrzeug.</div>`}</div>
    <div class="card" style="padding:4px 14px"><h3 style="margin-top:10px">Aufträge</h3>${af.map(auftragKarte).join("") || `<div class="small mute" style="margin-bottom:10px">Noch keine.</div>`}</div>
    ${!af.length ? `<button class="btn sm ghost bad-t" data-act="kundeWeg" data-id="${id}">Kunde löschen</button>` : ""}` };
}
ACT.neuFuerKunde = el => { const f = Object.values(S.fahrzeuge).filter(x => x.kundeId === el.dataset.id && !x.geloescht); S.neu = { kundeId: el.dataset.id, fahrzeugId: f[0]?.id || null }; location.hash = "#/neu"; };
ACT.kundeWeg = async el => { if (await frage("Kunde löschen?", "Der Kunde und seine Fahrzeuge werden entfernt.", "Löschen", "bad")) { Object.values(S.fahrzeuge).filter(f => f.kundeId === el.dataset.id).forEach(f => loeschen("fahrzeuge", f.id)); loeschen("kunden", el.dataset.id); location.hash = "#/kunden"; } };
ACT.fzNeu = el => fzDialog({ kundeId: el.dataset.k });
ACT.fzBearb = el => fzDialog(S.fahrzeuge[el.dataset.id] || {});
function fzDialog(f) {
  const e = einst(); let kl = f.klasse || "";
  const d = dialog(`<h2>${f.id ? "Fahrzeug" : "Neues Fahrzeug"}</h2>
    <div class="grid2"><div><label class="f">Marke</label><input class="i" id="fm" value="${esc(f.marke || "")}"></div><div><label class="f">Modell</label><input class="i" id="fo" value="${esc(f.modell || "")}"></div></div>
    <div class="grid2"><div><label class="f">Kennzeichen</label><input class="i" id="fk" value="${esc(f.kennzeichen || "")}" style="text-transform:uppercase"></div><div><label class="f">Farbe</label><input class="i" id="ff" value="${esc(f.farbe || "")}"></div></div>
    <div class="grid2"><div><label class="f">Baujahr</label><input class="i" id="fb" value="${esc(f.baujahr || "")}"></div><div><label class="f">FIN</label><input class="i" id="fi" value="${esc(f.fin || "")}" style="text-transform:uppercase"></div></div>
    ${wahlInline("Fahrzeugklasse", "fc", e.klassen.map(x => [x.k, x.name]), kl)}
    <button class="btn pri block" style="margin-top:14px" data-ok>Speichern</button>`);
  d.querySelector("#fc").onclick = ev => { const b = ev.target.closest("[data-v]"); if (!b) return; kl = b.dataset.v; d.querySelectorAll("#fc button").forEach(x => x.classList.toggle("an", x === b)); };
  d.querySelector("[data-ok]").onclick = () => { const v = id => d.querySelector(id).value.trim(); speichern("fahrzeuge", f.id || neuId(), { ...f, marke: v("#fm"), modell: v("#fo"), kennzeichen: v("#fk").toUpperCase(), farbe: v("#ff"), baujahr: v("#fb"), fin: v("#fi").toUpperCase(), klasse: kl, angelegt: f.angelegt || Date.now() }); d.zu(); };
}

/* ---------- Kalender ---------- */
function seiteKalender() {
  const alle = auftragListe().filter(a => !["abgelehnt"].includes(a.status));
  const ohne = alle.filter(a => a.status === "zugesagt" && !a.termin?.start);
  const start = new Date(); start.setHours(0, 0, 0, 0); const off = S.kalOff || 0; start.setDate(start.getDate() + off * 14);
  const tage = Array.from({ length: 14 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return d; });
  // Fahrzeug belegt die Halle vom Termin bis zur Abholung (bzw. Dauer)
  const belegt = (a, d) => { if (!a.termin?.start) return false; const von = new Date(a.termin.start); von.setHours(0, 0, 0, 0); const bisT = a.termin.abholung || a.termin.start + Math.ceil((nn(a.termin.dauerH) || preis(a).dauerH || 4) / 8) * 864e5 - 1; const bis = new Date(bisT); bis.setHours(23, 59, 59, 999); return d >= von && d <= bis && !["uebergeben"].includes(a.status); };
  let h = `<div class="row between"><h1>Kalender</h1><div class="row"><button class="btn sm" data-act="kal" data-d="-1">‹</button><button class="btn sm" data-act="kal" data-d="0">Heute</button><button class="btn sm" data-act="kal" data-d="1">›</button></div></div>`;
  if (ohne.length) h += `<div class="card gold"><h3>Zugesagt – Termin fehlt (${ohne.length})</h3>${ohne.map(a => `<div class="row between small" style="padding:5px 0;cursor:pointer" data-go="#/a/${a.id}/termin"><span>${esc(auftragTitel(a))} · ${esc(kundeName(kundeVon(a)))}</span><span class="gold-t">Termin →</span></div>`).join("")}</div>`;
  h += tage.map(d => {
    const tk = tagKey(d); const neu = alle.filter(a => a.termin?.start && tagKey(a.termin.start) === tk); const da = alle.filter(a => belegt(a, d) && !neu.includes(a));
    const ab = alle.filter(a => a.termin?.abholung && tagKey(a.termin.abholung) === tk);
    const we = d.getDay() === 0 || d.getDay() === 6;
    if (we && !neu.length && !da.length) return "";
    return `<div class="phase-kopf"><span>${TAGE[d.getDay()]} ${d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}${tk === tagKey(Date.now()) ? " · heute" : ""}</span><b>${neu.length + da.length || ""}</b></div>
      ${neu.map(a => `<div class="ak" data-go="#/a/${a.id}"><div class="grow"><b>${fmtT(a.termin.start)}</b> ${esc(auftragTitel(a))}<div class="small mute">${esc(kundeName(kundeVon(a)))} · ${esc((a.pos || []).map(p => p.name).join(" + "))}${a.termin.hol ? " · 🚗 Holservice" : ""}</div></div><span class="chip">${phaseName(a.status)}</span></div>`).join("")}
      ${da.map(a => `<div class="small mute" style="padding:2px 4px;cursor:pointer" data-go="#/a/${a.id}">↳ in der Halle: ${esc(auftragTitel(a))}${ab.includes(a) ? ` · Abholung ${fmtT(a.termin.abholung)}` : ""}</div>`).join("")}
      ${!neu.length && !da.length ? `<div class="tiny mute" style="padding:2px 4px">frei</div>` : ""}`;
  }).join("");
  return { html: h };
}
ACT.kal = el => { S.kalOff = +el.dataset.d === 0 ? 0 : (S.kalOff || 0) + +el.dataset.d; render(true); };

/* ---------- Mehr: Ich, Team, Einstellungen ---------- */
function seiteMehr() {
  const e = einst(), r = e.roh;
  let h = `<h1>Mehr</h1>
  <div class="card"><h3>Ich bin</h3><div class="wahl">${e.personen.map(p => `<button data-act="ich" data-v="${esc(p)}" class="${p === S.ich ? "an" : ""}">${esc(p)}</button>`).join("")}</div><div class="tiny mute" style="margin-top:6px">Steht bei Zeiten, Fotos und Unterschriften. Wird nur auf diesem Gerät gemerkt.</div></div>
  <div class="card"><h3>Team & Anmeldung</h3>${cloudKarte()}</div>
  <div class="card"><h3>Lexware Office</h3><div class="small mute">Angebote und Rechnungen als Entwurf in Lexware anlegen und Preise aus den Lexware-Artikeln holen. Läuft über die gesicherte Team-Verbindung, der Schlüssel bleibt auf dem Server.</div>
    <div class="grid2" style="margin-top:10px"><button class="btn" data-act="lexTest">Verbindung prüfen</button><button class="btn" data-act="lexPreise">Preise aus Lexware holen</button></div><div id="lexOut" class="small" style="margin-top:8px"></div></div>`;
  if (istChef()) h += `<div class="card"><h3>Einstellungen</h3>
    <details class="klapp" data-k="eP" ${offen("eP")}><summary><b>Personen</b><span class="small mute">${e.personen.length}</span></summary><label class="f">Namen, durch Komma getrennt</label><input class="i" id="ePers" value="${esc(e.personen.join(", "))}"><button class="btn sm" style="margin-top:6px" data-act="persSpeichern">Speichern</button></details><hr>
    <details class="klapp" data-k="eS" ${offen("eS")}><summary><b>Stundensätze, MwSt., Rabatt</b></summary>
      <div class="grid2"><div><label class="f">Interne Kosten je Std. (€)</label><input class="i" inputmode="decimal" data-f="einst:allgemein:stundensatzIntern" data-typ="zahl" value="${e.stundensatzIntern}"></div><div><label class="f">Ziel je Std. netto (€)</label><input class="i" inputmode="decimal" data-f="einst:allgemein:zielSatz" data-typ="zahl" value="${e.zielSatz}"></div></div>
      <div class="grid3"><div><label class="f">MwSt. %</label><input class="i" inputmode="decimal" data-f="einst:allgemein:mwst" data-typ="zahl" value="${e.mwst}"></div><div><label class="f">Referenzauto %</label><input class="i" inputmode="decimal" data-f="einst:allgemein:referenzProzent" data-typ="zahl" value="${e.referenzProzent}"></div><div><label class="f">Angebot gültig (Tage)</label><input class="i" inputmode="numeric" data-f="einst:allgemein:angebotTage" data-typ="zahl" value="${e.angebotTage}"></div></div>
      <div class="tiny mute" style="margin-top:6px">Interne Kosten: was eine Arbeitsstunde euch kostet (Lexware: „StundenLohn intern“ 40 €). Ziel: was eine Stunde netto einbringen soll (Lexware: Stundenverrechnungssatz 65,45 €).</div></details><hr>
    <details class="klapp" data-k="eK" ${offen("eK")}><summary><b>Zuschlag je Fahrzeugklasse</b></summary><div class="grid3">${e.klassen.map(k => `<div><label class="f">${esc(k.name)} (€)</label><input class="i" inputmode="decimal" data-f="einst:allgemein:zuschlaege.${k.k}" data-typ="zahl" value="${k.zuschlag}"></div>`).join("")}</div><div class="tiny mute" style="margin-top:6px">Gilt für Aufbereitungspakete (Website: Bus, SUV oder Transporter + 50 bis 100 €).</div></details><hr>
    <details class="klapp" data-k="eL" ${offen("eL")}><summary><b>Leistungen & Preise</b><span class="small mute">${e.leistungen.length}</span></summary>
      <div class="small mute" style="margin:6px 0">Preise brutto. Antippen zum Ändern. Grundlage: Lexware-Artikel vom 25.11.2026 (= Website).</div>
      ${K.gruppen.map(([g, gn]) => `<div class="tiny mute" style="margin:10px 0 4px;text-transform:uppercase">${gn}</div>${e.leistungen.filter(l => l.gruppe === g).map(l => `<div class="row small" style="padding:5px 0;border-bottom:1px solid var(--line)"><span class="grow">${l.nr ? `<span class="mute">${l.nr}</span> ` : ""}${esc(l.name)}</span><button class="btn sm ghost num" data-act="lPreis" data-k="${esc(l.nr || l.name)}">${l.anfrage ? "Anfrage" : euro(l.preis)}</button></div>`).join("")}`).join("")}
      <button class="btn sm" style="margin-top:10px" data-act="lNeu">+ eigene Leistung</button></details><hr>
    <details class="klapp" data-k="eM" ${offen("eM")}><summary><b>Material & Einkaufspreise</b><span class="small mute">${e.material.filter(m => m.preis).length}/${e.material.length} mit Preis</span></summary>
      <div class="small mute" style="margin:6px 0">Preis netto je Einheit. Beispiel: 1 l Polierpaste für 30 € → 0,03 je ml.</div>
      ${e.material.map(m => `<div class="row small" style="padding:4px 0;border-bottom:1px solid var(--line)"><span class="grow">${esc(m.name)} <span class="mute">je ${esc(m.einheit)}</span></span><input class="i" style="width:100px;padding:6px 8px" inputmode="decimal" data-act-in="matPreis" data-id="${m.id}" value="${m.preis ? String(m.preis).replace(".", ",") : ""}" placeholder="0,00"></div>`).join("")}</details><hr>
    <details class="klapp" data-k="eF" ${offen("eF")}><summary><b>Foto-Positionen (Vorher/Nachher)</b><span class="small mute">${e.vorherSatz.length} Positionen</span></summary>
      <div class="small mute" style="margin:6px 0">Welche Positionen bei jedem Auto fotografiert werden. Häkchen weg = fällt weg.</div>
      ${[...K.fotos, ...K.videos].map(f => `<label class="row nowrap small" style="padding:5px 0;gap:10px"><input type="checkbox" data-act-in="satz" data-id="${f.id}" ${e.vorherSatz.includes(f.id) ? "checked" : ""}><span class="grow">${esc(f.name)} <span class="mute">· ${esc(f.gr)}</span></span></label>`).join("")}</details><hr>
    <details class="klapp" data-k="eE" ${offen("eE")}><summary><b>Endkontrolle & Pflegehinweise</b></summary><label class="f">Punkte der Endkontrolle (eine Zeile je Punkt)</label><textarea class="i" id="eEnd" style="min-height:180px">${esc(e.endkontrolle.join("\n"))}</textarea><button class="btn sm" style="margin-top:6px" data-act="endSpeichern">Speichern</button>
      <label class="f">Pflegehinweise (im Kundenbericht)</label><textarea class="i" data-f="einst:allgemein:pflege" style="min-height:110px">${esc(e.pflege)}</textarea></details>
  </div>`;
  h += `<div class="card"><h3>Speicher & Sicherung</h3><div id="speicherInfo" class="small mute">Wird berechnet …</div>
    <div class="grid2" style="margin-top:10px"><button class="btn" data-act="sicherungLaden">Daten sichern (Datei)</button><button class="btn" data-act="sicherungEinspielen">Sicherung einspielen</button></div>
    <div class="tiny mute" style="margin-top:8px">Die Sicherung enthält Kunden, Aufträge, Zeiten usw. – ohne Fotos/Videos. Die Fotos sicherst du je Auftrag unter „Medien → ZIP“${S.cloud.an ? " – und sie liegen zusätzlich in der Cloud" : ""}.</div></div>
  <div class="card"><h3>App aufs Handy</h3><div class="small">iPhone: in Safari öffnen → Teilen → „Zum Home-Bildschirm“. Android: in Chrome ⋮ → „App installieren“.</div></div>
  <div class="tiny mute center" style="margin:10px 0 20px">JD Aufbereitung · ${esc(window.JDA_VERSION || "")}</div>`;
  return { html: h, nach: async r => {
    try { const est = await navigator.storage?.estimate?.(); const pers = await navigator.storage?.persisted?.(); const n = aktiveMedien().length;
      $("#speicherInfo", r).innerHTML = `${n} Fotos/Videos · belegt ${est ? groesse(est.usage) + " von ca. " + groesse(est.quota) : "?"} · ${pers ? '<span class="ok-t">dauerhaft gespeichert</span>' : `<span class="warn-t">Browser darf bei Platzmangel löschen</span> <button class="btn sm" data-act="persist">Dauerhaft speichern</button>`}`; } catch (e) {}
  } };
}
function cloudKarte() {
  const c = S.cloud;
  if (Cloud.lokalTest) return `<div class="small">Testmodus auf diesem Rechner: alles bleibt nur hier, keine Verbindung zur Team-Datenbank.</div>`;
  if (c.an) return `<div class="small"><span class="${c.status === "ok" ? "ok-t" : c.status === "fehler" ? "bad-t" : "warn-t"}">●</span> Angemeldet als <b>${esc(c.user?.email || "")}</b>${c.chef ? " (Chef)" : c.rolle ? " (" + esc(c.rolle) + ")" : ""}<br>${c.status === "ok" ? `Abgeglichen ${fmtT(c.zuletzt)}` : c.status === "fehler" ? "Fehler: " + esc(c.fehler || "") : "verbinde …"}${c.offen ? ` · ${c.offen} warten auf Upload` : ""}</div>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-act="syncJetzt">Jetzt abgleichen</button><button class="btn sm ghost" data-act="abmelden">Abmelden</button></div>`;
  return `<div class="small mute">Ohne Anmeldung bleibt alles nur auf diesem Gerät. Mit Anmeldung (gleiches Konto wie die Montage-App) sehen alle im Team dieselben Kunden, Aufträge, Zeiten und Fotos – und Lexware geht.</div>
    <label class="f">E-Mail</label><input class="i" id="lm" inputmode="email" value="${esc(localStorage.getItem("jdLoginMail") || "")}"><button class="btn pri block" style="margin-top:8px" data-act="login">Code per Mail schicken</button>
    <div id="lcode" class="hide"><label class="f">Code aus der Mail</label><input class="i" id="lc" inputmode="numeric" maxlength="8" style="font-size:20px;letter-spacing:4px;text-align:center"><button class="btn pri block" style="margin-top:8px" data-act="loginCode">Anmelden</button></div>`;
}
ACT.ich = el => { S.ich = el.dataset.v; S.fuer = S.ich; localStorage.setItem("jdaIch", S.ich); render(true); };
ACT.login = el => busy(el, async () => { const m = $("#lm").value.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(m)) throw new Error("E-Mail prüfen"); localStorage.setItem("jdLoginMail", m); await Cloud.anmelden(m); $("#lcode").classList.remove("hide"); toast("Code ist unterwegs – auch im Spam schauen"); });
ACT.loginCode = el => busy(el, () => Cloud.code($("#lm").value.trim().toLowerCase(), $("#lc").value.replace(/\D/g, "")));
ACT.abmelden = async () => { if (await frage("Abmelden?", "Daten und Fotos bleiben auf diesem Gerät.", "Abmelden")) Cloud.abmelden(); };
ACT.syncJetzt = el => busy(el, async () => { await Cloud.holen(); await Cloud.abarbeiten(); toast("✓ Abgeglichen"); render(true); });
ACT.persist = async () => { const ok = await navigator.storage?.persist?.(); toast(ok ? "✓ Daten werden dauerhaft gespeichert" : "Browser hat abgelehnt – App auf den Home-Bildschirm legen hilft"); render(true); };
ACT.lexTest = el => busy(el, async () => { const r = await Cloud.funktion({ aktion: "status" }); $("#lexOut").innerHTML = `<span class="ok-t">✓ Verbunden</span> · ${r.artikel} Artikel, davon ${r.produkte} Fahrzeug-Produkte`; });
ACT.lexPreise = el => busy(el, async () => {
  const r = await Cloud.funktion({ aktion: "artikel" }); const e = einst(); const preise = { ...(e.roh.preise || {}) }; const diff = [];
  for (const a of r.artikel || []) { const l = K.leistungen.find(x => x.nr && x.nr === String(a.nr)); if (!l || a.brutto == null) continue; const alt = e.leistungen.find(x => x.nr === l.nr)?.preis; if (Math.abs(nn(alt) - a.brutto) > 0.004) { diff.push(`${l.nr} ${l.name}: ${euro(alt)} → ${euro(a.brutto)}`); preise[l.nr] = a.brutto; } }
  if (!diff.length) { $("#lexOut").innerHTML = `<span class="ok-t">✓ Alle Preise stimmen mit Lexware überein.</span>`; return; }
  if (await frage("Preise übernehmen?", diff.map(esc).join("<br>"), "Übernehmen")) { einstSetzen({ preise }); toast(`✓ ${diff.length} Preise aktualisiert`); }
});
ACT.persSpeichern = () => { const l = $("#ePers").value.split(",").map(s => s.trim()).filter(Boolean); if (!l.length) return; einstSetzen({ personen: l }); toast("✓ Gespeichert"); };
ACT.endSpeichern = () => { einstSetzen({ endkontrolle: $("#eEnd").value.split("\n").map(s => s.trim()).filter(Boolean) }); toast("✓ Gespeichert"); };
ACT.lPreis = async el => { const e = einst(); const l = e.leistungen.find(x => (x.nr || x.name) === el.dataset.k); const v = await eingabe(`Preis brutto – ${l.name}`, String(l.preis).replace(".", ","), { hinweis: "Leer lassen = Standardpreis." }); if (v == null) return;
  if (l.eigen) { einstSetzen({ eigene: (e.roh.eigene || []).map(x => x.name === l.name ? { ...x, preis: nn(v) } : x) }); return; }
  const preise = { ...(e.roh.preise || {}) }; if (v.trim() === "") delete preise[el.dataset.k]; else preise[el.dataset.k] = nn(v); einstSetzen({ preise }); };
ACT.lNeu = async () => { const name = await eingabe("Name der Leistung"); if (!name) return; const pr = await eingabe("Preis brutto (€)", "", { typ: "text" }); if (pr == null) return;
  const d = dialog(`<h2>Bereich</h2><div class="wahl">${K.gruppen.map(([g, n]) => `<button data-g="${g}">${n}</button>`).join("")}</div>`);
  d.onclick = ev => { const b = ev.target.closest("[data-g]"); if (!b) return; d.zu(); einstSetzen({ eigene: [...(einst().roh.eigene || []), { nr: "", name, preis: nn(pr), gruppe: b.dataset.g, einheit: "Stück", eigen: true, schritte: [] }] }); toast("✓ Leistung angelegt"); }; };
document.addEventListener("change", ev => {
  const el = ev.target;
  if (el.dataset.actIn === "matPreis") { const e = einst(); const id = el.dataset.id; const v = nn(el.value);
    if (id.startsWith("e_")) einstSetzen({ eigenesMaterial: (e.roh.eigenesMaterial || []).map(m => m.id === id ? { ...m, preis: v } : m) }); else einstSetzen({ matPreise: { ...(e.roh.matPreise || {}), [id]: v } }); }
  if (el.dataset.actIn === "satz") { const e = einst(); const s = new Set(e.vorherSatz); el.checked ? s.add(el.dataset.id) : s.delete(el.dataset.id); einstSetzen({ vorherSatz: [...K.fotos, ...K.videos].map(f => f.id).filter(id => s.has(id)) }); }
});
ACT.sicherungLaden = () => { const out = {}; for (const [k, col] of Object.entries(COLS)) out[col] = S[k]; herunterladen(new Blob([JSON.stringify({ app: "jd-aufbereitung", am: Date.now(), daten: out }, null, 1)], { type: "application/json" }), `jd-aufbereitung-sicherung_${tagKey(Date.now())}.json`); };
ACT.sicherungEinspielen = async () => {
  const [f] = await dateiWaehlen({ kamera: false }).catch(() => []); if (!f) return;
  try { const j = JSON.parse(await f.text()); if (j.app !== "jd-aufbereitung") throw new Error("Keine Sicherung dieser App");
    let n = 0; for (const [col, docs] of Object.entries(j.daten)) { const k = COL_KEY[col]; if (!k) continue; for (const [id, d] of Object.entries(docs)) { if ((S[k][id]?.geaendert || 0) < (d.geaendert || 0)) { S[k][id] = d; IDB.put(col, id, d); Cloud.schieben(col, id, d); n++; } } }
    toast(`✓ ${n} Einträge übernommen`); render(true);
  } catch (e) { toast("Geht nicht: " + e.message, 4000); }
};

/* ---------- Kopf, Leiste, Laufband ---------- */
function kopfZeigen() {
  const c = S.cloud; const el = $("#kopfInfo"); if (!el) return;
  const dot = Cloud.lokalTest ? `<span class="chip">Test</span>` : c.an ? `<span class="chip ${c.status === "ok" && !c.offen ? "ok" : c.status === "fehler" ? "bad" : "warn"}" data-go="#/mehr" style="cursor:pointer">${c.offen ? "↑ " + c.offen : c.status === "ok" ? "✓ Team" : c.status === "fehler" ? "Fehler" : "…"}</span>` : `<span class="chip" data-go="#/mehr" style="cursor:pointer">nur Gerät</span>`;
  el.innerHTML = `${dot}<span class="chip gold" data-go="#/mehr" style="cursor:pointer">${esc(S.ich || "Wer bin ich?")}</span>`;
}
function leisteZeigen(r) {
  const t = [["#/", "home", "Aufträge"], ["#/kalender", "cal", "Kalender"], ["#/kunden", "users", "Kunden"], ...(istChef() ? [["#/auswertung", "chart", "Auswertung"]] : []), ["#/mehr", "more", "Mehr"]];
  const akt = r.seite === "start" || r.seite === "auftrag" || r.seite === "neu" ? "#/" : "#/" + (r.seite === "kunde" ? "kunden" : r.seite);
  $("#leiste").innerHTML = t.map(([h, i, n]) => `<a href="${h}" class="${akt === h ? "an" : ""}">${ic(i)}<span>${n}</span></a>`).join("");
}
function laufband(r) {
  const l = laufende(); if (!l.length || (r.seite === "auftrag" && r.tab === "arbeit")) return "";
  return l.map(z => { const a = S.auftraege[z.auftragId]; const s = schrittVon(a, z.schrittId); const lang = dauerZ(z) > 10 * 3600000;
    return `<div class="lauf-band" data-go="#/a/${a.id}/arbeit" style="${lang ? "background:#4a1f1c;border-color:#6b2e29" : ""}"><span class="punkt laeuft"></span><div class="grow small"><b>${esc(z.person)}</b> · ${esc(auftragTitel(a))} · ${esc(s?.name || "")}${lang ? " · läuft sehr lange – vergessen?" : ""}</div><b class="timer" data-uhr-z="${z.id}">${fmtDur(dauerZ(z))}</b></div>`; }).join("");
}

/* ---------- Router ---------- */
function route() {
  const t = (location.hash || "#/").slice(2).split("/");
  if (t[0] === "a") return { seite: "auftrag", id: t[1], tab: t[2], anker: t[3] };
  if (t[0] === "k") return { seite: "kunde", id: t[1] };
  if (t[0] === "bericht") return { seite: "bericht", id: t[1], art: t[2] || "kunde" };
  return { seite: t[0] || "start" };
}
let wartetRender = false, letzteSeite = "";
function render(weich) {
  const r = route(); S.route = r;
  const fokus = document.activeElement;
  if (weich && fokus && $("#app").contains(fokus) && /INPUT|TEXTAREA|SELECT/.test(fokus.tagName) && fokus.type !== "checkbox" && fokus.type !== "range" && !fokus.id?.match(/^(suche|ks|nks)$/)) { wartetRender = true; return; }
  wartetRender = false;
  const y = scrollY; const schluessel = location.hash;
  document.body.classList.toggle("vollbild", r.seite === "bericht");
  const fn = { start: seiteStart, neu: seiteNeu, kunden: seiteKunden, kunde: () => seiteKunde(r.id), kalender: seiteKalender, auswertung: seiteAuswertung, mehr: seiteMehr, auftrag: () => seiteAuftrag(r.id, r.tab), bericht: () => seiteBericht(r.id, r.art) }[r.seite] || seiteStart;
  const out = fn();
  $("#app").innerHTML = (r.seite !== "bericht" ? laufband(r) : "") + out.html;
  out.nach && out.nach($("#app"));
  kopfZeigen(); leisteZeigen(r); bilderNachladen();
  if (weich && letzteSeite === schluessel) scrollTo(0, y);
  else if (r.anker) setTimeout(() => { const el = document.getElementById(r.anker); if (el) scrollTo(0, el.getBoundingClientRect().top + scrollY - ($("#kopf")?.offsetHeight || 56) - 10); }, 60);
  else scrollTo(0, 0);
  letzteSeite = schluessel;
}
window.render = render; window.kopfZeigen = kopfZeigen;
document.addEventListener("focusout", () => setTimeout(() => { if (wartetRender && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) render(true); }, 60));
addEventListener("hashchange", () => render(false));
document.addEventListener("click", e => {
  const a = e.target.closest("[data-act]"); if (a && ACT[a.dataset.act] && !a.closest("svg[data-skizze]")) { e.preventDefault(); ACT[a.dataset.act](a, e); return; }
  const g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); if (location.hash === g.dataset.go) render(false); else location.hash = g.dataset.go; }
});
document.addEventListener("change", e => {
  const el = e.target.closest("[data-f]"); if (!el) return;
  const [key, id, pfad] = el.dataset.f.split(":");
  let v = el.type === "checkbox" ? el.checked : el.value;
  if (el.dataset.typ === "zahl") v = v === "" ? null : nn(v);
  if (el.dataset.typ === "zeit") v = v ? new Date(v).getTime() : null;
  const o = structuredClone(S[key][id] || {}); setPfad(o, pfad, v); speichern(key, id, o);
});
document.addEventListener("input", e => { const el = e.target; if (el.type === "range" && el.dataset.f) { const lbl = el.previousElementSibling?.querySelector("b"); if (lbl) lbl.textContent = tankText(el.value); } });
/* iPhone/iPad: sichtbaren Bereich (ohne Tastatur) und Kopfhöhe ans CSS geben */
(() => {
  const root = document.documentElement.style, vv = window.visualViewport;
  const tippt = () => { const el = document.activeElement; return !!el && (el.isContentEditable || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || (el.tagName === "INPUT" && !/^(checkbox|radio|range|button|submit|file|color)$/.test(el.type))); };
  const passen = () => {
    if (vv) {
      const lh = document.documentElement.clientHeight, unten = Math.max(0, lh - vv.offsetTop - vv.height);
      root.setProperty("--vv-h", vv.height + "px"); root.setProperty("--vv-top", vv.offsetTop + "px"); root.setProperty("--vv-unten", unten + "px");
      document.body.classList.toggle("tastatur", tippt() && unten > 100);
    }
    const k = document.getElementById("kopf"); if (k && k.offsetHeight) root.setProperty("--kopf-h", k.offsetHeight + "px");
  };
  if (vv) { vv.addEventListener("resize", passen); vv.addEventListener("scroll", passen); }
  addEventListener("resize", passen); addEventListener("orientationchange", () => setTimeout(passen, 300));
  document.addEventListener("focusin", () => setTimeout(passen, 350)); document.addEventListener("focusout", () => setTimeout(passen, 350));
  if (window.ResizeObserver) new ResizeObserver(passen).observe(document.getElementById("kopf"));
  passen();
})();
document.addEventListener("toggle", e => { const k = e.target.dataset?.k; if (k) S.offen = { ...(S.offen || {}), [k]: e.target.open }; }, true);
// Uhren jede Sekunde
setInterval(() => {
  $$("[data-uhr-z]").forEach(el => { const z = S.zeiten[el.dataset.uhrZ]; if (z) el.textContent = fmtDur(dauerZ(z)); });
  $$("[data-uhr-a]").forEach(el => { el.textContent = fmtDur(summeZ(zeitenVon(el.dataset.uhrA))); });
  $$("[data-uhr-s]").forEach(el => { const a = S.auftraege[S.route?.id]; if (a) el.textContent = fmtStd(summeZ(zeitenVon(a.id).filter(z => z.schrittId === el.dataset.uhrS))); });
}, 1000);

/* ---------- Start ---------- */
(async () => {
  window.JDA_VERSION = "1.1 · 05.12.2026";
  S.ich = localStorage.getItem("jdaIch") || ""; S.fuer = S.ich;
  try { await ladenVomGeraet(); } catch (e) { $("#app").innerHTML = `<div class="leer">Gerätespeicher nicht verfügbar (privater Modus?): ${esc(e.message)}</div>`; return; }
  if (!S.ich) S.ich = einst().personen[0] || ""; S.fuer = S.ich;
  render(false);
  try { await Cloud.start(); } catch (e) { console.warn(e); }
  render(true);
  navigator.storage?.persisted?.().then(p => { if (!p) navigator.storage.persist?.(); });
  if ("serviceWorker" in navigator && !Cloud.lokalTest) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
